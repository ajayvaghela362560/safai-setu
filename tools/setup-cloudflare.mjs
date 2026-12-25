// One-time Cloudflare setup for the GitHub Actions deploys. Run it yourself, in a terminal:
//
//   node tools/setup-cloudflare.mjs [--repo owner/name]
//
// It needs Node 22+ and the GitHub CLI (`gh`, signed in as a repository admin). It:
//   1. prints a link that opens Cloudflare's "create token" form with the four permissions
//      the deploys need already filled in;
//   2. reads the token at a hidden prompt (or from a pipe), then checks it, finds the account
//      ID, and checks Workers, D1 and R2 access, waiting while you enable R2 if needed;
//   3. registers a workers.dev subdomain if the account has none (you choose the name);
//   4. saves CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID as GitHub repository secrets
//      through `gh`, which encrypts them before upload.
// The token is held in memory only. It is never printed, logged, written to disk or passed
// on a command line.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const API = 'https://api.cloudflare.com/client/v4';
const PERMISSIONS = [
  { key: 'workers_scripts', type: 'edit' }, // deploy the Workers, register workers.dev
  { key: 'd1', type: 'edit' }, // create the databases, apply migrations
  { key: 'workers_r2', type: 'edit' }, // create the photo bucket
  { key: 'account_settings', type: 'read' }, // read the account (Wrangler and this script)
];
const TOKEN_NAME = 'Safai Setu GitHub Actions';
const TOKEN_URL = 'https://dash.cloudflare.com/?to=/:account/api-tokens'
  + `&permissionGroupKeys=${encodeURIComponent(JSON.stringify(PERMISSIONS))}`
  + `&name=${encodeURIComponent(TOKEN_NAME)}`;

const interactive = Boolean(process.stdin.isTTY);
const out = (line = '') => console.log(line); // NOSONAR: external text reaches here only through oneLine()
// Everything shown on screen passes through oneLine(), so no text can start a new log line.
const oneLine = (v) => String(v).replace(/[\r\n]+/g, ' '); // NOSONAR: this is the log sanitiser
const die = (msg) => {
  console.error(`\n✗ ${oneLine(msg)}`);
  process.exit(1);
};

async function main() {
  const repo = repoName();
  checkGh();
  out(`Cloudflare setup for the GitHub Actions deploys of ${repo}\n`);
  out('1. Create an API token. This link opens the form with the permissions filled in:');
  out(`   ${TOKEN_URL}`);
  out('   Choose your account if asked, then Continue to summary → Create Token, and copy the token.\n');
  const token = await askHidden('2. Paste the token here (it stays hidden), then press Enter: ');
  if (!/^\S{30,}$/.test(token)) die('That does not look like a Cloudflare API token. Copy the whole token and run this again.');

  const cf = (path, init) => cfFetch(token, path, init);
  const accountId = await pickAccount(cf);
  await verifyToken(cf, accountId);
  await ensureSubdomain(cf, accountId);
  await checkD1(cf, accountId);
  await checkR2(cf, accountId);

  out('\n3. Saving the GitHub secrets');
  setSecret(repo, 'CLOUDFLARE_API_TOKEN', token);
  setSecret(repo, 'CLOUDFLARE_ACCOUNT_ID', accountId);
  out('\nDone. Merging a pull request into staging now deploys staging, and staging into main deploys production.');
}

// ---------- Cloudflare ----------
// Always api.cloudflare.com. Paths are fixed strings plus an account ID that accountIdOrDie()
// has checked is exactly 32 hexadecimal characters.
async function cfFetch(token, path, init = {}) {
  const res = await fetch(`${API}${path}`, { // NOSONAR: fixed host, validated account ID
    ...init,
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
  });
  const body = await res.json().catch(() => ({}));
  return { status: res.status, ok: res.ok && body.success !== false, body };
}

const errorText = (r) => oneLine(JSON.stringify(r.body?.errors ?? r.body)).slice(0, 300);
const accountIdOrDie = (id) => (/^[0-9a-f]{32}$/.test(id ?? '') ? id : die('An account ID is 32 hexadecimal characters.'));

async function pickAccount(cf) {
  if (process.env.CLOUDFLARE_ACCOUNT_ID) return accountIdOrDie(process.env.CLOUDFLARE_ACCOUNT_ID.trim());
  const r = await cf('/accounts?per_page=50');
  if (r.status === 400 || r.status === 401) die(`Cloudflare did not accept this token (HTTP ${r.status}): ${errorText(r)}`);
  const accounts = r.ok ? (r.body.result ?? []) : [];
  if (accounts.length === 1) {
    out(`✓ account: ${oneLine(accounts[0].name)}`);
    return accountIdOrDie(accounts[0].id);
  }
  if (accounts.length > 1) {
    accounts.forEach((a, i) => out(`   ${i + 1}. ${oneLine(a.name)}`));
    const picked = accounts[Number(await ask('   Which account should deploy the app? Number: ')) - 1];
    if (!picked) die('No account has that number.');
    return accountIdOrDie(picked.id);
  }
  return accountIdOrDie(await ask('   Paste your account ID (Workers & Pages → Account details): '));
}

async function verifyToken(cf, accountId) {
  for (const path of [`/accounts/${accountId}/tokens/verify`, '/user/tokens/verify']) {
    const r = await cf(path);
    if (r.ok && r.body.result?.status === 'active') return out('✓ token is active');
  }
  die('Cloudflare did not accept this token for that account. Check that you copied all of it.');
}

async function ensureSubdomain(cf, accountId) {
  const path = `/accounts/${accountId}/workers/subdomain`;
  const r = await cf(path);
  if (r.ok && r.body.result?.subdomain) {
    return out(`✓ Workers: the sites will be at <worker>.${oneLine(r.body.result.subdomain)}.workers.dev`);
  }
  if (r.status === 401 || r.status === 403) die(`The token cannot use Workers (HTTP ${r.status}). Create it again with the link above.`);
  out('   The account has no workers.dev subdomain yet. It is part of every URL, for example');
  out('   safai-setu.<subdomain>.workers.dev, so pick something short. Letters, digits and hyphens.');
  const name = (await ask('   Subdomain to register: ')).toLowerCase();
  if (!/^[a-z0-9-]{1,63}$/.test(name)) die('Use only letters, digits and hyphens.');
  const made = await cf(path, { method: 'PUT', body: JSON.stringify({ subdomain: name }) });
  if (!made.ok) die(`Could not register ${name}.workers.dev (HTTP ${made.status}): ${errorText(made)}`);
  out(`✓ Workers: registered ${name}.workers.dev`);
}

async function checkD1(cf, accountId) {
  const r = await cf(`/accounts/${accountId}/d1/database?per_page=1`);
  if (!r.ok) die(`The token cannot use D1 (HTTP ${r.status}): ${errorText(r)}`);
  out('✓ D1: access OK');
}

async function checkR2(cf, accountId) {
  for (;;) {
    const r = await cf(`/accounts/${accountId}/r2/buckets?per_page=1`);
    if (r.ok) return out('✓ R2: enabled, access OK');
    const notEnabled = r.body.errors?.some((e) => e.code === 10042 || /enable R2/i.test(e.message ?? ''));
    if (!notEnabled) die(`The token cannot use R2 (HTTP ${r.status}): ${errorText(r)}`);
    out('   R2 is not enabled on this account yet. Open this page and enable it (the free tier is enough;');
    out('   Cloudflare may still ask for a payment method):');
    out(`   https://dash.cloudflare.com/${accountId}/r2/overview`);
    await ask('   Press Enter once R2 is enabled… ');
  }
}

// ---------- GitHub ----------
function repoName() {
  const flag = process.argv.indexOf('--repo');
  let name = flag > 1 ? process.argv[flag + 1] : undefined;
  if (!name) {
    const git = readFileSync(join(ROOT, '.git/config'), 'utf8');
    const url = git.split('\n').map((l) => l.trim()).find((l) => l.startsWith('url = ') && l.includes('github.com'));
    name = url?.slice(url.indexOf('github.com') + 'github.com/'.length);
    if (name?.endsWith('.git')) name = name.slice(0, -'.git'.length);
  }
  if (!name || !/^[\w.-]+\/[\w.-]+$/.test(name)) die('Could not tell which GitHub repository to use. Pass --repo owner/name.');
  return name;
}

function gh(args, input) {
  // The user's own GitHub CLI, found on PATH like any command they type. No shell is used.
  return spawnSync('gh', args, { input, encoding: 'utf8', stdio: ['pipe', 'ignore', 'pipe'] }); // NOSONAR
}

function checkGh() {
  const r = gh(['auth', 'status']);
  if (r.error) die('The GitHub CLI (gh) is not installed: https://cli.github.com');
  if (r.status !== 0) die('The GitHub CLI is not signed in. Run `gh auth login`, then run this again.');
}

function setSecret(repo, name, value) {
  // gh reads the value from stdin when stdin is not a terminal, so it never appears in argv.
  const r = gh(['secret', 'set', name, '--repo', repo], value);
  if (r.status !== 0) die(`Could not save ${name}: ${r.stderr || r.error?.message}`);
  out(`✓ GitHub: saved ${name} as a repository secret of ${repo}`);
}

// ---------- Prompts ----------
async function ask(question) {
  if (!interactive) die(`"${question.trim()}" needs an answer: run this in a terminal.`);
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    return (await rl.question(question)).trim();
  } finally {
    rl.close();
  }
}

/** Reads a line without echoing it. Piped input (`… | node tools/setup-cloudflare.mjs`) also works. */
async function askHidden(question) {
  if (!interactive) {
    const chunks = [];
    for await (const chunk of process.stdin) chunks.push(chunk);
    return Buffer.concat(chunks).toString('utf8').trim();
  }
  process.stdin.setRawMode(true); // echo off before the prompt appears, so even an instant paste stays hidden
  process.stdout.write(question);
  process.stdin.setEncoding('utf8');
  process.stdin.resume();
  return new Promise((resolve) => {
    let value = '';
    const finish = () => {
      process.stdin.off('data', onData);
      process.stdin.setRawMode(false);
      process.stdin.pause();
      process.stdout.write('\n');
      resolve(value.trim());
    };
    const onData = (chunk) => {
      // Drop bracketed-paste markers some terminals wrap around pasted text.
      for (const ch of chunk.replaceAll('\u001b[200~', '').replaceAll('\u001b[201~', '')) {
        if (ch === '\r' || ch === '\n') return finish();
        if (ch === '\u0003') {
          process.stdin.setRawMode(false);
          die('Cancelled.');
        }
        if (ch === '\u007f' || ch === '\b') value = value.slice(0, -1);
        else if (ch >= ' ') value += ch;
      }
    };
    process.stdin.on('data', onData);
  });
}

// Last, so every helper above is defined before it runs.
try {
  await main();
} catch (e) {
  die(`Stopped: ${e.message}`);
}

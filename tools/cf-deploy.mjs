// Provision, migrate and deploy one Cloudflare environment of Safai Setu.
//
//   node tools/cf-deploy.mjs <staging|production> [--reset-demo] [--dry-run]
//
// Used by .github/workflows/deploy.yml, and by `pnpm deploy:staging` / `pnpm deploy:production`.
// Run `pnpm build` first: the Worker serves apps/web/dist.
//
// Steps, all safe to repeat:
//   1. Find the environment's D1 databases and R2 bucket by name, creating any that are missing.
//   2. Write their IDs into apps/api/wrangler.<env>.generated.json (git-ignored), so no
//      Cloudflare IDs are committed.
//   3. Apply pending D1 migrations, then deploy the Worker.
//   4. Wait for /api/v1/health, then load the demo scenarios if the database has no tasks
//      yet (or always, with --reset-demo or RESET_DEMO=true).
//
// Needs CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID in the environment; Wrangler reads the
// same two variables. Nothing here prints them. --dry-run needs neither: it builds the
// environment's Worker bundle with placeholder IDs and touches no Cloudflare resources.
import { spawnSync } from 'node:child_process';
import { appendFileSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const API_DIR = join(ROOT, 'apps/api');
const WRANGLER = join(API_DIR, 'node_modules/wrangler/bin/wrangler.js');
const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const resetDemo = args.includes('--reset-demo') || process.env.RESET_DEMO === 'true';

/** Log text as one line, so nothing (an API error, say) can start a GitHub Actions workflow command. */
const oneLine = (v) => String(v).replace(/[\r\n]+/g, ' ');
const fail = (msg, detail) => {
  console.error(`::error::${oneLine(msg)}`);
  if (detail) console.error(oneLine(JSON.stringify(detail)));
  process.exit(1);
};

// ---------- Config ----------
const config = parseJsonc(readFileSync(join(API_DIR, 'wrangler.jsonc'), 'utf8'));
const envs = Object.keys(config.env ?? {});
const wanted = args.find((a) => !a.startsWith('--'));
const target = envs.find((e) => e === wanted); // the config's own string, not the raw argument
if (!target) fail(`Usage: node tools/cf-deploy.mjs <${envs.join('|')}> [--reset-demo] [--dry-run]`);
const env = config.env[target];

const token = process.env.CLOUDFLARE_API_TOKEN;
const account = process.env.CLOUDFLARE_ACCOUNT_ID;
if (!dryRun && (!token || !account)) {
  fail('CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID must be set. In GitHub: Settings → Secrets and variables → Actions → Repository secrets.');
}

// ---------- Cloudflare REST API ----------
async function cf(path, init = {}) {
  const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}${path}`, {
    ...init,
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', ...init.headers },
  });
  const body = await res.json().catch(() => ({}));
  return { status: res.status, ok: res.ok && body.success !== false, body, errors: body.errors ?? body };
}

async function d1Id(name) {
  const list = await cf(`/d1/database?name=${encodeURIComponent(name)}&per_page=100`);
  if (!list.ok) fail(`Cannot list D1 databases (HTTP ${list.status}). Check the token's D1 permission and the account ID.`, list.errors);
  const found = list.body.result?.find((d) => d.name === name);
  if (found) return found.uuid;
  const made = await cf('/d1/database', { method: 'POST', body: JSON.stringify({ name, primary_location_hint: 'apac' }) });
  if (!made.ok) fail(`Cannot create D1 database ${name} (HTTP ${made.status}). Creating databases needs the D1 Admin (or "D1: Edit") permission.`, made.errors);
  console.log(`+ created D1 database ${name}`);
  return made.body.result.uuid;
}

async function ensureBucket(name) {
  const got = await cf(`/r2/buckets/${encodeURIComponent(name)}`);
  if (got.ok) return;
  if (got.status !== 404) {
    fail(`Cannot read R2 bucket ${name} (HTTP ${got.status}). If R2 is not enabled yet, open R2 once in the Cloudflare dashboard and enable it; otherwise check the token's R2 permission.`, got.errors);
  }
  const made = await cf('/r2/buckets', { method: 'POST', body: JSON.stringify({ name, locationHint: 'apac' }) });
  if (!made.ok) fail(`Cannot create R2 bucket ${name} (HTTP ${made.status}).`, made.errors);
  console.log(`+ created R2 bucket ${name}`);
}

// ---------- Wrangler ----------
const generated = join(API_DIR, `wrangler.${target}.generated.json`);
function wrangler(cmd, { capture = false } = {}) {
  const r = spawnSync(process.execPath, [WRANGLER, ...cmd, '--config', generated, '--env', target], {
    cwd: API_DIR,
    stdio: capture ? ['ignore', 'pipe', 'inherit'] : 'inherit',
    encoding: 'utf8',
    env: { ...process.env, WRANGLER_SEND_METRICS: 'false', WRANGLER_HIDE_BANNER: 'true' },
  });
  if (r.status !== 0) fail(`wrangler ${cmd.slice(0, 3).join(' ')} failed (exit ${r.status ?? r.signal}). See the output above.`);
  return r.stdout;
}

// ---------- 1–2. Resources and generated config ----------
console.log(`▶ ${target}: Worker "${env.name}"${dryRun ? ' (dry run)' : ''}`);
let url;
if (!dryRun) {
  const sub = await cf('/workers/subdomain');
  if (!sub.ok || !sub.body.result?.subdomain) {
    fail('This account has no workers.dev subdomain yet. Open Workers & Pages in the Cloudflare dashboard once to choose one, then re-run.', sub.errors);
  }
  url = workersDevUrl(env.name, sub.body.result.subdomain);
}
for (const [i, db] of env.d1_databases.entries()) {
  db.database_id = dryRun ? `00000000-0000-0000-0000-00000000000${i + 1}` : await d1Id(db.database_name);
}
for (const b of env.r2_buckets) if (!dryRun) await ensureBucket(b.bucket_name);
writeFileSync(generated, JSON.stringify(config, null, 2) + '\n');
console.log(`✓ resources: ${env.d1_databases.map((d) => d.database_name).join(', ')}, ${env.r2_buckets.map((b) => b.bucket_name).join(', ')}`);

if (dryRun) {
  wrangler(['deploy', '--dry-run', '--outdir', mkdtempSync(join(tmpdir(), `ss-${target}-`))]);
  console.log(`✓ ${target} config and bundle are valid (nothing was deployed)`);
  process.exit(0);
}

// ---------- 3. Migrations, then the Worker ----------
for (const db of env.d1_databases) wrangler(['d1', 'migrations', 'apply', db.database_name, '--remote']);
const sha = process.env.GITHUB_SHA?.slice(0, 7);
wrangler(['deploy', ...(sha ? ['--message', `commit ${sha}`] : [])]);

// ---------- 4. Health, then demo data ----------
// `url` is this Worker's own workers.dev origin: the Worker name from wrangler.jsonc and the
// account's subdomain from Cloudflare's authenticated API, both checked by workersDevUrl() to be
// plain DNS labels. The NOSONAR marks below are for that value only.
// A new version can answer in one data centre before it reaches the one it is placed in,
// so wait for five healthy answers in a row, each of which also queries both databases.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let streak = 0;
for (let i = 0; i < 60 && streak < 5; i++) {
  const up = await fetch(`${url}/api/v1/health?db=1`).then((r) => r.ok, () => false); // NOSONAR: validated own origin
  streak = up ? streak + 1 : 0;
  await sleep(up ? 1000 : 3000);
}
if (streak < 5) fail(`${url}/api/v1/health did not answer steadily within 3 minutes. A brand-new workers.dev name can take a few minutes to appear; re-run the job.`);
console.log(`✓ ${url} is up`); // NOSONAR: validated own origin

let seeded = 'kept';
if (env.vars?.DEMO_MODE === '1') {
  const zone = env.d1_databases.find((d) => d.binding === 'DB_Z01');
  const out = wrangler(['d1', 'execute', zone.database_name, '--remote', '--json', '--command', 'SELECT COUNT(*) AS n FROM tasks'], { capture: true });
  const lines = out.split('\n');
  const start = lines.findIndex((l) => l.trimStart().startsWith('[')); // --json prints an array
  if (start < 0) fail('Unexpected output from wrangler d1 execute --json.', out.slice(0, 300));
  const tasks = JSON.parse(lines.slice(start).join('\n'))[0].results[0].n;
  if (tasks === 0 || resetDemo) {
    // Loading resets the demo data, so a failed attempt is safe to repeat.
    let loaded = false;
    for (let attempt = 1; attempt <= 3 && !loaded; attempt++) {
      if (attempt > 1) { console.log(`… retrying in 20 s (attempt ${attempt} of 3)`); await sleep(20_000); }
      const s = spawnSync(process.execPath, [join(ROOT, 'tools/seed.mjs'), url], { stdio: 'inherit' }); // NOSONAR: validated own origin, no shell
      loaded = s.status === 0;
    }
    if (!loaded) fail('Loading the demo data failed three times. See the output above.');
    seeded = tasks === 0 ? 'loaded (first deploy)' : 'reset';
  }
}

if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `url=${url}\n`);
const commit = sha ? ` · commit \`${sha}\`` : '';
if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, [
    `### Deployed to ${target}`,
    '',
    `- **URL:** ${url}`,
    `- **Worker:** \`${env.name}\`${commit}`,
    `- **Demo data:** ${seeded}`,
    '- **Sign in:** any demo account on the login screen, PIN 1234',
    '',
  ].join('\n'));
}
console.log(`✓ deployed ${target}: ${url} (demo data ${seeded})`); // NOSONAR: validated own origin

/** The Worker's workers.dev origin. Both parts must be DNS labels, whatever the API returned. */
function workersDevUrl(worker, subdomain) {
  const label = /^[a-z0-9-]{1,63}$/;
  if (!label.test(worker) || !label.test(subdomain)) {
    fail('The Worker name and workers.dev subdomain must be lowercase letters, digits and hyphens.');
  }
  return new URL(`https://${worker}.${subdomain}.workers.dev`).origin;
}

/** JSON with // and /* comments and trailing commas, as Wrangler allows. */
function parseJsonc(text) {
  let out = '';
  let i = 0;
  while (i < text.length) {
    const [kept, next] = jsoncToken(text, i);
    out += kept;
    i = next;
  }
  return JSON.parse(out);
}

/** The JSONC token at i: the text to keep from it, and where the next token starts. */
function jsoncToken(text, i) {
  const two = text.slice(i, i + 2);
  if (text[i] === '"') {
    const end = stringEnd(text, i);
    return [text.slice(i, end), end];
  }
  if (two === '//') {
    const nl = text.indexOf('\n', i);
    return ['\n', nl < 0 ? text.length : nl + 1];
  }
  if (two === '/*') {
    const end = text.indexOf('*/', i + 2);
    if (end < 0) throw new SyntaxError('wrangler.jsonc: unterminated /* comment');
    return [' ', end + 2];
  }
  if (text[i] === ',' && isTrailingComma(text, i)) return ['', i + 1];
  return [text[i], i + 1];
}

function stringEnd(text, start) {
  let j = start + 1;
  while (j < text.length && text[j] !== '"') j += text[j] === '\\' ? 2 : 1;
  return j + 1;
}

function isTrailingComma(text, comma) {
  let j = comma + 1;
  while (j < text.length && ' \t\r\n'.includes(text[j])) j++;
  return text[j] === '}' || text[j] === ']';
}

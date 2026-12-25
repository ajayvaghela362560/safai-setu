// Load the demo scenarios into a running Worker (local or deployed).
//   node tools/seed.mjs [baseUrl]        default http://localhost:8787
// Signs in with a demo account and calls POST /api/v1/demo/reset, which
// replays every scenario through the same transition() the app uses, so the
// history and hash chains are real. Needs DEMO_MODE=1 on the Worker.
const base = (process.argv[2] ?? 'http://localhost:8787').replace(/\/$/, '') + '/api/v1';

const login = await fetch(`${base}/auth/login`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ employeeNo: 'SI301', pin: '1234' }),
}).catch((e) => { console.error(`Cannot reach ${base}: ${e.message}. Is the Worker running (pnpm dev)?`); process.exit(1); });
if (!login.ok) {
  // One line, and short: a Cloudflare error page is a whole HTML document.
  const detail = (await login.text()).replace(/[\r\n]+/g, ' ').slice(0, 200);
  console.error(`Sign-in failed (${login.status}). Did you run pnpm db:migrate? ${detail}`);
  process.exit(1);
}
const cookie = login.headers.get('set-cookie').split(';')[0];

const r = await fetch(`${base}/demo/reset`, { method: 'POST', headers: { cookie } });
const body = await r.json().catch(() => ({}));
if (!r.ok) { console.error(`Reset failed (${r.status})`, body); process.exit(1); }
console.log('Demo data loaded:', body.tasks.map((x) => `${x.status} ${x.n}`).join(', '));

// End-to-end API check against a running Worker (pnpm dev, or a deployed URL).
//   node apps/api/test/smoke.mjs [baseUrl]
// Resets the demo data, then walks the three workflow steps and the business
// rules the case study calls out. Exits non-zero on the first failure.
import { createHash, randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';

// The address is the developer's own Worker: a local one, or the URL the deploy
// step just printed. Only an http(s) origin is accepted; any path is dropped.
const target = new URL(process.argv[2] ?? 'http://localhost:8787');
if (target.protocol !== 'http:' && target.protocol !== 'https:') {
  console.error('usage: node apps/api/test/smoke.mjs [http(s)://host[:port]]');
  process.exit(2);
}
const BASE = `${target.origin}/api/v1`;
const SEED = new URL('../seed/', import.meta.url);
let passed = 0;
const ok = (cond, msg, extra) => {
  if (!cond) { console.error(`✗ ${msg}`, extra ?? ''); process.exit(1); }
  passed++; console.log(`✓ ${msg}`);
};

async function login(no) {
  const r = await fetch(`${BASE}/auth/login`, { // NOSONAR: BASE is the validated origin above, by design
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ employeeNo: no, pin: '1234' }),
  });
  ok(r.ok, `${no} signs in`);
  const cookie = r.headers.get('set-cookie').split(';')[0];
  return async (path, opts = {}) => {
    const headers = { cookie, ...(opts.body && typeof opts.body === 'string' ? { 'content-type': 'application/json' } : {}), ...(opts.headers ?? {}) };
    const res = await fetch(`${BASE}${path}`, { ...opts, headers }); // NOSONAR: BASE is the validated origin above; paths are fixed in this file
    const text = await res.text();
    let json; try { json = JSON.parse(text); } catch { json = text; }
    return { status: res.status, json, headers: res.headers };
  };
}
const post = (api, path, body, key = randomUUID()) => api(path, { method: 'POST', body: JSON.stringify(body), headers: { 'idempotency-key': key } });
const v7 = () => { const u = randomUUID().split(''); const h = Date.now().toString(16).padStart(12, '0'); for (let i = 0, j = 0; j < 12; i++) { if (u[i] === '-') continue; u[i] = h[j++]; } u[14] = '7'; return u.join(''); };

async function upload(api, name, takenAt) {
  const orig = readFileSync(new URL(`${name}.webp`, SEED));
  const thumb = readFileSync(new URL(`${name}.t.webp`, SEED));
  const sha = createHash('sha256').update(orig).digest('hex');
  for (const [variant, body] of [['orig', orig], ['thumb', thumb]]) {
    const r = await api(`/uploads/${sha}?variant=${variant}&t=${takenAt}`, { method: 'PUT', body, headers: { 'content-type': 'image/webp' } });
    ok(r.status === 201, `upload ${name} (${variant})`, r.json);
  }
  return { sha256: sha, dhash: JSON.parse(readFileSync(new URL('manifest.json', SEED)))[name].dhash, bytes: orig.length, width: 960, height: 720, takenAt };
}

const csi = await login('CSI401');
// Where the database answered from (deployed only) and how long one query took.
const health = (await csi('/health?db=1')).json;
const where = (d) => `${d?.colo ?? 'local'} ${d?.ms} ms`;
ok(health.ok && health.db?.central && health.db?.zone, `health: databases answer (central ${where(health.db?.central)}, zone ${where(health.db?.zone)})`);
const reset = await csi('/demo/reset', { method: 'POST' });
ok(reset.status === 200, 'demo reset', reset.json);

// ---------- Field app: Mukadam 101 works the 3-hour heap ----------
const m1 = await login('MUK101');
const today = (await m1('/tasks/today')).json;
ok(today.tasks[0].status === 'Acknowledged' && today.tasks[0].dueAt < Date.now(), 'today list: overdue task first');
ok(today.tasks.at(-1).status === 'Submitted', 'today list: handed-in work last');
const heap = today.tasks.find((t) => t.gvp);
ok(heap && heap.status === 'Assigned', 'scenario 1: 3 h heap is assigned to MUK101');
const deviceId = `dev-${randomUUID()}`;
const at = Date.now();
const before = { ...(await upload(m1, 'busstop-clean', at)), lat: heap.lat + 0.00002, lng: heap.lng, accuracyM: 8 };
const after = { ...(await upload(m1, 'ghoddod-clean', at + 1)), lat: heap.lat + 0.00003, lng: heap.lng, accuracyM: 7, takenAt: at + 25 * 60_000 };
const ops = [
  { opId: v7(), kind: 'task.acknowledge', taskId: heap.id, baseVersion: heap.version, createdAt: at, payload: {} },
  { opId: v7(), kind: 'task.start', taskId: heap.id, baseVersion: heap.version + 1, createdAt: at + 1000, payload: { photo: before } },
  { opId: v7(), kind: 'task.submit', taskId: heap.id, baseVersion: heap.version + 2, createdAt: at + 25 * 60_000, payload: { photo: after } },
];
let s = await m1('/sync', { method: 'POST', body: JSON.stringify({ deviceId, cursor: today.cursor, clockOffsetMs: 0, ops }) });
ok(s.status === 200 && s.json.results.every((r) => r.status === 'applied'), 'sync: acknowledge, start, submit all applied', s.json);
ok(s.json.changes.some((t) => t.id === heap.id && t.status === 'Submitted'), 'sync: changes carry the new status');
s = await m1('/sync', { method: 'POST', body: JSON.stringify({ deviceId, cursor: null, clockOffsetMs: 0, ops }) });
ok(s.json.results.every((r) => r.status === 'duplicate'), 'sync: replaying the same ops is a no-op (idempotent)');
const stale = { opId: v7(), kind: 'task.acknowledge', taskId: today.tasks.find((t) => t.category === 'sweeping' && t.status === 'Assigned').id, baseVersion: 1, createdAt: at, payload: {} };
s = await m1('/sync', { method: 'POST', body: JSON.stringify({ deviceId, cursor: null, clockOffsetMs: 0, ops: [stale] }) });
ok(s.json.results[0].status === 'conflict', 'sync: stale baseVersion is a conflict; server wins (BR-23)');
const late = { opId: v7(), kind: 'task.acknowledge', taskId: stale.taskId, baseVersion: s.json.results[0].version, createdAt: Date.now() - 30 * 3600_000, payload: {} };
s = await m1('/sync', { method: 'POST', body: JSON.stringify({ deviceId, cursor: null, clockOffsetMs: 0, ops: [late] }) });
ok(s.json.results[0].status === 'applied' && s.json.results[0].flags.includes('late_sync'), 'sync: op made 30 h ago is flagged late_sync (BR-22)');
const notMine = { opId: v7(), kind: 'task.acknowledge', taskId: randomUUID(), baseVersion: 1, createdAt: Date.now(), payload: {} };
s = await m1('/sync', { method: 'POST', body: JSON.stringify({ deviceId, cursor: null, clockOffsetMs: 0, ops: [notMine] }) });
ok(s.json.results[0].status === 'rejected', 'sync: unknown task is rejected');

// Report a spot 20 m from the GVP heap: should be flagged as a possible duplicate.
const spotPhoto = { ...(await upload(m1, 'lane-litter', Date.now())), lat: heap.lat + 20 / 111_320, lng: heap.lng, accuracyM: 9, takenAt: Date.now() };
const spotId = v7();
s = await m1('/sync', { method: 'POST', body: JSON.stringify({ deviceId, cursor: null, clockOffsetMs: 0, ops: [
  { opId: v7(), kind: 'spot.report', taskId: spotId, baseVersion: 0, createdAt: Date.now(), payload: { category: 'heap', severity: 'M', landmark: 'અઠવા ગેટ પાસે', note: 'કચરાનો ઢગલો', photo: spotPhoto } },
] }) });
ok(s.json.results[0].status === 'applied' && s.json.results[0].flags.includes('possible_duplicate'), 'report a spot: 20 m from an open task → possible duplicate (BR-01)', s.json);

// ---------- Step 1: triage (SSI) ----------
const ssi = await login('SSI201');
const triage = (await ssi('/tasks?view=triage')).json.tasks;
const dup = triage.find((t) => t.source === 'swachhata');
ok(dup.duplicates?.[0]?.distanceM === 38, 'scenario 4: Swachhata report 38 m from #1 is suggested as duplicate');
let r = await post(ssi, `/tasks/${dup.id}/triage`, { action: 'merge', version: dup.version, mergeInto: dup.duplicates[0].otherId, reason: 'duplicate' });
ok(r.status === 200 && r.json.status === 'Merged', 'scenario 4: merged into #1 by a person', r.json);
const animal = triage.find((t) => t.category === 'dead_animal');
r = await post(ssi, `/tasks/${animal.id}/triage`, { action: 'transfer', version: animal.version, department: 'dead_animal_unit', reason: 'dead_animal_unit' });
ok(r.json.status === 'Transferred', 'scenario 9: dead animal transferred');
const plot = triage.find((t) => t.landmark.includes('ખાનગી'));
r = await post(ssi, `/tasks/${plot.id}/triage`, { action: 'file', version: plot.version, reason: 'private_plot' });
ok(r.json.status === 'Filed', 'scenario 10: private plot filed with a reason');
r = await post(ssi, `/tasks/${plot.id}/triage`, { action: 'file', version: plot.version });
ok(r.status === 409 || r.status === 422, 'file without reason / twice is refused');
const declined = triage.find((t) => t.lastDeclineReason === 'needs_jcb');
r = await post(ssi, `/tasks/${declined.id}/assign`, { version: declined.version, assigneeId: 'u-muk102', instruction: 'JCB સાથે જાઓ' });
ok(r.json.status === 'Assigned', 'scenario 8: declined task re-routed to MUK102');
const lateReport = triage.find((t) => t.lateSync);
ok(lateReport && lateReport.source === 'staff', 'scenario 5: staff report captured offline is flagged late sync');
const key = randomUUID();
const first = await post(ssi, `/tasks/${lateReport.id}/triage`, { action: 'accept', version: lateReport.version, assigneeId: 'u-muk102', aiAccepted: true }, key);
const again = await post(ssi, `/tasks/${lateReport.id}/triage`, { action: 'accept', version: lateReport.version, assigneeId: 'u-muk102', aiAccepted: true }, key);
ok(first.json.status === 'Assigned' && again.headers.get('idempotent-replay') === 'true', 'REST write with the same Idempotency-Key replays, not repeats');
r = await ssi(`/tasks/${lateReport.id}/triage`, { method: 'POST', body: JSON.stringify({ action: 'accept', version: 1 }) });
ok(r.status === 400 && r.json.code === 'idempotency_key_required', 'REST write without Idempotency-Key is refused (problem+json)');

// ---------- Step 3: verification (SI) ----------
const si = await login('SI301');
const queue = (await si('/tasks?view=verify')).json.tasks;
const far = queue.find((t) => t.flags.some((f) => f.code === 'after_far'));
const reused = queue.find((t) => t.flags.some((f) => f.code === 'photo_reused'));
const mine = queue.find((t) => t.id === heap.id);
ok(far && far.riskTier === 'high', 'scenario 6: after photo ~1.4 km away → high risk');
ok(mine && mine.riskTier === 'low', 'fresh submission with good evidence → low risk');
r = await post(si, `/tasks/${reused.id}/verify`, { decision: 'approve', version: reused.version });
ok(r.status === 409 && r.json.code === 'hash_reuse_blocked', 'scenario 7: reused photo blocks approval (BR-03)');
r = await post(si, `/tasks/${far.id}/verify`, { decision: 'return', version: far.version });
ok(r.status === 422, 'return without a reason is refused (BR-15)');
const detail = (await si(`/tasks/${far.id}`)).json;
ok(detail.drafts.returnReason.code === 'after_far' && detail.drafts.returnReason.text.includes('કિ.મી.'), 'AI drafts a Gujarati return reason from the failed check');
r = await post(si, `/tasks/${far.id}/verify`, { decision: 'return', version: far.version, reasonCode: 'after_far', reason: detail.drafts.returnReason.text, aiAgreed: false });
ok(r.json.status === 'Returned', 'scenario 6: returned with the reason');
r = await post(si, `/tasks/${mine.id}/verify`, { decision: 'approve', version: mine.version, aiAgreed: true });
ok(r.json.status === 'Verified', 'approve the good one');
r = await post(si, `/tasks/${reused.id}/verify`, { decision: 'approve', version: reused.version, overrideReason: 'Field visit done: site is clean' });
ok(r.json.status === 'Verified', 'override with a written reason is allowed and audited');
const appealTask = (await si('/tasks?view=appeals')).json.tasks[0];
r = await post(si, `/appeals/${appealTask.id}/decide`, { decision: 'uphold', version: appealTask.version, note: 'upheld by the same SI' });
ok(r.status === 403 && r.json.code === 'reviewer_is_verifier', 'the SI who returned the work cannot decide its appeal (BR-13)');
r = await post(csi, `/appeals/${appealTask.id}/decide`, { decision: 'uphold', version: appealTask.version, note: 'ફોટામાં ભીનો ડાઘ છે, કચરો નથી.' });
ok(r.json.status === 'Verified', 'Chief SI upholds the appeal');

// Field: the returned task can be appealed.
const returned = (await m1('/tasks/today')).json.tasks.find((t) => t.id === far.id);
ok(returned.status === 'Returned' && returned.returned.reasonCode === 'after_far', 'MUK101 sees the return with its reason');
s = await m1('/sync', { method: 'POST', body: JSON.stringify({ deviceId, cursor: null, clockOffsetMs: 0, ops: [{ opId: v7(), kind: 'task.appeal', taskId: far.id, baseVersion: returned.version, createdAt: Date.now(), payload: { reason: 'ફોટો સાચી જગ્યાએ લીધો છે, GPS ખોટું હતું' } }] }) });
ok(s.json.results[0].status === 'applied', 'MUK101 appeals within 3 working days');

// Mukadam cannot use desk endpoints.
r = await post(m1, `/tasks/${mine.id}/verify`, { decision: 'approve', version: 1 });
ok(r.status === 403, 'a Mukadam cannot verify (RBAC)');

// ---------- History: append-only, hash-chained ----------
const h = (await si(`/tasks/${mine.id}`)).json;
const kinds = h.events.map((e) => e.kind);
ok(h.chain.ok && ['task.start', 'task.submit', 'duplicate.linked', 'verify.approve'].every((k) => kinds.includes(k)), 'history is complete (incl. the merged duplicate) and the hash chain verifies', kinds);
r = await post(ssi, `/tasks/${mine.id}/close`, { version: h.task.version, cmsRef: 'CMS closed' });
ok(r.json.status === 'Closed', 'route R1: closed after the CMS is updated');

const dash = (await csi('/dashboard')).json;
ok(dash.week.verified >= 9 && dash.week.ai.triage.decided > 0, 'dashboard reports the week', dash.week);
console.log(`\n${passed} checks passed`);

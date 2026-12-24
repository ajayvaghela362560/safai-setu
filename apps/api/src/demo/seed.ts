/**
 * Demo reset: wipes the zone database and replays the case study's ten seed
 * scenarios (Appendix) plus a week of closed work, all timed relative to now so
 * that "3 h left" is true whenever a reviewer presses reset.
 *
 * Every step goes through the same transition() and evidence code as the live
 * handlers, so the seed cannot create a state the app itself could not reach.
 * People are invented; the zone name is real; photos are watermarked samples.
 */
import { CATEGORIES, type CategoryCode, type Severity, type Source } from '@safai/shared/categories';
import { cellR10, cellR9 } from '@safai/shared/geo-h3';
import { sha256Hex } from '@safai/shared/hash';
import { uuidv7 } from '@safai/shared/id';
import { dueAtFor } from '@safai/shared/priority';
import type { PhotoRef } from '@safai/shared/schemas';
import type { Bindings } from '../env';
import { draftInstruction, mockTriage } from '../lib/ai';
import { createTask, getTask, transition, type Actor } from '../lib/commit';
import { photoKeys, preparePhoto, riskFlags } from '../lib/evidence';
import { findDuplicates } from '../routes/sync';
import { evidenceFor } from '../routes/tasks';
import { SAMPLES, type SampleName } from './samples';

const H = 3600_000;
const MIN = 60_000;
const ZONE = '01';
const WARD = 'W-ATH01';
const U = { muk1: 'u-muk101', muk2: 'u-muk102', ssi: 'u-ssi201', si: 'u-si301', csi: 'u-csi401' } as const;
const BEAT: Record<string, string> = { [U.muk1]: 'B-ATH01-A', [U.muk2]: 'B-ATH01-B' };
const SYSTEM: Actor = { id: 'system', role: 'SYSTEM' };
const A = {
  ssi: { id: U.ssi, role: 'SSI' } as Actor,
  si: { id: U.si, role: 'SI' } as Actor,
  csi: { id: U.csi, role: 'CHIEF_SI' } as Actor,
  muk: (id: string): Actor => ({ id, role: 'MUKADAM' }),
};

type Geo = { lat: number; lng: number; accuracyM: number };
type Step =
  | { do: 'triage'; at: number; category?: CategoryCode; severity?: Severity }
  | { do: 'assign'; at: number; to: string }
  | { do: 'ack'; at: number }
  | { do: 'decline'; at: number; reason: string; note?: string }
  | { do: 'start'; at: number; photo: SampleName; geo?: Partial<Geo> }
  | { do: 'submit'; at: number; photo: SampleName; geo?: Partial<Geo>; note?: string }
  | { do: 'verify'; at: number; by?: Actor; decision: 'approve' | 'return' | 'file'; reasonCode?: string; note?: string }
  | { do: 'appeal'; at: number; note: string }
  | { do: 'close'; at: number }
  | { do: 'reopen'; at: number; reason: string };

type Spec = {
  source: Source; category: CategoryCode; severity: Severity; lat: number; lng: number; landmark: string;
  description?: string; externalRef?: string; receivedAt: number; reporter?: string; reportPhoto?: SampleName;
  /** Staff report made offline: the phone's time, earlier than receivedAt (the sync time). */
  capturedAt?: number; gvp?: boolean; steps?: Step[];
};

const ZONE_TABLES = ['photo_checks', 'appeals', 'verifications', 'photos', 'assignments', 'duplicate_candidates', 'ai_suggestions',
  'cms_sync', 'audit_log', 'task_proposals', 'sync_ops', 'task_events', 'tasks', 'gvp', 'display_counters'];

export async function resetDemo(env: Bindings) {
  const zone = env.DB_Z01;
  const central = env.DB_CENTRAL;
  const N = Date.now();
  await zone.batch([
    // The append-only triggers guard real data; the demo reset lifts them for one transaction.
    zone.prepare('DROP TRIGGER IF EXISTS al_no_update'),
    ...ZONE_TABLES.map((t) => zone.prepare(`DELETE FROM ${t}`)),
    zone.prepare(`UPDATE seq_counter SET value = 0 WHERE name = 'change'`),
    zone.prepare(`CREATE TRIGGER al_no_update BEFORE UPDATE ON audit_log BEGIN SELECT RAISE(ABORT, 'audit_log is append-only'); END`),
  ]);
  await central.batch([
    central.prepare('DELETE FROM photo_hash_index'),
    central.prepare('DELETE FROM task_directory'),
    central.prepare('DELETE FROM devices'),
  ]);
  const gvpId = uuidv7(N - 90 * 24 * H);
  await zone.prepare(`INSERT INTO gvp (id, code, ward_id, landmark, lat, lng, h3_r10, status, created_at, updated_at) VALUES (?, 'GVP-ATH-007', ?, 'અઠવા ગેટ સર્કલ', 21.1813, 72.8113, ?, 'active', ?, ?)`)
    .bind(gvpId, WARD, cellR10(21.1813, 72.8113), N - 90 * 24 * H, N).run();

  const shaCache = new Map<SampleName, string>();
  async function upload(name: SampleName, takenAt: number) {
    const s = SAMPLES[name];
    const sha = shaCache.get(name) ?? (await sha256Hex(s.orig));
    shaCache.set(name, sha);
    const k = photoKeys(ZONE, sha, takenAt);
    await env.MEDIA.put(k.orig, s.orig, { httpMetadata: { contentType: 'image/webp' } });
    await env.MEDIA.put(k.thumb, s.thumb, { httpMetadata: { contentType: 'image/webp' } });
    return sha;
  }
  async function ref(name: SampleName, takenAt: number, g: Geo): Promise<PhotoRef> {
    const s = SAMPLES[name];
    return {
      sha256: await upload(name, takenAt), dhash: s.dhash, bytes: s.orig.byteLength, width: s.width, height: s.height,
      takenAt, lat: g.lat, lng: g.lng, accuracyM: g.accuracyM, sharpness: name.includes('blurry') ? 22 : 140, brightness: 120,
    };
  }
  const jitter = (base: { lat: number; lng: number }, g?: Partial<Geo>, i = 0): Geo => ({
    lat: g?.lat ?? base.lat + ((i % 3) - 1) * 0.00003,
    lng: g?.lng ?? base.lng + ((i % 2) ? 0.00004 : -0.00002),
    accuracyM: g?.accuracyM ?? 6 + (i % 5) * 2,
  });

  async function story(spec: Spec): Promise<string> {
    const id = uuidv7(spec.receivedAt);
    const receivedAt = spec.capturedAt ?? spec.receivedAt;
    const reporter = spec.reporter ? A.muk(spec.reporter) : SYSTEM;
    const geo = jitter(spec, undefined, 0);
    const extra: D1PreparedStatement[] = [];
    if (spec.reportPhoto) {
      const p = await preparePhoto(zone, central, env.MEDIA, {
        zoneId: ZONE, taskId: id, kind: 'report', ref: await ref(spec.reportPhoto, receivedAt, geo), userId: reporter.id,
        now: spec.receivedAt, task: spec, lateSync: !!spec.capturedAt, attached: true, checkUpload: false,
      });
      extra.push(...p.stmts);
      if (p.centralStmts.length) await central.batch(p.centralStmts);
    }
    const hint = mockTriage(`${spec.landmark} ${spec.description ?? ''}`, spec.category);
    extra.push(zone.prepare(`INSERT INTO ai_suggestions (id, task_id, step, model, result_json, confidence, created_at) VALUES (?, ?, 'triage', 'rules-v1', ?, ?, ?)`)
      .bind(uuidv7(spec.receivedAt), id, JSON.stringify(hint), hint.confidence, spec.receivedAt));
    const kind = spec.source === 'staff' ? 'spot.report' : spec.source === 'swachhata' ? 'source.swachhata' : 'source.cms';
    const { displayNo } = await createTask(zone, {
      id, zone_id: ZONE, ward_id: WARD, beat_id: null, category_id: spec.category, source: spec.source,
      priority: CATEGORIES[spec.category].p1 ? 'P1' : 'P2', severity: spec.severity, lat: spec.lat, lng: spec.lng, accuracy_m: geo.accuracyM,
      h3_r10: cellR10(spec.lat, spec.lng), h3_r9: cellR9(spec.lat, spec.lng), landmark: spec.landmark, description: spec.description ?? null,
      instruction: null, reporter_id: spec.reporter ?? null, mukadam_id: null, ssi_id: null, gvp_id: spec.gvp ? gvpId : null,
      external_ref: spec.externalRef ?? null, received_at: receivedAt, due_at: dueAtFor(spec.category, spec.source, receivedAt),
      late_sync: spec.capturedAt ? 1 : 0, created_at: receivedAt,
    }, {
      kind, actor: reporter, at: spec.receivedAt, deviceCreatedAt: spec.capturedAt ?? null, lateSync: !!spec.capturedAt,
      geo: spec.source === 'staff' ? geo : null, payload: { category: spec.category, severity: spec.severity, externalRef: spec.externalRef ?? null },
    }, extra);
    await central.prepare('INSERT INTO task_directory (task_id, zone_id, ward_id, display_no, created_at) VALUES (?, ?, ?, ?, ?)')
      .bind(id, ZONE, WARD, displayNo, receivedAt).run();
    for (const d of await findDuplicates(zone, id, spec.lat, spec.lng, receivedAt)) {
      const [a, b] = [id, d.id].sort();
      await zone.prepare(`INSERT OR IGNORE INTO duplicate_candidates (id, task_a, task_b, distance_m, hours_apart, status) VALUES (?, ?, ?, ?, ?, 'suggested')`)
        .bind(uuidv7(N), a, b, d.distance, d.hours).run();
    }
    let i = 1;
    for (const s of spec.steps ?? []) await step(id, spec, s, i++);
    return id;
  }

  async function step(id: string, spec: Spec, s: Step, i: number) {
    const t = (await getTask(zone, id))!;
    const muk = t.mukadam_id ? A.muk(t.mukadam_id) : null;
    switch (s.do) {
      case 'triage':
        await zone.prepare(`UPDATE ai_suggestions SET outcome = 'accepted', decided_by = ?, decided_at = ? WHERE task_id = ? AND step = 'triage'`).bind(U.ssi, s.at, id).run();
        await transition(zone, id, 'triage.accept', { kind: 'triage.accept', actor: A.ssi, at: s.at, payload: { category: s.category ?? spec.category, aiAccepted: true } }, {
          patch: { category_id: s.category ?? spec.category, severity: s.severity ?? spec.severity },
        });
        return;
      case 'assign': {
        const instruction = draftInstruction({ category: t.category_id, severity: t.severity, landmark: t.landmark, dueAt: t.due_at });
        await transition(zone, id, 'assign', { kind: 'assign', actor: A.ssi, at: s.at, note: instruction, payload: { assigneeId: s.to } }, {
          patch: { mukadam_id: s.to, beat_id: BEAT[s.to], ssi_id: U.ssi, instruction },
          extra: () => [
            zone.prepare('UPDATE assignments SET superseded_at = ? WHERE task_id = ? AND superseded_at IS NULL').bind(s.at, id),
            zone.prepare('INSERT INTO assignments (id, task_id, beat_id, mukadam_id, assigned_by, assigned_at) VALUES (?, ?, ?, ?, ?, ?)').bind(uuidv7(s.at), id, BEAT[s.to], s.to, U.ssi, s.at),
          ],
        });
        return;
      }
      case 'ack':
        await transition(zone, id, 'task.acknowledge', { kind: 'task.acknowledge', actor: muk!, at: s.at, deviceCreatedAt: s.at - 4000 }, {
          extra: () => [zone.prepare(`UPDATE assignments SET response = 'acknowledged', responded_at = ? WHERE task_id = ? AND superseded_at IS NULL`).bind(s.at, id)],
        });
        return;
      case 'decline':
        await transition(zone, id, 'task.decline', { kind: 'task.decline', actor: muk!, at: s.at, reasonCode: s.reason, note: s.note ?? null, deviceCreatedAt: s.at - 3000, payload: { rerouteTo: 'vehicle_dept' } }, {
          patch: { mukadam_id: null, decline_count: t.decline_count + 1, last_decline_reason: s.reason },
          extra: () => [zone.prepare(`UPDATE assignments SET response = 'declined', responded_at = ?, decline_reason_code = ? WHERE task_id = ? AND superseded_at IS NULL`).bind(s.at, s.reason, id)],
        });
        return;
      case 'start': {
        const g = jitter(spec, s.geo, i);
        const p = await preparePhoto(zone, central, env.MEDIA, {
          zoneId: ZONE, taskId: id, kind: 'before', ref: await ref(s.photo, s.at - 20_000, g), userId: muk!.id, now: s.at, task: t,
          lateSync: false, attached: true, checkUpload: false,
        });
        await transition(zone, id, 'task.start', { kind: 'task.start', actor: muk!, at: s.at, geo: g, deviceCreatedAt: s.at - 20_000 }, { extra: () => p.stmts });
        if (p.centralStmts.length) await central.batch(p.centralStmts);
        return;
      }
      case 'submit': {
        const g = jitter(spec, s.geo, i);
        const p = await preparePhoto(zone, central, env.MEDIA, {
          zoneId: ZONE, taskId: id, kind: 'after', ref: await ref(s.photo, s.at - 15_000, g), userId: muk!.id, now: s.at, task: t,
          lateSync: false, attached: true, checkUpload: false,
        });
        const ck = p.checks!;
        const risk = riskFlags({ reusedFrom: ck.reusedFrom, distanceToBeforeM: ck.distanceToBeforeM, timeGapMin: ck.timeGapMin, nearDupBits: ck.nearDupBits, accuracyM: g.accuracyM, lateSync: false, mock: false });
        await transition(zone, id, 'task.submit', { kind: 'task.submit', actor: muk!, at: s.at, geo: g, note: s.note ?? null, deviceCreatedAt: s.at - 15_000 }, {
          patch: { submitted_at: s.at, risk_tier: risk.tier }, extra: () => p.stmts,
        });
        if (p.centralStmts.length) await central.batch(p.centralStmts);
        return;
      }
      case 'verify': {
        const by = s.by ?? A.si;
        const ev = await evidenceFor(central, zone, t);
        const attempt = ((await zone.prepare('SELECT MAX(attempt_no) AS n FROM verifications WHERE task_id = ?').bind(id).first<{ n: number | null }>())?.n ?? 0) + 1;
        const action = s.decision === 'approve' ? 'verify.approve' : s.decision === 'return' ? 'verify.return' : 'verify.file';
        await zone.prepare(`UPDATE ai_suggestions SET outcome = ?, decided_by = ?, decided_at = ? WHERE task_id = ? AND step = 'after_photo' AND outcome IS NULL`)
          .bind(s.decision === 'approve' ? 'accepted' : 'rejected', by.id, s.at, id).run();
        await transition(zone, id, action, { kind: action, actor: by, at: s.at, reasonCode: s.reasonCode ?? null, note: s.note ?? null, payload: { riskTier: ev.risk.tier, flags: ev.risk.flags.map((f) => f.code) } }, {
          patch: s.decision === 'approve' ? { verified_at: s.at } : s.decision === 'return' ? { return_count: t.return_count + 1 } : { closed_at: s.at },
          extra: () => [
            zone.prepare(`INSERT INTO verifications (id, task_id, attempt_no, verifier_id, verifier_role, risk_tier, risk_reasons_json, decision, reason_code, note, ai_agreed, decided_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
              .bind(uuidv7(s.at), id, attempt, by.id, by.role, ev.risk.tier, JSON.stringify(ev.risk.flags), s.decision, s.reasonCode ?? null, s.note ?? null, 1, s.at),
            ...(s.decision === 'approve' ? [zone.prepare(`INSERT INTO cms_sync (id, task_id, route, status, payload_json, created_at, updated_at) VALUES (?, ?, 'R1', 'ready', ?, ?, ?)`)
              .bind(uuidv7(s.at), id, JSON.stringify({ displayNo: t.display_no, externalRef: t.external_ref }), s.at, s.at)] : []),
          ],
        });
        return;
      }
      case 'appeal': {
        const v = await zone.prepare(`SELECT id FROM verifications WHERE task_id = ? AND decision = 'return' ORDER BY attempt_no DESC LIMIT 1`).bind(id).first<{ id: string }>();
        await transition(zone, id, 'task.appeal', { kind: 'task.appeal', actor: muk!, at: s.at, note: s.note, deviceCreatedAt: s.at - 5000 }, {
          extra: () => [zone.prepare(`INSERT INTO appeals (id, task_id, verification_id, raised_by, reason_code, note, raised_at) VALUES (?, ?, ?, ?, 'disagree', ?, ?)`).bind(uuidv7(s.at), id, v!.id, muk!.id, s.note, s.at)],
        });
        return;
      }
      case 'close':
        await transition(zone, id, 'cms.close', { kind: 'cms.close', actor: A.ssi, at: s.at, note: t.external_ref }, {
          patch: { closed_at: s.at },
          extra: () => [zone.prepare(`UPDATE cms_sync SET status = 'acknowledged', updated_at = ? WHERE task_id = ?`).bind(s.at, id)],
        });
        return;
      case 'reopen':
        await transition(zone, id, 'reopen', { kind: 'reopen', actor: A.si, at: s.at, note: s.reason, reasonCode: `L${Math.min(2, t.reopen_count + 1)}` }, {
          patch: { reopen_count: t.reopen_count + 1, due_at: dueAtFor(t.category_id as CategoryCode, t.source as Source, s.at), closed_at: null, mukadam_id: null },
        });
        return;
    }
  }

  // Full cleanup path used by the history tasks.
  const done = (at: number, who: string, before: SampleName, after: SampleName, mins: number, extra: Step[] = []): Step[] => [
    { do: 'triage', at: at + 20 * MIN },
    { do: 'assign', at: at + 25 * MIN, to: who },
    { do: 'ack', at: at + 50 * MIN },
    { do: 'start', at: at + 3 * H, photo: before },
    { do: 'submit', at: at + 3 * H + mins * MIN, photo: after },
    ...extra,
  ];
  const D = 24 * H;

  // --- A week of closed work (dashboard trend and W7 history) -----------------
  const history: [number, CategoryCode, string, number, number, number][] = [
    // daysAgo, category, mukadam, lat, lng, extra hours before submit (late ones exceed the SLA)
    [6.6, 'heap', U.muk1, 21.1762, 72.8051, 0],
    [5.8, 'sweeping', U.muk2, 21.1701, 72.7990, 0],
    [5.1, 'bin_overflow', U.muk1, 21.1779, 72.8022, 0],
    [4.3, 'heap', U.muk2, 21.1688, 72.7962, 26],
    [3.4, 'debris', U.muk1, 21.1801, 72.8089, 0],
    [2.6, 'heap', U.muk1, 21.1745, 72.8121, 0],
    [1.9, 'sweeping', U.muk2, 21.1716, 72.8001, 50],
    [1.2, 'heap', U.muk2, 21.1693, 72.7979, 0],
  ];
  const LM = ['રામ ચોક પાસે', 'પાર્લે પોઇન્ટ ગાર્ડન', 'ઉમરા પોલીસ ચોકી સામે', 'સરગમ શોપિંગ સેન્ટર પાછળ', 'નહેર રોડ પુલ પાસે', 'અઠવા લાઇન્સ', 'પીપલોદ જકાતનાકા', 'સિટીલાઇટ રોડ વળાંક'];
  for (const [k, [days, cat, who, lat, lng, late]] of history.entries()) {
    const at = N - days * D;
    const n = k + 1;
    const steps = done(at, who, `hist-${n}-before` as SampleName, `hist-${n}-after` as SampleName, 25 + k * 6);
    if (late) {
      steps[3] = { do: 'start', at: at + late * H, photo: `hist-${n}-before` as SampleName };
      steps[4] = { do: 'submit', at: at + late * H + 40 * MIN, photo: `hist-${n}-after` as SampleName };
    }
    const vAt = (steps[4] as { at: number }).at + (2 + k) * H;
    steps.push({ do: 'verify', at: vAt, decision: 'approve' }, { do: 'close', at: vAt + 3 * H });
    if (k === 2) steps.splice(5, 0, { do: 'verify', at: vAt - H, decision: 'return', reasonCode: 'photo_unclear', note: 'ફોટો ઝાંખો છે.' }, { do: 'start', at: vAt - 50 * MIN, photo: `hist-${n}-before` as SampleName, geo: { accuracyM: 7 } }, { do: 'submit', at: vAt - 30 * MIN, photo: 'lane-clean' });
    await story({ source: k % 3 === 1 ? 'swachhata' : 'cms', category: cat, severity: 'M', lat, lng, landmark: LM[k]!, receivedAt: at, externalRef: `CMS-${2612000 + 310 + k}`, steps });
  }

  // #0: closed six days ago; its after photo is the one scenario 7 reuses.
  await story({
    source: 'cms', category: 'bin_overflow', severity: 'M', lat: 21.1695, lng: 72.7985, landmark: 'પાર્લે પોઇન્ટ શાક માર્કેટ', receivedAt: N - 6.2 * D, externalRef: 'CMS-2612000298',
    steps: [...done(N - 6.2 * D, U.muk2, 'market-bin', 'market-bin-clean', 40), { do: 'verify', at: N - 5.9 * D, decision: 'approve' }, { do: 'close', at: N - 5.8 * D }],
  });

  // --- The ten case-study scenarios -----------------------------------------
  // 1. CMS heap, 3 h left (GVP-linked).
  const s1 = { source: 'cms', category: 'heap', severity: 'M', lat: 21.1813, lng: 72.8113, landmark: 'અઠવા ગેટ સર્કલ, બસ સ્ટેન્ડ પાસે', description: 'રસ્તાની બાજુમાં કચરાનો ઢગલો, દુર્ગંધ આવે છે', externalRef: 'CMS-2612000417', receivedAt: N - 21 * H, reportPhoto: 'athwa-heap', gvp: true } as const;
  await story({ ...s1, steps: [{ do: 'triage', at: N - 20.6 * H }, { do: 'assign', at: N - 20.5 * H, to: U.muk1 }] });
  // 2. CMS heap, overdue by 5 h (escalated to the Chief SI).
  await story({ source: 'cms', category: 'heap', severity: 'L', lat: 21.1752, lng: 72.8020, landmark: 'ઘોડ દોડ રોડ, રામ ચોક પાસે', description: 'મોટો ઢગલો, ટ્રેક્ટર જોઈએ એવું લાગે છે', externalRef: 'CMS-2612000388', receivedAt: N - 29 * H, reportPhoto: 'ghoddod-heap', steps: [{ do: 'triage', at: N - 28.5 * H }, { do: 'assign', at: N - 28.4 * H, to: U.muk1 }, { do: 'ack', at: N - 26 * H }] });
  // 3. Sweeping not done, 40 h left.
  await story({ source: 'cms', category: 'sweeping', severity: 'S', lat: 21.1700, lng: 72.8050, landmark: 'ઉમરા ગામ, શેરી નં. ૪', description: 'બે દિવસથી ઝાડુ નથી વળ્યું', externalRef: 'CMS-2612000431', receivedAt: N - 8 * H, reportPhoto: 'lane-litter', steps: [{ do: 'triage', at: N - 7.5 * H }, { do: 'assign', at: N - 7.4 * H, to: U.muk1 }] });
  // 4. Swachhata heap 38 m from #1: a probable duplicate, never merged automatically.
  await story({ source: 'swachhata', category: 'heap', severity: 'M', lat: s1.lat + 38 / 111_320, lng: s1.lng, landmark: 'અઠવા ગેટ, ફૂટપાથ પર', description: 'Garbage dumped on footpath near Athwa Gate', externalRef: 'SWM-SRT-77120', receivedAt: N - 2 * H, reportPhoto: 'athwa-heap-2' });
  // 5. Staff report captured offline 26 h before it synced (late sync).
  await story({ source: 'staff', category: 'bin_overflow', severity: 'M', lat: 21.1690, lng: 72.7952, landmark: 'પાર્લે પોઇન્ટ, શાક માર્કેટ ડબ્બો', description: 'ડબ્બો ભરાઈને કચરો બહાર ફેલાયો છે', reporter: U.muk2, receivedAt: N - 1 * H, capturedAt: N - 27 * H, reportPhoto: 'market-bin-2' });
  // 6. After photo 1.4 km from the before pin: distance flag, should be returned.
  await story({ source: 'cms', category: 'heap', severity: 'M', lat: 21.1730, lng: 72.8070, landmark: 'સિટીલાઇટ બસ સ્ટોપ પાછળ', externalRef: 'CMS-2612000402', receivedAt: N - 10 * H, steps: [{ do: 'triage', at: N - 9.8 * H }, { do: 'assign', at: N - 9.7 * H, to: U.muk1 }, { do: 'ack', at: N - 8 * H }, { do: 'start', at: N - 3 * H, photo: 'busstop-heap' }, { do: 'submit', at: N - 2.2 * H, photo: 'far-clean', geo: { lat: 21.1730 + 1400 / 111_320, lng: 72.8070 } }] });
  // 7. After photo identical to #0's: hash reuse blocks approval unless overridden with a reason.
  await story({ source: 'cms', category: 'heap', severity: 'S', lat: 21.1765, lng: 72.8065, landmark: 'અઠવા લાઇન્સ, ગલી નં. ૨', externalRef: 'CMS-2612000409', receivedAt: N - 9 * H, steps: [{ do: 'triage', at: N - 8.8 * H }, { do: 'assign', at: N - 8.7 * H, to: U.muk2 }, { do: 'ack', at: N - 8 * H }, { do: 'start', at: N - 2.5 * H, photo: 'lane-heap' }, { do: 'submit', at: N - 1.8 * H, photo: 'market-bin-clean' }] });
  // 8. Mukadam declined: needs a JCB. Back in triage to re-route.
  await story({ source: 'cms', category: 'debris', severity: 'L', lat: 21.1785, lng: 72.8030, landmark: 'નહેર રોડ, પુલ નીચે', description: 'બાંધકામનો મોટો કાટમાળ, JCB વગર નહીં ઉપડે', externalRef: 'CMS-2612000421', receivedAt: N - 6 * H, reportPhoto: 'canal-debris', steps: [{ do: 'triage', at: N - 5.8 * H }, { do: 'assign', at: N - 5.7 * H, to: U.muk1 }, { do: 'decline', at: N - 4 * H, reason: 'needs_jcb', note: 'આશરે ૩ ટન કાટમાળ છે' }] });
  // 9. Dead large animal: transfer to the disposal unit.
  await story({ source: 'cms', category: 'dead_animal', severity: 'L', lat: 21.1790, lng: 72.8045, landmark: 'નહેર રોડ, પેટ્રોલ પંપ સામે', description: 'મૃત ગાય રસ્તા પર, તાત્કાલિક ઉપાડવી', externalRef: 'CMS-2612000440', receivedAt: N - 1.5 * H, reportPhoto: 'canal-animal' });
  // 10. Debris on a private plot: file with a reason (notice to the owner).
  await story({ source: 'staff', category: 'debris', severity: 'M', lat: 21.1740, lng: 72.7970, landmark: 'પીપલોદ, ખાનગી પ્લોટ (ફેન્સિંગ અંદર)', description: 'પ્લોટની અંદર બાંધકામ કાટમાળ', reporter: U.muk2, receivedAt: N - 5 * H, reportPhoto: 'plot-debris' });

  // --- Extra states the screens need ------------------------------------------
  // Clean submission: every check passes, the approve path.
  await story({ source: 'cms', category: 'heap', severity: 'M', lat: 21.1748, lng: 72.8012, landmark: 'ઘોડ દોડ રોડ, ડી-માર્ટ ગલી', externalRef: 'CMS-2612000411', receivedAt: N - 7 * H, steps: [{ do: 'triage', at: N - 6.9 * H }, { do: 'assign', at: N - 6.8 * H, to: U.muk2 }, { do: 'ack', at: N - 6 * H }, { do: 'start', at: N - 1.6 * H, photo: 'canal-heap' }, { do: 'submit', at: N - 1 * H, photo: 'canal-clean' }] });
  // Reopened (L1): came back two days after closing; on Mukadam 101's list.
  await story({ source: 'cms', category: 'bin_overflow', severity: 'M', lat: 21.1808, lng: 72.8098, landmark: 'અઠવા ગેટ, સ્કૂલ પાસેનો ડબ્બો', externalRef: 'CMS-2612000355', receivedAt: N - 3.2 * D, steps: [...done(N - 3.2 * D, U.muk1, 'athwa-heap-3', 'athwa-clean', 30), { do: 'verify', at: N - 2.9 * D, decision: 'approve' }, { do: 'close', at: N - 2.8 * D }, { do: 'reopen', at: N - 6 * H, reason: 'નાગરિકે ફરી ફરિયાદ કરી: ડબ્બો ફરી ભરાયો' }, { do: 'triage', at: N - 5.8 * H }, { do: 'assign', at: N - 5.6 * H, to: U.muk1 }] });
  // Returned for a blurry after photo: Mukadam 101 can redo or appeal (F7).
  await story({ source: 'swachhata', category: 'sweeping', severity: 'S', lat: 21.1720, lng: 72.8090, landmark: 'સિટીલાઇટ, શ્રીજી સોસાયટી ગેટ', externalRef: 'SWM-SRT-77084', receivedAt: N - 11 * H, steps: [{ do: 'triage', at: N - 10.8 * H }, { do: 'assign', at: N - 10.7 * H, to: U.muk1 }, { do: 'ack', at: N - 10 * H }, { do: 'start', at: N - 5 * H, photo: 'busstop-litter' }, { do: 'submit', at: N - 4.3 * H, photo: 'busstop-blurry' }, { do: 'verify', at: N - 2 * H, decision: 'return', reasonCode: 'photo_unclear', note: 'પછીનો ફોટો ઝાંખો છે. પ્રકાશમાં સ્થિર હાથે ફરી ફોટો લો.' }] });
  // Appeal waiting for the Chief SI (the SI who returned it cannot decide it).
  await story({ source: 'cms', category: 'heap', severity: 'M', lat: 21.1702, lng: 72.7968, landmark: 'પાર્લે પોઇન્ટ, મંદિર પાસે', externalRef: 'CMS-2612000395', receivedAt: N - 20 * H, steps: [{ do: 'triage', at: N - 19.5 * H }, { do: 'assign', at: N - 19.4 * H, to: U.muk2 }, { do: 'ack', at: N - 18 * H }, { do: 'start', at: N - 9 * H, photo: 'market-heap' }, { do: 'submit', at: N - 8.4 * H, photo: 'market-clean' }, { do: 'verify', at: N - 5 * H, decision: 'return', reasonCode: 'still_dirty', note: 'ફોટામાં ડાબી બાજુ કચરો દેખાય છે.' }, { do: 'appeal', at: N - 3 * H, note: 'સફાઈ પૂરી કરી હતી. ડાબી બાજુ ભીનો ડાઘ છે, કચરો નથી. સાંજે ફરી જોઈ શકો છો.' }] });

  const counts = await zone.prepare('SELECT status, COUNT(*) AS n FROM tasks GROUP BY status').all<{ status: string; n: number }>();
  return { ok: true, at: N, tasks: counts.results };
}

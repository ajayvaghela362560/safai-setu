import { Hono } from 'hono';
import { FIELD_VISIBLE, OPEN, type Status } from '@safai/shared/domain/task-machine';
import { sortByPriority } from '@safai/shared/priority';
import { addWorkingDays, RULES } from '@safai/shared/rules';
import type { AppEnv, SessionUser } from '../env';
import { draftInstruction, draftReturnReason } from '../lib/ai';
import { getTask, verifyChain, type TaskRec } from '../lib/commit';
import { inList, photosByTask, toTaskDto, type TaskDto } from '../lib/dto';
import { riskFlags, type PhotoRow } from '../lib/evidence';
import { Problem } from '../lib/problem';
import { requireRole } from '../middleware';

export const DESK_ROLES = ['SSI', 'SI', 'CHIEF_SI'] as const;
const READ_ROLES = [...DESK_ROLES, 'DYHO', 'HQ'] as const;

export function canSee(u: SessionUser, t: TaskRec) {
  if (u.roles.some((r) => (READ_ROLES as readonly string[]).includes(r))) return u.wardIds.includes(t.ward_id);
  return t.mukadam_id === u.id || t.reporter_id === u.id;
}

const prio = (t: TaskDto) => ({ ...t, reopenLevel: t.reopenLevel, status: t.status as Status });

export const tasks = new Hono<AppEnv>()
  /** F2 Today's work: my open tasks in priority order, with the facts needed offline. */
  .get('/today', requireRole('MUKADAM'), async (c) => {
    const u = c.get('user')!;
    const zone = c.get('zone');
    const { results } = await zone.prepare(
      `SELECT * FROM tasks WHERE mukadam_id = ? AND status IN (${inList(FIELD_VISIBLE)}) ORDER BY due_at`,
    ).bind(u.id, ...FIELD_VISIBLE).all<TaskRec>();
    const photos = await photosByTask(zone, results.map((t) => t.id));
    const returns = await latestReturns(zone, results.filter((t) => t.status === 'Returned' || t.status === 'Appeal').map((t) => t.id));
    const now = Date.now();
    const list = sortByPriority(results.map((t) => prio(toTaskDto(t, photos))), now).map((t) => ({
      ...t,
      returned: returns[t.id] ?? null,
    }));
    const seq = await zone.prepare(`SELECT value FROM seq_counter WHERE name = 'change'`).first<{ value: number }>();
    return c.json({ tasks: list, cursor: `z${u.zoneId}:${seq?.value ?? 0}`, serverTime: now });
  })
  /** Desk queues: W1 triage, W3 verification, appeals, and every open task for the overview. */
  .get('/', requireRole(...READ_ROLES), async (c) => {
    const u = c.get('user')!;
    const zone = c.get('zone');
    const view = c.req.query('view') ?? 'open';
    const statuses: Record<string, readonly Status[]> = {
      triage: ['New', 'Reopened', 'Triaged'],
      verify: ['Submitted', 'UnderVerification'],
      appeals: ['Appeal'],
      open: OPEN,
      closed: ['Verified', 'Closed', 'Filed', 'Merged', 'Transferred'],
    };
    const st = statuses[view];
    if (!st) throw new Problem(400, 'bad_view');
    const wards = u.wardIds.length ? u.wardIds : ['-'];
    const limit = view === 'closed' ? 60 : 500;
    const { results } = await zone.prepare(
      `SELECT * FROM tasks WHERE ward_id IN (${inList(wards)}) AND status IN (${inList(st)})
        ORDER BY ${view === 'closed' ? 'updated_at DESC' : 'due_at'} LIMIT ${limit}`,
    ).bind(...wards, ...st).all<TaskRec>();
    const ids = results.map((t) => t.id);
    const photos = await photosByTask(zone, ids);
    const extra = view === 'triage' ? await triageExtras(zone, ids) : view === 'verify' ? await verifyExtras(c.env.DB_CENTRAL, zone, results) : {};
    const now = Date.now();
    const dtos = results.map((t) => ({ ...prio(toTaskDto(t, photos)), ...(extra[t.id] ?? {}) }));
    const ordered = view === 'verify'
      ? dtos.sort((a, b) => tierRank(b.riskTier) - tierRank(a.riskTier) || (a.submittedAt ?? 0) - (b.submittedAt ?? 0))
      : view === 'closed' ? dtos : sortByPriority(dtos, now);
    return c.json({ tasks: ordered, serverTime: now });
  })
  .get('/:id', async (c) => {
    const u = c.get('user');
    if (!u) throw new Problem(401, 'unauthenticated');
    const zone = c.env.DB_Z01;
    const t = await getTask(zone, c.req.param('id'));
    if (!t || !canSee(u, t)) throw new Problem(404, 'task_not_found');
    return c.json(await taskDetail(c.env.DB_CENTRAL, zone, t, u));
  })
  .get('/:id/history', async (c) => {
    const u = c.get('user');
    if (!u) throw new Problem(401, 'unauthenticated');
    const t = await getTask(c.env.DB_Z01, c.req.param('id'));
    if (!t || !canSee(u, t)) throw new Problem(404, 'task_not_found');
    return c.json({ chain: await verifyChain(c.env.DB_Z01, t.id) });
  });

const tierRank = (t: string | null) => (t === 'high' ? 2 : t === 'medium' ? 1 : 0);

async function latestReturns(zone: D1Database, ids: string[]) {
  const out: Record<string, { reasonCode: string | null; note: string | null; decidedAt: number; appealBy: number; appealed: boolean }> = {};
  if (!ids.length) return out;
  const { results } = await zone.prepare(
    `SELECT v.task_id, v.reason_code, v.note, v.decided_at, (SELECT COUNT(*) FROM appeals a WHERE a.verification_id = v.id) AS appealed
       FROM verifications v WHERE v.decision = 'return' AND v.task_id IN (${inList(ids)}) ORDER BY v.attempt_no`,
  ).bind(...ids).all<{ task_id: string; reason_code: string | null; note: string | null; decided_at: number; appealed: number }>();
  for (const r of results) {
    out[r.task_id] = { reasonCode: r.reason_code, note: r.note, decidedAt: r.decided_at, appealBy: addWorkingDays(r.decided_at, RULES.APPEAL_WORKING_DAYS), appealed: r.appealed > 0 };
  }
  return out;
}

async function triageExtras(zone: D1Database, ids: string[]) {
  const out: Record<string, { ai?: unknown; duplicates?: { otherId: string; otherNo: string; otherStatus: string; distanceM: number; hoursApart: number; candidateId: string }[] }> = {};
  for (let i = 0; i < ids.length; i += 45) {
    const chunk = ids.slice(i, i + 45);
    const [ai, dup] = await zone.batch([
      zone.prepare(`SELECT task_id, model, result_json, confidence FROM ai_suggestions WHERE step = 'triage' AND task_id IN (${inList(chunk)}) ORDER BY created_at`).bind(...chunk),
      zone.prepare(`SELECT d.id, d.task_a, d.task_b, d.distance_m, d.hours_apart, a.display_no AS a_no, a.status AS a_status, b.display_no AS b_no, b.status AS b_status
                      FROM duplicate_candidates d JOIN tasks a ON a.id = d.task_a JOIN tasks b ON b.id = d.task_b
                     WHERE d.status = 'suggested' AND (d.task_a IN (${inList(chunk)}) OR d.task_b IN (${inList(chunk)}))`).bind(...chunk, ...chunk),
    ]);
    for (const r of ai!.results as { task_id: string; model: string; result_json: string; confidence: number }[]) {
      (out[r.task_id] ??= {}).ai = { model: r.model, ...JSON.parse(r.result_json) };
    }
    type Dup = { id: string; task_a: string; task_b: string; distance_m: number; hours_apart: number; a_no: string; a_status: string; b_no: string; b_status: string };
    for (const r of dup!.results as Dup[]) {
      const sides = [[r.task_a, r.task_b, r.b_no, r.b_status], [r.task_b, r.task_a, r.a_no, r.a_status]] as const;
      for (const [self, other, otherNo, otherStatus] of sides) {
        if (chunk.includes(self)) ((out[self] ??= {}).duplicates ??= []).push({ otherId: other, otherNo, otherStatus, distanceM: r.distance_m, hoursApart: r.hours_apart, candidateId: r.id });
      }
    }
  }
  return out;
}

async function verifyExtras(central: D1Database, zone: D1Database, ts: TaskRec[]) {
  const out: Record<string, { flags: ReturnType<typeof riskFlags>['flags'] }> = {};
  for (const t of ts) out[t.id] = { flags: (await evidenceFor(central, zone, t)).risk.flags };
  return out;
}

/** Before/after photos, their checks and the resulting flags, for W3 and the field app's return screen. */
export async function evidenceFor(central: D1Database, zone: D1Database, t: TaskRec) {
  const { results: photos } = await zone.prepare('SELECT * FROM photos WHERE task_id = ? ORDER BY received_at').bind(t.id).all<PhotoRow>();
  const attached = photos.filter((p) => p.evidence_state === 'attached');
  const after = attached.filter((p) => p.kind === 'after').at(-1) ?? null;
  const before = attached.filter((p) => p.kind === 'before').at(-1) ?? null;
  const check = after
    ? await zone.prepare('SELECT * FROM photo_checks WHERE photo_id = ?').bind(after.id).first<{
        reused_from_task: string | null; near_dup_bits: number | null; distance_to_before_m: number | null; time_gap_min: number | null;
        ai_model: string | null; ai_result_json: string | null; ai_cleared_p: number | null;
      }>()
    : null;
  let reusedDisplayNo: string | null = null;
  if (check?.reused_from_task) {
    reusedDisplayNo = (await central.prepare('SELECT display_no FROM task_directory WHERE task_id = ?').bind(check.reused_from_task).first<{ display_no: string }>())?.display_no ?? null;
  }
  const risk = riskFlags({
    reusedFrom: check?.reused_from_task ?? null, reusedDisplayNo, distanceToBeforeM: check?.distance_to_before_m ?? null,
    timeGapMin: check?.time_gap_min ?? null, nearDupBits: check?.near_dup_bits ?? null, accuracyM: after?.accuracy_m ?? null,
    lateSync: t.late_sync === 1 || after?.late_sync === 1, mock: !!(after?.mock_location || before?.mock_location),
    noBefore: !!after && !before,
  });
  return { photos, after, before, check, risk };
}

async function taskDetail(central: D1Database, zone: D1Database, t: TaskRec, u: SessionUser) {
  const [ev, ai, dup, ver, ap, asg, prop] = await zone.batch([
    zone.prepare('SELECT * FROM task_events WHERE task_id = ? ORDER BY seq').bind(t.id),
    zone.prepare('SELECT id, step, model, result_json, confidence, outcome, created_at FROM ai_suggestions WHERE task_id = ? ORDER BY created_at').bind(t.id),
    zone.prepare(`SELECT d.*, t2.display_no AS other_no, t2.landmark AS other_landmark, t2.status AS other_status, t2.received_at AS other_received
                    FROM duplicate_candidates d JOIN tasks t2 ON t2.id = CASE WHEN d.task_a = ?1 THEN d.task_b ELSE d.task_a END
                   WHERE d.task_a = ?1 OR d.task_b = ?1`).bind(t.id),
    zone.prepare('SELECT * FROM verifications WHERE task_id = ? ORDER BY attempt_no').bind(t.id),
    zone.prepare('SELECT * FROM appeals WHERE task_id = ? ORDER BY raised_at').bind(t.id),
    zone.prepare('SELECT * FROM assignments WHERE task_id = ? ORDER BY assigned_at').bind(t.id),
    zone.prepare(`SELECT COUNT(*) AS n FROM task_proposals WHERE task_id = ? AND resolution = 'open'`).bind(t.id),
  ]);
  const evidence = await evidenceFor(central, zone, t);
  const events = ev!.results as Record<string, unknown>[];
  const submitters = new Set(events.filter((e) => e.kind === 'task.submit').map((e) => e.actor_id as string));
  if (evidence.after) submitters.add(evidence.after.captured_by);
  const lastReturn = (ver!.results as { id: string; decision: string; verifier_id: string }[]).filter((v) => v.decision === 'return').at(-1);
  const isVerifier = u.roles.some((r) => r === 'SI' || r === 'CHIEF_SI');
  const photos = await photosByTask(zone, [t.id]);
  return {
    task: toTaskDto(t, photos),
    photos: evidence.photos.map((p) => ({
      id: p.id, kind: p.kind, evidenceState: p.evidence_state, lat: p.lat, lng: p.lng, accuracyM: p.accuracy_m,
      takenAt: p.device_created_at, receivedAt: p.received_at, capturedBy: p.captured_by, distanceToTaskM: p.distance_to_task_m,
      mock: p.mock_location === 1, lateSync: p.late_sync === 1, sha256: p.sha256.slice(0, 12),
    })),
    checks: evidence.check ? {
      distanceToBeforeM: evidence.check.distance_to_before_m, timeGapMin: evidence.check.time_gap_min,
      nearDupBits: evidence.check.near_dup_bits, reusedFromTask: evidence.check.reused_from_task,
      ai: evidence.check.ai_result_json ? { model: evidence.check.ai_model, ...JSON.parse(evidence.check.ai_result_json) } : null,
    } : null,
    flags: evidence.risk.flags,
    riskTier: evidence.after ? evidence.risk.tier : null,
    events: events.map((e) => ({
      id: e.id, seq: e.seq, kind: e.kind, from: e.from_status, to: e.to_status, actorId: e.actor_id, actorRole: e.actor_role,
      reasonCode: e.reason_code, note: e.note, serverTime: e.server_time, deviceCreatedAt: e.device_created_at,
      lateSync: e.late_sync === 1, clockJump: e.clock_jump === 1, payload: e.payload_json ? JSON.parse(e.payload_json as string) : null,
      hash: (e.hash as string).slice(0, 10), lat: e.lat, lng: e.lng, accuracyM: e.accuracy_m,
    })),
    chain: await verifyChain(zone, t.id),
    ai: (ai!.results as { id: string; step: string; model: string; result_json: string; confidence: number; outcome: string | null; created_at: number }[])
      .map((a) => ({ id: a.id, step: a.step, model: a.model, result: JSON.parse(a.result_json), confidence: a.confidence, outcome: a.outcome, createdAt: a.created_at })),
    duplicates: (dup!.results as Record<string, unknown>[]).map((d) => ({
      candidateId: d.id, otherId: d.task_a === t.id ? d.task_b : d.task_a, otherNo: d.other_no, otherLandmark: d.other_landmark,
      otherStatus: d.other_status, otherReceivedAt: d.other_received, distanceM: d.distance_m, hoursApart: d.hours_apart, status: d.status,
    })),
    verifications: ver!.results,
    appeals: ap!.results,
    assignments: asg!.results,
    openProposals: (prop!.results[0] as { n: number }).n,
    drafts: {
      instruction: ['New', 'Reopened', 'Triaged'].includes(t.status)
        ? { gu: draftInstruction({ category: t.category_id, severity: t.severity, landmark: t.landmark, dueAt: t.due_at }, 'gu'),
            en: draftInstruction({ category: t.category_id, severity: t.severity, landmark: t.landmark, dueAt: t.due_at }, 'en') }
        : null,
      returnReason: t.status === 'Submitted' ? draftReturnReason(evidence.risk.flags.map((f) => ({ code: f.code, value: f.value }))) : null,
    },
    can: {
      // BR-13: whoever submitted the work or took its after photo cannot verify it.
      verify: isVerifier && t.status === 'Submitted' && !submitters.has(u.id),
      verifierIsExecutor: submitters.has(u.id),
      approveNeedsOverride: evidence.risk.flags.some((f) => f.level === 'block'),
      // The appeal reviewer must not be the person who returned the work.
      decideAppeal: t.status === 'Appeal' && isVerifier && lastReturn?.verifier_id !== u.id,
    },
  };
}

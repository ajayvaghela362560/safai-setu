import { canTransition, type Action, type Role, type Status } from '@safai/shared/domain/task-machine';
import { canonical, sha256Hex } from '@safai/shared/hash';
import { uuidv7 } from '@safai/shared/id';
import { Problem } from './problem';

export type Actor = { id: string; role: Role | 'SYSTEM' };

export type EventInput = {
  kind: Action | 'duplicate.linked' | 'source.cms' | 'source.swachhata';
  actor: Actor;
  /** Seed only: back-date the event. Live handlers always use the server clock. */
  at?: number;
  reasonCode?: string | null;
  note?: string | null;
  geo?: { lat: number; lng: number; accuracyM: number } | null;
  deviceCreatedAt?: number | null;
  clockOffsetMs?: number | null;
  lateSync?: boolean;
  clockJump?: boolean;
  payload?: unknown;
  eventId?: string; // = opId for offline ops
};

/** Columns a handler may change alongside the status. Internal callers only. */
const PATCHABLE = new Set([
  'category_id', 'severity', 'priority', 'mukadam_id', 'ssi_id', 'instruction', 'merged_into', 'transferred_to',
  'due_at', 'risk_tier', 'return_count', 'decline_count', 'transfer_count', 'reopen_count', 'late_sync',
  'last_decline_reason', 'submitted_at', 'verified_at', 'closed_at', 'beat_id',
]);

const COLS = `id, display_no, zone_id, ward_id, beat_id, category_id, source, status, priority, severity, lat, lng,
  accuracy_m, h3_r10, h3_r9, landmark, description, instruction, reporter_id, mukadam_id, ssi_id, gvp_id,
  merged_into, transferred_to, external_ref, received_at, due_at, risk_tier, return_count, decline_count,
  transfer_count, reopen_count, late_sync, last_decline_reason, version, change_seq, created_at, updated_at,
  submitted_at, verified_at, closed_at`;

/** Snake-case row as D1 returns it. */
export type TaskRec = {
  id: string; display_no: string; zone_id: string; ward_id: string; beat_id: string | null; category_id: string;
  source: string; status: Status; priority: string; severity: string | null; lat: number; lng: number;
  accuracy_m: number | null; h3_r10: string; h3_r9: string; landmark: string | null; description: string | null;
  instruction: string | null; reporter_id: string | null; mukadam_id: string | null; ssi_id: string | null;
  gvp_id: string | null; merged_into: string | null; transferred_to: string | null; external_ref: string | null;
  received_at: number; due_at: number; risk_tier: string | null; return_count: number; decline_count: number;
  transfer_count: number; reopen_count: number; late_sync: number; last_decline_reason: string | null;
  version: number; change_seq: number; created_at: number; updated_at: number; submitted_at: number | null;
  verified_at: number | null; closed_at: number | null;
};

function buildEvent(taskId: string, seq: number, from: Status | null, to: Status | null, e: EventInput, now: number) {
  return {
    id: e.eventId ?? uuidv7(now),
    task_id: taskId,
    seq,
    kind: e.kind,
    from_status: from,
    to_status: to,
    actor_id: e.actor.id,
    actor_role: e.actor.role,
    reason_code: e.reasonCode ?? null,
    note: e.note ?? null,
    lat: e.geo?.lat ?? null,
    lng: e.geo?.lng ?? null,
    accuracy_m: e.geo?.accuracyM ?? null,
    device_created_at: e.deviceCreatedAt ?? null,
    clock_offset_ms: e.clockOffsetMs ?? null,
    server_time: now,
    late_sync: e.lateSync ? 1 : 0,
    clock_jump: e.clockJump ? 1 : 0,
    payload_json: e.payload === undefined ? null : JSON.stringify(e.payload),
  };
}

/** The fields that go into an event's hash. Changing this list breaks every stored chain. */
export function hashBody(ev: Record<string, unknown>) {
  const { hash: _h, prev_hash: _p, ...rest } = ev;
  return canonical(rest);
}

async function eventStatement(db: D1Database, ev: ReturnType<typeof buildEvent>, prevHash: string | null) {
  const hash = await sha256Hex(`${prevHash ?? ''}|${hashBody(ev)}`);
  const cols = [...Object.keys(ev), 'prev_hash', 'hash'];
  return {
    hash,
    stmt: db
      .prepare(`INSERT INTO task_events (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`)
      .bind(...Object.values(ev), prevHash, hash),
  };
}

const BUMP_SEQ = `UPDATE seq_counter SET value = value + 1 WHERE name = 'change'`;
const CUR_SEQ = `(SELECT value FROM seq_counter WHERE name = 'change')`;

export async function getTask(db: D1Database, id: string): Promise<TaskRec | null> {
  return db.prepare(`SELECT ${COLS} FROM tasks WHERE id = ?`).bind(id).first<TaskRec>();
}

/**
 * Apply one state change: check the transition table, bump the change
 * sequence, update the task with an optimistic version check, and append a
 * hash-chained event, all in one D1 batch (one transaction).
 *
 * The task and its last event are read in one batch too, so they are a
 * consistent snapshot. If another write lands in between, it also appended
 * event seq+1, our insert hits UNIQUE(task_id, seq) and the whole batch rolls
 * back: we report a conflict instead of overwriting.
 */
export async function transition(
  db: D1Database,
  taskId: string,
  action: Action,
  e: EventInput,
  opts: {
    baseVersion?: number;
    patch?: Record<string, unknown>;
    extra?: (now: number) => D1PreparedStatement[];
    sameStatus?: boolean;
    roles?: Role[];
  } = {},
): Promise<{ task: TaskRec; version: number; eventId: string }> {
  const [tr, lr] = await db.batch([
    db.prepare(`SELECT ${COLS} FROM tasks WHERE id = ?`).bind(taskId),
    db.prepare('SELECT seq, hash FROM task_events WHERE task_id = ? ORDER BY seq DESC LIMIT 1').bind(taskId),
  ]);
  const task = (tr!.results[0] as TaskRec | undefined) ?? null;
  const last = (lr!.results[0] as { seq: number; hash: string } | undefined) ?? null;
  if (!task) throw new Problem(404, 'task_not_found');
  if (opts.baseVersion !== undefined && opts.baseVersion !== task.version) {
    throw new Problem(409, 'version_conflict', undefined, { serverVersion: task.version, serverStatus: task.status });
  }
  let to: Status = task.status;
  if (!opts.sameStatus) {
    const check = canTransition(action, task.status, opts.roles ?? (e.actor.role === 'SYSTEM' ? [] : [e.actor.role]));
    if (!check.ok) throw new Problem(check.reason === 'bad_state' ? 409 : 403, check.reason, `${action} from ${task.status}`);
    to = check.to;
  }
  const now = e.at ?? Date.now();
  const sets: string[] = ['status = ?', 'version = version + 1', `change_seq = ${CUR_SEQ}`, 'updated_at = ?'];
  const vals: unknown[] = [to, now];
  for (const [k, v] of Object.entries(opts.patch ?? {})) {
    if (!PATCHABLE.has(k)) throw new Error(`not patchable: ${k}`);
    sets.push(`${k} = ?`);
    vals.push(v);
  }
  const ev = buildEvent(taskId, (last?.seq ?? 0) + 1, task.status, to, e, now);
  const { stmt } = await eventStatement(db, ev, last?.hash ?? null);
  try {
    await db.batch([
      db.prepare(BUMP_SEQ),
      db.prepare(`UPDATE tasks SET ${sets.join(', ')} WHERE id = ? AND version = ?`).bind(...vals, taskId, task.version),
      stmt,
      ...(opts.extra?.(now) ?? []),
    ]);
  } catch (err) {
    if (String(err).includes('UNIQUE')) throw new Problem(409, 'version_conflict', 'concurrent write', { serverVersion: task.version + 1 });
    throw err;
  }
  return { task: { ...task, status: to, version: task.version + 1 }, version: task.version + 1, eventId: ev.id };
}

export type NewTask = Omit<TaskRec, 'version' | 'change_seq' | 'updated_at' | 'display_no' | 'status' | 'return_count' |
  'decline_count' | 'transfer_count' | 'reopen_count' | 'submitted_at' | 'verified_at' | 'closed_at' | 'risk_tier' |
  'last_decline_reason' | 'merged_into' | 'transferred_to'> & { status?: Status; display_no?: string };

/** Create a task (status New) with its first event, in one batch. */
export async function createTask(db: D1Database, t: NewTask, e: EventInput, extra: D1PreparedStatement[] = []) {
  const now = e.at ?? Date.now();
  const d = new Date(t.created_at + 5.5 * 3600_000);
  const yymm = `${String(d.getUTCFullYear()).slice(2)}${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
  const counter = await db
    .prepare(`INSERT INTO display_counters (yymm, value) VALUES (?, 1)
              ON CONFLICT(yymm) DO UPDATE SET value = value + 1 RETURNING value`)
    .bind(yymm)
    .first<{ value: number }>();
  const displayNo = t.display_no ?? `SS-${yymm}-${String(counter!.value).padStart(4, '0')}`;
  const row = { ...t, status: t.status ?? 'New', display_no: displayNo, version: 1, updated_at: now };
  const cols = Object.keys(row);
  const ev = buildEvent(t.id, 1, null, row.status, e, now);
  const { stmt } = await eventStatement(db, ev, null);
  try {
    await db.batch([
      db.prepare(BUMP_SEQ),
      db.prepare(`INSERT INTO tasks (${cols.join(', ')}, change_seq) VALUES (${cols.map(() => '?').join(', ')}, ${CUR_SEQ})`)
        .bind(...Object.values(row)),
      stmt,
      ...extra,
    ]);
  } catch (err) {
    if (String(err).includes('UNIQUE')) throw new Problem(409, 'task_exists');
    throw err;
  }
  return { displayNo, version: 1, eventId: ev.id };
}

/** Recompute every event hash for a task and report the first break, if any. */
export async function verifyChain(db: D1Database, taskId: string) {
  const { results } = await db
    .prepare('SELECT * FROM task_events WHERE task_id = ? ORDER BY seq')
    .bind(taskId)
    .all<Record<string, unknown> & { seq: number; hash: string; prev_hash: string | null }>();
  let prev: string | null = null;
  for (const ev of results) {
    const expect = await sha256Hex(`${prev ?? ''}|${hashBody(ev)}`);
    if (ev.prev_hash !== prev || ev.hash !== expect) return { ok: false as const, brokenAt: ev.seq, events: results.length };
    prev = ev.hash;
  }
  return { ok: true as const, events: results.length, head: prev };
}

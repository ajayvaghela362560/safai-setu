import { Hono } from 'hono';
import { CATEGORIES } from '@safai/shared/categories';
import { canonical, sha256Hex } from '@safai/shared/hash';
import { haversine } from '@safai/shared/geo';
import { cellR10, cellR9, dupSearchCells } from '@safai/shared/geo-h3';
import { uuidv7 } from '@safai/shared/id';
import { dueAtFor } from '@safai/shared/priority';
import { addWorkingDays, RULES } from '@safai/shared/rules';
import { SyncRequest, type OpResult, type SyncOp } from '@safai/shared/schemas';
import type { AppEnv, Bindings, SessionUser } from '../env';
import { triageHint } from '../lib/ai';
import { createTask, getTask, transition, type Actor } from '../lib/commit';
import { photosByTask, toTaskDto, inList } from '../lib/dto';
import { preparePhoto, riskFlags } from '../lib/evidence';
import { parse, Problem } from '../lib/problem';
import { requireRole } from '../middleware';

type Ctx = { env: Bindings; zone: D1Database; user: SessionUser; clockOffsetMs: number; clockJump: boolean; now: number };

/**
 * POST /sync (TDD §12). The phone sends its outbox; each op is applied at most
 * once (sync_ops), checked against the task's version (server wins, BR-23),
 * and flagged late if it arrives more than 24 h after it was made (BR-22).
 */
export const sync = new Hono<AppEnv>().post('/', requireRole('MUKADAM', 'SSI', 'SI'), async (c) => {
  const req = parse(SyncRequest, await c.req.json().catch(() => ({})));
  const user = c.get('user')!;
  const zone = c.get('zone');
  const now = Date.now();
  const central = c.env.DB_CENTRAL;

  // Device registry: one active device per user; a blocked device is refused at once.
  const dev = await central.prepare('SELECT user_id, blocked_at, last_clock_offset_ms FROM devices WHERE id = ?')
    .bind(req.deviceId).first<{ user_id: string; blocked_at: number | null; last_clock_offset_ms: number | null }>();
  if (dev?.blocked_at) throw new Problem(403, 'device_blocked');
  if (dev && dev.user_id !== user.id) throw new Problem(403, 'device_other_user');
  const clockJump = dev?.last_clock_offset_ms != null && Math.abs(req.clockOffsetMs - dev.last_clock_offset_ms) > RULES.CLOCK_JUMP_MS;
  await central.prepare(
    `INSERT INTO devices (id, user_id, ua_hash, activated_at, last_seen_at, last_clock_offset_ms) VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET last_seen_at = excluded.last_seen_at, last_clock_offset_ms = excluded.last_clock_offset_ms`,
  ).bind(req.deviceId, user.id, await sha256Hex(c.req.header('user-agent') ?? ''), now, now, Math.round(req.clockOffsetMs)).run();

  const ctx: Ctx = { env: c.env, zone, user, clockOffsetMs: req.clockOffsetMs, clockJump, now };
  const results: OpResult[] = [];
  for (const op of req.ops) {
    const reqHash = await sha256Hex(canonical(op));
    const prior = await zone.prepare('SELECT request_sha256, result_json FROM sync_ops WHERE user_id = ? AND op_id = ?')
      .bind(user.id, op.opId).first<{ request_sha256: string; result_json: string }>();
    if (prior) {
      const r = JSON.parse(prior.result_json) as OpResult;
      results.push(prior.request_sha256 === reqHash ? { ...r, status: 'duplicate' } : { opId: op.opId, status: 'rejected', reason: 'op_id_reused' });
      continue;
    }
    let result: OpResult;
    try {
      result = await applyOp(ctx, op);
    } catch (err) {
      if (!(err instanceof Problem)) throw err;
      if (err.code === 'photo_missing') {
        // Not final: the phone uploads the photo and sends the same op again.
        results.push({ opId: op.opId, status: 'rejected', reason: 'photo_missing' });
        continue;
      }
      result = err.code === 'version_conflict'
        ? await keepAsProposal(ctx, op, Number(err.extra?.serverVersion ?? 0))
        : { opId: op.opId, status: 'rejected', reason: err.code };
    }
    await zone.prepare(`INSERT INTO sync_ops (op_id, user_id, request_sha256, status, result_json, created_at) VALUES (?, ?, ?, ?, ?, ?)`)
      .bind(op.opId, user.id, reqHash, result.status, JSON.stringify(result), now).run();
    results.push(result);
  }

  // Changes since the cursor: tasks on this person's list, in commit order.
  const since = req.cursor ? Number(req.cursor.split(':')[1]) : 0;
  const { results: changed } = await zone.prepare(
    `SELECT * FROM tasks WHERE (mukadam_id = ? OR reporter_id = ?) AND change_seq > ? ORDER BY change_seq LIMIT ?`,
  ).bind(user.id, user.id, since, RULES.MAX_CHANGES).all<Parameters<typeof toTaskDto>[0]>();
  const photos = await photosByTask(zone, changed.map((t) => t.id));
  const cursor = `z${user.zoneId}:${changed.at(-1)?.change_seq ?? since}`;
  return c.json({ results, changes: changed.map((t) => toTaskDto(t, photos)), cursor, serverTime: Date.now() });
});

/** BR-23: the server's state wins; the device's change and photos are kept for a supervisor to review. */
async function keepAsProposal(ctx: Ctx, op: SyncOp, serverVersion: number): Promise<OpResult> {
  const { zone, user, now } = ctx;
  await zone.prepare(`INSERT OR IGNORE INTO task_proposals (id, task_id, op_json, base_version, server_version, proposed_by, received_at) VALUES (?, ?, ?, ?, ?, ?, ?)`)
    .bind(op.opId, op.taskId, JSON.stringify(op), op.baseVersion, serverVersion, user.id, now).run();
  const photo = 'payload' in op && op.payload && 'photo' in op.payload ? op.payload.photo : undefined;
  const task = await getTask(zone, op.taskId);
  if (photo && task) {
    try {
      const p = await preparePhoto(zone, ctx.env.DB_CENTRAL, ctx.env.MEDIA, {
        zoneId: user.zoneId, taskId: op.taskId, kind: op.kind === 'task.submit' ? 'after' : 'before', ref: photo,
        userId: user.id, now, task, lateSync: false, attached: false,
      });
      await zone.batch(p.stmts);
    } catch { /* photo not uploaded: nothing to keep */ }
  }
  return { opId: op.opId, status: 'conflict', version: serverVersion, reason: 'server_wins' };
}

async function applyOp(ctx: Ctx, op: SyncOp): Promise<OpResult> {
  const { env, zone, user, now } = ctx;
  const central = env.DB_CENTRAL;
  const deviceTime = op.createdAt + ctx.clockOffsetMs; // device clock corrected to server time
  const lateSync = now - deviceTime > RULES.LATE_SYNC_MS;
  const flags: string[] = [];
  if (lateSync) flags.push('late_sync');
  if (ctx.clockJump) flags.push('clock_jump');
  const role = user.roles.includes('MUKADAM') ? 'MUKADAM' : user.roles[0]!;
  const actor: Actor = { id: user.id, role };
  const base = { actor, deviceCreatedAt: op.createdAt, clockOffsetMs: Math.round(ctx.clockOffsetMs), lateSync, clockJump: ctx.clockJump, eventId: op.opId };

  if (op.kind === 'spot.report') {
    const p = op.payload;
    const wardId = user.wardIds[0];
    if (!wardId) throw new Problem(403, 'no_ward_scope');
    const exists = await getTask(zone, op.taskId);
    if (exists) throw new Problem(409, 'task_exists');
    const receivedAt = Math.min(deviceTime, now);
    const photo = await preparePhoto(zone, central, env.MEDIA, {
      zoneId: user.zoneId, taskId: op.taskId, kind: 'report', ref: p.photo, userId: user.id, now,
      task: { lat: p.photo.lat, lng: p.photo.lng }, lateSync, attached: true,
    });
    const hint = await triageHint(env, `${p.landmark} ${p.note ?? ''}`, p.category);
    const dups = await findDuplicates(zone, op.taskId, p.photo.lat, p.photo.lng, receivedAt);
    const extra = [
      ...photo.stmts,
      zone.prepare(`INSERT INTO ai_suggestions (id, task_id, step, model, result_json, confidence, created_at) VALUES (?, ?, 'triage', ?, ?, ?, ?)`)
        .bind(uuidv7(now), op.taskId, hint.model, JSON.stringify(hint), hint.confidence, now),
      ...dups.map((d) => {
        const [a, b] = [op.taskId, d.id].sort();
        return zone.prepare(`INSERT OR IGNORE INTO duplicate_candidates (id, task_a, task_b, distance_m, hours_apart, status) VALUES (?, ?, ?, ?, ?, 'suggested')`)
          .bind(uuidv7(now), a, b, d.distance, d.hours);
      }),
    ];
    const { version, displayNo } = await createTask(zone, {
      id: op.taskId, zone_id: user.zoneId, ward_id: wardId, beat_id: user.beatIds[0] ?? null, category_id: p.category,
      source: 'staff', priority: CATEGORIES[p.category].p1 ? 'P1' : 'P2', severity: p.severity,
      lat: p.photo.lat, lng: p.photo.lng, accuracy_m: p.photo.accuracyM, h3_r10: cellR10(p.photo.lat, p.photo.lng),
      h3_r9: cellR9(p.photo.lat, p.photo.lng), landmark: p.landmark, description: p.note ?? null, instruction: null,
      reporter_id: user.id, mukadam_id: null, ssi_id: null, gvp_id: null, external_ref: null,
      received_at: receivedAt, due_at: dueAtFor(p.category, 'staff', receivedAt), late_sync: lateSync ? 1 : 0, created_at: receivedAt,
    }, { ...base, kind: 'spot.report', geo: p.photo, payload: { category: p.category, severity: p.severity } }, extra);
    if (photo.centralStmts.length) await central.batch(photo.centralStmts);
    await central.prepare(`INSERT OR IGNORE INTO task_directory (task_id, zone_id, ward_id, display_no, created_at) VALUES (?, ?, ?, ?, ?)`)
      .bind(op.taskId, user.zoneId, wardId, displayNo, receivedAt).run();
    if (dups.length) flags.push('possible_duplicate');
    return { opId: op.opId, status: 'applied', version, flags };
  }

  const task = await getTask(zone, op.taskId);
  if (!task) throw new Problem(404, 'task_not_found');
  if (task.mukadam_id !== user.id) throw new Problem(403, 'not_assignee');
  const lateFlag = lateSync ? { late_sync: 1 } : {};

  switch (op.kind) {
    case 'task.acknowledge': {
      const r = await transition(zone, op.taskId, 'task.acknowledge', { ...base, kind: 'task.acknowledge' }, {
        baseVersion: op.baseVersion, patch: lateFlag,
        extra: (t) => [zone.prepare(`UPDATE assignments SET response = 'acknowledged', responded_at = ? WHERE task_id = ? AND superseded_at IS NULL AND response IS NULL`).bind(t, op.taskId)],
      });
      return { opId: op.opId, status: 'applied', version: r.version, flags };
    }
    case 'task.decline': {
      const reroute = await central.prepare(`SELECT reroute_to FROM reason_codes WHERE kind = 'decline' AND code = ?`)
        .bind(op.payload.reason).first<{ reroute_to: string | null }>();
      const r = await transition(zone, op.taskId, 'task.decline', {
        ...base, kind: 'task.decline', reasonCode: op.payload.reason, note: op.payload.note,
        payload: { rerouteTo: reroute?.reroute_to ?? null },
      }, {
        baseVersion: op.baseVersion,
        patch: { ...lateFlag, mukadam_id: null, decline_count: task.decline_count + 1, last_decline_reason: op.payload.reason },
        extra: (t) => [zone.prepare(`UPDATE assignments SET response = 'declined', responded_at = ?, decline_reason_code = ? WHERE task_id = ? AND superseded_at IS NULL AND response IS NULL`).bind(t, op.payload.reason, op.taskId)],
      });
      return { opId: op.opId, status: 'applied', version: r.version, flags };
    }
    case 'task.start': {
      const photoRef = op.payload.photo;
      if (!photoRef && task.status !== 'Returned') throw new Problem(422, 'before_photo_required');
      const photo = photoRef ? await preparePhoto(zone, central, env.MEDIA, {
        zoneId: user.zoneId, taskId: op.taskId, kind: 'before', ref: photoRef, userId: user.id, now, task, lateSync, attached: true,
      }) : null;
      const r = await transition(zone, op.taskId, 'task.start', { ...base, kind: 'task.start', geo: photoRef ?? null }, {
        baseVersion: op.baseVersion, patch: lateFlag, extra: () => photo?.stmts ?? [],
      });
      if (photo?.centralStmts.length) await central.batch(photo.centralStmts);
      return { opId: op.opId, status: 'applied', version: r.version, flags };
    }
    case 'task.submit': {
      const photo = await preparePhoto(zone, central, env.MEDIA, {
        zoneId: user.zoneId, taskId: op.taskId, kind: 'after', ref: op.payload.photo, userId: user.id, now, task, lateSync, attached: true,
      });
      const ck = photo.checks!;
      const risk = riskFlags({
        reusedFrom: ck.reusedFrom, distanceToBeforeM: ck.distanceToBeforeM, timeGapMin: ck.timeGapMin, nearDupBits: ck.nearDupBits,
        accuracyM: op.payload.photo.accuracyM, lateSync: lateSync || task.late_sync === 1, mock: !!op.payload.photo.demo,
        clockJump: ctx.clockJump, noBefore: ck.distanceToBeforeM === null,
      });
      const r = await transition(zone, op.taskId, 'task.submit', { ...base, kind: 'task.submit', geo: op.payload.photo, note: op.payload.note }, {
        baseVersion: op.baseVersion, patch: { ...lateFlag, submitted_at: Math.min(deviceTime, now), risk_tier: risk.tier },
        extra: () => photo.stmts,
      });
      if (photo.centralStmts.length) await central.batch(photo.centralStmts);
      return { opId: op.opId, status: 'applied', version: r.version, flags: [...flags, ...risk.flags.map((f) => f.code)] };
    }
    case 'task.appeal': {
      const v = await zone.prepare(`SELECT id, decided_at FROM verifications WHERE task_id = ? AND decision = 'return' ORDER BY attempt_no DESC LIMIT 1`)
        .bind(op.taskId).first<{ id: string; decided_at: number }>();
      if (!v) throw new Problem(409, 'nothing_to_appeal');
      if (deviceTime > addWorkingDays(v.decided_at, RULES.APPEAL_WORKING_DAYS)) throw new Problem(409, 'appeal_window_closed');
      const r = await transition(zone, op.taskId, 'task.appeal', { ...base, kind: 'task.appeal', note: op.payload.reason }, {
        baseVersion: op.baseVersion, patch: lateFlag,
        extra: (t) => [zone.prepare(`INSERT INTO appeals (id, task_id, verification_id, raised_by, reason_code, note, raised_at) VALUES (?, ?, ?, ?, 'disagree', ?, ?)`)
          .bind(uuidv7(t), op.taskId, v.id, user.id, op.payload.reason, Math.min(deviceTime, t))],
      });
      return { opId: op.opId, status: 'applied', version: r.version, flags };
    }
  }
}

/** BR-01: open tasks within 50 m and 72 h, found through the 7 nearby H3 cells. Never merged automatically. */
export async function findDuplicates(zone: D1Database, selfId: string, lat: number, lng: number, at: number) {
  const cells = dupSearchCells(lat, lng);
  const { results } = await zone.prepare(
    `SELECT id, lat, lng, received_at FROM tasks WHERE h3_r10 IN (${inList(cells)}) AND received_at > ? AND id != ?
       AND status NOT IN ('Closed','Filed','Merged','Transferred')`,
  ).bind(...cells, at - RULES.DUP_WINDOW_MS, selfId).all<{ id: string; lat: number; lng: number; received_at: number }>();
  return results
    .map((r) => ({ id: r.id, distance: Math.round(haversine(lat, lng, r.lat, r.lng)), hours: Math.round(Math.abs(at - r.received_at) / 360_000) / 10 }))
    .filter((r) => r.distance <= RULES.DUP_RADIUS_M);
}

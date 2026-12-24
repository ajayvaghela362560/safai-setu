import { Hono } from 'hono';
import { CATEGORIES, type CategoryCode } from '@safai/shared/categories';
import type { Role } from '@safai/shared/domain/task-machine';
import { uuidv7 } from '@safai/shared/id';
import { dueAtFor } from '@safai/shared/priority';
import { AppealDecideBody, AssignBody, TriageBody, VerifyBody } from '@safai/shared/schemas';
import { z } from 'zod';
import type { AppEnv, SessionUser } from '../env';
import { getTask, transition, type Actor } from '../lib/commit';
import { evidenceFor } from './tasks';
import { parse, Problem } from '../lib/problem';
import { idempotent, requireRole } from '../middleware';

const actorFor = (u: SessionUser, prefer: Role[]): Actor => ({ id: u.id, role: prefer.find((r) => u.roles.includes(r)) ?? u.roles[0]! });
const DESK: Role[] = ['SI', 'CHIEF_SI', 'SSI'];
const VERIFIERS: Role[] = ['SI', 'CHIEF_SI'];

async function inScope(c: { get: (k: 'user') => SessionUser | null }, zone: D1Database, id: string) {
  const t = await getTask(zone, id);
  if (!t || !c.get('user')!.wardIds.includes(t.ward_id)) throw new Problem(404, 'task_not_found');
  return t;
}

async function markAi(zone: D1Database, taskId: string, step: string, outcome: 'accepted' | 'edited' | 'rejected', by: string) {
  await zone.prepare(`UPDATE ai_suggestions SET outcome = ?, decided_by = ?, decided_at = ? WHERE task_id = ? AND step = ? AND outcome IS NULL`)
    .bind(outcome, by, Date.now(), taskId, step).run();
}

async function assignTo(central: D1Database, zone: D1Database, u: SessionUser, taskId: string, version: number, assigneeId: string, instruction?: string) {
  const m = await central.prepare(
    `SELECT r.scope_id AS beat_id FROM role_assignments r JOIN beats b ON b.id = r.scope_id
      WHERE r.user_id = ? AND r.role = 'MUKADAM' AND r.scope_type = 'beat' AND (r.valid_to IS NULL OR r.valid_to > ?)`,
  ).bind(assigneeId, Date.now()).first<{ beat_id: string }>();
  if (!m) throw new Problem(422, 'assignee_not_mukadam');
  return transition(zone, taskId, 'assign', { kind: 'assign', actor: actorFor(u, DESK), note: instruction ?? null, payload: { assigneeId } }, {
    baseVersion: version,
    patch: { mukadam_id: assigneeId, beat_id: m.beat_id, ssi_id: u.roles.includes('SSI') ? u.id : null, instruction: instruction ?? null },
    roles: u.roles,
    extra: (now) => [
      zone.prepare(`UPDATE assignments SET superseded_at = ? WHERE task_id = ? AND superseded_at IS NULL`).bind(now, taskId),
      zone.prepare(`INSERT INTO assignments (id, task_id, beat_id, mukadam_id, assigned_by, assigned_at) VALUES (?, ?, ?, ?, ?, ?)`)
        .bind(uuidv7(now), taskId, m.beat_id, assigneeId, u.id, now),
    ],
  });
}

export const desk = new Hono<AppEnv>()
  /** Step 1 ચકાસણી: accept (optionally assigning at once), file, transfer or merge. */
  .post('/tasks/:id/triage', requireRole(...DESK), idempotent, async (c) => {
    const u = c.get('user')!;
    const zone = c.get('zone');
    const b = parse(TriageBody, await c.req.json());
    const t = await inScope(c, zone, c.req.param('id'));
    const actor = actorFor(u, DESK);
    const roles = u.roles;
    if (b.action === 'accept') {
      const category = (b.category ?? t.category_id) as CategoryCode;
      if (b.aiAccepted !== undefined) {
        await markAi(zone, t.id, 'triage', b.aiAccepted ? 'accepted' : (b.category && b.category !== t.category_id) ? 'edited' : 'rejected', u.id);
      }
      let r = await transition(zone, t.id, 'triage.accept', {
        kind: 'triage.accept', actor, payload: { category, severity: b.severity ?? t.severity, aiAccepted: b.aiAccepted ?? null },
      }, {
        baseVersion: b.version, roles,
        patch: {
          category_id: category, severity: b.severity ?? t.severity, priority: CATEGORIES[category].p1 ? 'P1' : 'P2',
          // A changed category can change the deadline; the strictest one still wins.
          due_at: Math.min(t.due_at, dueAtFor(category, t.source as 'cms', t.received_at)),
        },
      });
      if (b.assigneeId) r = await assignTo(c.env.DB_CENTRAL, zone, u, t.id, r.version, b.assigneeId, b.instruction);
      return c.json({ version: r.version, status: r.task.status });
    }
    if (!b.reason) throw new Problem(422, 'reason_required');
    if (b.action === 'file') {
      const r = await transition(zone, t.id, 'triage.file', { kind: 'triage.file', actor, reasonCode: b.reason, note: b.instruction ?? null }, {
        baseVersion: b.version, roles, patch: { closed_at: Date.now() },
      });
      return c.json({ version: r.version, status: r.task.status });
    }
    if (b.action === 'transfer') {
      if (!b.department) throw new Problem(422, 'department_required');
      const r = await transition(zone, t.id, 'triage.transfer', { kind: 'triage.transfer', actor, reasonCode: b.reason, payload: { department: b.department } }, {
        baseVersion: b.version, roles, patch: { transferred_to: b.department, transfer_count: t.transfer_count + 1 },
      });
      return c.json({ version: r.version, status: r.task.status });
    }
    // merge: never automatic (BR-01); the person picks the primary task.
    if (!b.mergeInto || b.mergeInto === t.id) throw new Problem(422, 'merge_target_required');
    const target = await inScope(c, zone, b.mergeInto);
    if (['Closed', 'Filed', 'Merged', 'Transferred'].includes(target.status)) throw new Problem(409, 'merge_target_closed');
    const [a, bb] = [t.id, target.id].sort();
    const r = await transition(zone, t.id, 'triage.merge', { kind: 'triage.merge', actor, reasonCode: b.reason, payload: { into: target.id, intoNo: target.display_no } }, {
      baseVersion: b.version, roles, patch: { merged_into: target.id, closed_at: Date.now() },
      extra: (now) => [
        zone.prepare(`UPDATE duplicate_candidates SET status = 'merged', primary_task = ?, decided_by = ?, decided_at = ? WHERE task_a = ? AND task_b = ?`)
          .bind(target.id, u.id, now, a, bb),
      ],
    });
    await transition(zone, target.id, 'triage.merge', { kind: 'duplicate.linked', actor, payload: { merged: t.id, mergedNo: t.display_no, source: t.source, externalRef: t.external_ref } }, { sameStatus: true });
    return c.json({ version: r.version, status: r.task.status });
  })
  /** Step 2 સોંપણી: hand the task to a Mukadam with a Gujarati instruction (AI draft, edited by a person). */
  .post('/tasks/:id/assign', requireRole(...DESK), idempotent, async (c) => {
    const u = c.get('user')!;
    const zone = c.get('zone');
    const b = parse(AssignBody.extend({ aiDraftUsed: z.enum(['accepted', 'edited', 'rejected']).optional() }), await c.req.json());
    const t = await inScope(c, zone, c.req.param('id'));
    const r = await assignTo(c.env.DB_CENTRAL, zone, u, t.id, b.version, b.assigneeId, b.instruction);
    return c.json({ version: r.version, status: r.task.status });
  })
  /** Step 3 ખરાઈ: approve, return with a reason, or file. A person decides; AI only advises. */
  .post('/tasks/:id/verify', requireRole(...VERIFIERS), idempotent, async (c) => {
    const u = c.get('user')!;
    const zone = c.get('zone');
    const b = parse(VerifyBody.extend({ reasonCode: z.string().max(40).optional() }), await c.req.json());
    const t = await inScope(c, zone, c.req.param('id'));
    const ev = await evidenceFor(c.env.DB_CENTRAL, zone, t);
    const { results: subs } = await zone.prepare(`SELECT DISTINCT actor_id FROM task_events WHERE task_id = ? AND kind = 'task.submit'`).bind(t.id).all<{ actor_id: string }>();
    if (subs.some((s) => s.actor_id === u.id) || ev.after?.captured_by === u.id) throw new Problem(403, 'verifier_is_executor');
    const blocked = ev.risk.flags.some((f) => f.level === 'block');
    if (b.decision === 'approve' && blocked && !b.overrideReason) throw new Problem(409, 'hash_reuse_blocked');
    if (b.decision !== 'approve' && !b.reasonCode) throw new Problem(422, 'reason_required');
    const attempt = ((await zone.prepare('SELECT MAX(attempt_no) AS n FROM verifications WHERE task_id = ?').bind(t.id).first<{ n: number | null }>())?.n ?? 0) + 1;
    const actor = actorFor(u, VERIFIERS);
    const action = b.decision === 'approve' ? 'verify.approve' : b.decision === 'return' ? 'verify.return' : 'verify.file';
    if (b.aiAgreed !== undefined) await markAi(zone, t.id, 'after_photo', b.aiAgreed ? 'accepted' : 'rejected', u.id);
    const r = await transition(zone, t.id, action, {
      kind: action, actor, reasonCode: b.reasonCode ?? null, note: b.reason ?? null,
      payload: { riskTier: ev.risk.tier, flags: ev.risk.flags.map((f) => f.code), override: b.overrideReason ?? null, audit: !!b.markAudit },
    }, {
      baseVersion: b.version, roles: u.roles,
      patch: b.decision === 'approve' ? { verified_at: Date.now() }
        : b.decision === 'return' ? { return_count: t.return_count + 1 } : { closed_at: Date.now() },
      extra: (now) => {
        const s = [
          zone.prepare(`INSERT INTO verifications (id, task_id, attempt_no, verifier_id, verifier_role, risk_tier, risk_reasons_json, decision,
                          reason_code, note, audit_sample, override_reason, ai_agreed, decided_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
            .bind(uuidv7(now), t.id, attempt, u.id, actor.role, ev.risk.tier, JSON.stringify(ev.risk.flags), b.decision,
              b.reasonCode ?? null, b.reason ?? null, b.markAudit ? 1 : 0, b.overrideReason ?? null,
              b.aiAgreed === undefined ? null : b.aiAgreed ? 1 : 0, now),
        ];
        if (b.overrideReason) {
          s.push(zone.prepare(`INSERT INTO audit_log (id, at, user_id, role, action, entity_type, entity_id, reason) VALUES (?, ?, ?, ?, 'override.hash', 'task', ?, ?)`)
            .bind(uuidv7(now), now, u.id, actor.role, t.id, b.overrideReason));
        }
        if (b.decision === 'approve') {
          // Route R1 (manual): the verified result is queued for staff to mark in the CMS back office.
          s.push(zone.prepare(`INSERT INTO cms_sync (id, task_id, route, status, payload_json, created_at, updated_at) VALUES (?, ?, 'R1', 'ready', ?, ?, ?)`)
            .bind(uuidv7(now), t.id, JSON.stringify({ displayNo: t.display_no, externalRef: t.external_ref }), now, now));
        }
        return s;
      },
    });
    return c.json({ version: r.version, status: r.task.status });
  })
  /** F7 appeals are decided by a Chief SI or an SI other than the one who returned the work. */
  .post('/appeals/:taskId/decide', requireRole(...VERIFIERS), idempotent, async (c) => {
    const u = c.get('user')!;
    const zone = c.get('zone');
    const b = parse(AppealDecideBody, await c.req.json());
    const t = await inScope(c, zone, c.req.param('taskId'));
    const ap = await zone.prepare(`SELECT a.id, v.verifier_id FROM appeals a JOIN verifications v ON v.id = a.verification_id WHERE a.task_id = ? AND a.decided_at IS NULL`)
      .bind(t.id).first<{ id: string; verifier_id: string }>();
    if (!ap) throw new Problem(409, 'no_open_appeal');
    if (ap.verifier_id === u.id) throw new Problem(403, 'reviewer_is_verifier');
    const action = b.decision === 'uphold' ? 'appeal.uphold' : 'appeal.reject';
    const r = await transition(zone, t.id, action, { kind: action, actor: actorFor(u, ['CHIEF_SI', 'SI']), note: b.note }, {
      baseVersion: b.version, roles: u.roles,
      patch: b.decision === 'uphold' ? { verified_at: Date.now() } : {},
      extra: (now) => [
        zone.prepare(`UPDATE appeals SET reviewer_id = ?, decision = ?, decision_note = ?, decided_at = ? WHERE id = ?`)
          .bind(u.id, b.decision === 'uphold' ? 'upheld' : 'dismissed', b.note, now, ap.id),
      ],
    });
    return c.json({ version: r.version, status: r.task.status });
  })
  /** Route R1: a person confirms the CMS complaint was closed; only then is the task Closed. */
  .post('/tasks/:id/close', requireRole(...DESK), idempotent, async (c) => {
    const u = c.get('user')!;
    const zone = c.get('zone');
    const b = parse(z.object({ version: z.number().int(), cmsRef: z.string().max(60).optional() }), await c.req.json());
    const t = await inScope(c, zone, c.req.param('id'));
    const r = await transition(zone, t.id, 'cms.close', { kind: 'cms.close', actor: actorFor(u, DESK), note: b.cmsRef ?? null }, {
      baseVersion: b.version, roles: u.roles, patch: { closed_at: Date.now() },
      extra: (now) => [zone.prepare(`UPDATE cms_sync SET status = 'acknowledged', updated_at = ? WHERE task_id = ? AND status = 'ready'`).bind(now, t.id)],
    });
    return c.json({ version: r.version, status: r.task.status });
  })
  .post('/tasks/:id/reopen', requireRole('SI', 'CHIEF_SI'), idempotent, async (c) => {
    const u = c.get('user')!;
    const zone = c.get('zone');
    const b = parse(z.object({ version: z.number().int(), reason: z.string().trim().min(3).max(300) }), await c.req.json());
    const t = await inScope(c, zone, c.req.param('id'));
    const now = Date.now();
    const r = await transition(zone, t.id, 'reopen', { kind: 'reopen', actor: actorFor(u, ['SI', 'CHIEF_SI']), note: b.reason, reasonCode: `L${Math.min(2, t.reopen_count + 1)}` }, {
      baseVersion: b.version, roles: u.roles,
      patch: { reopen_count: t.reopen_count + 1, due_at: dueAtFor(t.category_id as CategoryCode, t.source as 'cms', now), closed_at: null, mukadam_id: null },
    });
    return c.json({ version: r.version, status: r.task.status });
  })
  .post('/duplicates/:id/dismiss', requireRole(...DESK), idempotent, async (c) => {
    const u = c.get('user')!;
    await c.get('zone').prepare(`UPDATE duplicate_candidates SET status = 'dismissed', decided_by = ?, decided_at = ? WHERE id = ? AND status = 'suggested'`)
      .bind(u.id, Date.now(), c.req.param('id')).run();
    return c.json({ ok: true });
  });

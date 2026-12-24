import { Hono } from 'hono';
import { CLOCK_STOPPED, OPEN, type Status } from '@safai/shared/domain/task-machine';
import { escalation } from '@safai/shared/priority';
import type { AppEnv } from '../env';
import type { TaskRec } from '../lib/commit';
import { inList } from '../lib/dto';
import { requireRole } from '../middleware';

const D = 24 * 3600_000;
const median = (xs: number[]) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
};

/**
 * W8 ward dashboard. Computed on read from the zone database: fine for a ward
 * of a few hundred tasks. Production reads ward_daily_stats, which the
 * 5-minute cron keeps current (TDD §9).
 */
export const dashboard = new Hono<AppEnv>().get('/', requireRole('SSI', 'SI', 'CHIEF_SI', 'DYHO', 'HQ'), async (c) => {
  const u = c.get('user')!;
  const zone = c.get('zone');
  const now = Date.now();
  const wards = u.wardIds.length ? u.wardIds : ['-'];
  const since = now - 7 * D;
  const [{ results: tasks }, { results: ver }, { results: ai }] = await Promise.all([
    zone.prepare(`SELECT * FROM tasks WHERE ward_id IN (${inList(wards)}) AND (status IN (${inList(OPEN)}) OR updated_at > ?)`)
      .bind(...wards, ...OPEN, since).all<TaskRec>(),
    zone.prepare(`SELECT v.task_id, v.decision, v.decided_at, v.verifier_id FROM verifications v JOIN tasks t ON t.id = v.task_id WHERE t.ward_id IN (${inList(wards)}) AND v.decided_at > ?`)
      .bind(...wards, since).all<{ task_id: string; decision: string; decided_at: number; verifier_id: string }>(),
    zone.prepare(`SELECT a.step, a.outcome FROM ai_suggestions a JOIN tasks t ON t.id = a.task_id WHERE t.ward_id IN (${inList(wards)}) AND a.created_at > ?`)
      .bind(...wards, since).all<{ step: string; outcome: string | null }>(),
  ]);
  const open = tasks.filter((t) => OPEN.includes(t.status));
  const running = open.filter((t) => !CLOCK_STOPPED.includes(t.status));
  const byStatus: Partial<Record<Status, number>> = {};
  for (const t of open) byStatus[t.status] = (byStatus[t.status] ?? 0) + 1;
  const submitted7 = tasks.filter((t) => t.submitted_at && t.submitted_at > since);
  const verified7 = tasks.filter((t) => t.verified_at && t.verified_at > since);
  const returns7 = ver.filter((v) => v.decision === 'return').length;
  const aiDecided = ai.filter((a) => a.outcome);
  const aiBy = (step: string) => {
    const d = aiDecided.filter((a) => a.step === step);
    return { decided: d.length, accepted: d.filter((a) => a.outcome === 'accepted').length };
  };
  const people = new Map<string, { open: number; overdue: number; returned: number; submitted7: number }>();
  for (const t of tasks) {
    if (!t.mukadam_id) continue;
    const p = people.get(t.mukadam_id) ?? { open: 0, overdue: 0, returned: 0, submitted7: 0 };
    if (OPEN.includes(t.status)) p.open++;
    if (OPEN.includes(t.status) && !CLOCK_STOPPED.includes(t.status) && t.due_at < now) p.overdue++;
    if (t.status === 'Returned') p.returned++;
    if (t.submitted_at && t.submitted_at > since) p.submitted7++;
    people.set(t.mukadam_id, p);
  }
  const days = [...Array(7)].map((_, i) => {
    const end = now - (6 - i) * D;
    const start = end - D;
    return {
      day: end,
      received: tasks.filter((t) => t.received_at > start && t.received_at <= end).length,
      verified: tasks.filter((t) => t.verified_at && t.verified_at > start && t.verified_at <= end).length,
    };
  });
  const byCategory: Record<string, number> = {};
  for (const t of open) byCategory[t.category_id] = (byCategory[t.category_id] ?? 0) + 1;
  return c.json({
    serverTime: now,
    open: open.length,
    byStatus,
    overdue: running.filter((t) => t.due_at < now).length,
    dueSoon: running.filter((t) => t.due_at >= now && t.due_at - now <= 3 * 3600_000).length,
    escalated: {
      csi: running.filter((t) => escalation({ status: t.status, dueAt: t.due_at }, now) === 'csi').length,
      dho: running.filter((t) => escalation({ status: t.status, dueAt: t.due_at }, now) === 'dho').length,
    },
    waitingTriage: open.filter((t) => ['New', 'Reopened', 'Triaged'].includes(t.status)).length,
    waitingVerify: open.filter((t) => t.status === 'Submitted').length,
    waitingAppeal: open.filter((t) => t.status === 'Appeal').length,
    highRisk: open.filter((t) => t.status === 'Submitted' && t.risk_tier === 'high').length,
    week: {
      submitted: submitted7.length,
      onTime: submitted7.filter((t) => t.submitted_at! <= t.due_at).length,
      verified: verified7.length,
      returns: returns7,
      decisions: ver.length,
      medianHoursToVerify: median(verified7.map((t) => (t.verified_at! - t.received_at) / 3600_000)),
      lateSync: tasks.filter((t) => t.late_sync && t.received_at > since).length,
      ai: { triage: aiBy('triage'), afterPhoto: aiBy('after_photo') },
    },
    days,
    byCategory,
    people: [...people.entries()].map(([id, p]) => ({ id, ...p })),
  });
});

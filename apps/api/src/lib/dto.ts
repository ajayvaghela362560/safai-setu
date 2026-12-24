import type { CategoryCode, Source } from '@safai/shared/categories';
import type { TaskRec } from './commit';

export type TaskDto = ReturnType<typeof toTaskDto>;

export function toTaskDto(t: TaskRec, photos: Record<string, { id: string; kind: string }[]> = {}) {
  const ph = photos[t.id] ?? [];
  const latest = (k: string) => ph.filter((p) => p.kind === k).at(-1)?.id ?? null;
  return {
    id: t.id,
    displayNo: t.display_no,
    wardId: t.ward_id,
    beatId: t.beat_id,
    category: t.category_id as CategoryCode,
    source: t.source as Source,
    status: t.status,
    priority: t.priority,
    severity: t.severity,
    lat: t.lat,
    lng: t.lng,
    landmark: t.landmark,
    description: t.description,
    instruction: t.instruction,
    reporterId: t.reporter_id,
    mukadamId: t.mukadam_id,
    externalRef: t.external_ref,
    receivedAt: t.received_at,
    dueAt: t.due_at,
    createdAt: t.created_at,
    updatedAt: t.updated_at,
    submittedAt: t.submitted_at,
    verifiedAt: t.verified_at,
    closedAt: t.closed_at,
    riskTier: t.risk_tier,
    returnCount: t.return_count,
    declineCount: t.decline_count,
    reopenLevel: Math.min(2, t.reopen_count),
    gvp: t.gvp_id !== null,
    lateSync: t.late_sync === 1,
    lastDeclineReason: t.last_decline_reason,
    mergedInto: t.merged_into,
    transferredTo: t.transferred_to,
    version: t.version,
    photo: { report: latest('report'), before: latest('before'), after: latest('after') },
  };
}

/** Photo ids by task, chunked to stay under D1's 100 bound parameters. */
export async function photosByTask(db: D1Database, ids: string[]) {
  const out: Record<string, { id: string; kind: string }[]> = {};
  for (let i = 0; i < ids.length; i += 90) {
    const chunk = ids.slice(i, i + 90);
    if (!chunk.length) continue;
    const { results } = await db
      .prepare(
        `SELECT id, task_id, kind FROM photos WHERE evidence_state = 'attached' AND task_id IN (${chunk.map(() => '?').join(',')})
         ORDER BY received_at`,
      )
      .bind(...chunk)
      .all<{ id: string; task_id: string; kind: string }>();
    for (const r of results) (out[r.task_id] ??= []).push({ id: r.id, kind: r.kind });
  }
  return out;
}

export const inList = (xs: readonly string[]) => xs.map(() => '?').join(',');

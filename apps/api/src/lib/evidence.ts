import { haversine } from '@safai/shared/geo';
import { cellR9 } from '@safai/shared/geo-h3';
import { hamming } from '@safai/shared/hash';
import { uuidv7 } from '@safai/shared/id';
import { RULES } from '@safai/shared/rules';
import type { PhotoRef } from '@safai/shared/schemas';
import { mockAfter } from './ai';
import { Problem } from './problem';

export type Flag = { code: string; level: 'block' | 'warn' | 'info'; value?: number; ref?: string };

export const photoKeys = (zone: string, sha: string, takenAt: number) => {
  const d = new Date(takenAt);
  const p = `${zone}/${d.getUTCFullYear()}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${sha}.webp`;
  return { orig: `orig/${p}`, thumb: `thumb/${p}` };
};

type PhotoKind = 'report' | 'before' | 'after' | 'appeal';

export type PhotoRow = {
  id: string; task_id: string; kind: string; evidence_state: string; sha256: string; dhash: string;
  r2_key_orig: string; r2_key_thumb: string; lat: number; lng: number; accuracy_m: number | null;
  mock_location: number; device_created_at: number; received_at: number; captured_by: string; late_sync: number;
  distance_to_task_m: number | null;
};

/**
 * Build the insert for one photo plus, for an after photo, the evidence
 * checks the verifier sees in W3: reuse (BR-03), distance to the before photo,
 * time between photos, near-duplicate dHash, GPS accuracy, late sync.
 */
export async function preparePhoto(
  zone: D1Database,
  central: D1Database,
  media: R2Bucket,
  a: {
    zoneId: string; taskId: string; kind: PhotoKind; ref: PhotoRef; userId: string; now: number;
    task: { lat: number; lng: number }; lateSync: boolean; attached: boolean; checkUpload?: boolean;
  },
) {
  const keys = photoKeys(a.zoneId, a.ref.sha256, a.ref.takenAt);
  if (a.checkUpload !== false) {
    const head = await media.head(keys.orig);
    if (!head) throw new Problem(409, 'photo_missing', 'upload the photo before syncing the op');
  }
  const id = uuidv7(a.now);
  const dist = haversine(a.ref.lat, a.ref.lng, a.task.lat, a.task.lng);
  const stmts: D1PreparedStatement[] = [
    zone.prepare(
      `INSERT INTO photos (id, task_id, kind, evidence_state, sha256, dhash, r2_key_orig, r2_key_thumb, mime, bytes,
         width, height, lat, lng, accuracy_m, mock_location, h3_r9, distance_to_task_m, captured_by, device_created_at,
         received_at, status, late_sync)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'image/webp', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'uploaded', ?)`,
    ).bind(
      id, a.taskId, a.kind, a.attached ? 'attached' : 'unattached', a.ref.sha256, a.ref.dhash, keys.orig, keys.thumb,
      a.ref.bytes, a.ref.width, a.ref.height, a.ref.lat, a.ref.lng, a.ref.accuracyM, a.ref.demo ? 1 : 0,
      cellR9(a.ref.lat, a.ref.lng), Math.round(dist), a.userId, a.ref.takenAt, a.now, a.lateSync ? 1 : 0,
    ),
  ];
  // BR-03: an exact photo seen before on another task is flagged, never silently accepted.
  const prior = await central
    .prepare('SELECT task_id FROM photo_hash_index WHERE sha256 = ?')
    .bind(a.ref.sha256)
    .first<{ task_id: string }>();
  const reusedFrom = prior && prior.task_id !== a.taskId ? prior.task_id : null;
  const centralStmts: D1PreparedStatement[] = [];
  if (!prior) {
    centralStmts.push(
      central.prepare(`INSERT OR IGNORE INTO photo_hash_index (sha256, photo_id, task_id, zone_id, reserved_at, confirmed) VALUES (?, ?, ?, ?, ?, 1)`)
        .bind(a.ref.sha256, id, a.taskId, a.zoneId, a.now),
    );
  }
  let checks: ReturnType<typeof afterChecks> | null = null;
  if (a.kind === 'after') {
    const before = await zone
      .prepare(`SELECT * FROM photos WHERE task_id = ? AND kind = 'before' AND evidence_state = 'attached' ORDER BY received_at DESC LIMIT 1`)
      .bind(a.taskId)
      .first<PhotoRow>();
    checks = afterChecks(a.ref, before, reusedFrom);
    const hint = mockAfter({ nearDupBits: checks.nearDupBits, sharpness: a.ref.sharpness });
    stmts.push(
      zone.prepare(
        `INSERT INTO photo_checks (photo_id, sha_verified, reused_from_task, near_dup_photo_id, near_dup_bits,
           distance_to_before_m, distance_ok, time_gap_min, ai_model, ai_model_version, ai_result_json, ai_cleared_p, checked_at)
         VALUES (?, 1, ?, ?, ?, ?, ?, ?, 'rules-v1', '1', ?, ?, ?)`,
      ).bind(
        id, reusedFrom, before?.id ?? null, checks.nearDupBits, checks.distanceToBeforeM, checks.distanceOk ? 1 : 0,
        checks.timeGapMin, JSON.stringify(hint), hint.clearedP, a.now,
      ),
      zone.prepare(
        `INSERT INTO ai_suggestions (id, task_id, step, model, result_json, confidence, created_at) VALUES (?, ?, 'after_photo', 'rules-v1', ?, ?, ?)`,
      ).bind(uuidv7(a.now), a.taskId, JSON.stringify(hint), hint.garbageVisible ? 1 - hint.clearedP : hint.clearedP, a.now),
    );
  }
  return { id, keys, stmts, centralStmts, checks, reusedFrom };
}

export function afterChecks(after: PhotoRef, before: PhotoRow | null, reusedFrom: string | null) {
  const distanceToBeforeM = before ? Math.round(haversine(after.lat, after.lng, before.lat, before.lng)) : null;
  const timeGapMin = before ? Math.round((after.takenAt - before.device_created_at) / 6000) / 10 : null;
  const nearDupBits = before ? hamming(after.dhash, before.dhash) : null;
  return {
    distanceToBeforeM,
    distanceOk: distanceToBeforeM === null || distanceToBeforeM <= RULES.AFTER_MAX_DISTANCE_M,
    timeGapMin,
    nearDupBits,
    reusedFrom,
  };
}

/** Flags and a risk tier (BR-12) from stored checks. Used by W3 and by the submit handler. */
export function riskFlags(x: {
  reusedFrom: string | null; reusedDisplayNo?: string | null; distanceToBeforeM: number | null; timeGapMin: number | null;
  nearDupBits: number | null; accuracyM: number | null; lateSync: boolean; mock: boolean; clockJump?: boolean; noBefore?: boolean;
}) {
  const flags: Flag[] = [];
  if (x.reusedFrom) flags.push({ code: 'photo_reused', level: 'block', ref: x.reusedDisplayNo ?? x.reusedFrom });
  if (x.distanceToBeforeM !== null && x.distanceToBeforeM > RULES.AFTER_MAX_DISTANCE_M) flags.push({ code: 'after_far', level: 'warn', value: x.distanceToBeforeM });
  if (x.nearDupBits !== null && x.nearDupBits <= RULES.SAME_SCENE_HAMMING) flags.push({ code: 'after_like_before', level: 'warn', value: x.nearDupBits });
  if (x.timeGapMin !== null && x.timeGapMin < 3) flags.push({ code: 'quick_turnaround', level: 'warn', value: x.timeGapMin });
  if (x.accuracyM !== null && x.accuracyM > RULES.GPS_RETAKE_ACCURACY_M) flags.push({ code: 'gps_weak', level: 'warn', value: x.accuracyM });
  if (x.lateSync) flags.push({ code: 'late_sync', level: 'warn' });
  if (x.clockJump) flags.push({ code: 'clock_jump', level: 'warn' });
  if (x.noBefore) flags.push({ code: 'no_before', level: 'warn' });
  if (x.mock) flags.push({ code: 'demo_capture', level: 'info' });
  const tier = flags.some((f) => f.level === 'block' || f.code === 'after_far') ? 'high'
    : flags.some((f) => f.level === 'warn') ? 'medium' : 'low';
  return { flags, tier: tier as 'low' | 'medium' | 'high' };
}

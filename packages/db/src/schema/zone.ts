import { integer, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';

/** Drizzle mirror of migrations/zone/0001_init.sql (the SQL file is the source of truth). */
export const tasks = sqliteTable('tasks', {
  id: text('id').primaryKey(), displayNo: text('display_no').notNull(), zoneId: text('zone_id').notNull(),
  wardId: text('ward_id').notNull(), beatId: text('beat_id'), categoryId: text('category_id').notNull(),
  source: text('source').notNull(), status: text('status').notNull(), priority: text('priority').notNull(),
  severity: text('severity'), lat: real('lat').notNull(), lng: real('lng').notNull(), accuracyM: real('accuracy_m'),
  h3R10: text('h3_r10').notNull(), h3R9: text('h3_r9').notNull(), landmark: text('landmark'),
  description: text('description'), instruction: text('instruction'), reporterId: text('reporter_id'),
  mukadamId: text('mukadam_id'), ssiId: text('ssi_id'), gvpId: text('gvp_id'), mergedInto: text('merged_into'),
  transferredTo: text('transferred_to'), externalRef: text('external_ref'),
  receivedAt: integer('received_at').notNull(), dueAt: integer('due_at').notNull(), riskTier: text('risk_tier'),
  returnCount: integer('return_count').notNull(), declineCount: integer('decline_count').notNull(),
  transferCount: integer('transfer_count').notNull(), reopenCount: integer('reopen_count').notNull(),
  lateSync: integer('late_sync').notNull(), lastDeclineReason: text('last_decline_reason'),
  version: integer('version').notNull(), changeSeq: integer('change_seq').notNull(),
  createdAt: integer('created_at').notNull(), updatedAt: integer('updated_at').notNull(),
  submittedAt: integer('submitted_at'), verifiedAt: integer('verified_at'), closedAt: integer('closed_at'),
});
export type TaskRow = typeof tasks.$inferSelect;

export const taskEvents = sqliteTable('task_events', {
  id: text('id').primaryKey(), taskId: text('task_id').notNull(), seq: integer('seq').notNull(),
  kind: text('kind').notNull(), fromStatus: text('from_status'), toStatus: text('to_status'),
  actorId: text('actor_id').notNull(), actorRole: text('actor_role').notNull(), reasonCode: text('reason_code'),
  note: text('note'), lat: real('lat'), lng: real('lng'), accuracyM: real('accuracy_m'),
  deviceCreatedAt: integer('device_created_at'), clockOffsetMs: integer('clock_offset_ms'),
  serverTime: integer('server_time').notNull(), lateSync: integer('late_sync').notNull(),
  clockJump: integer('clock_jump').notNull(), payloadJson: text('payload_json'),
  prevHash: text('prev_hash'), hash: text('hash').notNull(),
});
export type EventRow = typeof taskEvents.$inferSelect;

export const photos = sqliteTable('photos', {
  id: text('id').primaryKey(), taskId: text('task_id').notNull(), kind: text('kind').notNull(),
  evidenceState: text('evidence_state').notNull(), sha256: text('sha256').notNull(), dhash: text('dhash').notNull(),
  r2KeyOrig: text('r2_key_orig').notNull(), r2KeyThumb: text('r2_key_thumb').notNull(), mime: text('mime').notNull(),
  bytes: integer('bytes').notNull(), width: integer('width'), height: integer('height'),
  lat: real('lat').notNull(), lng: real('lng').notNull(), accuracyM: real('accuracy_m'),
  mockLocation: integer('mock_location').notNull(), h3R9: text('h3_r9').notNull(),
  distanceToTaskM: real('distance_to_task_m'), capturedBy: text('captured_by').notNull(),
  deviceCreatedAt: integer('device_created_at').notNull(), receivedAt: integer('received_at').notNull(),
  status: text('status').notNull(), lateSync: integer('late_sync').notNull(),
});
export type PhotoRow = typeof photos.$inferSelect;

export const photoChecks = sqliteTable('photo_checks', {
  photoId: text('photo_id').primaryKey(), shaVerified: integer('sha_verified').notNull(),
  reusedFromTask: text('reused_from_task'), nearDupPhotoId: text('near_dup_photo_id'), nearDupBits: integer('near_dup_bits'),
  distanceToBeforeM: real('distance_to_before_m'), distanceOk: integer('distance_ok'), timeGapMin: real('time_gap_min'),
  aiModel: text('ai_model'), aiModelVersion: text('ai_model_version'), aiResultJson: text('ai_result_json'),
  aiClearedP: real('ai_cleared_p'), checkedAt: integer('checked_at').notNull(),
});

export const verifications = sqliteTable('verifications', {
  id: text('id').primaryKey(), taskId: text('task_id').notNull(), attemptNo: integer('attempt_no').notNull(),
  verifierId: text('verifier_id').notNull(), verifierRole: text('verifier_role').notNull(), riskTier: text('risk_tier').notNull(),
  riskReasonsJson: text('risk_reasons_json'), decision: text('decision').notNull(), reasonCode: text('reason_code'),
  note: text('note'), auditSample: integer('audit_sample').notNull(), overrideReason: text('override_reason'),
  aiAgreed: integer('ai_agreed'), decidedAt: integer('decided_at').notNull(),
});

export const appeals = sqliteTable('appeals', {
  id: text('id').primaryKey(), taskId: text('task_id').notNull(), verificationId: text('verification_id').notNull(),
  raisedBy: text('raised_by').notNull(), reasonCode: text('reason_code').notNull(), note: text('note'),
  raisedAt: integer('raised_at').notNull(), reviewerId: text('reviewer_id'), decision: text('decision'),
  decisionNote: text('decision_note'), decidedAt: integer('decided_at'),
});

export const duplicateCandidates = sqliteTable('duplicate_candidates', {
  id: text('id').primaryKey(), taskA: text('task_a').notNull(), taskB: text('task_b').notNull(),
  distanceM: real('distance_m').notNull(), hoursApart: real('hours_apart').notNull(), status: text('status').notNull(),
  primaryTask: text('primary_task'), decidedBy: text('decided_by'), decidedAt: integer('decided_at'),
});

export const aiSuggestions = sqliteTable('ai_suggestions', {
  id: text('id').primaryKey(), taskId: text('task_id').notNull(), step: text('step').notNull(), model: text('model').notNull(),
  resultJson: text('result_json').notNull(), confidence: real('confidence'), outcome: text('outcome'),
  decidedBy: text('decided_by'), createdAt: integer('created_at').notNull(), decidedAt: integer('decided_at'),
});

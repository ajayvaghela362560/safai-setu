import { integer, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';

/** Drizzle mirror of migrations/central/0001_init.sql (the SQL file is the source of truth). */
export const zones = sqliteTable('zones', {
  id: text('id').primaryKey(), code: text('code').notNull(), nameEn: text('name_en').notNull(),
  nameGu: text('name_gu').notNull(), dbBinding: text('db_binding').notNull(),
});
export const wards = sqliteTable('wards', {
  id: text('id').primaryKey(), zoneId: text('zone_id').notNull(), code: text('code').notNull(),
  nameEn: text('name_en').notNull(), nameGu: text('name_gu').notNull(), clusterCode: text('cluster_code'),
  centerLat: real('center_lat').notNull(), centerLng: real('center_lng').notNull(), active: integer('active').notNull(),
});
export const beats = sqliteTable('beats', {
  id: text('id').primaryKey(), wardId: text('ward_id').notNull(), code: text('code').notNull(),
  name: text('name').notNull(), active: integer('active').notNull(),
});
export const reasonCodes = sqliteTable('reason_codes', {
  id: text('id').primaryKey(), kind: text('kind').notNull(), code: text('code').notNull(),
  labelEn: text('label_en').notNull(), labelGu: text('label_gu').notNull(), rerouteTo: text('reroute_to'),
  active: integer('active').notNull(),
});
export const user = sqliteTable('user', {
  id: text('id').primaryKey(), name: text('name').notNull(), nameEn: text('name_en').notNull(),
  phoneHmac: text('phone_hmac'), createdAt: integer('created_at').notNull(),
});
export const session = sqliteTable('session', {
  id: text('id').primaryKey(), userId: text('user_id').notNull(), expiresAt: integer('expires_at').notNull(),
  createdAt: integer('created_at').notNull(), userAgent: text('user_agent'),
});
export const staff = sqliteTable('staff', {
  userId: text('user_id').primaryKey(), employeeNo: text('employee_no').notNull(), designation: text('designation').notNull(),
  employer: text('employer').notNull(), homeZoneId: text('home_zone_id'), status: text('status').notNull(),
  sessionClass: text('session_class').notNull(), lang: text('lang').notNull(),
  pinHash: text('pin_hash').notNull(), pinSalt: text('pin_salt').notNull(),
  failedLogins: integer('failed_logins').notNull(), lockedUntil: integer('locked_until'),
  createdAt: integer('created_at').notNull(), updatedAt: integer('updated_at').notNull(),
});
export const roleAssignments = sqliteTable('role_assignments', {
  id: text('id').primaryKey(), userId: text('user_id').notNull(), role: text('role').notNull(),
  scopeType: text('scope_type').notNull(), scopeId: text('scope_id').notNull(),
  validFrom: integer('valid_from').notNull(), validTo: integer('valid_to'),
  grantedBy: text('granted_by').notNull(), approvedBy: text('approved_by'), reason: text('reason'),
});
export const devices = sqliteTable('devices', {
  id: text('id').primaryKey(), userId: text('user_id').notNull(), uaHash: text('ua_hash').notNull(),
  activatedAt: integer('activated_at').notNull(), lastSeenAt: integer('last_seen_at'),
  lastClockOffsetMs: integer('last_clock_offset_ms'), blockedAt: integer('blocked_at'), blockedBy: text('blocked_by'),
});
export const photoHashIndex = sqliteTable('photo_hash_index', {
  sha256: text('sha256').primaryKey(), photoId: text('photo_id').notNull(), taskId: text('task_id').notNull(),
  zoneId: text('zone_id').notNull(), reservedAt: integer('reserved_at').notNull(), confirmed: integer('confirmed').notNull(),
});

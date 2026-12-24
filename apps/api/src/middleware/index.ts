import { getCookie } from 'hono/cookie';
import { createMiddleware } from 'hono/factory';
import type { Role } from '@safai/shared/domain/task-machine';
import { sha256Hex } from '@safai/shared/hash';
import { uuidv7 } from '@safai/shared/id';
import type { AppEnv, Scope, SessionUser } from '../env';
import { Problem } from '../lib/problem';

export const SESSION_COOKIE = 'ss_sid';

/** 1. Request id: echoed in every problem response and log line. */
export const requestId = createMiddleware<AppEnv>(async (c, next) => {
  const id = c.req.header('cf-ray') ?? uuidv7();
  c.set('requestId', id);
  await next();
  c.header('x-request-id', id);
});

/** 2. Session: resolves the cookie to a user with roles and scopes, or null. */
export const session = createMiddleware<AppEnv>(async (c, next) => {
  c.set('user', null);
  const token = getCookie(c, SESSION_COOKIE);
  if (token) c.set('user', await loadUser(c.env.DB_CENTRAL, await sha256Hex(token)));
  await next();
});

export async function loadUser(db: D1Database, sessionId: string): Promise<SessionUser | null> {
  const now = Date.now();
  const row = await db
    .prepare(
      `SELECT u.id, u.name, u.name_en, s.employee_no, s.designation, s.home_zone_id, s.lang, s.status
         FROM session x JOIN user u ON u.id = x.user_id JOIN staff s ON s.user_id = u.id
        WHERE x.id = ? AND x.expires_at > ?`,
    )
    .bind(sessionId, now)
    .first<{ id: string; name: string; name_en: string; employee_no: string; designation: string; home_zone_id: string; lang: string; status: string }>();
  if (!row || row.status !== 'active') return null;
  const { results: ras } = await db
    .prepare(
      `SELECT role, scope_type, scope_id FROM role_assignments
        WHERE user_id = ? AND valid_from <= ? AND (valid_to IS NULL OR valid_to > ?)`,
    )
    .bind(row.id, now, now)
    .all<{ role: Role; scope_type: Scope['scopeType']; scope_id: string }>();
  const scopes: Scope[] = ras.map((r) => ({ role: r.role, scopeType: r.scope_type, scopeId: r.scope_id }));
  const wardIds = new Set<string>();
  const beatIds = new Set<string>();
  for (const s of scopes) {
    if (s.scopeType === 'ward') wardIds.add(s.scopeId);
    if (s.scopeType === 'beat') {
      beatIds.add(s.scopeId);
      const b = await db.prepare('SELECT ward_id FROM beats WHERE id = ?').bind(s.scopeId).first<{ ward_id: string }>();
      if (b) wardIds.add(b.ward_id);
    }
    if (s.scopeType === 'zone' || s.scopeType === 'city') {
      const q = s.scopeType === 'zone'
        ? db.prepare('SELECT id FROM wards WHERE zone_id = ?').bind(s.scopeId)
        : db.prepare('SELECT id FROM wards');
      for (const w of (await q.all<{ id: string }>()).results) wardIds.add(w.id);
    }
  }
  return {
    id: row.id, name: row.name, nameEn: row.name_en, employeeNo: row.employee_no, designation: row.designation,
    zoneId: row.home_zone_id, lang: row.lang, roles: [...new Set(scopes.map((s) => s.role))], scopes,
    wardIds: [...wardIds], beatIds: [...beatIds],
  };
}

/** 3. Role guard. 4. Zone DB: picks the zone database from the user's home zone. */
export const requireRole = (...roles: Role[]) =>
  createMiddleware<AppEnv>(async (c, next) => {
    const u = c.get('user');
    if (!u) throw new Problem(401, 'unauthenticated');
    if (roles.length && !u.roles.some((r) => roles.includes(r))) throw new Problem(403, 'forbidden_role');
    const zones: Record<string, D1Database | undefined> = { '01': c.env.DB_Z01 };
    const zone = zones[u.zoneId];
    if (!zone) throw new Problem(503, 'zone_unavailable', `zone ${u.zoneId} is not provisioned in this MVP`);
    c.set('zone', zone);
    await next();
  });

/**
 * Idempotency for REST writes: the same Idempotency-Key from the same user
 * returns the stored response instead of acting twice (TDD §12).
 */
export const idempotent = createMiddleware<AppEnv>(async (c, next) => {
  const key = c.req.header('idempotency-key');
  if (!key) throw new Problem(400, 'idempotency_key_required');
  const u = c.get('user')!;
  const db = c.get('zone');
  const prior = await db
    .prepare('SELECT result_json FROM sync_ops WHERE user_id = ? AND op_id = ?')
    .bind(u.id, key)
    .first<{ result_json: string }>();
  if (prior) {
    c.header('idempotent-replay', 'true');
    return c.json(JSON.parse(prior.result_json));
  }
  await next();
  if (c.res.ok) {
    const body = await c.res.clone().text();
    await db
      .prepare(`INSERT OR IGNORE INTO sync_ops (op_id, user_id, request_sha256, status, result_json, created_at) VALUES (?, ?, ?, 'applied', ?, ?)`)
      .bind(key, u.id, await sha256Hex(c.req.path), body, Date.now())
      .run();
  }
});

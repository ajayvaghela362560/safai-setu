import { Hono } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { z } from 'zod';
import { sha256Hex } from '@safai/shared/hash';
import { uuidv7 } from '@safai/shared/id';
import type { AppEnv } from '../env';
import { hashPin, randomHex, timingSafeEqual } from '../lib/crypto';
import { parse, Problem } from '../lib/problem';
import { loadUser, SESSION_COOKIE } from '../middleware';

const Login = z.object({ employeeNo: z.string().trim().toUpperCase().regex(/^[A-Z]{2,4}\d{2,6}$/), pin: z.string().regex(/^\d{4,6}$/) });
const FIELD_TTL = 12 * 3600_000; // one shift
const OFFICER_TTL = 8 * 3600_000;

export const auth = new Hono<AppEnv>()
  .post('/login', async (c) => {
    const body = parse(Login, await c.req.json().catch(() => ({})));
    const db = c.env.DB_CENTRAL;
    const now = Date.now();
    const s = await db
      .prepare('SELECT user_id, pin_hash, pin_salt, failed_logins, locked_until, session_class, status FROM staff WHERE employee_no = ?')
      .bind(body.employeeNo)
      .first<{ user_id: string; pin_hash: string; pin_salt: string; failed_logins: number; locked_until: number | null; session_class: string; status: string }>();
    const log = (outcome: 'ok' | 'fail' | 'blocked', userId: string | null) =>
      db.prepare(`INSERT INTO security_log (id, at, user_id, event, outcome, colo) VALUES (?, ?, ?, 'login.pin', ?, ?)`)
        .bind(uuidv7(now), now, userId, outcome, (c.req.raw as { cf?: { colo?: string } }).cf?.colo ?? null).run();
    if (!s || s.status !== 'active') {
      await hashPin(body.pin, '00'.repeat(16)); // same work either way, so timing does not reveal valid ids
      await log('fail', null);
      throw new Problem(401, 'bad_credentials');
    }
    if (s.locked_until && s.locked_until > now) {
      await log('blocked', s.user_id);
      throw new Problem(429, 'locked', undefined, { retryAt: s.locked_until });
    }
    const ok = timingSafeEqual(await hashPin(body.pin, s.pin_salt), s.pin_hash);
    if (!ok) {
      const fails = s.failed_logins + 1;
      await db.prepare('UPDATE staff SET failed_logins = ?, locked_until = ? WHERE user_id = ?')
        .bind(fails >= 5 ? 0 : fails, fails >= 5 ? now + (c.env.DEMO_MODE === '1' ? 60_000 : 15 * 60_000) : null, s.user_id).run();
      await log('fail', s.user_id);
      throw new Problem(401, 'bad_credentials');
    }
    const token = randomHex(32);
    const ttl = s.session_class === 'field' ? FIELD_TTL : OFFICER_TTL;
    await db.batch([
      db.prepare('INSERT INTO session (id, user_id, expires_at, created_at, user_agent) VALUES (?, ?, ?, ?, ?)')
        .bind(await sha256Hex(token), s.user_id, now + ttl, now, c.req.header('user-agent')?.slice(0, 200) ?? null),
      db.prepare('UPDATE staff SET failed_logins = 0, locked_until = NULL WHERE user_id = ?').bind(s.user_id),
    ]);
    await log('ok', s.user_id);
    setCookie(c, SESSION_COOKIE, token, {
      httpOnly: true, sameSite: 'Lax', path: '/', maxAge: ttl / 1000,
      secure: new URL(c.req.url).protocol === 'https:',
    });
    return c.json({ user: await loadUser(db, await sha256Hex(token)) });
  })
  .post('/logout', async (c) => {
    const token = getCookie(c, SESSION_COOKIE);
    if (token) await c.env.DB_CENTRAL.prepare('DELETE FROM session WHERE id = ?').bind(await sha256Hex(token)).run();
    deleteCookie(c, SESSION_COOKIE, { path: '/' });
    return c.json({ ok: true });
  });

/** Masters every screen needs: wards, beats, staff names, reason codes. Cached by the PWA. */
export async function masters(central: D1Database, wardIds: string[]) {
  const ph = wardIds.map(() => '?').join(',') || "''";
  const [wards, beats, staff, reasons] = await central.batch([
    central.prepare(`SELECT id, code, name_en, name_gu, center_lat, center_lng FROM wards WHERE id IN (${ph})`).bind(...wardIds),
    central.prepare(`SELECT id, ward_id, code, name FROM beats WHERE ward_id IN (${ph})`).bind(...wardIds),
    central.prepare(
      `SELECT DISTINCT u.id, u.name, u.name_en, s.employee_no, s.designation, r.role, r.scope_type, r.scope_id
         FROM role_assignments r JOIN staff s ON s.user_id = r.user_id JOIN user u ON u.id = r.user_id
        WHERE r.valid_to IS NULL OR r.valid_to > ?`,
    ).bind(Date.now()),
    central.prepare('SELECT kind, code, label_en, label_gu, reroute_to FROM reason_codes WHERE active = 1 ORDER BY kind, code = \'other\', code'),
  ]);
  return {
    wards: wards!.results,
    beats: beats!.results,
    staff: staff!.results,
    reasons: reasons!.results,
  };
}

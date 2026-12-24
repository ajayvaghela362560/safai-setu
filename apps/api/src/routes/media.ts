import { Hono } from 'hono';
import { sha256Hex } from '@safai/shared/hash';
import { uuidv7 } from '@safai/shared/id';
import type { AppEnv } from '../env';
import { getTask } from '../lib/commit';
import { photoKeys } from '../lib/evidence';
import { Problem } from '../lib/problem';
import { requireRole } from '../middleware';
import { canSee } from './tasks';

const MAX = { orig: 1_500_000, thumb: 150_000 };
const isWebp = (b: Uint8Array) => b.length > 12 && String.fromCharCode(...b.slice(0, 4)) === 'RIFF' && String.fromCharCode(...b.slice(8, 12)) === 'WEBP';

/**
 * MVP deviation: the TDD uploads straight to R2 with a presigned URL. Presigned
 * URLs need R2 API credentials that local dev does not have, so the phone PUTs
 * through the Worker instead. The key, size limits and hash check are the same.
 */
export const media = new Hono<AppEnv>()
  .put('/uploads/:sha256', requireRole('MUKADAM', 'SSI', 'SI'), async (c) => {
    const sha = c.req.param('sha256');
    const variant = c.req.query('variant') === 'thumb' ? 'thumb' : 'orig';
    const takenAt = Number(c.req.query('t'));
    if (!/^[0-9a-f]{64}$/.test(sha) || !Number.isFinite(takenAt)) throw new Problem(400, 'bad_upload');
    const body = new Uint8Array(await c.req.arrayBuffer());
    if (body.length === 0 || body.length > MAX[variant]) throw new Problem(413, 'photo_too_large');
    if (!isWebp(body)) throw new Problem(415, 'photo_not_webp');
    // The original must hash to its name; that is what makes reuse detection trustworthy.
    if (variant === 'orig' && (await sha256Hex(body)) !== sha) throw new Problem(422, 'photo_hash_mismatch');
    const key = photoKeys(c.get('user')!.zoneId, sha, takenAt)[variant];
    if (!(await c.env.MEDIA.head(key))) {
      await c.env.MEDIA.put(key, body, { httpMetadata: { contentType: 'image/webp' }, customMetadata: { by: c.get('user')!.id } });
    }
    return c.json({ key }, 201);
  })
  .get('/media/:photoId', requireRole(), async (c) => {
    const u = c.get('user')!;
    const zone = c.get('zone');
    const size = c.req.query('size') === 'orig' ? 'orig' : 'thumb';
    const p = await zone.prepare('SELECT task_id, r2_key_orig, r2_key_thumb, captured_by FROM photos WHERE id = ?').bind(c.req.param('photoId'))
      .first<{ task_id: string; r2_key_orig: string; r2_key_thumb: string; captured_by: string }>();
    if (!p) throw new Problem(404, 'photo_not_found');
    const t = await getTask(zone, p.task_id);
    if (!t || !canSee(u, t) || u.roles.includes('IT_ADMIN')) throw new Problem(404, 'photo_not_found');
    if (size === 'orig' && p.captured_by !== u.id) {
      // BR-28: viewing someone else's original evidence is logged.
      c.executionCtx.waitUntil(zone.prepare(`INSERT INTO audit_log (id, at, user_id, role, action, entity_type, entity_id) VALUES (?, ?, ?, ?, 'photo.view_original', 'photo', ?)`)
        .bind(uuidv7(), Date.now(), u.id, u.roles[0]!, c.req.param('photoId')).run());
    }
    const obj = await c.env.MEDIA.get(size === 'orig' ? p.r2_key_orig : p.r2_key_thumb);
    if (!obj) throw new Problem(404, 'photo_not_found');
    return new Response(obj.body, {
      headers: { 'content-type': 'image/webp', 'cache-control': 'private, max-age=604800, immutable', etag: obj.httpEtag },
    });
  });

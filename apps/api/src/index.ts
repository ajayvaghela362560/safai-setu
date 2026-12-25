import { Hono } from 'hono';
import type { AppEnv, Bindings } from './env';
import { masters, auth } from './routes/auth';
import { dashboard } from './routes/dashboard';
import { demo } from './routes/demo';
import { desk } from './routes/desk';
import { media } from './routes/media';
import { sync } from './routes/sync';
import { tasks } from './routes/tasks';
import { Problem, problemResponse } from './lib/problem';
import { requestId, requireRole, session } from './middleware';

/**
 * Middleware chain (TDD §12): request id → session → role/scope → zone DB →
 * Zod (inside handlers) → handler → audit (inside handlers, same batch).
 */
const api = new Hono<AppEnv>()
  .use('*', requestId)
  .use('*', session)
  // ?db=1 also runs one query on each database and reports the data centre that served
  // it, which shows whether the Worker runs next to them (see "placement" in wrangler.jsonc).
  .get('/health', async (c) => {
    if (c.req.query('db') === undefined) return c.json({ ok: true, time: Date.now() });
    const probe = async (db: D1Database) => {
      const started = Date.now();
      const { meta } = await db.prepare('SELECT 1').run();
      return { colo: meta.served_by_colo ?? null, region: meta.served_by_region ?? null, ms: Date.now() - started };
    };
    const [central, zone] = await Promise.all([probe(c.env.DB_CENTRAL), probe(c.env.DB_Z01)]);
    return c.json({ ok: true, time: Date.now(), db: { central, zone } });
  })
  .route('/auth', auth)
  .get('/me', requireRole(), async (c) => {
    const u = c.get('user')!;
    return c.json({ user: u, masters: await masters(c.env.DB_CENTRAL, u.wardIds), aiMode: c.env.AI_MODE, demo: c.env.DEMO_MODE === '1', serverTime: Date.now() });
  })
  .route('/sync', sync)
  .route('/tasks', tasks)
  .route('/dashboard', dashboard)
  .route('/demo', demo)
  .route('/', media)
  .route('/', desk);

api.onError((err, c) => {
  if (err instanceof Problem) return problemResponse(c, err);
  console.error(JSON.stringify({ requestId: c.get('requestId'), error: String(err), stack: (err as Error).stack }));
  return problemResponse(c, new Problem(500, 'internal'));
});
api.notFound((c) => problemResponse(c, new Problem(404, 'not_found')));

const app = new Hono<AppEnv>().route('/api/v1', api);
// Anything that is not the API is the PWA (static assets, SPA fallback).
app.all('*', (c) => c.env.ASSETS.fetch(c.req.raw));

export default { fetch: app.fetch } satisfies ExportedHandler<Bindings>;

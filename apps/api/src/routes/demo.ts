import { Hono } from 'hono';
import type { AppEnv } from '../env';
import { resetDemo } from '../demo/seed';
import { SAMPLES, type SampleName } from '../demo/samples';
import { Problem } from '../lib/problem';
import { requireRole } from '../middleware';

/** Demo-only helpers, enabled by DEMO_MODE=1. All of them are labelled "ડેમો" in the UI. */
export const demo = new Hono<AppEnv>()
  .use('*', async (c, next) => {
    if (c.env.DEMO_MODE !== '1') throw new Problem(404, 'not_found');
    await next();
  })
  .get('/info', (c) => c.json({
    demo: true,
    aiMode: c.env.AI_MODE,
    accounts: [
      { employeeNo: 'MUK101', role: 'MUKADAM', name: 'રમેશ વસાવા' },
      { employeeNo: 'MUK102', role: 'MUKADAM', name: 'સુનિતા રાઠોડ' },
      { employeeNo: 'SSI201', role: 'SSI', name: 'કિરણ દેસાઈ' },
      { employeeNo: 'SI301', role: 'SI', name: 'નિલેશ પટેલ' },
      { employeeNo: 'CSI401', role: 'CHIEF_SI', name: 'હેતલ શાહ' },
      { employeeNo: 'DHO501', role: 'DYHO', name: 'ડૉ. અમિત જોશી' },
    ],
    pin: '1234',
  }))
  /** Sample photos for the in-app camera's "use a sample photo" fallback on laptops. */
  .get('/samples', requireRole(), (c) =>
    c.json({ samples: (Object.keys(SAMPLES) as SampleName[]).filter((n) => !n.startsWith('hist-')) }))
  .get('/samples/:name', (c) => {
    const s = SAMPLES[c.req.param('name') as SampleName];
    if (!s) throw new Problem(404, 'not_found');
    return new Response(s.orig, { headers: { 'content-type': 'image/webp', 'cache-control': 'public, max-age=86400' } });
  })
  .post('/reset', requireRole(), async (c) => c.json(await resetDemo(c.env)));

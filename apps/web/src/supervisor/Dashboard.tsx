import { useState } from 'react';
import { ChartColumn, Table } from 'lucide-react';
import { CATEGORIES, type CategoryCode } from '@safai/shared/categories';
import type { Status } from '@safai/shared/domain/task-machine';
import { useNames } from '@/app/session';
import { Card, Spinner } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useT } from '@/lib/i18n';
import { PageHead, useDashboard } from './DeskLayout';

/*
 * W8. Two categorical series use the validated default slots 1 and 2
 * (dataviz skill palette): blue = received, orange = verified. Text never wears
 * the series colour; a legend + hover values + a table view carry identity.
 */
const SERIES = { received: '#257de0', verified: '#f47230' } as const;
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : null);
/** A round axis top and step (1, 2 or 5 × 10ⁿ) giving at most four gridlines. */
function niceAxis(max: number) {
  const raw = Math.max(1, max) / 4;
  const p = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * p).find((x) => x >= raw) ?? 10 * p;
  return { top: Math.ceil(Math.max(1, max) / step) * step, step };
}

export function Dashboard() {
  const { t, fmt, lang } = useT();
  const names = useNames();
  const dash = useDashboard();
  const [table, setTable] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const d = dash.data;
  if (!d) return <Spinner label={t('common.loading')} />;
  const w = d.week;
  const onTime = pct(w.onTime, w.submitted);
  const ret = pct(w.returns, w.decisions);
  const aiDecided = w.ai.triage.decided + w.ai.afterPhoto.decided;
  const aiAcc = pct(w.ai.triage.accepted + w.ai.afterPhoto.accepted, aiDecided);
  const axis = niceAxis(Math.max(...d.days.flatMap((x) => [x.received, x.verified])));
  const ticks = Array.from({ length: axis.top / axis.step + 1 }, (_, i) => i * axis.step);
  const cats = (Object.entries(d.byCategory) as [CategoryCode, number][]).sort((a, b) => b[1] - a[1]);
  const catMax = Math.max(1, ...cats.map((c) => c[1]));
  const statuses = Object.entries(d.byStatus) as [Status, number][];

  const tiles = [
    { k: 'db.onTime', v: onTime === null ? '–' : `${fmt.num(onTime)}%`, sub: t('db.onTimeOf', { a: w.submitted, b: w.onTime }) },
    { k: 'db.median', v: w.medianHoursToVerify === null ? '–' : fmt.dur(w.medianHoursToVerify * 60), sub: t('db.sub') },
    { k: 'db.returns', v: ret === null ? '–' : `${fmt.num(ret)}%`, sub: t('db.returnsOf', { a: w.decisions, b: w.returns }) },
    { k: 'db.ai', v: aiAcc === null ? '–' : `${fmt.num(aiAcc)}%`, sub: t('db.aiOf', { a: w.ai.triage.accepted, b: w.ai.triage.decided, c: w.ai.afterPhoto.accepted, d: w.ai.afterPhoto.decided }) },
    { k: 'db.late', v: fmt.num(w.lateSync), sub: t('db.sub') },
  ];

  return (
    <div className="pb-6">
      <PageHead title={t('db.title')} sub={t('db.sub')} />
      <div className="grid grid-cols-2 gap-2.5 px-4 sm:grid-cols-3 lg:grid-cols-5 lg:px-8">
        {tiles.map((x) => (
          <Card key={x.k} className="p-3.5">
            <p className="text-sm font-semibold text-ink-2">{t(x.k)}</p>
            <p className="mt-1 text-3xl font-bold tnum">{x.v}</p>
            <p className="text-sm text-ink-3">{x.sub}</p>
          </Card>
        ))}
      </div>

      <div className="grid gap-5 px-4 pt-5 lg:grid-cols-[1.4fr_1fr] lg:px-8">
        <Card as="section" className="p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold">{t('db.trend')}</h2>
            <div className="flex items-center gap-4 text-sm">
              {(['received', 'verified'] as const).map((s) => (
                <span key={s} className="inline-flex items-center gap-1.5 text-ink-2"><span className="size-3 rounded-sm" style={{ background: SERIES[s] }} aria-hidden />{t(`db.${s}`)}</span>
              ))}
              <button onClick={() => setTable((v) => !v)} className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-line px-2.5 font-semibold text-ink-2 hover:bg-sunken">
                {table ? <ChartColumn className="size-4" aria-hidden /> : <Table className="size-4" aria-hidden />}{t(table ? 'db.chart' : 'db.table')}
              </button>
            </div>
          </div>
          {table ? (
            <table className="w-full text-[15px]">
              <thead className="text-left text-sm text-ink-3"><tr><th className="py-1.5 font-semibold">{t('db.date')}</th><th className="py-1.5 text-right font-semibold">{t('db.received')}</th><th className="py-1.5 text-right font-semibold">{t('db.verified')}</th></tr></thead>
              <tbody className="divide-y divide-line">{d.days.map((x) => <tr key={x.day}><td className="py-1.5">{fmt.date(x.day)}</td><td className="py-1.5 text-right tnum">{fmt.num(x.received)}</td><td className="py-1.5 text-right tnum">{fmt.num(x.verified)}</td></tr>)}</tbody>
            </table>
          ) : (
            <div className="grid grid-cols-[auto_1fr] gap-x-2">
              {/* Recessive value axis: light gridlines, tick labels in the muted text ink. */}
              <div className="relative h-60 w-6 text-right text-xs text-ink-3 tnum" aria-hidden>
                {ticks.map((v) => <span key={v} className="absolute right-0 translate-y-1/2 leading-none" style={{ bottom: `${(v / axis.top) * 100}%` }}>{fmt.num(v)}</span>)}
              </div>
              <div className="relative h-60">
                {ticks.map((v) => <div key={v} className={cn('absolute inset-x-0 border-t', v === 0 ? 'border-line-strong' : 'border-line/70')} style={{ bottom: `${(v / axis.top) * 100}%` }} aria-hidden />)}
                <div className="relative flex h-full items-end gap-3" role="img" aria-label={t('db.trend')}>
                  {d.days.map((x, i) => (
                    <div key={x.day} tabIndex={0} aria-label={`${fmt.date(x.day)}: ${t('db.received')} ${fmt.num(x.received)}, ${t('db.verified')} ${fmt.num(x.verified)}`}
                      className="relative flex h-full flex-1 items-end justify-center gap-[2px] rounded-sm focus-visible:outline-offset-2"
                      onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(i)} onBlur={() => setHover(null)}>
                      {(['received', 'verified'] as const).map((k) => (
                        <div key={k} className="w-full max-w-5 rounded-t-[4px]" style={{ height: `${(x[k] / axis.top) * 100}%`, minHeight: x[k] ? 3 : 0, background: SERIES[k], opacity: hover === null || hover === i ? 1 : 0.45 }} />
                      ))}
                      {hover === i && (
                        <div className="pointer-events-none absolute z-10 w-max rounded-md bg-ink px-2.5 py-1.5 text-xs text-white shadow-lg" style={{ bottom: `calc(${(Math.max(x.received, x.verified) / axis.top) * 100}% + 8px)` }}>
                          <p className="font-semibold">{fmt.date(x.day)}</p>
                          <p>{t('db.received')}: {fmt.num(x.received)}</p>
                          <p>{t('db.verified')}: {fmt.num(x.verified)}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
              <span />
              <div className="mt-1.5 flex gap-3">{d.days.map((x) => <span key={x.day} className="flex-1 text-center text-xs text-ink-3">{fmt.date(x.day)}</span>)}</div>
            </div>
          )}
        </Card>

        <Card as="section" className="p-4">
          <h2 className="mb-3 font-bold">{t('db.byCat')}</h2>
          <ul className="space-y-2.5">
            {cats.map(([c, n]) => (
              <li key={c}>
                <div className="flex justify-between text-[15px]"><span>{CATEGORIES[c]?.[lang] ?? c}</span><span className="font-semibold tnum">{fmt.num(n)}</span></div>
                <div className="mt-1 h-2.5 rounded-full bg-sunken"><div className="h-full rounded-full" style={{ width: `${(n / catMax) * 100}%`, background: SERIES.received }} /></div>
              </li>
            ))}
          </ul>
          <h2 className="mt-5 mb-2 font-bold">{t('db.byStatus')}</h2>
          <div className="flex flex-wrap gap-1.5">
            {statuses.map(([s, n]) => <span key={s} className="rounded-md bg-sunken px-2 py-0.5 text-sm"><span className="text-ink-2">{t(`status.${s}`)}</span> <span className="font-bold tnum">{fmt.num(n)}</span></span>)}
          </div>
        </Card>
      </div>

      <div className="px-4 pt-5 lg:px-8">
        <Card as="section" className="overflow-x-auto">
          <h2 className="border-b border-line px-4 py-3 font-bold">{t('ov.workload')}</h2>
          <table className="w-full text-left text-[15px] sm:text-base">
            <thead className="bg-sunken text-sm text-ink-2"><tr>{['wl.name', 'wl.open', 'wl.overdue', 'wl.returned', 'wl.week'].map((h, i) => <th key={h} className={cn('px-3 py-2 font-semibold sm:px-4', i > 0 && 'text-right')}>{t(h)}</th>)}</tr></thead>
            <tbody className="divide-y divide-line">
              {d.people.map((p) => (
                <tr key={p.id}><td className="px-3 py-2.5 sm:px-4 font-semibold">{names(p.id)}</td><td className="px-3 py-2.5 sm:px-4 text-right tnum">{fmt.num(p.open)}</td><td className={cn('px-3 py-2.5 sm:px-4 text-right tnum', p.overdue && 'font-bold text-danger')}>{fmt.num(p.overdue)}</td><td className="px-3 py-2.5 sm:px-4 text-right tnum">{fmt.num(p.returned)}</td><td className="px-3 py-2.5 sm:px-4 text-right tnum">{fmt.num(p.submitted7)}</td></tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    </div>
  );
}

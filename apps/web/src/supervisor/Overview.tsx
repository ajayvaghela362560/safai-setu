import { Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, BellRing, ClipboardCheck, Clock, Gavel, ListChecks, Siren } from 'lucide-react';
import { CLOCK_STOPPED } from '@safai/shared/domain/task-machine';
import { sortByPriority } from '@safai/shared/priority';
import { useMe, useNames } from '@/app/session';
import { CategoryIcon, ReasonChips, RiskBadge, StatusPill, useCategory } from '@/components/task';
import { Card, Empty, Spinner, type Tone } from '@/components/ui';
import { api } from '@/lib/api';
import { cn } from '@/lib/cn';
import { useT } from '@/lib/i18n';
import type { Task } from '@/lib/types';
import { PageHead, useDashboard } from './DeskLayout';

/** Where a task goes when a desk user clicks it, and what it is waiting for. */
export function deskTarget(t: Task): { to: string; why: string; search?: Record<string, string> } {
  if (['New', 'Reopened', 'Triaged'].includes(t.status)) return { to: '/desk/triage', why: 'ov.why.triage', search: { id: t.id } };
  if (t.status === 'Submitted') return { to: '/desk/verify', why: 'ov.why.verify', search: { id: t.id } };
  if (t.status === 'Appeal') return { to: '/desk/verify', why: 'ov.why.appeal', search: { id: t.id, tab: 'appeals' } };
  if (t.status === 'Returned') return { to: `/desk/task/${t.id}`, why: 'ov.why.returned' };
  return { to: `/desk/task/${t.id}`, why: 'ov.why.field' };
}

const riskRank = (t: Task) => (t.riskTier === 'high' ? 2 : t.riskTier === 'medium' ? 1 : 0);

export function Overview() {
  const { data: me } = useMe();
  const { t, fmt, lang } = useT();
  const names = useNames();
  const { cat } = useCategory();
  const dash = useDashboard();
  const open = useQuery({ queryKey: ['tasks', 'open'], queryFn: () => api<{ tasks: Task[]; serverTime: number }>('/tasks?view=open'), refetchInterval: 30_000 });
  if (!me) return null;
  const d = dash.data;
  const ward = me.masters.wards[0];
  const now = Date.now();
  const all = open.data?.tasks ?? [];
  // Waiting on the desk. Untriaged work blocks the field (nobody can start it), so it
  // comes first by the case-study priority rule; then handed-in work, risky evidence
  // first, oldest first. Two things jump the queue: an untriaged item with under
  // 3 h left, then a high-risk verification (possible fake or reused photo).
  const desk = all.filter((x) => ['New', 'Reopened', 'Triaged', 'Submitted', 'Appeal'].includes(x.status));
  const deskSorted = [
    ...sortByPriority(desk.filter((x) => !CLOCK_STOPPED.includes(x.status)), now),
    ...desk.filter((x) => CLOCK_STOPPED.includes(x.status)).sort((a, b) => riskRank(b) - riskRank(a) || (a.submittedAt ?? 0) - (b.submittedAt ?? 0)),
  ];
  deskSorted.sort((a, b) => urgency(b, now) - urgency(a, now)); // stable: keeps the order above within each level
  const field = sortByPriority(all.filter((x) => ['Assigned', 'Acknowledged', 'InProgress', 'Returned'].includes(x.status)), now);

  const kpis: { k: string; v?: number; tone: Tone; icon: typeof Clock; to: string; sub?: string }[] = [
    { k: 'kpi.overdue', v: d?.overdue, tone: 'red', icon: Siren, to: '/desk/dashboard' },
    { k: 'kpi.dueSoon', v: d?.dueSoon, tone: 'amber', icon: Clock, to: '/desk/dashboard' },
    { k: 'kpi.triage', v: d?.waitingTriage, tone: 'neutral', icon: ListChecks, to: '/desk/triage' },
    { k: 'kpi.verify', v: d?.waitingVerify, tone: 'blue', icon: ClipboardCheck, to: '/desk/verify', sub: d?.highRisk ? t('kpi.highRisk', { n: d.highRisk }) : undefined },
    { k: 'kpi.appeals', v: d?.waitingAppeal, tone: 'violet', icon: Gavel, to: '/desk/verify' },
    { k: 'kpi.escalated', v: d ? d.escalated.csi + d.escalated.dho : undefined, tone: 'red', icon: BellRing, to: '/desk/dashboard' },
  ];
  const toneText: Record<Tone, string> = { red: 'text-danger', amber: 'text-warn', blue: 'text-info', violet: 'text-violet', neutral: 'text-ink', green: 'text-ok', ai: 'text-ai' };

  return (
    <div>
      <PageHead title={t('ov.title')} sub={t('ov.asOf', { w: ward ? (lang === 'gu' ? ward.name_gu : ward.name_en) : '', t: fmt.time(d?.serverTime ?? now) })} />
      <div className="grid grid-cols-2 gap-2.5 px-4 sm:grid-cols-3 lg:grid-cols-6 lg:px-8">
        {kpis.map((k) => {
          const I = k.icon;
          return (
            <Link key={k.k} to={k.to} className="group">
              <Card className="h-full p-3.5 transition-colors group-hover:border-line-strong">
                <p className="flex items-center gap-1.5 text-sm font-semibold text-ink-2"><I className={cn('size-4', toneText[k.tone])} aria-hidden />{t(k.k)}</p>
                <p className={cn('mt-1 text-3xl font-bold tnum', (k.v ?? 0) > 0 ? toneText[k.tone] : 'text-ink-3')}>{k.v === undefined ? '–' : fmt.num(k.v)}</p>
                {k.sub && <p className="text-sm font-semibold text-danger">{k.sub}</p>}
              </Card>
            </Link>
          );
        })}
      </div>

      {open.isLoading ? <Spinner label={t('common.loading')} /> : (
        <div className="grid gap-5 px-4 pt-5 lg:grid-cols-2 lg:px-8">
          <Section title={t('ov.desk')} sub={t('ov.list')} tasks={deskSorted} now={now} names={names} cat={cat} desk />
          <Section title={t('ov.why.field')} sub={t('ov.list')} tasks={field} now={now} names={names} cat={cat} />
        </div>
      )}

      {d && (
        <div className="px-4 pt-5 lg:px-8">
          <Card as="section" className="overflow-hidden">
            <h2 className="border-b border-line px-4 py-3 font-bold">{t('ov.workload')}</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[15px] sm:text-base">
                <thead className="bg-sunken text-sm text-ink-2">
                  <tr>{['wl.name', 'wl.open', 'wl.overdue', 'wl.returned', 'wl.week'].map((h, i) => <th key={h} className={cn('px-3 py-2 font-semibold sm:px-4', i > 0 && 'text-right')}>{t(h)}</th>)}</tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {d.people.map((p) => (
                    <tr key={p.id}>
                      <td className="px-3 py-2.5 sm:px-4 font-semibold">{names(p.id)}</td>
                      <td className="px-3 py-2.5 sm:px-4 text-right tnum">{fmt.num(p.open)}</td>
                      <td className={cn('px-3 py-2.5 sm:px-4 text-right tnum', p.overdue > 0 && 'font-bold text-danger')}>{fmt.num(p.overdue)}</td>
                      <td className={cn('px-3 py-2.5 sm:px-4 text-right tnum', p.returned > 0 && 'font-bold text-warn')}>{fmt.num(p.returned)}</td>
                      <td className="px-3 py-2.5 sm:px-4 text-right tnum">{fmt.num(p.submitted7)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

/** Overdue or nearly due untriaged work jumps the queue; everything else keeps its order. */
function urgency(x: Task, now: number) {
  const left = x.dueAt - now;
  if (!CLOCK_STOPPED.includes(x.status) && left < 3 * 3600_000) return 2;
  if (x.status === 'Submitted' && x.riskTier === 'high') return 1;
  return 0;
}

function Section({ title, sub, tasks, now, names, cat, desk }: {
  title: string; sub: string; tasks: Task[]; now: number; names: (id: string | null) => string; cat: (c: Task['category']) => string; desk?: boolean;
}) {
  const { t } = useT();
  return (
    <Card as="section" className="overflow-hidden">
      <div className="flex items-baseline justify-between border-b border-line px-4 py-3">
        <h2 className="font-bold">{title}</h2>
        <span className="text-sm text-ink-3">{sub}</span>
      </div>
      {!tasks.length ? <Empty icon={<ClipboardCheck className="size-7" />} title={t('ov.empty')} /> : (
        <ol className="divide-y divide-line">
          {tasks.slice(0, 8).map((x, i) => {
            const target = deskTarget(x);
            return (
              <li key={x.id}>
                <Link to={target.to} search={target.search} className="flex items-start gap-3 px-4 py-3 hover:bg-sunken">
                  <span className="mt-0.5 w-5 text-right text-sm font-bold text-ink-3 tnum">{i + 1}</span>
                  <CategoryIcon c={x.category} className="mt-0.5 text-ink-2" />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="font-bold">{cat(x.category)}</span>
                      <StatusPill status={x.status} />
                      {desk && x.status === 'Submitted' && <RiskBadge tier={x.riskTier} />}
                    </div>
                    <p className="truncate text-[15px] text-ink-2">{x.landmark}</p>
                    <p className="text-sm text-ink-3">{x.displayNo} · {t(target.why)}{x.mukadamId ? ` · ${names(x.mukadamId)}` : ''}</p>
                    <ReasonChips task={x} now={now} />
                  </div>
                  <ArrowRight className="mt-1 size-4 shrink-0 text-ink-3" aria-hidden />
                </Link>
              </li>
            );
          })}
        </ol>
      )}
    </Card>
  );
}

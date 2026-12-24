import { useState } from 'react';
import { Link, useParams, useRouter } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { Archive, ChevronLeft, CloudOff, Hash, Link2, ShieldCheck, ShieldX, TriangleExclamationPoint } from 'lucide-react';
import { useMe, useNames, useReasonLabel } from '@/app/session';
import { CategoryIcon, FlagChips, Photo, ReasonChips, RowLink, SourceBadge, StatusPill, useCategory } from '@/components/task';
import { Button, Card, Chip, Empty, Field, inputCls, Sheet, Spinner, toast } from '@/components/ui';
import { api } from '@/lib/api';
import { cn } from '@/lib/cn';
import { hasKey, useT } from '@/lib/i18n';
import type { TaskDetail } from '@/lib/types';
import { PageHead } from './DeskLayout';
import { useAct, useDeskList } from './Triage';

const reasonKind = (kind: string) =>
  kind === 'task.decline' ? 'decline' : kind.startsWith('verify') ? 'return' : kind === 'triage.transfer' ? 'transfer' : 'file';

/** W7: everything about one task, with its append-only, hash-chained history. */
export function TaskPage() {
  const { id } = useParams({ from: '/desk/task/$id' });
  const { data: me } = useMe();
  const { t, fmt } = useT();
  const { cat, sev } = useCategory();
  const names = useNames();
  const reason = useReasonLabel();
  const router = useRouter();
  const q = useQuery({ queryKey: ['task', id], queryFn: () => api<TaskDetail>(`/tasks/${id}`) });
  const act = useAct();
  const [sheet, setSheet] = useState<null | 'close' | 'reopen'>(null);
  const [text, setText] = useState('');
  if (q.isLoading || !me) return <Spinner label={t('common.loading')} />;
  const d = q.data;
  if (!d) return <Empty icon={<TriangleExclamationPoint className="size-7" />} title={t('task.notFound')} />;
  const task = d.task;
  const verifier = me.user.roles.some((r) => r === 'SI' || r === 'CHIEF_SI');
  const canClose = task.status === 'Verified' && me.user.roles.some((r) => ['SSI', 'SI', 'CHIEF_SI'].includes(r));
  const canReopen = task.status === 'Closed' && verifier;

  return (
    <div className="pb-8">
      <div className="px-4 pt-3 lg:px-8">
        <button onClick={() => router.history.back()} className="inline-flex min-h-11 items-center gap-1 rounded-lg px-2 font-semibold text-ink-2 hover:bg-sunken"><ChevronLeft className="size-5" />{t('nav.back')}</button>
      </div>
      <PageHead
        title={`${cat(task.category)} · ${task.displayNo}`}
        sub={task.landmark ?? ''}
        right={<div className="flex flex-wrap gap-2">
          {canClose && <Button onClick={() => { setText(task.externalRef ?? ''); setSheet('close'); }} icon={<Archive className="size-4" />}>{t('tk.closeCms')}</Button>}
          {canReopen && <Button variant="secondary" onClick={() => { setText(''); setSheet('reopen'); }}>{t('tk.reopen')}</Button>}
        </div>}
      />
      <div className="grid gap-5 px-4 lg:grid-cols-[1fr_1.1fr] lg:px-8">
        <div className="space-y-4">
          <Card className="space-y-3 p-4">
            <div className="flex flex-wrap items-center gap-2"><CategoryIcon c={task.category} /><StatusPill status={task.status} />{task.severity && <Chip>{sev(task.severity)}</Chip>}<SourceBadge source={task.source} /></div>
            <ReasonChips task={task} now={Date.now()} />
            {!!d.flags.length && <FlagChips flags={d.flags} />}
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[15px]">
              {task.externalRef && <><dt className="text-ink-3">{t('tk.ext')}</dt><dd className="font-semibold">{task.externalRef}</dd></>}
              <dt className="text-ink-3">{t('task.received')}</dt><dd>{fmt.dateTime(task.receivedAt)}</dd>
              <dt className="text-ink-3">{t('task.due')}</dt><dd>{fmt.dateTime(task.dueAt)}</dd>
              {task.reporterId && <><dt className="text-ink-3">{t('tk.reporter')}</dt><dd>{names(task.reporterId)}</dd></>}
              {task.mukadamId && <><dt className="text-ink-3">{t('tk.assigned')}</dt><dd>{names(task.mukadamId)}</dd></>}
            </dl>
            {task.instruction && <p className="rounded-lg bg-sunken p-3 text-[15px]">{task.instruction}</p>}
          </Card>
          {d.openProposals > 0 && <p className="flex items-center gap-2 rounded-lg bg-violet-soft p-3 text-sm font-semibold text-violet"><CloudOff className="size-4" />{t('tk.proposals', { n: d.openProposals })}</p>}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {d.photos.map((p) => (
              <figure key={p.id} className="overflow-hidden rounded-xl border border-line bg-surface">
                <Photo id={p.id} alt={p.kind} className="aspect-[4/3] w-full" />
                <figcaption className="px-2 py-1.5 text-xs leading-snug">
                  <span className="font-bold">{t(p.kind === 'before' ? 'vf.before' : p.kind === 'after' ? 'vf.after' : 'cam.report')}</span>
                  {p.evidenceState === 'unattached' && <span className="ml-1 font-semibold text-violet">· {t('tk.unattached')}</span>}
                  <span className="block text-ink-3">{fmt.dateTime(p.takenAt)} · ±{fmt.dist(p.accuracyM ?? 0)} · #{p.sha256.slice(0, 8)}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>

        <Card as="section" className="p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold">{t('hi.title')}</h2>
            <Chip tone={d.chain.ok ? 'green' : 'red'} icon={d.chain.ok ? <ShieldCheck className="size-4" /> : <ShieldX className="size-4" />}>
              {d.chain.ok ? t('hi.ok', { n: d.chain.events }) : t('hi.broken', { n: d.chain.brokenAt ?? 0 })}
            </Chip>
          </div>
          <ol className="relative space-y-0">
            {d.events.map((e, i) => (
              <li key={e.id} className="relative flex gap-3 pb-4">
                {i < d.events.length - 1 && <span className="absolute top-6 left-[11px] h-full w-0.5 bg-line" aria-hidden />}
                <span className={cn('relative z-10 mt-1 grid size-6 shrink-0 place-items-center rounded-full border-2 bg-surface text-[11px] font-bold tnum',
                  e.kind.startsWith('verify') || e.kind.startsWith('appeal') ? 'border-info text-info' : e.kind.startsWith('task.') ? 'border-brand text-brand' : 'border-line-strong text-ink-3')}>{e.seq}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold leading-snug">{hasKey(`ev.${e.kind}`) ? t(`ev.${e.kind}`) : e.kind}{e.to && e.from !== e.to && <>{' '}<span className="ml-1 align-middle"><StatusPill status={e.to} /></span></>}</p>
                  <p className="text-sm text-ink-3">
                    {fmt.dateTime(e.serverTime)} · {e.actorId === 'system' ? t('hi.system') : names(e.actorId)}{e.actorRole !== 'SYSTEM' && hasKey(`role.${e.actorRole}`) ? ` (${t(`role.${e.actorRole}`)})` : ''}
                    {e.deviceCreatedAt && Math.abs(e.serverTime - e.deviceCreatedAt) > 60_000 ? ` · ${t('hi.device', { t: fmt.dateTime(e.deviceCreatedAt) })}` : ''}
                  </p>
                  {(e.reasonCode || e.note) && (
                    <p className="mt-1 rounded-md bg-sunken px-2.5 py-1.5 text-[15px]">
                      {e.reasonCode && <span className="font-semibold">{e.kind === 'reopen' ? t('chip.reopened', { n: Number(e.reasonCode.slice(1)) || 1 }) : reason(reasonKind(e.kind), e.reasonCode)}{e.note ? ' — ' : ''}</span>}
                      {e.note}
                    </p>
                  )}
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {e.lateSync && <Chip tone="amber">{t('chip.lateSync')}</Chip>}
                    {e.clockJump && <Chip tone="amber">{t('flag.clock_jump')}</Chip>}
                    {typeof e.payload?.override === 'string' && <Chip tone="red">override: {e.payload.override}</Chip>}
                    {typeof e.payload?.into === 'string' && <Link to="/desk/task/$id" params={{ id: e.payload.into }} className="inline-flex items-center gap-1 text-sm font-semibold text-info underline"><Link2 className="size-3.5" />{String(e.payload.intoNo ?? '')}</Link>}
                    {typeof e.payload?.merged === 'string' && <Link to="/desk/task/$id" params={{ id: e.payload.merged }} className="inline-flex items-center gap-1 text-sm font-semibold text-info underline"><Link2 className="size-3.5" />{String(e.payload.mergedNo ?? '')}</Link>}
                    <span className="inline-flex items-center gap-0.5 font-mono text-xs text-ink-3" title="SHA-256"><Hash className="size-3" />{e.hash}</span>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </Card>
      </div>

      <Sheet open={!!sheet} onClose={() => setSheet(null)} title={sheet === 'close' ? t('tk.closeCms') : t('tk.reopen')}
        footer={<Button block size="lg" loading={act.isPending} disabled={sheet === 'reopen' && text.trim().length < 3} onClick={async () => {
          await act.mutateAsync({ path: `/tasks/${id}/${sheet}`, body: sheet === 'close' ? { version: task.version, cmsRef: text || undefined } : { version: task.version, reason: text.trim() } });
          toast(t('tk.done')); setSheet(null);
        }}>{t('common.save')}</Button>}>
        <Field label={sheet === 'close' ? t('tk.cmsRef') : t('tk.reopenWhy')}><textarea className={inputCls} rows={2} value={text} onChange={(e) => setText(e.target.value)} /></Field>
      </Sheet>
    </div>
  );
}

export function Closed() {
  const { t, fmt } = useT();
  const { cat } = useCategory();
  const router = useRouter();
  const list = useDeskList('closed');
  const all = list.data?.tasks ?? [];
  // Route R1: verified work still has to be closed in the CMS by a person.
  const groups = [
    { key: 'cms', title: t('cl.toClose'), sub: t('cl.toCloseSub'), tasks: all.filter((x) => x.status === 'Verified') },
    { key: 'done', title: t('cl.done'), sub: '', tasks: all.filter((x) => x.status !== 'Verified') },
  ].filter((g) => g.tasks.length);
  return (
    <div className="pb-6">
      <PageHead title={t('nav.closed')} />
      <div className="space-y-5 px-4 lg:px-8">
        {list.isLoading ? <Spinner label={t('common.loading')} /> : !all.length ? <Empty icon={<Archive className="size-7" />} title={t('cl.empty')} /> : groups.map((g) => (
          <Card as="section" key={g.key} className="overflow-hidden">
            <div className="border-b border-line px-4 py-3">
              <h2 className="font-bold">{g.title} <span className="font-semibold text-ink-3 tnum">· {fmt.num(g.tasks.length)}</span></h2>
              {g.sub && <p className="text-sm text-ink-3">{g.sub}</p>}
            </div>
            <ol>
              {g.tasks.map((x) => (
                <li key={x.id}>
                  <RowLink onClick={() => router.navigate({ to: '/desk/task/$id', params: { id: x.id } })}>
                    <div className="flex flex-wrap items-center gap-2">
                      <CategoryIcon c={x.category} className="size-4 text-ink-2" /><span className="font-bold">{cat(x.category)}</span><StatusPill status={x.status} />
                      <span className="ml-auto text-xs text-ink-3 tnum">{x.displayNo} · {fmt.date(x.updatedAt)}</span>
                    </div>
                    <p className="mt-0.5 truncate text-[15px] text-ink-2">{x.landmark}{x.externalRef ? ` · ${x.externalRef}` : ''}</p>
                  </RowLink>
                </li>
              ))}
            </ol>
          </Card>
        ))}
      </div>
    </div>
  );
}

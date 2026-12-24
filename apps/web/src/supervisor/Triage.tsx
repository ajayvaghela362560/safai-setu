import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearch } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRightLeft, ChevronLeft, CloudOff, FileX, History, Merge, RotateCcw, TriangleExclamationPoint, UserRound } from 'lucide-react';
import { CATEGORIES, type CategoryCode, type Severity } from '@safai/shared/categories';
import { useMe, useNames, useReasonLabel } from '@/app/session';
import { AiBox, AiTag, CategoryIcon, Photo, ReasonChips, RowLink, SourceBadge, StatusPill, useCategory } from '@/components/task';
import { Button, Card, Chip, Choice, Empty, Field, inputCls, Sheet, Spinner, toast } from '@/components/ui';
import { api, ApiError } from '@/lib/api';
import { cn } from '@/lib/cn';
import { useT } from '@/lib/i18n';
import type { Task, TaskDetail } from '@/lib/types';
import { PageHead, useDashboard } from './DeskLayout';

export function useDeskList(view: string) {
  return useQuery({ queryKey: ['tasks', view], queryFn: () => api<{ tasks: Task[] }>(`/tasks?view=${view}`), refetchInterval: 30_000 });
}

export function useAct() {
  const qc = useQueryClient();
  const { t } = useT();
  return useMutation({
    mutationFn: ({ path, body }: { path: string; body: unknown }) => api<{ version: number; status: string }>(path, { body, idem: true }),
    onSettled: () => qc.invalidateQueries(),
    onError: (e) => toast(t(`err.${e instanceof ApiError ? e.code : 'generic'}`), 'error'),
  });
}

/** Two-pane queue on desktop, list-then-detail on phones. Selection lives in ?id= so it survives refresh. */
export function SplitView({ list, detail, selected, emptyPick }: { list: React.ReactNode; detail: React.ReactNode; selected: boolean; emptyPick: string }) {
  return (
    <div className="lg:grid lg:grid-cols-[minmax(320px,400px)_1fr] lg:gap-5 lg:px-8">
      <div className={cn(selected && 'hidden lg:block')}>
        <Card className="overflow-hidden rounded-none border-x-0 lg:rounded-[var(--radius-card)] lg:border-x">{list}</Card>
      </div>
      <div className={cn(!selected && 'hidden lg:block')}>
        {selected ? detail : <Card className="grid min-h-80 place-items-center p-8 text-ink-3">{emptyPick}</Card>}
      </div>
    </div>
  );
}

export function Triage() {
  const { t } = useT();
  const { cat } = useCategory();
  const search = useSearch({ strict: false }) as { id?: string };
  const nav = useNavigate();
  const list = useDeskList('triage');
  const now = Date.now();
  const tasks = list.data?.tasks ?? [];
  const select = (id?: string) => nav({ to: '/desk/triage', search: id ? { id } : {} });
  return (
    <div>
      <PageHead step={`${t('step1')} · ${t('step2')}`} title={t('tr.title')} sub={t('tr.sub')} />
      <SplitView
        selected={!!search.id}
        emptyPick={t('tr.pick')}
        list={list.isLoading ? <Spinner label={t('common.loading')} /> : !tasks.length ? <Empty icon={<FileX className="size-7" />} title={t('tr.empty')} /> : (
          <ol>
            {tasks.map((x) => (
              <li key={x.id}>
                <RowLink onClick={() => select(x.id)} active={x.id === search.id}>
                  <div className="flex items-center gap-2">
                    <CategoryIcon c={x.category} className="size-4 text-ink-2" />
                    <span className="font-bold">{cat(x.category)}</span>
                    <StatusPill status={x.status} />
                    <span className="ml-auto text-xs text-ink-3 tnum">{x.displayNo}</span>
                  </div>
                  <p className="mt-0.5 truncate text-[15px] text-ink-2">{x.landmark}</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    <ReasonChips task={x} now={now} />
                    {!!x.duplicates?.length && <Chip tone="violet" icon={<Merge className="size-3.5" />}>{t('tr.dup')}</Chip>}
                    {x.lastDeclineReason && <Chip tone="amber" icon={<RotateCcw className="size-3.5" />}>{t(`decline.${x.lastDeclineReason}`)}</Chip>}
                    {x.ai && x.ai.category !== x.category && <AiTag />}
                  </div>
                </RowLink>
              </li>
            ))}
          </ol>
        )}
        detail={search.id ? <TriageDetail key={search.id} id={search.id} onBack={() => select()} onDone={(next) => select(next)} nextId={nextOf(tasks, search.id)} /> : null}
      />
    </div>
  );
}

export const nextOf = (tasks: Task[], id: string) => {
  const i = tasks.findIndex((x) => x.id === id);
  return tasks[i + 1]?.id ?? tasks[i - 1]?.id;
};

function TriageDetail({ id, onBack, onDone, nextId }: { id: string; onBack: () => void; onDone: (next?: string) => void; nextId?: string }) {
  const { data: me } = useMe();
  const { t, fmt, lang } = useT();
  const { cat, sev } = useCategory();
  const names = useNames();
  const reason = useReasonLabel();
  const dash = useDashboard();
  const q = useQuery({ queryKey: ['task', id], queryFn: () => api<TaskDetail>(`/tasks/${id}`) });
  const act = useAct();
  const [category, setCategory] = useState<CategoryCode | null>(null);
  const [severity, setSeverity] = useState<Severity | null>(null);
  const [assignee, setAssignee] = useState<string | null>(null);
  const [instruction, setInstruction] = useState('');
  const [aiUsed, setAiUsed] = useState<boolean | null>(null);
  const [sheet, setSheet] = useState<null | 'file' | 'transfer'>(null);
  const [code, setCode] = useState<string | null>(null);

  const d = q.data;
  useEffect(() => {
    if (!d) return;
    setCategory(d.task.category);
    setSeverity(d.task.severity ?? 'M');
    setInstruction(d.drafts.instruction?.[lang] ?? '');
  }, [d, lang]);

  if (q.isLoading || !me) return <Spinner label={t('common.loading')} />;
  if (!d) return <Empty icon={<TriangleExclamationPoint className="size-7" />} title={t('task.notFound')} />;
  const task = d.task;
  const ai = d.ai.find((a) => a.step === 'triage')?.result as { category: CategoryCode; severity: Severity; confidence: number; why: string[] } | undefined;
  const aiModel = d.ai.find((a) => a.step === 'triage')?.model;
  const dups = d.duplicates.filter((x) => x.status === 'suggested');
  const mukadams = me.masters.staff.filter((s) => s.role === 'MUKADAM');
  const load = (uid: string) => dash.data?.people.find((p) => p.id === uid)?.open ?? 0;
  const declined = task.lastDeclineReason ? d.events.filter((e) => e.kind === 'task.decline').at(-1) : null;
  const report = d.photos.find((p) => p.kind === 'report');
  const isTriaged = task.status === 'Triaged';

  async function run(path: string, body: Record<string, unknown>, msg: string) {
    await act.mutateAsync({ path, body: { version: task.version, ...body } });
    toast(msg);
    onDone(nextId);
  }

  const accept = () => {
    if (!assignee) return;
    const name = names(assignee);
    if (isTriaged) return run(`/tasks/${id}/assign`, { assigneeId: assignee, instruction }, t('tr.doneAccept', { no: task.displayNo, n: name }));
    return run(`/tasks/${id}/triage`, { action: 'accept', category, severity, assigneeId: assignee, instruction, aiAccepted: aiUsed ?? (ai ? ai.category === category && ai.severity === severity : undefined) }, t('tr.doneAccept', { no: task.displayNo, n: name }));
  };

  return (
    <div className="space-y-4 px-4 pb-6 lg:px-0">
      <div className="flex items-center gap-2">
        <button onClick={onBack} className="inline-flex min-h-11 items-center gap-1 rounded-lg px-2 font-semibold text-ink-2 hover:bg-sunken lg:hidden"><ChevronLeft className="size-5" />{t('nav.back')}</button>
        <Link to="/desk/task/$id" params={{ id }} className="ml-auto inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-ink-2 hover:bg-sunken"><History className="size-4" />{t('common.history')}</Link>
      </div>
      <Card className="overflow-hidden">
        <div className="grid gap-4 p-4 sm:grid-cols-[240px_1fr]">
          <Photo id={report?.id ?? null} alt={cat(task.category)} className="aspect-[4/3] w-full rounded-lg" size="orig" />
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold">{cat(task.category)}</h2>
              <StatusPill status={task.status} />
              <span className="text-sm text-ink-3 tnum">{task.displayNo}</span>
            </div>
            <p className="text-[17px]">{task.landmark}</p>
            {task.description && <p className="text-ink-2">“{task.description}”</p>}
            <ReasonChips task={task} now={Date.now()} />
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 pt-1 text-sm">
              <dt className="text-ink-3">{t('task.source')}</dt><dd className="flex items-center gap-2"><SourceBadge source={task.source} />{task.externalRef ?? (task.reporterId ? names(task.reporterId) : '')}</dd>
              <dt className="text-ink-3">{t('task.received')}</dt><dd>{fmt.dateTime(task.receivedAt)}</dd>
              <dt className="text-ink-3">{t('task.due')}</dt><dd>{fmt.dateTime(task.dueAt)}</dd>
            </dl>
          </div>
        </div>
        {task.lateSync && (
          <p className="flex items-start gap-2 border-t border-line bg-warn-soft px-4 py-2.5 text-sm font-semibold text-warn">
            <CloudOff className="mt-0.5 size-4 shrink-0" />
            {t('tr.late', { t: fmt.dateTime(task.receivedAt), s: fmt.dateTime(d.events[0]?.serverTime ?? task.createdAt) })}
          </p>
        )}
      </Card>

      {declined && (
        <Card className="border-warn/40 bg-warn-soft p-4">
          <p className="font-bold text-warn">{t('tr.declined', { r: reason('decline', task.lastDeclineReason) })} · {names(declined.actorId)}</p>
          {declined.note && <p className="mt-1 text-ink-2">“{declined.note}”</p>}
          {typeof declined.payload?.rerouteTo === 'string' && <p className="mt-1 text-sm text-ink-2">{t('tr.reroute', { d: reason('transfer', declined.payload.rerouteTo as string) })}</p>}
        </Card>
      )}

      {dups.map((x) => (
        <Card key={x.candidateId} className="border-violet/40 p-4">
          <p className="flex items-center gap-2 font-bold text-violet"><Merge className="size-5" />{t('tr.dup')}</p>
          <p className="mt-1">{t('tr.dupBody', { no: x.otherNo, m: Math.round(x.distanceM), h: x.hoursApart, s: t(`status.${x.otherStatus}`) })}</p>
          <p className="text-sm text-ink-3">{x.otherLandmark} · {t('tr.dupNote')}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="secondary" loading={act.isPending} icon={<Merge className="size-4" />}
              onClick={() => run(`/tasks/${id}/triage`, { action: 'merge', mergeInto: x.otherId, reason: 'duplicate' }, t('tr.doneMerge', { no: task.displayNo }))}>{t('tr.merge', { no: x.otherNo })}</Button>
            <Button variant="ghost" onClick={async () => { await act.mutateAsync({ path: `/duplicates/${x.candidateId}/dismiss`, body: {} }); }}>{t('tr.notDup')}</Button>
          </div>
        </Card>
      ))}

      {ai && !isTriaged && (
        <AiBox>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <AiTag />
            <span className="text-sm text-ink-3">{t('ai.model', { m: aiModel ?? '' })}</span>
          </div>
          <p className="mt-2 text-lg font-bold">{cat(ai.category)} · {sev(ai.severity)} <span className="text-base font-semibold text-ai">· {t('ai.conf', { p: Math.round(ai.confidence * 100) })}</span></p>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {ai.why.map((w) => <Chip key={w} tone="ai">{t(w.startsWith('kw:') && w !== 'kw:large' ? 'ai.why.kw' : `ai.why.${w}`)}</Chip>)}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Button variant="secondary" size="sm" onClick={() => { setCategory(ai.category); setSeverity(ai.severity); setAiUsed(true); }}>
              {aiUsed ? t('ai.used') : t('ai.use')}
            </Button>
            <span className="text-sm text-ink-3">{t('ai.note')}</span>
          </div>
        </AiBox>
      )}

      <Card className="space-y-4 p-4">
        {!isTriaged && (
          <>
            <div>
              <p className="mb-2 font-bold">{t('tr.type')}</p>
              <Choice name="cat" cols={2} value={category} onChange={(v) => { setCategory(v); setAiUsed(ai ? v === ai.category && severity === ai.severity : null); }}
                options={(Object.keys(CATEGORIES) as CategoryCode[]).map((c) => ({ value: c, label: CATEGORIES[c][lang], icon: <CategoryIcon c={c} className="text-brand" /> }))} />
            </div>
            <div>
              <p className="mb-2 font-bold">{t('tr.size')}</p>
              <Choice name="sev" cols={3} value={severity} onChange={(v) => { setSeverity(v); setAiUsed(ai ? category === ai.category && v === ai.severity : null); }}
                options={(['S', 'M', 'L'] as const).map((s) => ({ value: s, label: sev(s) }))} />
            </div>
          </>
        )}
        <div>
          <p className="mb-2 font-bold">{t('tr.assignTo')}</p>
          <Choice name="who" cols={2} value={assignee} onChange={setAssignee}
            options={mukadams.map((m) => ({
              value: m.id, label: lang === 'gu' ? m.name : m.name_en, icon: <UserRound className="size-5 text-ink-3" />,
              sub: `${me.masters.beats.find((b) => b.id === m.scope_id)?.name ?? ''} · ${t('tr.openCount', { n: load(m.id) })}${task.lastDeclineReason && declined?.actorId === m.id ? ` · ${t('tr.declinedShort')}` : ''}`,
            }))} />
        </div>
        <Field label={t('tr.instruction')}>
          <div className="space-y-1.5">
            <textarea className={cn(inputCls, 'min-h-24')} value={instruction} onChange={(e) => setInstruction(e.target.value)} maxLength={500} />
            {d.drafts.instruction && <p className="flex items-center gap-2 text-sm text-ink-3"><AiTag />{t('tr.instructionAi')}</p>}
          </div>
        </Field>
        <div className="flex flex-wrap gap-2 border-t border-line pt-4">
          <Button size="lg" disabled={!assignee || !category} loading={act.isPending} onClick={accept}>{isTriaged ? t('tr.assign') : t('tr.accept')}</Button>
          <Button size="lg" variant="secondary" icon={<FileX className="size-4" />} onClick={() => { setCode(null); setSheet('file'); }}>{t('tr.file')}</Button>
          <Button size="lg" variant="secondary" icon={<ArrowRightLeft className="size-4" />} onClick={() => { setCode(task.lastDeclineReason === 'needs_jcb' ? 'vehicle_dept' : task.category === 'dead_animal' ? 'dead_animal_unit' : null); setSheet('transfer'); }}>{t('tr.transfer')}</Button>
        </div>
      </Card>

      <Sheet open={!!sheet} onClose={() => setSheet(null)} title={sheet === 'file' ? t('tr.file') : t('tr.transfer')}
        footer={<Button block size="lg" disabled={!code} loading={act.isPending} variant={sheet === 'file' ? 'danger' : 'primary'} onClick={async () => {
          if (!code) return;
          if (sheet === 'file') await run(`/tasks/${id}/triage`, { action: 'file', reason: code }, t('tr.doneFile', { no: task.displayNo }));
          else await run(`/tasks/${id}/triage`, { action: 'transfer', reason: code, department: code }, t('tr.doneTransfer', { no: task.displayNo }));
          setSheet(null);
        }}>{sheet === 'file' ? t('tr.confirmFile') : t('tr.confirmTransfer')}</Button>}>
        <p className="mb-3 font-semibold">{sheet === 'file' ? t('tr.reason') : t('tr.dept')}</p>
        <Choice name="code" value={code} onChange={setCode}
          options={me.masters.reasons.filter((r) => r.kind === sheet).map((r) => ({ value: r.code, label: lang === 'gu' ? r.label_gu : r.label_en }))} />
      </Sheet>
    </div>
  );
}

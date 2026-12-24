import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearch } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { Check, ChevronLeft, ClipboardCheck, FileX, Gavel, History, Lock, RotateCcw, TriangleExclamationPoint } from 'lucide-react';
import { RULES } from '@safai/shared/rules';
import { useMe, useNames, useReasonLabel } from '@/app/session';
import { AiBox, AiTag, CategoryIcon, FlagChips, Photo, RiskBadge, RowLink, StatusPill, useCategory } from '@/components/task';
import { Button, Card, Choice, Empty, Field, inputCls, Sheet, Spinner, toast } from '@/components/ui';
import { api, mediaUrl } from '@/lib/api';
import { cn } from '@/lib/cn';
import { useT } from '@/lib/i18n';
import type { TaskDetail } from '@/lib/types';
import { PageHead } from './DeskLayout';
import { nextOf, SplitView, useAct, useDeskList } from './Triage';

export function Verify() {
  const { t, fmt } = useT();
  const { cat } = useCategory();
  const names = useNames();
  const search = useSearch({ strict: false }) as { id?: string; tab?: string };
  const nav = useNavigate();
  const tab = search.tab === 'appeals' ? 'appeals' : 'verify';
  const list = useDeskList(tab);
  const other = useDeskList(tab === 'verify' ? 'appeals' : 'verify');
  const tasks = list.data?.tasks ?? [];
  const counts = { verify: (tab === 'verify' ? list : other).data?.tasks.length, appeals: (tab === 'appeals' ? list : other).data?.tasks.length };
  const select = (id?: string, tb = tab) => nav({ to: '/desk/verify', search: { ...(id ? { id } : {}), ...(tb === 'appeals' ? { tab: 'appeals' } : {}) } });
  return (
    <div>
      <PageHead step={t('step3')} title={t('vf.title')} sub={t('vf.sub')} />
      <div className="mb-3 flex gap-2 px-4 lg:px-8" role="tablist">
        {(['verify', 'appeals'] as const).map((k) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => select(undefined, k)}
            className={cn('inline-flex min-h-11 items-center gap-2 rounded-lg px-4 font-semibold', tab === k ? 'bg-ink text-white' : 'bg-surface text-ink-2 border border-line hover:bg-sunken')}>
            {k === 'verify' ? <ClipboardCheck className="size-4" /> : <Gavel className="size-4" />}
            {t(k === 'verify' ? 'vf.queue' : 'vf.appeals')}
            {counts[k] !== undefined && <span className="tnum">{fmt.num(counts[k]!)}</span>}
          </button>
        ))}
      </div>
      <SplitView
        selected={!!search.id}
        emptyPick={t('vf.pick')}
        list={list.isLoading ? <Spinner label={t('common.loading')} /> : !tasks.length ? <Empty icon={<ClipboardCheck className="size-7" />} title={t('vf.empty')} /> : (
          <ol>
            {tasks.map((x) => (
              <li key={x.id}>
                <RowLink onClick={() => select(x.id)} active={x.id === search.id}>
                  <div className="flex items-center gap-2">
                    <CategoryIcon c={x.category} className="size-4 text-ink-2" />
                    <span className="font-bold">{cat(x.category)}</span>
                    {tab === 'verify' ? <RiskBadge tier={x.riskTier} /> : <StatusPill status={x.status} />}
                    <span className="ml-auto text-xs text-ink-3 tnum">{x.displayNo}</span>
                  </div>
                  <p className="mt-0.5 truncate text-[15px] text-ink-2">{x.landmark}</p>
                  <p className="text-sm text-ink-3">{names(x.mukadamId)}{x.submittedAt ? ` · ${fmt.ago(x.submittedAt)}` : ''}</p>
                  {!!x.flags?.length && <div className="mt-1.5"><FlagChips flags={x.flags.filter((f) => f.level !== 'info')} /></div>}
                </RowLink>
              </li>
            ))}
          </ol>
        )}
        detail={search.id ? <VerifyDetail key={search.id} id={search.id} appeal={tab === 'appeals'} onBack={() => select()} onDone={() => select(nextOf(tasks, search.id!))} /> : null}
      />
    </div>
  );
}

function VerifyDetail({ id, appeal, onBack, onDone }: { id: string; appeal: boolean; onBack: () => void; onDone: () => void }) {
  const { data: me } = useMe();
  const { t, fmt, lang } = useT();
  const { cat } = useCategory();
  const names = useNames();
  const reason = useReasonLabel();
  const q = useQuery({ queryKey: ['task', id], queryFn: () => api<TaskDetail>(`/tasks/${id}`) });
  const act = useAct();
  const [aiAgreed, setAiAgreed] = useState<boolean | null>(null);
  const [audit, setAudit] = useState(false);
  const [override, setOverride] = useState('');
  const [sheet, setSheet] = useState<null | 'return' | 'file'>(null);
  const [code, setCode] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [zoom, setZoom] = useState<string | null>(null);
  const [apNote, setApNote] = useState('');
  const d = q.data;
  useEffect(() => { if (d?.drafts.returnReason) { setCode(d.drafts.returnReason.code); setText(d.drafts.returnReason.text); } }, [d]);
  if (q.isLoading || !me) return <Spinner label={t('common.loading')} />;
  if (!d) return <Empty icon={<TriangleExclamationPoint className="size-7" />} title={t('task.notFound')} />;
  const task = d.task;
  const before = d.photos.filter((p) => p.kind === 'before' && p.evidenceState === 'attached').at(-1);
  const after = d.photos.filter((p) => p.kind === 'after' && p.evidenceState === 'attached').at(-1);
  const ck = d.checks;
  const ai = ck?.ai;
  const blocked = d.can.approveNeedsOverride;
  const reusedFlag = d.flags.find((f) => f.code === 'photo_reused');
  const locked = !appeal && !d.can.verify;
  const lastReturn = d.verifications.filter((v) => v.decision === 'return').at(-1);
  const openAppeal = d.appeals.find((a) => !a.decided_at);

  async function decide(decision: 'approve' | 'return' | 'file') {
    await act.mutateAsync({
      path: `/tasks/${id}/verify`,
      body: {
        decision, version: task.version, markAudit: audit || undefined, aiAgreed: aiAgreed ?? undefined,
        reasonCode: decision === 'approve' ? undefined : code ?? undefined,
        reason: decision === 'approve' ? undefined : text || undefined,
        overrideReason: decision === 'approve' && blocked ? override : undefined,
      },
    });
    toast(t(decision === 'approve' ? 'vf.doneApprove' : decision === 'return' ? 'vf.doneReturn' : 'vf.doneFile', { no: task.displayNo }));
    setSheet(null);
    onDone();
  }

  const row = (label: string, value: React.ReactNode, ok: boolean | null) => (
    <tr>
      <th scope="row" className="py-2.5 pr-3 text-left font-normal text-ink-2">{label}</th>
      <td className="py-2.5 text-right font-semibold">
        <span className="inline-flex items-center gap-1.5">
          {value}
          {ok === true && <Check className="size-4 text-ok" aria-label="ok" />}
          {ok === false && <TriangleExclamationPoint className="size-4 text-danger" aria-label="flag" />}
        </span>
      </td>
    </tr>
  );

  return (
    <div className="space-y-4 px-4 pb-6 lg:px-0">
      <div className="flex items-center gap-2">
        <button onClick={onBack} className="inline-flex min-h-11 items-center gap-1 rounded-lg px-2 font-semibold text-ink-2 hover:bg-sunken lg:hidden"><ChevronLeft className="size-5" />{t('nav.back')}</button>
        <div className="min-w-0">
          <h2 className="flex flex-wrap items-center gap-2 text-xl font-bold"><CategoryIcon c={task.category} />{cat(task.category)} <span className="text-sm font-semibold text-ink-3 tnum">{task.displayNo}</span></h2>
          <p className="truncate text-ink-2">{task.landmark} · {names(task.mukadamId)}</p>
        </div>
        <Link to="/desk/task/$id" params={{ id }} className="ml-auto inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-ink-2 hover:bg-sunken"><History className="size-4" />{t('common.history')}</Link>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {([['vf.before', before], ['vf.after', after]] as const).map(([label, ph]) => (
          <figure key={label} className="overflow-hidden rounded-xl border border-line bg-surface">
            <button type="button" disabled={!ph} onClick={() => ph && setZoom(ph.id)} className="block w-full" aria-label={`${t(label)} · ${t('vf.tapFull')}`}>
              <Photo id={ph?.id ?? null} alt={t(label)} className="aspect-[4/3] w-full" />
            </button>
            <figcaption className="flex items-center justify-between gap-1 px-2.5 py-1.5 text-sm">
              <span className="font-bold">{t(label)}</span>
              {ph && <span className="text-ink-3 tnum">{fmt.time(ph.takenAt)} · ±{fmt.num(ph.accuracyM ?? 0)} {lang === 'gu' ? 'મી.' : 'm'}</span>}
            </figcaption>
          </figure>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <RiskBadge tier={d.riskTier} />
        <FlagChips flags={d.flags} />
      </div>

      <Card className="px-4 py-1">
        <h3 className="pt-3 font-bold">{t('vf.checks')}</h3>
        <table className="w-full text-[15px]">
          <tbody className="divide-y divide-line">
            {row(t('ck.distance'), ck?.distanceToBeforeM != null ? fmt.dist(ck.distanceToBeforeM) : t('ck.na'), ck?.distanceToBeforeM != null ? ck.distanceToBeforeM <= RULES.AFTER_MAX_DISTANCE_M : null)}
            {row(t('ck.gap'), ck?.timeGapMin != null ? fmt.dur(ck.timeGapMin) : t('ck.na'), ck?.timeGapMin != null ? ck.timeGapMin >= 3 : null)}
            {row(t('ck.gps'), after?.accuracyM != null ? `±${fmt.dist(after.accuracyM)}` : t('ck.na'), after?.accuracyM != null ? after.accuracyM <= RULES.GPS_RETAKE_ACCURACY_M : null)}
            {row(t('ck.hash'), reusedFlag ? t('ck.hashReused', { no: reusedFlag.ref ?? '' }) : t('ck.hashOk'), !reusedFlag)}
            {row(t('ck.alike'), ck?.nearDupBits != null ? t(ck.nearDupBits <= RULES.SAME_SCENE_HAMMING ? 'ck.alikeYes' : 'ck.alikeNo', { n: ck.nearDupBits }) : t('ck.na'), ck?.nearDupBits != null ? ck.nearDupBits > RULES.SAME_SCENE_HAMMING : null)}
            {row(t('ck.sync'), task.lateSync || after?.lateSync ? t('ck.syncLate') : t('ck.syncOk'), !(task.lateSync || after?.lateSync))}
          </tbody>
        </table>
      </Card>

      {ai && (
        <AiBox>
          <div className="flex flex-wrap items-center justify-between gap-2"><AiTag /><span className="text-sm text-ink-3">{t('ai.model', { m: ai.model })}</span></div>
          <p className="mt-2 font-semibold text-ink-2">{t('vf.ai')}</p>
          <p className="text-lg font-bold">
            {ai.garbageVisible ? t('vf.aiYes') : t('vf.aiNo')}
            <span className="ml-2 text-base font-semibold text-ai">{t('ai.conf', { p: Math.round((ai.garbageVisible ? 1 - ai.clearedP : ai.clearedP) * 100) })}</span>
          </p>
          {!!ai.why.length && <p className="text-sm text-ink-2">{ai.why.map((w) => t(`ai.why.${w}`)).join(' · ')}</p>}
          {!appeal && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold">{t('vf.aiAgree')}</span>
              {[true, false].map((v) => (
                <button key={String(v)} aria-pressed={aiAgreed === v} onClick={() => setAiAgreed(aiAgreed === v ? null : v)}
                  className={cn('min-h-10 rounded-lg border px-4 text-sm font-semibold', aiAgreed === v ? 'border-ai bg-ai text-white' : 'border-line-strong bg-surface hover:bg-sunken')}>
                  {t(v ? 'vf.yes' : 'vf.no')}
                </button>
              ))}
            </div>
          )}
          <p className="mt-2 text-xs text-ink-3">{t('ai.note')}</p>
        </AiBox>
      )}

      {appeal ? (
        <Card className="space-y-3 p-4">
          {lastReturn && <p className="text-ink-2">{t('ap.returnedFor', { r: reason('return', lastReturn.reason_code) })}{lastReturn.note ? ` — “${lastReturn.note}”` : ''} · {names(lastReturn.verifier_id)}</p>}
          {openAppeal && (
            <div className="rounded-lg bg-violet-soft p-3">
              <p className="font-bold text-violet">{t('ap.by', { n: names(openAppeal.raised_by) })} · {fmt.ago(openAppeal.raised_at)}</p>
              <p className="mt-1">“{openAppeal.note}”</p>
            </div>
          )}
          {!d.can.decideAppeal ? (
            <p className="flex items-center gap-2 rounded-lg bg-sunken p-3 font-semibold text-ink-2"><Lock className="size-4" />{t('ap.cannot')}</p>
          ) : (
            <>
              <Field label={t('ap.note')}><textarea className={inputCls} rows={2} value={apNote} onChange={(e) => setApNote(e.target.value)} /></Field>
              <div className="flex flex-wrap gap-2">
                <Button size="lg" disabled={apNote.trim().length < 3} loading={act.isPending} icon={<Check className="size-5" />}
                  onClick={async () => { await act.mutateAsync({ path: `/appeals/${id}/decide`, body: { decision: 'uphold', version: task.version, note: apNote.trim() } }); toast(t('ap.done')); onDone(); }}>{t('ap.uphold')}</Button>
                <Button size="lg" variant="secondary" disabled={apNote.trim().length < 3} loading={act.isPending} icon={<RotateCcw className="size-5" />}
                  onClick={async () => { await act.mutateAsync({ path: `/appeals/${id}/decide`, body: { decision: 'reject', version: task.version, note: apNote.trim() } }); toast(t('ap.done')); onDone(); }}>{t('ap.reject')}</Button>
              </div>
            </>
          )}
        </Card>
      ) : (
        <Card className="space-y-3 p-4">
          {locked && d.can.verifierIsExecutor && <p className="flex items-center gap-2 rounded-lg bg-sunken p-3 font-semibold text-ink-2"><Lock className="size-4" />{t('vf.executor')}</p>}
          {blocked && (
            <div className="space-y-2 rounded-lg border border-danger/40 bg-danger-soft p-3">
              <p className="flex items-center gap-2 font-bold text-danger"><Lock className="size-4" />{t('vf.blocked')}</p>
              <Field label={t('vf.override')}><textarea className={inputCls} rows={2} value={override} onChange={(e) => setOverride(e.target.value)} /></Field>
            </div>
          )}
          <label className="flex min-h-11 cursor-pointer items-center gap-3">
            <input type="checkbox" className="size-5 accent-[var(--color-brand)]" checked={audit} onChange={(e) => setAudit(e.target.checked)} />
            <span className="font-semibold">{t('vf.audit')}</span>
          </label>
          <div className="grid grid-cols-3 gap-2">
            <Button size="lg" disabled={locked || (blocked && override.trim().length < 5)} loading={act.isPending} icon={<Check className="size-5" />} onClick={() => decide('approve')}>{t('vf.approve')}</Button>
            <Button size="lg" variant="danger" disabled={locked} icon={<RotateCcw className="size-5" />} onClick={() => { if (d.drafts.returnReason) { setCode(d.drafts.returnReason.code); setText(d.drafts.returnReason.text); } setSheet('return'); }}>{t('vf.return')}</Button>
            <Button size="lg" variant="secondary" disabled={locked} icon={<FileX className="size-5" />} onClick={() => { setCode(null); setText(''); setSheet('file'); }}>{t('vf.file')}</Button>
          </div>
        </Card>
      )}

      <Sheet open={!!sheet} onClose={() => setSheet(null)} title={sheet === 'return' ? t('vf.returnReason') : t('vf.fileReason')}
        footer={<Button block size="lg" variant={sheet === 'return' ? 'danger' : 'secondary'} disabled={!code} loading={act.isPending} onClick={() => decide(sheet === 'return' ? 'return' : 'file')}>
          {sheet === 'return' ? t('vf.returnSend') : t('tr.confirmFile')}</Button>}>
        <div className="space-y-4">
          <Choice name="vcode" value={code} onChange={setCode}
            options={me.masters.reasons.filter((r) => r.kind === sheet).map((r) => ({ value: r.code, label: lang === 'gu' ? r.label_gu : r.label_en }))} />
          <Field label={sheet === 'return' ? t('vf.returnNote') : t('tr.reason')}>
            <textarea className={cn(inputCls, 'min-h-24')} value={text} onChange={(e) => setText(e.target.value)} maxLength={500} />
          </Field>
          {sheet === 'return' && d.drafts.returnReason && <p className="flex items-center gap-2 text-sm text-ink-3"><AiTag />{t('vf.returnDraft')}</p>}
        </div>
      </Sheet>

      <Sheet open={!!zoom} onClose={() => setZoom(null)} title={t('task.photos')}>
        {zoom && <img src={mediaUrl(zoom, 'orig')} alt="" className="w-full rounded-lg" />}
        <p className="mt-2 text-sm text-ink-3">{t('help.data2')}</p>
      </Sheet>
    </div>
  );
}


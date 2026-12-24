import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, Clock, Gavel, MapPin, MessageSquareText, RotateCcw, TriangleExclamationPoint } from 'lucide-react';
import { useMe, useReasonLabel } from '@/app/session';
import { CategoryIcon, Photo, ReasonChips, SourceBadge, StatusPill, useCategory } from '@/components/task';
import { Button, Card, Choice, Empty, Field, inputCls, Sheet, Spinner, toast } from '@/components/ui';
import { api } from '@/lib/api';
import { useT } from '@/lib/i18n';
import { enqueue, projectStatus, useSync } from '@/lib/outbox';
import type { TaskDetail as Detail } from '@/lib/types';
import { Camera, type Captured } from './Camera';
import { useToday } from './FieldApp';

export function FieldTask() {
  const { id } = useParams({ from: '/field/task/$id' });
  const { data: me } = useMe();
  const { t, fmt, lang } = useT();
  const { cat, sev } = useCategory();
  const reason = useReasonLabel();
  const today = useToday(me?.user.id);
  const items = useSync((s) => s.items);
  const online = useSync((s) => s.online);
  const task = today.data?.tasks.find((x) => x.id === id);
  const detail = useQuery({ queryKey: ['task', id], queryFn: () => api<Detail>(`/tasks/${id}`), enabled: online && !!task, retry: false });
  const [camera, setCamera] = useState<null | 'before' | 'after'>(null);
  const [sheet, setSheet] = useState<null | 'decline' | 'appeal'>(null);
  const [declineCode, setDeclineCode] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  // Photos taken on this phone but not yet sent: show them from the outbox blobs.
  const localPhotos = useMemo(() => {
    const m: Record<string, string> = {};
    for (const i of items) {
      if (i.taskId === id && i.photo && i.photo.orig.size > 0) m[i.kind === 'task.start' ? 'before' : 'after'] = URL.createObjectURL(i.photo.thumb);
    }
    return m;
  }, [items, id]);
  useEffect(() => () => Object.values(localPhotos).forEach(URL.revokeObjectURL), [localPhotos]);

  if (!me) return null;
  if (today.isLoading) return <Spinner label={t('common.loading')} />;
  if (!task) return <Empty icon={<TriangleExclamationPoint className="size-7" />} title={t('task.notFound')} action={<Link to="/field" className="font-semibold text-brand underline">{t('nav.back')}</Link>} />;

  const p = projectStatus(task, items);
  const status = p.status;
  const now = Date.now();
  const declineReasons = me.masters.reasons.filter((r) => r.kind === 'decline');

  async function act(kind: 'task.acknowledge' | 'task.decline' | 'task.start' | 'task.submit' | 'task.appeal', payload: Record<string, unknown> = {}, photo?: Captured) {
    setBusy(true);
    try {
      await enqueue({
        userId: me!.user.id, kind, task: task!, payload, label: `${task!.displayNo} · ${task!.landmark ?? ''}`,
        photo: photo ? { orig: photo.orig, thumb: photo.thumb, ref: photo.ref } : undefined,
      });
      toast(t(navigator.onLine ? 'task.saved' : 'task.queued'), navigator.onLine ? 'ok' : 'info');
    } finally { setBusy(false); }
  }

  const heroId = task.photo.after ?? task.photo.before ?? task.photo.report;
  const heroLocal = localPhotos.after ?? localPhotos.before;
  const ret = task.returned;

  return (
    <div className="pb-28">
      <div className="flex items-center gap-2 px-2 py-2">
        <Link to="/field" className="inline-flex min-h-11 items-center gap-1 rounded-lg px-2 font-semibold text-ink-2 hover:bg-sunken"><ChevronLeft className="size-5" />{t('nav.back')}</Link>
        <span className="ml-auto pr-2 text-sm text-ink-3 tnum">{task.displayNo}</span>
      </div>
      <div className="relative mx-3 overflow-hidden rounded-xl bg-sunken">
        {heroLocal ? <img src={heroLocal} alt="" className="aspect-[4/3] w-full object-cover" /> : <Photo id={heroId} alt={cat(task.category)} className="aspect-[4/3] w-full" />}
        <div className="absolute top-2 right-2"><StatusPill status={status} /></div>
      </div>

      <div className="space-y-4 px-4 pt-4">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold"><CategoryIcon c={task.category} />{cat(task.category)}{task.severity && <span className="text-base font-semibold text-ink-3">· {sev(task.severity)}</span>}</h1>
          <p className="mt-1 flex items-start gap-1.5 text-[17px] text-ink-2"><MapPin className="mt-1 size-4 shrink-0" aria-hidden />{task.landmark}</p>
          <div className="mt-2"><ReasonChips task={task} now={now} status={status} /></div>
        </div>

        {status === 'Returned' && ret && (
          <Card className="border-danger/40 bg-danger-soft p-4">
            <h2 className="flex items-center gap-2 font-bold text-danger"><RotateCcw className="size-5" />{t('task.returned')}</h2>
            <p className="mt-1 font-semibold">{reason('return', ret.reasonCode)}</p>
            {ret.note && <p className="mt-1 text-[15px] text-ink-2">{ret.note}</p>}
            {!ret.appealed && <p className="mt-2 flex items-center gap-1.5 text-sm text-ink-2"><Clock className="size-4" />{t('task.appealBy', { t: fmt.dateTime(ret.appealBy) })}</p>}
          </Card>
        )}
        {status === 'Submitted' && <p className="rounded-lg bg-info-soft px-4 py-3 font-semibold text-info">{t('task.waiting')}</p>}
        {status === 'Appeal' && <p className="rounded-lg bg-violet-soft px-4 py-3 font-semibold text-violet">{t('task.appealPending')}</p>}

        {task.instruction && (
          <Card className="p-4">
            <h2 className="mb-1 flex items-center gap-2 text-sm font-bold text-ink-3"><MessageSquareText className="size-4" />{t('task.instruction')}</h2>
            <p className="text-[16px] leading-relaxed">{task.instruction}</p>
          </Card>
        )}

        <Card className="divide-y divide-line">
          <Fact k={t('task.source')} v={<span className="inline-flex items-center gap-2"><SourceBadge source={task.source} />{task.externalRef}</span>} />
          <Fact k={t('task.received')} v={fmt.dateTime(task.receivedAt)} />
          <Fact k={t('task.due')} v={fmt.dateTime(task.dueAt)} />
          {task.description && <Fact k={t('task.reported')} v={task.description} />}
        </Card>

        {detail.data && (
          <div>
            <h2 className="mb-2 font-bold">{t('task.photos')}</h2>
            <div className="grid grid-cols-3 gap-2">
              {detail.data.photos.filter((ph) => ph.evidenceState === 'attached').map((ph) => (
                <figure key={ph.id}>
                  <Photo id={ph.id} alt={ph.kind} className="aspect-square w-full rounded-lg" />
                  <figcaption className="mt-0.5 text-xs text-ink-3">{t(ph.kind === 'before' ? 'vf.before' : ph.kind === 'after' ? 'vf.after' : 'cam.report')} · {fmt.time(ph.takenAt)}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Sticky primary action: one obvious next step per status. */}
      <div className="safe-bottom fixed inset-x-0 bottom-16 z-20 mx-auto max-w-xl border-t border-line bg-surface/95 px-4 py-3 backdrop-blur">
        {(status === 'Assigned' || status === 'Acknowledged') && (
          <div className="space-y-1.5">
            {status === 'Assigned'
              ? <Button size="lg" block loading={busy} onClick={() => act('task.acknowledge')}>{t('task.accept')}</Button>
              : <Button size="lg" block onClick={() => setCamera('before')}>{t('task.start')}</Button>}
            <Button variant="ghost" size="sm" block onClick={() => setSheet('decline')}>{t('task.decline')}</Button>
          </div>
        )}
        {status === 'InProgress' && <Button size="lg" block onClick={() => setCamera('after')}>{t('task.submit')}</Button>}
        {status === 'Returned' && (
          <div className="grid grid-cols-2 gap-2">
            <Button size="lg" loading={busy} onClick={() => act('task.start')} icon={<RotateCcw className="size-5" />}>{t('task.redo')}</Button>
            <Button size="lg" variant="secondary" disabled={!!ret?.appealed || (ret ? now > ret.appealBy : false)} onClick={() => setSheet('appeal')} icon={<Gavel className="size-5" />}>{t('task.appeal')}</Button>
          </div>
        )}
        {(status === 'Submitted' || status === 'Appeal' || status === 'Triaged') && (
          <Link to="/field" className="flex min-h-12 items-center justify-center rounded-lg bg-sunken font-semibold">{t('nav.today')}</Link>
        )}
      </div>

      {camera && (
        <Camera
          kind={camera}
          ghostId={camera === 'after' ? task.photo.before : null}
          near={{ lat: task.lat, lng: task.lng }}
          demo={me.demo}
          onClose={() => setCamera(null)}
          onDone={async (c) => {
            const kind = camera;
            setCamera(null);
            await act(kind === 'before' ? 'task.start' : 'task.submit', {}, c);
          }}
        />
      )}

      <Sheet open={sheet === 'decline'} onClose={() => setSheet(null)} title={t('task.declineTitle')}
        footer={<Button block size="lg" disabled={!declineCode} loading={busy} onClick={async () => {
          await act('task.decline', { reason: declineCode, note: note || undefined });
          setSheet(null); setNote(''); setDeclineCode(null);
        }}>{t('task.declineSend')}</Button>}>
        <div className="space-y-4">
          <Choice name="decline" value={declineCode} onChange={setDeclineCode}
            options={declineReasons.map((r) => ({ value: r.code, label: lang === 'gu' ? r.label_gu : r.label_en }))} />
          <Field label={t('task.declineNote')}><textarea className={inputCls} rows={2} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
        </div>
      </Sheet>

      <Sheet open={sheet === 'appeal'} onClose={() => setSheet(null)} title={t('task.appeal')}
        footer={<Button block size="lg" disabled={note.trim().length < 5} loading={busy} onClick={async () => {
          await act('task.appeal', { reason: note.trim() });
          setSheet(null); setNote('');
        }}>{t('task.appealSend')}</Button>}>
        {ret && <p className="mb-3 text-sm text-ink-2">{t('task.appealBy', { t: fmt.dateTime(ret.appealBy) })}</p>}
        <Field label={t('task.appealReason')}><textarea className={inputCls} rows={4} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
      </Sheet>
    </div>
  );
}

function Fact({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 px-4 py-2.5">
      <span className="shrink-0 text-ink-3">{k}</span>
      <span className="text-right font-semibold">{v}</span>
    </div>
  );
}

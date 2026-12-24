import { useEffect, useState } from 'react';
import { Link, Outlet, useNavigate, useRouterState } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CircleQuestionMark, ClipboardCheck, CloudUpload, Inbox, Languages, LogOut, MapPin, Plus, RefreshCw, RotateCcw, Send, WifiOff } from 'lucide-react';
import { haversine } from '@safai/shared/geo';
import { RULES } from '@safai/shared/rules';
import { useMe, useNames, useSignOut } from '@/app/session';
import { CategoryIcon, Photo, ReasonChips, SourceBadge, StatusPill, useCategory } from '@/components/task';
import { Button, Card, Chip, Empty, Spinner, toast } from '@/components/ui';
import { api, ApiError, isNetworkError } from '@/lib/api';
import { cn } from '@/lib/cn';
import { db, outboxBytes } from '@/lib/db';
import { useLang, useT } from '@/lib/i18n';
import { clearSent, flush, projectStatus, startOutbox, useSync } from '@/lib/outbox';
import type { Task } from '@/lib/types';

export type TodayData = { tasks: Task[]; cursor: string; serverTime: number; offline: boolean; savedAt: number };

/** F2 data: live when online, the saved copy when not (with the time it was saved). */
export function useToday(userId: string | undefined) {
  return useQuery<TodayData>({
    queryKey: ['today', userId],
    enabled: !!userId,
    queryFn: async () => {
      const key = `today:${userId}`;
      try {
        const r = await api<Omit<TodayData, 'offline' | 'savedAt'>>('/tasks/today');
        const savedAt = Date.now();
        await db.snapshots.put({ key, data: r, savedAt });
        return { ...r, offline: false, savedAt };
      } catch (e) {
        if (isNetworkError(e)) {
          const s = await db.snapshots.get(key);
          if (s) return { ...(s.data as TodayData), offline: true, savedAt: s.savedAt };
        }
        throw e;
      }
    },
    refetchInterval: 60_000,
    networkMode: 'always',
  });
}

export function useLastFix() {
  const [fix, setFix] = useState<{ lat: number; lng: number; at: number } | null>(null);
  useEffect(() => { void db.meta.get('lastFix').then((r) => r && setFix(JSON.parse(r.value))); }, []);
  return fix;
}

export function FieldLayout() {
  const { data: me } = useMe();
  const { t } = useT();
  const qc = useQueryClient();
  const { online, pending, syncing } = useSync();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const { lang, setLang } = useLang();
  const today = useToday(me?.user.id);
  useEffect(() => {
    if (!me) return;
    return startOutbox(me.user.id, () => void qc.invalidateQueries({ queryKey: ['today'] }));
  }, [me, qc]);
  if (!me) return null;
  const offline = !online || today.data?.offline;
  const tabs = [
    { to: '/field', label: t('nav.today'), icon: ClipboardCheck, exact: true },
    { to: '/field/report', label: t('nav.report'), icon: Plus },
    { to: '/field/outbox', label: t('nav.outbox'), icon: Inbox, badge: pending },
    { to: '/field/help', label: t('nav.help'), icon: CircleQuestionMark },
  ];
  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col bg-canvas lg:border-x lg:border-line">
      <header className="sticky top-0 z-20 border-b border-line bg-surface/95 backdrop-blur">
        <div className="flex items-center gap-3 px-4 py-2.5">
          <div className="grid size-9 place-items-center rounded-lg bg-brand text-sm font-bold text-white" aria-hidden>સ</div>
          <div className="min-w-0 flex-1 leading-tight">
            <p className="font-bold">{t('app.name')}</p>
            <p className="truncate text-sm text-ink-3">{lang === 'gu' ? me.user.name : me.user.nameEn} · {t('role.MUKADAM')}</p>
          </div>
          <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold', offline ? 'bg-warn-soft text-warn' : 'bg-ok-soft text-ok')}>
            <span className={cn('size-2 rounded-full', offline ? 'bg-warn' : 'bg-ok')} aria-hidden />
            {offline ? t('field.offlineShort') : syncing ? '…' : t('field.online')}
          </span>
          <button onClick={() => setLang(lang === 'gu' ? 'en' : 'gu')} className="grid min-h-11 place-items-center rounded-lg border border-line px-2.5 text-sm font-semibold hover:bg-sunken" aria-label="Language">
            <span className="inline-flex items-center gap-1"><Languages className="size-4" aria-hidden />{t('lang.toggle')}</span>
          </button>
        </div>
        {offline && today.data && (
          <div role="status" className="flex items-center gap-2 bg-warn px-4 py-2 text-sm font-semibold text-white">
            <WifiOff className="size-4 shrink-0" aria-hidden />
            <span>{t('field.offline', { t: new Date(today.data.savedAt).toLocaleTimeString(lang === 'gu' ? 'gu-IN-u-nu-gujr' : 'en-IN', { hour: '2-digit', minute: '2-digit', hour12: false }) })}</span>
            {pending > 0 && <span className="ml-auto">{t('field.toSend', { n: pending })}</span>}
          </div>
        )}
      </header>
      <main className="flex-1 pb-24">
        <Outlet />
      </main>
      <nav className="safe-bottom fixed inset-x-0 bottom-0 z-30 mx-auto max-w-xl border-t border-line bg-surface lg:border-x" aria-label="Field">
        <ul className="grid grid-cols-4">
          {tabs.map((tab) => {
            const active = tab.exact ? path === tab.to || path.startsWith('/field/task') : path.startsWith(tab.to);
            const I = tab.icon;
            return (
              <li key={tab.to}>
                <Link to={tab.to} className={cn('relative flex min-h-16 flex-col items-center justify-center gap-0.5 text-[13px] font-semibold', active ? 'text-brand' : 'text-ink-3')} aria-current={active ? 'page' : undefined}>
                  <I className="size-6" aria-hidden />
                  {tab.label}
                  {!!tab.badge && <span className="absolute top-1.5 left-1/2 ml-2 min-w-5 rounded-full bg-danger px-1 text-center text-[11px] leading-5 text-white">{tab.badge}</span>}
                  {active && <span className="absolute inset-x-6 top-0 h-0.5 rounded-b bg-brand" aria-hidden />}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}

export function Today() {
  const { data: me } = useMe();
  const { t, fmt } = useT();
  const { cat } = useCategory();
  const items = useSync((s) => s.items);
  const nav = useNavigate();
  const today = useToday(me?.user.id);
  const fix = useLastFix();
  if (today.isLoading) return <Spinner label={t('common.loading')} />;
  if (today.isError || !today.data) {
    return <Empty icon={<WifiOff className="size-7" />} title={t('err.network')} action={<Button onClick={() => today.refetch()} icon={<RefreshCw className="size-4" />}>{t('common.retry')}</Button>} />;
  }
  const now = Date.now();
  const list = today.data.tasks;
  if (!list.length) {
    return <Empty icon={<ClipboardCheck className="size-8" />} title={t('field.empty')} body={t('field.emptyBody')}
      action={<Button onClick={() => nav({ to: '/field/report' })} icon={<Plus className="size-5" />}>{t('nav.report')}</Button>} />;
  }
  return (
    <div className="px-3 pt-3">
      <div className="mb-3 flex items-baseline justify-between px-1">
        <h1 className="text-xl font-bold">{t('field.today')}</h1>
        <p className="text-sm text-ink-3">{t('field.count', { n: list.length })}</p>
      </div>
      <ol className="space-y-2.5">
        {list.map((task) => {
          const p = projectStatus(task, items);
          const overdue = task.dueAt < now && !['Submitted', 'Appeal'].includes(p.status);
          const thumb = task.photo.before ?? task.photo.report;
          const dist = fix ? haversine(fix.lat, fix.lng, task.lat, task.lng) : null;
          return (
            <li key={task.id}>
              <Link to="/field/task/$id" params={{ id: task.id }} className="block focus-visible:outline-offset-4">
                <Card className={cn('flex gap-3 p-3 transition-colors hover:border-line-strong', overdue && 'border-l-4 border-l-danger', p.status === 'Returned' && 'border-l-4 border-l-danger')}>
                  <Photo id={thumb} alt={cat(task.category)} className="size-[72px] shrink-0 rounded-lg" />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <p className="flex items-center gap-1.5 font-bold leading-snug"><CategoryIcon c={task.category} className="size-4 text-ink-2" />{cat(task.category)}</p>
                      <StatusPill status={p.status} />
                    </div>
                    <p className="line-clamp-2 text-[15px] leading-snug text-ink-2">{task.landmark}</p>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-3">
                      <SourceBadge source={task.source} />
                      <span className="tnum">{task.displayNo}</span>
                      {dist !== null && dist < 20_000 && <span className="inline-flex items-center gap-0.5"><MapPin className="size-3.5" aria-hidden />{t('field.away', { d: fmt.dist(dist) })}</span>}
                    </div>
                    <ReasonChips task={task} now={now} status={p.status} extra={p.pending > 0 ? <Chip tone="amber" icon={<CloudUpload className="size-3.5" aria-hidden />}>{t('chip.pending')}</Chip> : null} />
                  </div>
                </Card>
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function Outbox() {
  const { data: me } = useMe();
  const { t, fmt } = useT();
  const { items, online, syncing, lastError } = useSync();
  const [mb, setMb] = useState(0);
  useEffect(() => { if (me) void outboxBytes(me.user.id).then((b) => setMb(Math.round((b / 1048576) * 10) / 10)); }, [items, me]);
  if (!me) return null;
  const tone = { waiting: 'amber', sending: 'blue', sent: 'green', rejected: 'red', conflict: 'violet' } as const;
  return (
    <div className="px-3 pt-3">
      <div className="mb-3 flex items-center justify-between gap-2 px-1">
        <h1 className="text-xl font-bold">{t('ob.title')}</h1>
        <Button size="sm" variant="secondary" loading={syncing} disabled={!online} onClick={() => void flush()} icon={<Send className="size-4" />}>{t('ob.sendNow')}</Button>
      </div>
      {!online && <p className="mb-3 rounded-lg bg-warn-soft px-3 py-2 text-sm font-semibold text-warn">{t('ob.offline')}</p>}
      {lastError && online && <p className="mb-3 rounded-lg bg-danger-soft px-3 py-2 text-sm font-semibold text-danger">{t(`err.${lastError}`)}</p>}
      {!items.length ? (
        <Empty icon={<Inbox className="size-8" />} title={t('ob.empty')} />
      ) : (
        <ol className="space-y-2">
          {[...items].reverse().map((i) => {
            const late = Date.now() - i.createdAt > RULES.LATE_SYNC_MS && i.state === 'waiting';
            return (
              <li key={i.opId}>
                <Card className="flex items-start gap-3 p-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-bold">{t(`op.${i.kind}`)}</p>
                      <Chip tone={tone[i.state]}>{t(`ob.${i.state}`)}</Chip>
                    </div>
                    <p className="truncate text-sm text-ink-2">{i.label}</p>
                    <p className="text-sm text-ink-3">{fmt.dateTime(i.createdAt)} · {fmt.ago(i.createdAt)}</p>
                    {late && <p className="mt-1 text-sm font-semibold text-warn">{t('ob.late')}</p>}
                    {i.state === 'rejected' && i.reason && <p className="mt-1 text-sm font-semibold text-danger">{t(`err.${i.reason}`)}</p>}
                    {i.state === 'conflict' && <p className="mt-1 text-sm font-semibold text-violet">{t('err.server_wins')}</p>}
                    {i.flags?.includes('late_sync') && <Chip tone="amber" className="mt-1">{t('chip.lateSync')}</Chip>}
                  </div>
                </Card>
              </li>
            );
          })}
        </ol>
      )}
      <div className="mt-4 flex items-center justify-between gap-2 px-1 text-sm text-ink-3">
        <span>{t('ob.storage', { n: mb })}</span>
        {items.some((i) => i.state === 'sent') && <Button size="sm" variant="ghost" onClick={() => void clearSent(me.user.id)}>{t('ob.clear')}</Button>}
      </div>
    </div>
  );
}

export function Help() {
  const { data: me } = useMe();
  const { t } = useT();
  const qc = useQueryClient();
  const signOut = useSignOut();
  const [resetting, setResetting] = useState(false);
  return (
    <div className="space-y-4 px-4 pt-4">
      <h1 className="text-xl font-bold">{t('help.title')}</h1>
      <HelpBody />
      {me?.demo && (
        <Card className="p-4">
          <h2 className="mb-1 font-bold">{t('help.demo')}</h2>
          <p className="mb-3 text-sm text-ink-3">{t('help.resetBody')} {t('help.aiMode', { m: me.aiMode })}</p>
          <Button variant="secondary" loading={resetting} icon={<RotateCcw className="size-4" />} onClick={async () => {
            setResetting(true);
            try {
              await api('/demo/reset', { method: 'POST' });
              await db.outbox.clear();
              await qc.invalidateQueries();
              toast(t('help.resetDone'));
            } catch (e) { toast(t(`err.${e instanceof ApiError ? e.code : 'generic'}`), 'error'); }
            finally { setResetting(false); }
          }}>{t('help.reset')}</Button>
        </Card>
      )}
      <Button variant="ghost" block onClick={signOut} icon={<LogOut className="size-5" />}>{t('nav.signout')}</Button>
    </div>
  );
}

export function HelpBody() {
  const { t } = useT();
  return (
    <>
      <Card className="p-4">
        <h2 className="mb-2 font-bold">{t('help.how')}</h2>
        <ol className="list-decimal space-y-2 pl-5 text-[15px] text-ink-2">
          {(['help.how1', 'help.how2', 'help.how3', 'help.how4'] as const).map((k) => <li key={k}>{t(k)}</li>)}
        </ol>
      </Card>
      <Card className="p-4">
        <h2 className="mb-2 font-bold">{t('help.data')}</h2>
        <ul className="list-disc space-y-2 pl-5 text-[15px] text-ink-2">
          {(['help.data1', 'help.data2', 'help.data3', 'help.data4'] as const).map((k) => <li key={k}>{t(k)}</li>)}
        </ul>
      </Card>
    </>
  );
}

export function useNamesSafe() {
  return useNames();
}

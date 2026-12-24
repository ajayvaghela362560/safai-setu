import { useState } from 'react';
import { Link, Outlet, useRouterState } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Archive, ClipboardCheck, Gauge, Languages, LayoutDashboard, ListChecks, LogOut, RotateCcw } from 'lucide-react';
import { useMe, useSignOut } from '@/app/session';
import { Button, toast } from '@/components/ui';
import { api, ApiError } from '@/lib/api';
import { cn } from '@/lib/cn';
import { useLang, useT } from '@/lib/i18n';
import type { Dashboard } from '@/lib/types';

/** Desk counts refresh every 30 s (MVP stand-in for the TDD's Durable Object push). */
export function useDashboard() {
  return useQuery({ queryKey: ['dashboard'], queryFn: () => api<Dashboard>('/dashboard'), refetchInterval: 30_000 });
}

export function DeskLayout() {
  const { data: me } = useMe();
  const { t } = useT();
  const { lang, setLang } = useLang();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const dash = useDashboard();
  const signOut = useSignOut();
  const qc = useQueryClient();
  const [resetting, setResetting] = useState(false);
  if (!me) return null;
  const role = me.user.roles[0]!;
  const ward = me.masters.wards[0];
  const d = dash.data;
  const nav = [
    { to: '/desk', label: t('nav.overview'), icon: Gauge, exact: true },
    { to: '/desk/triage', label: t('nav.triage'), icon: ListChecks, count: d?.waitingTriage, step: t('step1') },
    { to: '/desk/verify', label: t('nav.verify'), icon: ClipboardCheck, count: d ? d.waitingVerify + d.waitingAppeal : undefined, step: t('step3') },
    { to: '/desk/dashboard', label: t('nav.dashboard'), icon: LayoutDashboard },
    { to: '/desk/closed', label: t('nav.closed'), icon: Archive },
  ];
  const isActive = (to: string, exact?: boolean) => (exact ? path === to : path.startsWith(to));

  async function reset() {
    setResetting(true);
    try { await api('/demo/reset', { method: 'POST' }); await qc.invalidateQueries(); toast(t('help.resetDone')); }
    catch (e) { toast(t(`err.${e instanceof ApiError ? e.code : 'generic'}`), 'error'); }
    finally { setResetting(false); }
  }

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[248px_1fr]">
      <aside className="hidden border-r border-line bg-surface lg:flex lg:h-dvh lg:flex-col lg:sticky lg:top-0">
        <div className="flex items-center gap-3 border-b border-line px-5 py-4">
          <div className="grid size-10 place-items-center rounded-lg bg-brand font-bold text-white" aria-hidden>સ</div>
          <div className="leading-tight">
            <p className="font-bold">{t('app.name')}</p>
            <p className="text-xs text-ink-3">{ward ? (lang === 'gu' ? ward.name_gu : ward.name_en) : ''}</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1 p-3" aria-label="Desk">
          {nav.map((n) => {
            const I = n.icon;
            const active = isActive(n.to, n.exact);
            return (
              <Link key={n.to} to={n.to} aria-current={active ? 'page' : undefined}
                className={cn('flex min-h-11 items-center gap-3 rounded-lg px-3 font-semibold', active ? 'bg-brand-soft text-brand-ink' : 'text-ink-2 hover:bg-sunken')}>
                <I className="size-5" aria-hidden />
                <span className="flex-1">{n.label}{n.step && <span className="ml-1.5 text-xs font-medium text-ink-3"><span className="sr-only">, </span>{n.step}</span>}</span>
                {!!n.count && <span className="min-w-6 rounded-full bg-ink px-1.5 text-center text-xs leading-6 text-white tnum">{n.count}</span>}
              </Link>
            );
          })}
        </nav>
        <div className="space-y-2 border-t border-line p-3">
          <div className="px-2 pb-1 leading-tight">
            <p className="font-semibold">{lang === 'gu' ? me.user.name : me.user.nameEn}</p>
            <p className="text-sm text-ink-3">{t(`role.${role}`)} · {me.user.employeeNo}</p>
          </div>
          <Button variant="secondary" size="sm" block onClick={() => setLang(lang === 'gu' ? 'en' : 'gu')} icon={<Languages className="size-4" />}>{t('lang.toggle')}</Button>
          {me.demo && <Button variant="ghost" size="sm" block loading={resetting} onClick={reset} icon={<RotateCcw className="size-4" />}>{t('help.reset')}</Button>}
          <Button variant="ghost" size="sm" block onClick={signOut} icon={<LogOut className="size-4" />}>{t('nav.signout')}</Button>
        </div>
      </aside>

      {/* Phones and tablets: compact header + bottom tabs */}
      <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-line bg-surface/95 px-4 py-2.5 backdrop-blur lg:hidden">
        <div className="grid size-9 place-items-center rounded-lg bg-brand text-sm font-bold text-white" aria-hidden>સ</div>
        <div className="min-w-0 flex-1 leading-tight">
          <p className="font-bold">{t('app.name')}</p>
          <p className="truncate text-sm text-ink-3">{lang === 'gu' ? me.user.name : me.user.nameEn} · {t(`role.${role}`)}</p>
        </div>
        <button onClick={() => setLang(lang === 'gu' ? 'en' : 'gu')} className="min-h-11 rounded-lg border border-line px-2.5 text-sm font-semibold" aria-label="Language">{t('lang.toggle')}</button>
        <button onClick={signOut} className="grid size-11 place-items-center rounded-lg border border-line" aria-label={t('nav.signout')}><LogOut className="size-4" /></button>
      </header>

      <main className="min-w-0 pb-24 lg:pb-8">
        <Outlet />
      </main>

      <nav className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface lg:hidden" aria-label="Desk">
        <ul className="grid grid-cols-5">
          {nav.map((n) => {
            const I = n.icon;
            const active = isActive(n.to, n.exact);
            return (
              <li key={n.to}>
                <Link to={n.to} aria-current={active ? 'page' : undefined} className={cn('relative flex min-h-16 flex-col items-center justify-center gap-0.5 text-xs font-semibold', active ? 'text-brand' : 'text-ink-3')}>
                  <I className="size-6" aria-hidden />
                  <span className="truncate">{n.label}</span>
                  {!!n.count && <span className="absolute top-1.5 left-1/2 ml-2 min-w-5 rounded-full bg-danger px-1 text-center text-[11px] leading-5 text-white">{n.count}</span>}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}

export function PageHead({ title, sub, step, right }: { title: string; sub?: string; step?: string; right?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 px-4 pt-5 pb-4 lg:px-8 lg:pt-7">
      <div>
        {step && <p className="text-sm font-bold tracking-wide text-brand">{step}</p>}
        <h1 className="text-2xl font-bold">{title}</h1>
        {sub && <p className="mt-0.5 text-ink-3">{sub}</p>}
      </div>
      {right}
    </div>
  );
}

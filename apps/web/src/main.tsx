import './styles.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createRootRoute, createRoute, createRouter, Outlet, redirect, RouterProvider } from '@tanstack/react-router';
import { registerSW } from 'virtual:pwa-register';
import { Login } from '@/app/Login';
import { Toasts } from '@/components/ui';
import { FieldLayout, Help, Outbox, Today } from '@/field/FieldApp';
import { Report } from '@/field/Report';
import { FieldTask } from '@/field/TaskDetail';
import { api, ApiError } from '@/lib/api';
import { useLang } from '@/lib/i18n';
import type { Me } from '@/lib/types';
import { Dashboard } from '@/supervisor/Dashboard';
import { DeskLayout } from '@/supervisor/DeskLayout';
import { Overview } from '@/supervisor/Overview';
import { Closed, TaskPage } from '@/supervisor/TaskPage';
import { Triage } from '@/supervisor/Triage';
import { Verify } from '@/supervisor/Verify';
import { db } from '@/lib/db';

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 15_000, refetchOnWindowFocus: true, retry: (n, e) => !(e instanceof ApiError && e.status < 500) && n < 2 } },
});

/** Who is signed in. Offline, the cached copy lets a mukadam keep working. */
async function whoAmI(): Promise<Me | null> {
  return queryClient.fetchQuery({
    queryKey: ['me'],
    staleTime: 60_000,
    queryFn: async () => {
      try {
        const me = await api<Me>('/me');
        await db.snapshots.put({ key: 'me', data: me, savedAt: Date.now() });
        return me;
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) return null;
        if (e instanceof ApiError && e.status === 0) return ((await db.snapshots.get('me'))?.data as Me | undefined) ?? null;
        throw e;
      }
    },
  });
}
const isMukadam = (me: Me) => me.user.roles.includes('MUKADAM');

const root = createRootRoute({ component: () => <><Outlet /><Toasts /></> });

const index = createRoute({
  getParentRoute: () => root, path: '/',
  beforeLoad: async () => {
    const me = await whoAmI();
    throw redirect({ to: !me ? '/login' : isMukadam(me) ? '/field' : '/desk' });
  },
});
const login = createRoute({
  getParentRoute: () => root, path: '/login', component: Login,
  beforeLoad: async () => {
    const me = await whoAmI().catch(() => null);
    if (me) throw redirect({ to: isMukadam(me) ? '/field' : '/desk' });
  },
});

const field = createRoute({
  getParentRoute: () => root, path: '/field', component: FieldLayout,
  beforeLoad: async () => {
    const me = await whoAmI();
    if (!me) throw redirect({ to: '/login' });
    if (!isMukadam(me)) throw redirect({ to: '/desk' });
  },
});
const fieldToday = createRoute({ getParentRoute: () => field, path: '/', component: Today });
const fieldReport = createRoute({ getParentRoute: () => field, path: '/report', component: Report });
const fieldOutbox = createRoute({ getParentRoute: () => field, path: '/outbox', component: Outbox });
const fieldHelp = createRoute({ getParentRoute: () => field, path: '/help', component: Help });
const fieldTask = createRoute({ getParentRoute: () => field, path: '/task/$id', component: FieldTask });

const desk = createRoute({
  getParentRoute: () => root, path: '/desk', component: DeskLayout,
  beforeLoad: async () => {
    const me = await whoAmI();
    if (!me) throw redirect({ to: '/login' });
    if (isMukadam(me)) throw redirect({ to: '/field' });
  },
});
type Pick = { id?: string };
const pickSearch = (s: Record<string, unknown>): Pick => (typeof s.id === 'string' ? { id: s.id } : {});
const deskHome = createRoute({ getParentRoute: () => desk, path: '/', component: Overview });
const deskTriage = createRoute({ getParentRoute: () => desk, path: '/triage', component: Triage, validateSearch: pickSearch });
const deskVerify = createRoute({
  getParentRoute: () => desk, path: '/verify', component: Verify,
  validateSearch: (s: Record<string, unknown>): Pick & { tab?: 'appeals' } => ({ ...pickSearch(s), ...(s.tab === 'appeals' ? { tab: 'appeals' as const } : {}) }),
});
const deskDashboard = createRoute({ getParentRoute: () => desk, path: '/dashboard', component: Dashboard });
const deskClosed = createRoute({ getParentRoute: () => desk, path: '/closed', component: Closed });
const deskTask = createRoute({ getParentRoute: () => desk, path: '/task/$id', component: TaskPage });

const routeTree = root.addChildren([
  index, login,
  field.addChildren([fieldToday, fieldReport, fieldOutbox, fieldHelp, fieldTask]),
  desk.addChildren([deskHome, deskTriage, deskVerify, deskDashboard, deskClosed, deskTask]),
]);

const router = createRouter({ routeTree, defaultPreload: false, scrollRestoration: true });

declare module '@tanstack/react-router' {
  interface Register { router: typeof router }
}

// Keep <html lang> in step with the language toggle, for screen readers and hyphenation.
const syncLang = (l: string) => document.documentElement.setAttribute('lang', l);
syncLang(useLang.getState().lang);
useLang.subscribe((s) => syncLang(s.lang));

registerSW({ immediate: true });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);

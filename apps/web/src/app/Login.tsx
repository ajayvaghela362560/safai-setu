import { useState, type FormEvent } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ClipboardCheck, Languages, Monitor, ShieldCheck, Smartphone, Sparkles } from 'lucide-react';
import type { Role } from '@safai/shared/domain/task-machine';
import { Button, Field, inputCls } from '@/components/ui';
import { api, ApiError } from '@/lib/api';
import { cn } from '@/lib/cn';
import { useLang, useT } from '@/lib/i18n';

type DemoInfo = { demo: boolean; aiMode: string; accounts: { employeeNo: string; role: Role; name: string }[]; pin: string };

const homeFor = (roles: Role[]) => (roles.includes('MUKADAM') ? '/field' : '/desk');

export function Login() {
  const { t } = useT();
  const { lang, setLang } = useLang();
  const nav = useNavigate();
  const qc = useQueryClient();
  const [emp, setEmp] = useState('');
  const [pin, setPin] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const info = useQuery({ queryKey: ['demo-info'], queryFn: () => api<DemoInfo>('/demo/info'), retry: false, staleTime: Infinity });

  async function signIn(employeeNo: string, p: string) {
    setErr(null);
    setBusy(employeeNo || 'form');
    try {
      const r = await api<{ user: { roles: Role[] } }>('/auth/login', { body: { employeeNo, pin: p } });
      await qc.invalidateQueries({ queryKey: ['me'] });
      await nav({ to: homeFor(r.user.roles) });
    } catch (e) {
      const code = e instanceof ApiError ? (e.status === 0 ? 'network' : e.code) : 'generic';
      setErr(t(`err.${code}`));
    } finally {
      setBusy(null);
    }
  }

  const submit = (e: FormEvent) => { e.preventDefault(); void signIn(emp.trim().toUpperCase(), pin); };
  const accounts = info.data?.accounts ?? [];
  const groups = [
    { key: 'field', title: t('login.field'), icon: Smartphone, list: accounts.filter((a) => a.role === 'MUKADAM') },
    { key: 'desk', title: t('login.desk'), icon: Monitor, list: accounts.filter((a) => a.role !== 'MUKADAM') },
  ];

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[minmax(360px,0.9fr)_1.1fr]">
      <aside className="bg-brand px-5 pt-6 pb-8 text-white lg:flex lg:flex-col lg:justify-between lg:px-12 lg:py-12">
        <div>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="grid size-11 place-items-center rounded-xl bg-white text-xl font-bold text-brand" aria-hidden>સ</div>
              <div className="leading-tight">
                <p className="text-xl font-bold">{t('app.name')}</p>
                <p className="text-sm text-white/80">{t('app.org')}</p>
              </div>
            </div>
            <button onClick={() => setLang(lang === 'gu' ? 'en' : 'gu')} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-white/30 px-3 text-sm font-semibold hover:bg-white/10">
              <Languages className="size-4" aria-hidden />{t('lang.toggle')}
            </button>
          </div>
          <p className="mt-6 max-w-md text-lg leading-relaxed lg:mt-16 lg:text-2xl">{t('app.tagline')}</p>
        </div>
        <ol className="mt-6 hidden max-w-md space-y-4 lg:block">
          {([['login.s1', ClipboardCheck], ['login.s2', Smartphone], ['login.s3', ShieldCheck], ['login.s4', Sparkles]] as const).map(([k, I], i) => (
            <li key={k} className="flex gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-white/12 ring-1 ring-white/25"><I className="size-5" aria-hidden /></span>
              <div>
                <p className="font-semibold">{i < 3 ? `${t(`step${i + 1}`)} · ` : ''}{t(`${k}.t`)}</p>
                <p className="text-sm text-white/80">{t(`${k}.b`)}</p>
              </div>
            </li>
          ))}
        </ol>
      </aside>

      <main className="mx-auto w-full max-w-lg px-4 py-6 lg:max-w-xl lg:px-10 lg:py-14">
        <h1 className="text-2xl font-bold">{t('login.title')}</h1>
        <form onSubmit={submit} className="mt-4 space-y-4" noValidate>
          <Field label={t('login.employeeNo')}>
            <input className={cn(inputCls, 'uppercase')} value={emp} onChange={(e) => setEmp(e.target.value)} autoComplete="username" autoCapitalize="characters" spellCheck={false} placeholder="MUK101" required />
          </Field>
          <Field label={t('login.pin')}>
            <input className={cn(inputCls, 'tracking-[0.3em]')} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))} type="password" inputMode="numeric" autoComplete="current-password" placeholder="••••" required />
          </Field>
          {err && <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2.5 font-semibold text-danger">{err}</p>}
          <Button type="submit" block size="lg" loading={busy === 'form'} disabled={!emp || pin.length < 4 || !!busy}>{t('login.submit')}</Button>
        </form>

        {info.data?.demo && (
          <section className="mt-8" aria-labelledby="demo-h">
            <div className="flex items-baseline justify-between gap-2">
              <h2 id="demo-h" className="text-lg font-bold">{t('login.demo')}</h2>
              <span className="rounded-md bg-ai-soft px-2 py-0.5 text-xs font-bold text-ai">AI: {info.data.aiMode}</span>
            </div>
            <p className="mt-1 text-sm text-ink-3">{t('login.demoNote')}</p>
            <div className="mt-3 space-y-4">
              {groups.map((g) => (
                <div key={g.key}>
                  <p className="mb-1.5 flex items-center gap-1.5 text-sm font-bold text-ink-2"><g.icon className="size-4" aria-hidden />{g.title}</p>
                  <ul className="grid gap-2 sm:grid-cols-2">
                    {g.list.map((a) => (
                      <li key={a.employeeNo}>
                        <button
                          onClick={() => void signIn(a.employeeNo, info.data!.pin)}
                          disabled={!!busy}
                          className="flex min-h-16 w-full items-center gap-3 rounded-xl border border-line bg-surface px-3.5 py-2.5 text-left shadow-[var(--shadow-card)] hover:border-brand disabled:opacity-60"
                        >
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-semibold">{a.name}</span>
                            <span className="block truncate text-sm text-ink-3">{t(`role.${a.role}`)} · <span className="font-mono">{a.employeeNo}</span></span>
                          </span>
                          {busy === a.employeeNo ? <span className="text-sm text-ink-3">…</span> : <span className="text-sm font-semibold text-brand">{t('login.go')}</span>}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

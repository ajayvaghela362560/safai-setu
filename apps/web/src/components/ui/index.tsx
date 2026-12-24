import { forwardRef, useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { LoaderCircle, X } from 'lucide-react';
import { create } from 'zustand';
import { cn } from '@/lib/cn';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'warn' | 'quiet';
const variants: Record<Variant, string> = {
  primary: 'bg-brand text-white hover:bg-brand-hover active:bg-brand-ink disabled:bg-line-strong',
  secondary: 'bg-surface text-ink border border-line-strong hover:bg-sunken active:bg-line',
  ghost: 'bg-transparent text-ink-2 hover:bg-sunken',
  danger: 'bg-danger text-white hover:brightness-95 disabled:bg-line-strong',
  warn: 'bg-warn text-white hover:brightness-95 disabled:bg-line-strong',
  quiet: 'bg-sunken text-ink hover:bg-line',
};

export const Button = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant; size?: 'md' | 'lg' | 'sm'; loading?: boolean; icon?: ReactNode; block?: boolean;
}>(function Button({ variant = 'primary', size = 'md', loading, icon, block, className, children, disabled, ...rest }, ref) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn(
        'inline-flex select-none items-center justify-center gap-2 rounded-lg font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-70',
        size === 'lg' ? 'min-h-14 px-5 text-[17px]' : size === 'sm' ? 'min-h-9 px-3 text-sm' : 'min-h-12 px-4 text-[15px]',
        variants[variant], block && 'w-full', className,
      )}
      {...rest}
    >
      {loading ? <LoaderCircle className="size-5 animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  );
});

export type Tone = 'red' | 'amber' | 'blue' | 'violet' | 'green' | 'neutral' | 'ai';
const tones: Record<Tone, string> = {
  red: 'bg-danger-soft text-danger',
  amber: 'bg-warn-soft text-warn',
  blue: 'bg-info-soft text-info',
  violet: 'bg-violet-soft text-violet',
  green: 'bg-ok-soft text-ok',
  neutral: 'bg-sunken text-ink-2',
  ai: 'bg-ai-soft text-ai',
};

export function Chip({ tone = 'neutral', children, className, icon }: { tone?: Tone; children: ReactNode; className?: string; icon?: ReactNode }) {
  return (
    <span className={cn('inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2 py-0.5 text-[13px] font-semibold leading-6', tones[tone], className)}>
      {icon}
      {children}
    </span>
  );
}

export function Card({ children, className, as: As = 'div' }: { children: ReactNode; className?: string; as?: 'div' | 'section' | 'article' }) {
  return <As className={cn('rounded-[var(--radius-card)] border border-line bg-surface shadow-[var(--shadow-card)]', className)}>{children}</As>;
}

export function Spinner({ label }: { label: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-2 py-12 text-ink-3">
      <LoaderCircle className="size-5 animate-spin" aria-hidden />
      <span>{label}</span>
    </div>
  );
}

export function Empty({ icon, title, body, action }: { icon: ReactNode; title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <div className="mb-4 grid size-16 place-items-center rounded-full bg-brand-soft text-brand">{icon}</div>
      <h2 className="text-lg font-bold">{title}</h2>
      {body && <p className="mt-1 max-w-xs text-ink-3">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/** Bottom sheet on phones, centred dialog on wider screens. Uses <dialog> for focus trapping and Esc. */
export function Sheet({ open, onClose, title, children, footer }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}
      className="m-0 mt-auto max-h-[92dvh] w-full max-w-none rounded-t-2xl bg-surface p-0 text-ink shadow-[var(--shadow-sheet)] backdrop:bg-ink/50 sm:m-auto sm:max-w-lg sm:rounded-2xl"
    >
      <div className="flex max-h-[92dvh] flex-col">
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
          <h2 className="text-lg font-bold">{title}</h2>
          <button onClick={onClose} className="grid size-11 place-items-center rounded-full hover:bg-sunken" aria-label="Close">
            <X className="size-5" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="safe-bottom border-t border-line px-5 py-3">{footer}</div>}
      </div>
    </dialog>
  );
}

export function Field({ label, hint, children, error }: { label: string; hint?: string; children: ReactNode; error?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block font-semibold">{label}</span>
      {children}
      {hint && !error && <span className="mt-1 block text-sm text-ink-3">{hint}</span>}
      {error && <span className="mt-1 block text-sm font-semibold text-danger">{error}</span>}
    </label>
  );
}

export const inputCls = 'w-full rounded-lg border border-line-strong bg-surface px-3.5 py-3 text-[16px] placeholder:text-ink-3 focus:border-info focus:outline-none focus:ring-2 focus:ring-info/30';

/** Single-choice chips, keyboard-friendly (radio group). */
export function Choice<T extends string>({ value, onChange, options, name, cols }: {
  value: T | null; onChange: (v: T) => void; name: string; cols?: number;
  options: { value: T; label: string; icon?: ReactNode; sub?: string }[];
}) {
  return (
    <div role="radiogroup" className={cn('grid gap-2', cols === 3 ? 'grid-cols-3' : cols === 2 ? 'grid-cols-2' : 'grid-cols-1')}>
      {options.map((o) => (
        <label key={o.value} className={cn(
          'flex min-h-12 cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2.5 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-info',
          value === o.value ? 'border-brand bg-brand-soft text-brand-ink' : 'border-line-strong bg-surface hover:bg-sunken',
        )}>
          <input type="radio" name={name} className="sr-only" checked={value === o.value} onChange={() => onChange(o.value)} />
          {o.icon}
          <span className="min-w-0">
            <span className="block font-semibold leading-snug">{o.label}</span>
            {o.sub && <span className="block text-sm text-ink-3">{o.sub}</span>}
          </span>
        </label>
      ))}
    </div>
  );
}

type Toast = { id: number; text: string; tone: 'ok' | 'error' | 'info' };
export const useToasts = create<{ list: Toast[]; push: (text: string, tone?: Toast['tone']) => void }>((set) => ({
  list: [],
  push: (text, tone = 'ok') => {
    const id = Date.now() + Math.random();
    set((s) => ({ list: [...s.list, { id, text, tone }] }));
    setTimeout(() => set((s) => ({ list: s.list.filter((x) => x.id !== id) })), 4200);
  },
}));
export const toast = (text: string, tone?: Toast['tone']) => useToasts.getState().push(text, tone);

export function Toasts() {
  const list = useToasts((s) => s.list);
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-3 z-50 flex flex-col items-center gap-2 px-4 lg:top-auto lg:bottom-6">
      {list.map((t) => (
        <div key={t.id} className={cn('pointer-events-auto max-w-md rounded-lg px-4 py-3 font-semibold text-white shadow-lg',
          t.tone === 'error' ? 'bg-danger' : t.tone === 'info' ? 'bg-ink' : 'bg-brand')}>
          {t.text}
        </div>
      ))}
    </div>
  );
}

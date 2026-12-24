import { useState, type ReactNode } from 'react';
import { BrickWall, Brush, Flame, ImageOff, PawPrint, Sparkles, Trash, Container, ShieldCheck, ShieldExclamationPoint, ChevronRight } from 'lucide-react';
import type { CategoryCode, Source } from '@safai/shared/categories';
import { CATEGORIES, SEVERITIES } from '@safai/shared/categories';
import type { Status } from '@safai/shared/domain/task-machine';
import { reasonChips, type Chip as PChip } from '@safai/shared/priority';
import { Chip, type Tone } from '@/components/ui';
import { mediaUrl } from '@/lib/api';
import { cn } from '@/lib/cn';
import { useT } from '@/lib/i18n';
import type { Flag, Task } from '@/lib/types';

const ICONS: Record<CategoryCode, typeof Trash> = {
  heap: Trash, sweeping: Brush, dead_animal: PawPrint, bin_overflow: Container, debris: BrickWall, burning: Flame,
};

export function CategoryIcon({ c, className }: { c: CategoryCode; className?: string }) {
  const I = ICONS[c] ?? Trash;
  return <I className={cn('size-5', className)} aria-hidden />;
}

export function useCategory() {
  const { lang } = useT();
  return {
    cat: (c: CategoryCode) => CATEGORIES[c]?.[lang] ?? c,
    sev: (s: string | null) => (s ? SEVERITIES[s as 'S' | 'M' | 'L']?.[lang] ?? s : ''),
  };
}

const STATUS_TONE: Partial<Record<Status, Tone>> = {
  New: 'neutral', Triaged: 'neutral', Assigned: 'neutral', Acknowledged: 'neutral', InProgress: 'amber',
  Submitted: 'blue', UnderVerification: 'blue', Verified: 'green', Closed: 'green', Returned: 'red', Appeal: 'violet',
  Filed: 'neutral', Merged: 'neutral', Transferred: 'neutral', Reopened: 'violet',
};

export function StatusPill({ status }: { status: Status }) {
  const { t } = useT();
  return <Chip tone={STATUS_TONE[status] ?? 'neutral'}>{t(`status.${status}`)}</Chip>;
}

export function SourceBadge({ source }: { source: Source }) {
  const { lang } = useT();
  const label = { cms: 'CMS', swachhata: lang === 'gu' ? 'સ્વચ્છતા ઍપ' : 'Swachhata app', staff: lang === 'gu' ? 'સ્ટાફ' : 'Staff', cctv: 'CCTV' }[source] ?? source;
  return <span className="rounded border border-line-strong px-1.5 text-xs font-semibold leading-5 text-ink-2">{label}</span>;
}

export function chipText(c: PChip, t: ReturnType<typeof useT>['t'], dur: (m: number) => string) {
  switch (c.k) {
    case 'overdue': return t('chip.overdue', { t: dur(c.mins) });
    case 'left': return t('chip.left', { t: dur(c.mins) });
    case 'p1': return t('chip.p1');
    case 'reopened': return t('chip.reopened', { n: c.level });
    case 'gvp': return t('chip.gvp');
    case 'swachhata12': return t('chip.swachhata12');
    case 'escalated': return t(`chip.escalated.${c.to}`);
  }
}

/** "Why is this card here?" chips from the shared priority rule. */
export function ReasonChips({ task, now, status, extra }: { task: Task; now: number; status?: Status; extra?: ReactNode }) {
  const { t, fmt } = useT();
  const chips = reasonChips({ ...task, status: status ?? task.status }, now);
  return (
    <div className="flex flex-wrap gap-1.5">
      {chips.map((c, i) => <Chip key={i} tone={c.tone}>{chipText(c, t, fmt.dur)}</Chip>)}
      {task.lateSync && <Chip tone="amber">{t('chip.lateSync')}</Chip>}
      {extra}
    </div>
  );
}

export function Photo({ id, alt, className, size = 'thumb', onClick }: { id: string | null; alt: string; className?: string; size?: 'thumb' | 'orig'; onClick?: () => void }) {
  const [failed, setFailed] = useState(false);
  if (!id || failed) {
    return (
      <div className={cn('grid place-items-center bg-sunken text-ink-3', className)} aria-label={alt}>
        <ImageOff className="size-6" aria-hidden />
      </div>
    );
  }
  const img = <img src={mediaUrl(id, size)} alt={alt} loading="lazy" decoding="async" onError={() => setFailed(true)} className={cn('object-cover', className)} />;
  return onClick ? <button type="button" onClick={onClick} className="block overflow-hidden rounded-[inherit]">{img}</button> : img;
}

export function AiTag({ className }: { className?: string }) {
  const { t } = useT();
  return (
    <span className={cn('inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md bg-ai-soft px-2 py-0.5 text-[13px] font-bold text-ai', className)}>
      <Sparkles className="size-3.5" aria-hidden /> {t('ai.label')}
    </span>
  );
}

/** Dashed indigo box: the one visual treatment reserved for AI output (BR-16). */
export function AiBox({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('rounded-xl border-2 border-dashed border-ai/40 bg-ai-soft/50 p-4', className)}>{children}</div>;
}

export function flagText(f: Flag, t: ReturnType<typeof useT>['t'], fmt: ReturnType<typeof useT>['fmt']) {
  return t(`flag.${f.code}`, { d: f.value !== undefined ? fmt.dist(f.value) : '', m: f.value ?? '', r: f.ref ?? '' });
}

export function FlagChips({ flags }: { flags: Flag[] }) {
  const { t, fmt } = useT();
  if (!flags.length) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {flags.map((f) => (
        <Chip key={f.code} tone={f.level === 'block' ? 'red' : f.level === 'warn' ? 'amber' : 'neutral'}>{flagText(f, t, fmt)}</Chip>
      ))}
    </div>
  );
}

export function RiskBadge({ tier }: { tier: 'low' | 'medium' | 'high' | null }) {
  const { t } = useT();
  if (!tier) return null;
  const tone: Tone = tier === 'high' ? 'red' : tier === 'medium' ? 'amber' : 'green';
  const Icon = tier === 'low' ? ShieldCheck : ShieldExclamationPoint;
  return <Chip tone={tone} icon={<Icon className="size-3.5" aria-hidden />}>{t(`risk.${tier}`)}</Chip>;
}

export function RowLink({ children, onClick, active, className }: { children: ReactNode; onClick: () => void; active?: boolean; className?: string }) {
  return (
    <button type="button" onClick={onClick} aria-current={active ? 'true' : undefined}
      className={cn('flex w-full items-start gap-3 border-b border-line px-4 py-3 text-left transition-colors hover:bg-sunken', active && 'bg-brand-soft hover:bg-brand-soft', className)}>
      <div className="min-w-0 flex-1">{children}</div>
      <ChevronRight className="mt-1 size-5 shrink-0 text-ink-3" aria-hidden />
    </button>
  );
}

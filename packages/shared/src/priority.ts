import { CATEGORIES, SWACHHATA_SLA_H, type CategoryCode, type Source } from './categories';
import { CLOCK_STOPPED, type Status } from './domain/task-machine';
import { RULES } from './rules';

export type PriorityInput = {
  status: Status;
  category: CategoryCode;
  source: Source;
  dueAt: number;
  createdAt: number;
  reopenLevel: number; // 0 none, 1 = L1, 2 = L2
  gvp: boolean; // linked to a Garbage Vulnerable Point
};

export type Chip =
  | { k: 'overdue'; mins: number; tone: 'red' }
  | { k: 'left'; mins: number; tone: 'amber' | 'neutral' }
  | { k: 'p1'; tone: 'red' }
  | { k: 'reopened'; level: number; tone: 'violet' }
  | { k: 'gvp'; tone: 'neutral' }
  | { k: 'swachhata12'; tone: 'neutral' }
  | { k: 'escalated'; to: 'csi' | 'dho'; tone: 'red' };

/** The strictest deadline that applies: the category SLA, or 12 h for Swachhata complaints. */
export function dueAtFor(category: CategoryCode, source: Source, from: number): number {
  const h = Math.min(CATEGORIES[category].slaH, source === 'swachhata' ? SWACHHATA_SLA_H : Infinity);
  return from + h * 3600_000;
}

export function escalation(t: Pick<PriorityInput, 'status' | 'dueAt'>, now: number): 'csi' | 'dho' | null {
  if (CLOCK_STOPPED.includes(t.status)) return null;
  if (now >= t.dueAt + RULES.ESCALATE_DHO_AFTER_MS) return 'dho';
  if (now >= t.dueAt) return 'csi';
  return null;
}

/**
 * The case-study priority rule, in order: overdue first; then least time left
 * against the strictest deadline; then P1 categories; then reopened items
 * (L2 before L1); then GVP-linked; then oldest first.
 *
 * Tasks whose SLA clock has stopped (Submitted, Appeal) come after live work.
 *
 * Time left is compared in whole hours, so that "2 h 10 m left" and
 * "2 h 40 m left" tie and the later rules can break the tie. Without the
 * bucket, millisecond differences would decide every comparison and the later
 * rules would never apply.
 */
export function comparePriority(a: PriorityInput, b: PriorityInput, now: number): number {
  // Work whose clock has stopped (handed in, waiting for a decision) sinks below live work.
  const sa = Number(CLOCK_STOPPED.includes(a.status));
  const sb = Number(CLOCK_STOPPED.includes(b.status));
  if (sa !== sb) return sa - sb;
  const ha = Math.floor((a.dueAt - now) / 3600_000);
  const hb = Math.floor((b.dueAt - now) / 3600_000);
  if (ha !== hb) return ha - hb;
  const p1 = Number(CATEGORIES[b.category].p1) - Number(CATEGORIES[a.category].p1);
  if (p1) return p1;
  if (a.reopenLevel !== b.reopenLevel) return b.reopenLevel - a.reopenLevel;
  if (a.gvp !== b.gvp) return Number(b.gvp) - Number(a.gvp);
  return a.createdAt - b.createdAt;
}

export function sortByPriority<T extends PriorityInput>(items: T[], now: number): T[] {
  return [...items].sort((a, b) => comparePriority(a, b, now));
}

/** Why a card sits where it does, as chips such as "3 h left · Reopened". */
export function reasonChips(t: PriorityInput, now: number): Chip[] {
  const chips: Chip[] = [];
  if (!CLOCK_STOPPED.includes(t.status)) {
    const mins = Math.round((t.dueAt - now) / 60_000);
    if (mins < 0) chips.push({ k: 'overdue', mins: -mins, tone: 'red' });
    else chips.push({ k: 'left', mins, tone: mins <= 6 * 60 ? 'amber' : 'neutral' });
    const esc = escalation(t, now);
    if (esc) chips.push({ k: 'escalated', to: esc, tone: 'red' });
  }
  if (CATEGORIES[t.category].p1) chips.push({ k: 'p1', tone: 'red' });
  if (t.reopenLevel > 0) chips.push({ k: 'reopened', level: t.reopenLevel, tone: 'violet' });
  if (t.gvp) chips.push({ k: 'gvp', tone: 'neutral' });
  if (t.source === 'swachhata') chips.push({ k: 'swachhata12', tone: 'neutral' });
  return chips;
}

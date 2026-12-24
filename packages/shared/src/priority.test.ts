import { describe, expect, it } from 'vitest';
import { comparePriority, dueAtFor, reasonChips, sortByPriority, type PriorityInput } from './priority';
import { canTransition } from './domain/task-machine';
import { haversine } from './geo';
import { hamming } from './hash';
import { uuidv7 } from './id';

const H = 3600_000;
const now = Date.UTC(2026, 11, 24, 6, 0);
const t = (o: Partial<PriorityInput>): PriorityInput => ({
  status: 'Assigned', category: 'sweeping', source: 'cms', dueAt: now + 10 * H, createdAt: now - 5 * H,
  reopenLevel: 0, gvp: false, ...o,
});

describe('priority rule', () => {
  it('puts overdue first, then least time left', () => {
    const a = t({ dueAt: now + 3 * H });
    const b = t({ dueAt: now - 5 * H });
    const c = t({ dueAt: now + 40 * H });
    expect(sortByPriority([c, a, b], now)).toEqual([b, a, c]);
  });
  it('breaks a time tie with P1, then reopened L2 > L1, then GVP, then oldest', () => {
    const base = { dueAt: now + 3 * H + 10 * 60_000 };
    const p1 = t({ ...base, category: 'heap' });
    const l2 = t({ ...base, reopenLevel: 2 });
    const l1 = t({ ...base, reopenLevel: 1 });
    const gvp = t({ ...base, gvp: true });
    const old = t({ ...base, createdAt: now - 30 * H });
    const young = t({ ...base });
    expect(sortByPriority([young, old, gvp, l1, l2, p1], now)).toEqual([p1, l2, l1, gvp, old, young]);
    expect(comparePriority(young, young, now)).toBe(0);
  });
  it('puts submitted work after live work', () => {
    const live = t({ dueAt: now + 30 * H });
    const handedIn = t({ status: 'Submitted', dueAt: now + 1 * H });
    expect(sortByPriority([handedIn, live], now)).toEqual([live, handedIn]);
  });
  it('uses the stricter Swachhata 12 h deadline', () => {
    expect(dueAtFor('heap', 'swachhata', now)).toBe(now + 12 * H);
    expect(dueAtFor('heap', 'cms', now)).toBe(now + 24 * H);
    expect(dueAtFor('sweeping', 'cms', now)).toBe(now + 48 * H);
  });
  it('explains itself with chips and escalates', () => {
    expect(reasonChips(t({ dueAt: now - 5 * H, category: 'heap' }), now).map((c) => c.k)).toEqual(['overdue', 'escalated', 'p1']);
    expect(reasonChips(t({ dueAt: now - 25 * H }), now).find((c) => c.k === 'escalated')).toMatchObject({ to: 'dho' });
    expect(reasonChips(t({ status: 'Submitted' }), now).map((c) => c.k)).toEqual([]);
  });
});

describe('task machine', () => {
  it('allows only listed transitions for listed roles', () => {
    expect(canTransition('task.submit', 'InProgress', ['MUKADAM'])).toEqual({ ok: true, to: 'Submitted' });
    expect(canTransition('task.submit', 'Assigned', ['MUKADAM'])).toEqual({ ok: false, reason: 'bad_state' });
    expect(canTransition('verify.approve', 'Submitted', ['MUKADAM'])).toEqual({ ok: false, reason: 'forbidden_role' });
    expect(canTransition('spot.report', null, ['MUKADAM'])).toEqual({ ok: true, to: 'New' });
  });
});

describe('helpers', () => {
  it('measures distance', () => {
    expect(Math.round(haversine(21.18, 72.8, 21.18, 72.8137))).toBeGreaterThan(1400);
  });
  it('counts differing bits', () => {
    expect(hamming('ffffffffffffffff', 'fffffffffffffff0')).toBe(4);
  });
  it('makes time-ordered v7 ids', () => {
    const a = uuidv7(1000), b = uuidv7(2000);
    expect(a < b).toBe(true);
    expect(a[14]).toBe('7');
  });
});

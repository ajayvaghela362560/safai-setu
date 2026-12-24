/**
 * Task lifecycle (case study §3b). One table drives the server checks, the
 * field app's optimistic updates and the supervisor buttons, so the three can
 * never disagree about what is allowed.
 */
export const STATUSES = [
  'New', 'Triaged', 'Assigned', 'Acknowledged', 'InProgress', 'Submitted', 'UnderVerification',
  'Verified', 'Closed', 'Returned', 'Appeal', 'Filed', 'Merged', 'Transferred', 'Reopened',
] as const;
export type Status = (typeof STATUSES)[number];

export const ROLES = [
  'MUKADAM', 'SSI', 'SI', 'CHIEF_SI', 'DYHO', 'HQ', 'COMMAND_CENTRE', 'CONTRACTOR',
  'CORPORATOR', 'VIGILANCE', 'IT_ADMIN',
] as const;
export type Role = (typeof ROLES)[number];

/** Actions a person can take. Field actions travel through /sync; desk actions are REST. */
export const ACTIONS = [
  'spot.report', 'task.acknowledge', 'task.decline', 'task.start', 'task.submit', 'task.appeal',
  'triage.accept', 'triage.file', 'triage.transfer', 'triage.merge', 'assign',
  'verify.approve', 'verify.return', 'verify.file', 'appeal.uphold', 'appeal.reject',
  'cms.close', 'reopen',
] as const;
export type Action = (typeof ACTIONS)[number];

export const FIELD_OPS = ['spot.report', 'task.acknowledge', 'task.decline', 'task.start', 'task.submit', 'task.appeal'] as const;
export type FieldOp = (typeof FIELD_OPS)[number];

type Rule = { from: readonly Status[] | null; to: Status; roles: readonly Role[] };

const DESK: readonly Role[] = ['SSI', 'SI', 'CHIEF_SI'];
const VERIFIER: readonly Role[] = ['SI', 'CHIEF_SI'];

export const TRANSITIONS: Record<Action, Rule> = {
  'spot.report':      { from: null, to: 'New', roles: ['MUKADAM', 'SSI', 'SI'] },
  'triage.accept':    { from: ['New', 'Reopened'], to: 'Triaged', roles: DESK },
  'assign':           { from: ['Triaged'], to: 'Assigned', roles: DESK },
  'triage.file':      { from: ['New', 'Reopened', 'Triaged'], to: 'Filed', roles: DESK },
  'triage.transfer':  { from: ['New', 'Reopened', 'Triaged'], to: 'Transferred', roles: DESK },
  'triage.merge':     { from: ['New', 'Reopened', 'Triaged'], to: 'Merged', roles: DESK },
  'task.acknowledge': { from: ['Assigned'], to: 'Acknowledged', roles: ['MUKADAM'] },
  'task.decline':     { from: ['Assigned', 'Acknowledged'], to: 'Triaged', roles: ['MUKADAM'] },
  'task.start':       { from: ['Assigned', 'Acknowledged', 'Returned'], to: 'InProgress', roles: ['MUKADAM'] },
  'task.submit':      { from: ['InProgress'], to: 'Submitted', roles: ['MUKADAM'] },
  'verify.approve':   { from: ['Submitted'], to: 'Verified', roles: VERIFIER },
  'verify.return':    { from: ['Submitted'], to: 'Returned', roles: VERIFIER },
  'verify.file':      { from: ['Submitted'], to: 'Filed', roles: VERIFIER },
  'task.appeal':      { from: ['Returned'], to: 'Appeal', roles: ['MUKADAM'] },
  'appeal.uphold':    { from: ['Appeal'], to: 'Verified', roles: ['CHIEF_SI', 'SI'] },
  'appeal.reject':    { from: ['Appeal'], to: 'InProgress', roles: ['CHIEF_SI', 'SI'] },
  'cms.close':        { from: ['Verified'], to: 'Closed', roles: DESK },
  'reopen':           { from: ['Closed'], to: 'Reopened', roles: ['SI', 'CHIEF_SI', 'HQ', 'COMMAND_CENTRE'] },
};

export type Check = { ok: true; to: Status } | { ok: false; reason: 'bad_state' | 'forbidden_role' };

export function canTransition(action: Action, from: Status | null, roles: readonly Role[]): Check {
  const rule = TRANSITIONS[action];
  if (!roles.some((r) => rule.roles.includes(r))) return { ok: false, reason: 'forbidden_role' };
  if (rule.from === null ? from !== null : from === null || !rule.from.includes(from)) {
    return { ok: false, reason: 'bad_state' };
  }
  return { ok: true, to: rule.to };
}

/** Status groups used by queues and dashboards. */
export const OPEN: readonly Status[] = ['New', 'Triaged', 'Assigned', 'Acknowledged', 'InProgress', 'Submitted', 'Returned', 'Appeal', 'Reopened'];
export const FIELD_VISIBLE: readonly Status[] = ['Assigned', 'Acknowledged', 'InProgress', 'Submitted', 'Returned', 'Appeal'];
export const TERMINAL: readonly Status[] = ['Closed', 'Filed', 'Merged', 'Transferred'];
/** The SLA clock stops when work is handed in for verification (case study §3c). */
export const CLOCK_STOPPED: readonly Status[] = ['Submitted', 'Verified', 'Closed', 'Filed', 'Merged', 'Transferred', 'Appeal'];

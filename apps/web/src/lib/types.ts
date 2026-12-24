import type { CategoryCode, Source } from '@safai/shared/categories';
import type { Role, Status } from '@safai/shared/domain/task-machine';

export type Me = {
  user: {
    id: string; name: string; nameEn: string; employeeNo: string; designation: string; zoneId: string;
    roles: Role[]; wardIds: string[]; beatIds: string[];
  };
  masters: {
    wards: { id: string; code: string; name_en: string; name_gu: string; center_lat: number; center_lng: number }[];
    beats: { id: string; ward_id: string; code: string; name: string }[];
    staff: { id: string; name: string; name_en: string; employee_no: string; designation: string; role: Role; scope_type: string; scope_id: string }[];
    reasons: { kind: string; code: string; label_en: string; label_gu: string; reroute_to: string | null }[];
  };
  aiMode: 'mock' | 'live';
  demo: boolean;
  serverTime: number;
};

export type Flag = { code: string; level: 'block' | 'warn' | 'info'; value?: number; ref?: string };

export type Task = {
  id: string; displayNo: string; wardId: string; beatId: string | null; category: CategoryCode; source: Source;
  status: Status; priority: string; severity: 'S' | 'M' | 'L' | null; lat: number; lng: number; landmark: string | null;
  description: string | null; instruction: string | null; reporterId: string | null; mukadamId: string | null;
  externalRef: string | null; receivedAt: number; dueAt: number; createdAt: number; updatedAt: number;
  submittedAt: number | null; verifiedAt: number | null; closedAt: number | null; riskTier: 'low' | 'medium' | 'high' | null;
  returnCount: number; declineCount: number; reopenLevel: number; gvp: boolean; lateSync: boolean;
  lastDeclineReason: string | null; mergedInto: string | null; transferredTo: string | null; version: number;
  photo: { report: string | null; before: string | null; after: string | null };
  // queue extras
  returned?: { reasonCode: string | null; note: string | null; decidedAt: number; appealBy: number; appealed: boolean } | null;
  ai?: { model: string; category: CategoryCode; severity: 'S' | 'M' | 'L'; confidence: number; why: string[] };
  duplicates?: { otherId: string; otherNo: string; otherStatus: Status; distanceM: number; hoursApart: number; candidateId: string }[];
  flags?: Flag[];
};

export type TaskDetail = {
  task: Task;
  photos: { id: string; kind: string; evidenceState: string; lat: number; lng: number; accuracyM: number | null; takenAt: number; receivedAt: number; capturedBy: string; distanceToTaskM: number | null; mock: boolean; lateSync: boolean; sha256: string }[];
  checks: { distanceToBeforeM: number | null; timeGapMin: number | null; nearDupBits: number | null; reusedFromTask: string | null; ai: { model: string; garbageVisible: boolean; clearedP: number; why: string[] } | null } | null;
  flags: Flag[];
  riskTier: 'low' | 'medium' | 'high' | null;
  events: { id: string; seq: number; kind: string; from: Status | null; to: Status | null; actorId: string; actorRole: string; reasonCode: string | null; note: string | null; serverTime: number; deviceCreatedAt: number | null; lateSync: boolean; clockJump: boolean; payload: Record<string, unknown> | null; hash: string; accuracyM: number | null }[];
  chain: { ok: boolean; events: number; brokenAt?: number };
  ai: { id: string; step: string; model: string; result: Record<string, unknown>; confidence: number; outcome: string | null; createdAt: number }[];
  duplicates: { candidateId: string; otherId: string; otherNo: string; otherLandmark: string; otherStatus: Status; otherReceivedAt: number; distanceM: number; hoursApart: number; status: string }[];
  verifications: { id: string; attempt_no: number; verifier_id: string; decision: string; reason_code: string | null; note: string | null; decided_at: number; override_reason: string | null }[];
  appeals: { id: string; raised_by: string; note: string | null; raised_at: number; reviewer_id: string | null; decision: string | null; decision_note: string | null; decided_at: number | null }[];
  openProposals: number;
  drafts: { instruction: { gu: string; en: string } | null; returnReason: { code: string; text: string } | null };
  can: { verify: boolean; verifierIsExecutor: boolean; approveNeedsOverride: boolean; decideAppeal: boolean };
};

export type Dashboard = {
  serverTime: number; open: number; byStatus: Partial<Record<Status, number>>; overdue: number; dueSoon: number;
  escalated: { csi: number; dho: number }; waitingTriage: number; waitingVerify: number; waitingAppeal: number; highRisk: number;
  week: { submitted: number; onTime: number; verified: number; returns: number; decisions: number; medianHoursToVerify: number | null; lateSync: number;
    ai: { triage: { decided: number; accepted: number }; afterPhoto: { decided: number; accepted: number } } };
  days: { day: number; received: number; verified: number }[];
  byCategory: Record<string, number>;
  people: { id: string; open: number; overdue: number; returned: number; submitted7: number }[];
};

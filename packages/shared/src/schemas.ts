import { z } from 'zod';
import { FIELD_OPS } from './domain/task-machine';

export const Point = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  accuracyM: z.number().min(0).max(10_000),
});

export const PhotoRef = z.object({
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
  dhash: z.string().regex(/^[0-9a-f]{16}$/),
  bytes: z.number().int().positive().max(2_000_000),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  takenAt: z.number().int(),
  brightness: z.number().optional(),
  sharpness: z.number().optional(),
  demo: z.boolean().optional(),
  ...Point.shape,
});
export type PhotoRef = z.infer<typeof PhotoRef>;

const Base = z.object({
  opId: z.uuid(),
  taskId: z.uuid(),
  baseVersion: z.number().int().min(0),
  createdAt: z.number().int(),
});

export const SyncOp = z.discriminatedUnion('kind', [
  Base.extend({
    kind: z.literal('spot.report'),
    payload: z.object({
      category: z.enum(['heap', 'sweeping', 'dead_animal', 'bin_overflow', 'debris', 'burning']),
      severity: z.enum(['S', 'M', 'L']),
      landmark: z.string().trim().min(2).max(120),
      note: z.string().trim().max(500).optional(),
      photo: PhotoRef,
    }),
  }),
  Base.extend({ kind: z.literal('task.acknowledge'), payload: z.object({}).optional() }),
  Base.extend({ kind: z.literal('task.decline'), payload: z.object({ reason: z.enum(['needs_jcb', 'needs_vehicle', 'not_my_beat', 'other']), note: z.string().max(300).optional() }) }),
  Base.extend({ kind: z.literal('task.start'), payload: z.object({ photo: PhotoRef.optional() }) }),
  Base.extend({ kind: z.literal('task.submit'), payload: z.object({ photo: PhotoRef, note: z.string().max(300).optional() }) }),
  Base.extend({ kind: z.literal('task.appeal'), payload: z.object({ reason: z.string().trim().min(5).max(500) }) }),
]);
export type SyncOp = z.infer<typeof SyncOp>;
export const FIELD_OP_KINDS = FIELD_OPS;

export const SyncRequest = z.object({
  deviceId: z.string().min(8).max(64),
  cursor: z.string().regex(/^z\d{2}:\d+$/).nullable(),
  clockOffsetMs: z.number(),
  ops: z.array(SyncOp).max(50),
});
export type SyncRequest = z.infer<typeof SyncRequest>;

export type OpResult = {
  opId: string;
  status: 'applied' | 'duplicate' | 'conflict' | 'rejected';
  version?: number;
  reason?: string;
  flags?: string[];
};

export const TriageBody = z.object({
  action: z.enum(['accept', 'file', 'transfer', 'merge']),
  version: z.number().int(),
  category: z.enum(['heap', 'sweeping', 'dead_animal', 'bin_overflow', 'debris', 'burning']).optional(),
  severity: z.enum(['S', 'M', 'L']).optional(),
  reason: z.string().trim().max(300).optional(),
  department: z.string().max(80).optional(),
  mergeInto: z.uuid().optional(),
  assigneeId: z.string().optional(),
  instruction: z.string().trim().max(500).optional(),
  aiAccepted: z.boolean().optional(),
});

export const AssignBody = z.object({
  version: z.number().int(),
  assigneeId: z.string(),
  instruction: z.string().trim().max(500).optional(),
});

export const VerifyBody = z.object({
  decision: z.enum(['approve', 'return', 'file']),
  version: z.number().int(),
  reason: z.string().trim().max(500).optional(),
  overrideReason: z.string().trim().max(300).optional(),
  markAudit: z.boolean().optional(),
  aiAgreed: z.boolean().optional(),
});

export const AppealDecideBody = z.object({
  decision: z.enum(['uphold', 'reject']),
  version: z.number().int(),
  note: z.string().trim().min(3).max(500),
});

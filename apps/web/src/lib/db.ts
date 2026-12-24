import Dexie, { type Table } from 'dexie';
import type { FieldOp } from '@safai/shared/domain/task-machine';
import type { PhotoRef } from '@safai/shared/schemas';

/**
 * On-phone storage (TDD §12). The outbox holds every field action until the
 * server confirms it, with its photo blobs, so nothing is lost without network.
 */
export type OutboxState = 'waiting' | 'sending' | 'sent' | 'rejected' | 'conflict';

export type OutboxItem = {
  opId: string;
  userId: string;
  kind: FieldOp;
  taskId: string;
  baseVersion: number;
  createdAt: number;
  payload: Record<string, unknown>;
  photo?: { orig: Blob; thumb: Blob; ref: PhotoRef; uploaded?: boolean };
  label: string;
  state: OutboxState;
  reason?: string;
  flags?: string[];
  attempts: number;
  updatedAt: number;
};

export type Snapshot = { key: string; data: unknown; savedAt: number };

class SafaiDb extends Dexie {
  outbox!: Table<OutboxItem, string>;
  snapshots!: Table<Snapshot, string>;
  meta!: Table<{ key: string; value: string }, string>;
  constructor() {
    super('safai-setu');
    this.version(1).stores({
      outbox: 'opId, userId, state, taskId, createdAt',
      snapshots: 'key',
      meta: 'key',
    });
  }
}

export const db = new SafaiDb();

export async function deviceId() {
  const row = await db.meta.get('deviceId');
  if (row) return row.value;
  const id = `web-${crypto.randomUUID()}`;
  await db.meta.put({ key: 'deviceId', value: id });
  return id;
}

/** The TDD caps the outbox at 300 MB; this reports what it holds now. */
export async function outboxBytes(userId: string) {
  let n = 0;
  await db.outbox.where('userId').equals(userId).each((i) => { n += (i.photo?.orig.size ?? 0) + (i.photo?.thumb.size ?? 0); });
  return n;
}

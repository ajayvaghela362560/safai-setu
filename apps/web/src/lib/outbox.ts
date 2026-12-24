import { create } from 'zustand';
import type { FieldOp } from '@safai/shared/domain/task-machine';
import { uuidv7 } from '@safai/shared/id';
import type { OpResult } from '@safai/shared/schemas';
import { api, ApiError, getClockOffset } from './api';
import { db, deviceId, type OutboxItem } from './db';
import type { Task } from './types';

type SyncState = {
  online: boolean;
  syncing: boolean;
  pending: number;
  items: OutboxItem[];
  lastSyncAt: number | null;
  lastError: string | null;
};

export const useSync = create<SyncState>(() => ({
  online: typeof navigator === 'undefined' ? true : navigator.onLine,
  syncing: false,
  pending: 0,
  items: [],
  lastSyncAt: null,
  lastError: null,
}));

let currentUser: string | null = null;
let onSynced: (() => void) | null = null;

export async function refreshOutbox() {
  if (!currentUser) return;
  const items = await db.outbox.where('userId').equals(currentUser).sortBy('createdAt');
  useSync.setState({ items, pending: items.filter((i) => i.state === 'waiting' || i.state === 'sending').length });
}

/** Start the background sender for this user: on load, when the network returns, and every 30 s. */
export function startOutbox(userId: string, synced: () => void) {
  currentUser = userId;
  onSynced = synced;
  const on = () => { useSync.setState({ online: true }); void flush(); };
  const off = () => useSync.setState({ online: false });
  window.addEventListener('online', on);
  window.addEventListener('offline', off);
  const timer = window.setInterval(() => void flush(), 30_000);
  void refreshOutbox().then(flush);
  return () => {
    window.removeEventListener('online', on);
    window.removeEventListener('offline', off);
    window.clearInterval(timer);
    currentUser = null;
  };
}

/**
 * Queue one field action. baseVersion counts the actions already waiting for
 * the same task, because each applied op moves the server version by one.
 */
export async function enqueue(a: {
  userId: string; kind: FieldOp; task: Pick<Task, 'id' | 'version'>; payload?: Record<string, unknown>;
  photo?: OutboxItem['photo']; label: string;
}) {
  const waiting = await db.outbox.where('taskId').equals(a.task.id).filter((i) => i.state === 'waiting' || i.state === 'sending').count();
  const item: OutboxItem = {
    opId: uuidv7(), userId: a.userId, kind: a.kind, taskId: a.task.id,
    baseVersion: a.kind === 'spot.report' ? 0 : a.task.version + waiting,
    createdAt: Date.now(), payload: a.payload ?? {}, photo: a.photo, label: a.label,
    state: 'waiting', attempts: 0, updatedAt: Date.now(),
  };
  await db.outbox.put(item);
  await refreshOutbox();
  void flush();
  return item;
}

let flushing: Promise<void> | null = null;

export function flush(): Promise<void> {
  if (flushing) return flushing;
  flushing = doFlush().finally(() => { flushing = null; });
  return flushing;
}

async function doFlush() {
  if (!currentUser || !navigator.onLine) return;
  const user = currentUser;
  const waiting = (await db.outbox.where('userId').equals(user).sortBy('createdAt')).filter((i) => i.state === 'waiting');
  if (!waiting.length) return;
  useSync.setState({ syncing: true, lastError: null });
  try {
    // 1. Photos first: the server refuses an op whose photo it has not received.
    const ready: OutboxItem[] = [];
    for (const item of waiting) {
      if (item.photo && !item.photo.uploaded) {
        try {
          const { ref, orig, thumb } = item.photo;
          await api(`/uploads/${ref.sha256}?variant=orig&t=${ref.takenAt}`, { method: 'PUT', raw: orig, headers: { 'content-type': 'image/webp' } });
          await api(`/uploads/${ref.sha256}?variant=thumb&t=${ref.takenAt}`, { method: 'PUT', raw: thumb, headers: { 'content-type': 'image/webp' } });
          item.photo.uploaded = true;
          await db.outbox.update(item.opId, { photo: item.photo });
        } catch (e) {
          if (e instanceof ApiError && e.status !== 0 && e.status < 500) {
            await db.outbox.update(item.opId, { state: 'rejected', reason: e.code, updatedAt: Date.now() });
            continue;
          }
          break; // offline or server trouble: keep order, try again later
        }
      }
      ready.push(item);
    }
    if (!ready.length) return;
    await db.outbox.bulkUpdate(ready.map((i) => ({ key: i.opId, changes: { state: 'sending' as const } })));
    await refreshOutbox();

    // 2. One /sync call for everything that is ready (max 50 ops per call).
    const cursor = (await db.meta.get(`cursor:${user}`))?.value ?? null;
    for (let i = 0; i < ready.length; i += 50) {
      const batch = ready.slice(i, i + 50);
      const ops = batch.map((it) => ({
        opId: it.opId, kind: it.kind, taskId: it.taskId, baseVersion: it.baseVersion, createdAt: it.createdAt,
        payload: it.photo ? { ...it.payload, photo: it.photo.ref } : it.payload,
      }));
      let res: { results: OpResult[]; cursor: string };
      try {
        res = await api('/sync', { body: { deviceId: await deviceId(), cursor, clockOffsetMs: getClockOffset(), ops } });
      } catch (e) {
        await db.outbox.bulkUpdate(batch.map((b) => ({ key: b.opId, changes: { state: 'waiting' as const, attempts: b.attempts + 1 } })));
        throw e;
      }
      await db.meta.put({ key: `cursor:${user}`, value: res.cursor });
      for (const r of res.results) {
        const it = batch.find((b) => b.opId === r.opId)!;
        const done = r.status === 'applied' || r.status === 'duplicate';
        const retry = r.status === 'rejected' && r.reason === 'photo_missing';
        await db.outbox.update(r.opId, {
          state: done ? 'sent' : retry ? 'waiting' : r.status === 'conflict' ? 'conflict' : 'rejected',
          reason: r.reason, flags: r.flags, attempts: it.attempts + 1, updatedAt: Date.now(),
          // Sent photos are on the server now; drop the blobs to free phone storage.
          ...(done && it.photo ? { photo: { ...it.photo, orig: new Blob(), thumb: new Blob() } } : {}),
          ...(retry && it.photo ? { photo: { ...it.photo, uploaded: false } } : {}),
        });
      }
    }
    useSync.setState({ lastSyncAt: Date.now() });
    onSynced?.();
  } catch (e) {
    useSync.setState({ lastError: e instanceof ApiError ? e.code : 'generic' });
  } finally {
    useSync.setState({ syncing: false });
    await refreshOutbox();
  }
}

export async function clearSent(userId: string) {
  await db.outbox.where('userId').equals(userId).filter((i) => i.state === 'sent').delete();
  await refreshOutbox();
}

/** What the phone believes the status is, with queued actions applied on top of the last server copy. */
export function projectStatus(t: Task, items: OutboxItem[]): { status: Task['status']; pending: number } {
  const mine = items.filter((i) => i.taskId === t.id && (i.state === 'waiting' || i.state === 'sending'));
  let status = t.status;
  for (const i of mine) {
    if (i.kind === 'task.acknowledge') status = 'Acknowledged';
    if (i.kind === 'task.start') status = 'InProgress';
    if (i.kind === 'task.submit') status = 'Submitted';
    if (i.kind === 'task.appeal') status = 'Appeal';
    if (i.kind === 'task.decline') status = 'Triaged';
  }
  return { status, pending: mine.length };
}

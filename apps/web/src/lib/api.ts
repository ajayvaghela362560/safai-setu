import { uuidv7 } from '@safai/shared/id';

export class ApiError extends Error {
  constructor(public status: number, public code: string, public body?: unknown) {
    super(code);
  }
}

/** Server time minus device time, refreshed from every response that carries serverTime. */
let clockOffsetMs = 0;
export const getClockOffset = () => clockOffsetMs;

type Opts = { method?: string; body?: unknown; idem?: boolean | string; raw?: BodyInit; headers?: Record<string, string> };

export async function api<T>(path: string, opts: Opts = {}): Promise<T> {
  const headers: Record<string, string> = { ...(opts.headers ?? {}) };
  if (opts.body !== undefined) headers['content-type'] = 'application/json';
  if (opts.idem) headers['idempotency-key'] = typeof opts.idem === 'string' ? opts.idem : uuidv7();
  const sent = Date.now();
  let res: Response;
  try {
    res = await fetch(`/api/v1${path}`, {
      method: opts.method ?? (opts.body !== undefined || opts.raw ? 'POST' : 'GET'),
      headers,
      credentials: 'same-origin',
      body: opts.raw ?? (opts.body !== undefined ? JSON.stringify(opts.body) : undefined),
    });
  } catch {
    throw new ApiError(0, 'network');
  }
  const text = await res.text();
  let json: unknown = null;
  try { json = text ? JSON.parse(text) : null; } catch { /* not JSON */ }
  if (!res.ok) {
    const code = (json as { code?: string } | null)?.code ?? (res.status >= 500 ? 'generic' : 'generic');
    throw new ApiError(res.status, code, json);
  }
  const st = (json as { serverTime?: number } | null)?.serverTime;
  if (typeof st === 'number') clockOffsetMs = st - (sent + Date.now()) / 2;
  return json as T;
}

export const isNetworkError = (e: unknown) => e instanceof ApiError && e.status === 0;
export const mediaUrl = (photoId: string, size: 'thumb' | 'orig' = 'thumb') => `/api/v1/media/${photoId}?size=${size}`;

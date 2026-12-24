import type { Context } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import type { z } from 'zod';

/**
 * RFC 9457 problem details. `code` maps to a Gujarati/English message key in
 * the web app (err.<code>), so the server never ships user-facing prose.
 */
export class Problem extends Error {
  constructor(
    public status: ContentfulStatusCode,
    public code: string,
    public detail?: string,
    public extra?: Record<string, unknown>,
  ) {
    super(detail ?? code);
  }
}

export const problemResponse = (c: Context, p: Problem) =>
  c.json(
    {
      type: `https://safai-setu.dev/problems/${p.code}`,
      title: p.code,
      status: p.status,
      detail: p.detail,
      code: p.code,
      messageKey: `err.${p.code}`,
      requestId: c.get('requestId'),
      ...p.extra,
    },
    p.status,
    { 'content-type': 'application/problem+json' },
  );

export function parse<T extends z.ZodType>(schema: T, data: unknown): z.infer<T> {
  const r = schema.safeParse(data);
  if (!r.success) {
    throw new Problem(400, 'validation', r.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '), {
      issues: r.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    });
  }
  return r.data;
}

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError } from '@/lib/api';
import { db } from '@/lib/db';
import { useLang } from '@/lib/i18n';
import type { Me } from '@/lib/types';

/** The signed-in user and masters. Cached on the phone so the field app opens offline. */
export function useMe() {
  return useQuery<Me | null>({
    queryKey: ['me'],
    queryFn: async () => {
      try {
        const me = await api<Me>('/me');
        await db.snapshots.put({ key: 'me', data: me, savedAt: Date.now() });
        return me;
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) return null;
        if (e instanceof ApiError && e.status === 0) {
          const snap = await db.snapshots.get('me');
          if (snap) return snap.data as Me;
        }
        throw e;
      }
    },
    staleTime: 5 * 60_000,
    retry: false,
  });
}

export const isField = (me: Me) => me.user.roles.includes('MUKADAM');

export function useNames() {
  const { data } = useMe();
  const lang = useLang((s) => s.lang);
  const map = new Map<string, string>();
  for (const s of data?.masters.staff ?? []) map.set(s.id, lang === 'gu' ? s.name : s.name_en);
  return (id: string | null | undefined) => (id ? map.get(id) ?? (id === 'system' ? (lang === 'gu' ? 'સિસ્ટમ' : 'System') : id) : '');
}

export function useReasonLabel() {
  const { data } = useMe();
  const lang = useLang((s) => s.lang);
  return (kind: string, code: string | null | undefined) => {
    if (!code) return '';
    const r = data?.masters.reasons.find((x) => x.kind === kind && x.code === code) ?? data?.masters.reasons.find((x) => x.code === code);
    return r ? (lang === 'gu' ? r.label_gu : r.label_en) : code;
  };
}

export function useSignOut() {
  const qc = useQueryClient();
  return async () => {
    await api('/auth/logout', { method: 'POST' }).catch(() => {});
    await db.snapshots.clear();
    qc.clear();
    window.location.href = '/login';
  };
}

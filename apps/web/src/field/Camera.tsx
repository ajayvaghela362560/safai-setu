import { useEffect, useRef, useState } from 'react';
import { Camera as CamIcon, Crosshair, Image as ImageIcon, MapPin, RefreshCw, X, Layers } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { RULES } from '@safai/shared/rules';
import type { PhotoRef } from '@safai/shared/schemas';
import { Button, Chip } from '@/components/ui';
import { api, mediaUrl } from '@/lib/api';
import { cn } from '@/lib/cn';
import { db } from '@/lib/db';
import { demoFix, watchFix, type Fix } from '@/lib/geo';
import { useT } from '@/lib/i18n';
import { fromUrl, fromVideo, quality, type Processed } from '@/lib/photo';

export type Captured = { orig: Blob; thumb: Blob; ref: PhotoRef; previewUrl: string };

/**
 * F4 evidence camera. Always the in-app camera (getUserMedia), never a file
 * picker, so an old gallery photo cannot be passed off as new. GPS is read
 * only while this screen is open (BR-26).
 */
export function Camera({ kind, ghostId, near, demo, onDone, onClose }: {
  kind: 'before' | 'after' | 'report';
  ghostId?: string | null;
  near?: { lat: number; lng: number };
  demo: boolean;
  onDone: (c: Captured) => void;
  onClose: () => void;
}) {
  const { t, fmt } = useT();
  const video = useRef<HTMLVideoElement>(null);
  // The page behind a full-screen camera must not scroll.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, []);
  const [cam, setCam] = useState<'starting' | 'live' | 'error'>('starting');
  const [fix, setFix] = useState<Fix | null>(null);
  const [gpsErr, setGpsErr] = useState<string | null>(null);
  const [shot, setShot] = useState<(Processed & { demoPhoto: boolean }) | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [ghost, setGhost] = useState(true);
  const [picking, setPicking] = useState(false);
  const demoGps = !!fix?.demo;
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    let stream: MediaStream | null = null;
    let cancelled = false;
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false });
        if (cancelled) return stream.getTracks().forEach((tr) => tr.stop());
        if (video.current) { video.current.srcObject = stream; await video.current.play().catch(() => {}); }
        setCam('live');
      } catch {
        setCam('error');
      }
    })();
    const stopGps = watchFix((f) => setFix((cur) => (cur?.demo ? cur : f)), (code) => setGpsErr(code));
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') closeRef.current(); };
    window.addEventListener('keydown', esc);
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((tr) => tr.stop());
      stopGps();
      window.removeEventListener('keydown', esc);
    };
  }, []);

  const samples = useQuery({
    queryKey: ['samples'],
    queryFn: () => api<{ samples: string[] }>('/demo/samples'),
    enabled: demo && picking,
    staleTime: Infinity,
  });

  async function shoot() {
    if (!video.current || cam !== 'live') return;
    setBusy(true); setErr(null);
    try { setShot({ ...(await fromVideo(video.current)), demoPhoto: false }); }
    catch (e) { setErr(String(e).includes('webp') ? t('err.photo_not_webp') : t('err.generic')); }
    finally { setBusy(false); }
  }

  async function chooseSample(name: string) {
    setPicking(false); setBusy(true); setErr(null);
    try { setShot({ ...(await fromUrl(`/api/v1/demo/samples/${name}`)), demoPhoto: true }); }
    catch (e) { setErr(String(e).includes('webp') ? t('err.photo_not_webp') : t('err.generic')); }
    finally { setBusy(false); }
  }

  const gpsOk = !!fix && fix.accuracyM <= RULES.GPS_RETAKE_ACCURACY_M;
  const q = shot ? quality(shot) : null;

  async function accept() {
    if (!shot || !fix) return;
    await db.meta.put({ key: 'lastFix', value: JSON.stringify({ ...fix, at: Date.now() }) });
    onDone({
      orig: shot.orig, thumb: shot.thumb, previewUrl: shot.previewUrl,
      ref: {
        sha256: shot.sha256, dhash: shot.dhash, bytes: shot.orig.size, width: shot.width, height: shot.height,
        takenAt: Date.now(), lat: fix.lat, lng: fix.lng, accuracyM: fix.accuracyM,
        brightness: shot.brightness, sharpness: shot.sharpness, demo: shot.demoPhoto || !!fix.demo || undefined,
      },
    });
  }

  const title = t(kind === 'before' ? 'cam.before' : kind === 'after' ? 'cam.after' : 'cam.report');
  const gpsChip = fix
    ? <Chip tone={gpsOk ? 'green' : 'red'} icon={<MapPin className="size-3.5" aria-hidden />}>{t('cam.gps', { n: fix.accuracyM })}{fix.demo ? ` · ${t('common.demo')}` : ''}</Chip>
    : <Chip tone="amber" icon={<Crosshair className="size-3.5 animate-pulse" aria-hidden />}>{gpsErr ? t('cam.gpsNone') : t('cam.gpsWait')}</Chip>;

  return (
    <div role="dialog" aria-modal="true" aria-label={title} className="fixed inset-0 z-40 flex flex-col bg-black text-white">
      <div className="flex items-center justify-between gap-2 px-3 py-2">
        <button onClick={onClose} className="grid size-12 place-items-center rounded-full hover:bg-white/10" aria-label={t('cam.close')}><X className="size-6" /></button>
        <h2 className="text-lg font-bold">{title}</h2>
        <div className="flex min-w-12 justify-end">{gpsChip}</div>
      </div>

      <div className="relative min-h-0 flex-1 overflow-hidden">
        {shot ? (
          <img src={shot.previewUrl} alt={title} className="absolute inset-0 size-full object-contain" />
        ) : (
          <>
            <video ref={video} playsInline muted className={cn('absolute inset-0 size-full object-cover', cam !== 'live' && 'opacity-0')} />
            {kind === 'after' && ghostId && ghost && cam === 'live' && (
              <img src={mediaUrl(ghostId)} alt="" aria-hidden className="pointer-events-none absolute inset-0 size-full object-cover opacity-35" />
            )}
            {cam === 'starting' && <p className="absolute inset-0 grid place-items-center text-white/80">{t('cam.starting')}</p>}
            {cam === 'error' && <p className="absolute inset-x-6 top-1/3 text-center text-lg">{t('cam.noCamera')}</p>}
            {kind === 'after' && ghostId && cam === 'live' && (
              <p className="absolute inset-x-0 top-3 text-center"><span className="rounded-md bg-black/60 px-3 py-1 text-sm">{t('cam.ghost')}</span></p>
            )}
          </>
        )}
        {busy && <p className="absolute inset-0 grid place-items-center bg-black/50 text-lg">{t('cam.processing')}</p>}
      </div>

      <div className="safe-bottom space-y-3 bg-black px-4 pt-3 pb-4">
        {err && <p className="rounded-lg bg-danger px-3 py-2 font-semibold">{err}</p>}
        {shot ? (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <Chip tone={q === 'ok' ? 'green' : 'amber'}>{t(q === 'ok' ? 'cam.clear' : q === 'dark' ? 'cam.dark' : 'cam.blur')}</Chip>
              {gpsChip}
              <Chip tone="neutral">{fmt.num(Math.round(shot.orig.size / 1024))} KB · {shot.width}×{shot.height}</Chip>
              {shot.demoPhoto && <Chip tone="amber">{t('common.demo')}</Chip>}
            </div>
            {fix && !gpsOk && <p className="text-sm text-warn-soft">{t('cam.gpsWeak', { n: fix.accuracyM })}</p>}
            <div className="grid grid-cols-2 gap-3">
              <Button variant="secondary" size="lg" onClick={() => setShot(null)} icon={<RefreshCw className="size-5" />}>{t('cam.retake')}</Button>
              <Button size="lg" onClick={accept} disabled={!gpsOk}>{t('cam.use')}</Button>
            </div>
          </>
        ) : (
          <div className="flex items-center justify-between gap-3">
            <div className="w-20">
              {kind === 'after' && ghostId && (
                <button onClick={() => setGhost((g) => !g)} aria-pressed={ghost} className={cn('grid size-12 place-items-center rounded-full border border-white/40', ghost && 'bg-white/20')} aria-label={t('cam.ghost')}>
                  <Layers className="size-5" />
                </button>
              )}
            </div>
            <button onClick={shoot} disabled={cam !== 'live' || busy} aria-label={t('cam.shoot')}
              className="grid size-20 place-items-center rounded-full border-4 border-white bg-white/10 disabled:opacity-40">
              <CamIcon className="size-8" />
            </button>
            <div className="w-20" />
          </div>
        )}
        {demo && !shot && (
          <div className="space-y-2 rounded-xl border border-dashed border-white/30 p-3">
            <div className="grid grid-cols-2 gap-2">
              <Button variant="secondary" size="sm" className="bg-white/10 text-white border-white/30 hover:bg-white/20" onClick={() => setPicking(true)} icon={<ImageIcon className="size-4" />}>{t('cam.demoSample')}</Button>
              <Button variant="secondary" size="sm" className={cn('bg-white/10 text-white border-white/30 hover:bg-white/20', demoGps && 'bg-white/30')} disabled={!near}
                onClick={() => near && setFix(demoFix(near))} icon={<Crosshair className="size-4" />}>{t('cam.demoGps')}</Button>
            </div>
            <p className="text-xs text-white/70">{t('cam.demoNote')}</p>
          </div>
        )}
        {demo && shot && !gpsOk && near && (
          <Button variant="secondary" size="sm" block className="bg-white/10 text-white border-white/30" onClick={() => setFix(demoFix(near))} icon={<Crosshair className="size-4" />}>{t('cam.demoGps')}</Button>
        )}
      </div>

      {picking && (
        <div className="absolute inset-0 z-10 flex flex-col bg-black/95">
          <div className="flex items-center justify-between px-3 py-2">
            <h3 className="text-lg font-bold">{t('cam.pickSample')}</h3>
            <button onClick={() => setPicking(false)} className="grid size-12 place-items-center rounded-full hover:bg-white/10" aria-label={t('cam.close')}><X className="size-6" /></button>
          </div>
          <div className="grid min-h-0 flex-1 auto-rows-max grid-cols-2 content-start gap-2 overflow-y-auto p-3 sm:grid-cols-3">
            {samples.data?.samples.map((s) => (
              <button key={s} onClick={() => chooseSample(s)} className="block aspect-[4/3] w-full overflow-hidden rounded-lg border border-white/20 focus-visible:ring-2">
                <img src={`/api/v1/demo/samples/${s}`} alt={s} loading="lazy" className="size-full object-cover" />
                <span className="block px-2 py-1 text-left text-xs text-white/80">{s}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

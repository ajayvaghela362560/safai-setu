export type Fix = { lat: number; lng: number; accuracyM: number; demo?: boolean };

/**
 * BR-26: location is read only while the camera is open (an evidence moment),
 * never in the background. Keeps the best fix until it is good enough.
 */
export function watchFix(onFix: (f: Fix) => void, onError: (code: 'denied' | 'unavailable') => void) {
  if (!('geolocation' in navigator)) { onError('unavailable'); return () => {}; }
  let best: Fix | null = null;
  const id = navigator.geolocation.watchPosition(
    (p) => {
      const f = { lat: p.coords.latitude, lng: p.coords.longitude, accuracyM: Math.round(p.coords.accuracy) };
      if (!best || f.accuracyM <= best.accuracyM) { best = f; onFix(f); }
    },
    (e) => onError(e.code === e.PERMISSION_DENIED ? 'denied' : 'unavailable'),
    { enableHighAccuracy: true, maximumAge: 5_000, timeout: 20_000 },
  );
  return () => navigator.geolocation.clearWatch(id);
}

/** Demo only: a fix a few metres from the task pin, clearly marked as simulated. */
export function demoFix(near: { lat: number; lng: number }): Fix {
  const j = () => (Math.random() - 0.5) * 0.00008;
  return { lat: near.lat + j(), lng: near.lng + j(), accuracyM: 6, demo: true };
}

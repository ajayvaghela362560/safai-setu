import { useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { Camera as CamIcon, RefreshCw } from 'lucide-react';
import { CATEGORIES, type CategoryCode, type Severity } from '@safai/shared/categories';
import { uuidv7 } from '@safai/shared/id';
import { useMe } from '@/app/session';
import { CategoryIcon } from '@/components/task';
import { Button, Card, Choice, Field, inputCls, toast } from '@/components/ui';
import { useT } from '@/lib/i18n';
import { enqueue } from '@/lib/outbox';
import { Camera, type Captured } from './Camera';
import { useLastFix } from './FieldApp';

/** F5 Report a spot: photo, type, size, landmark. The SSI triages it (step 1). */
export function Report() {
  const { data: me } = useMe();
  const { t, lang } = useT();
  const nav = useNavigate();
  const fix = useLastFix();
  const [camera, setCamera] = useState(false);
  const [photo, setPhoto] = useState<Captured | null>(null);
  const [category, setCategory] = useState<CategoryCode | null>(null);
  const [severity, setSeverity] = useState<Severity>('M');
  const [landmark, setLandmark] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [tried, setTried] = useState(false);
  if (!me) return null;
  const ward = me.masters.wards[0];
  const near = fix ?? (ward ? { lat: ward.center_lat, lng: ward.center_lng } : undefined);
  const ready = !!photo && !!category && landmark.trim().length >= 2;

  async function send() {
    setTried(true);
    if (!ready) return;
    setBusy(true);
    try {
      await enqueue({
        userId: me!.user.id, kind: 'spot.report', task: { id: uuidv7(), version: 0 }, label: landmark.trim(),
        payload: { category, severity, landmark: landmark.trim(), note: note.trim() || undefined },
        photo: { orig: photo!.orig, thumb: photo!.thumb, ref: photo!.ref },
      });
      toast(t('rep.sent'));
      nav({ to: '/field/outbox' });
    } finally { setBusy(false); }
  }

  return (
    <div className="space-y-5 px-4 pt-4">
      <h1 className="text-xl font-bold">{t('rep.title')}</h1>
      <section>
        <h2 className="mb-2 font-bold">{t('rep.photo')}</h2>
        {photo ? (
          <div className="relative overflow-hidden rounded-xl">
            <img src={photo.previewUrl} alt={t('cam.report')} className="aspect-[4/3] w-full object-cover" />
            <Button variant="secondary" size="sm" className="absolute right-2 bottom-2" onClick={() => setCamera(true)} icon={<RefreshCw className="size-4" />}>{t('cam.retake')}</Button>
          </div>
        ) : (
          <button onClick={() => setCamera(true)} className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-line-strong bg-surface font-semibold text-ink-2 hover:bg-sunken">
            <CamIcon className="size-10 text-brand" aria-hidden />{t('rep.takePhoto')}
          </button>
        )}
      </section>
      <section>
        <h2 className="mb-2 font-bold">{t('rep.category')}</h2>
        <Choice name="cat" cols={2} value={category} onChange={setCategory}
          options={(Object.keys(CATEGORIES) as CategoryCode[]).map((c) => ({ value: c, label: CATEGORIES[c][lang], icon: <CategoryIcon c={c} className="text-brand" />, sub: CATEGORIES[c].p1 ? t('chip.p1') : undefined }))} />
      </section>
      <section>
        <h2 className="mb-2 font-bold">{t('rep.size')}</h2>
        <Choice name="sev" cols={3} value={severity} onChange={setSeverity}
          options={[{ value: 'S', label: lang === 'gu' ? 'નાનો' : 'Small' }, { value: 'M', label: lang === 'gu' ? 'મધ્યમ' : 'Medium' }, { value: 'L', label: lang === 'gu' ? 'મોટો' : 'Large' }]} />
      </section>
      <Field label={t('rep.landmark')} hint={t('rep.landmarkHint')} error={tried && landmark.trim().length < 2 ? t('rep.missing') : undefined}>
        <input className={inputCls} value={landmark} onChange={(e) => setLandmark(e.target.value)} maxLength={120} autoComplete="off" />
      </Field>
      <Field label={t('rep.note')}><textarea className={inputCls} rows={3} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} /></Field>
      {tried && !ready && <Card className="border-danger/40 bg-danger-soft p-3 text-sm font-semibold text-danger">{t('rep.missing')}</Card>}
      <Button size="lg" block loading={busy} onClick={send}>{t('rep.send')}</Button>
      {camera && <Camera kind="report" near={near} demo={me.demo} onClose={() => setCamera(false)} onDone={(c) => { setPhoto(c); setCamera(false); }} />}
    </div>
  );
}

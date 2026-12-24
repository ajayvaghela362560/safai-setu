import { CATEGORIES, SEVERITIES, type CategoryCode, type Severity } from '@safai/shared/categories';
import { RULES } from '@safai/shared/rules';
import type { Bindings } from '../env';

/**
 * AI help (case study Appendix). Every output is advisory, shown as "AI સૂચન"
 * and never changes a status by itself (BR-16). A person accepts, edits or
 * ignores it, and that outcome is stored so acceptance can be measured.
 *
 * mode "mock" is deterministic rules: it runs offline, costs nothing and makes
 * the demo repeatable. mode "live" asks a Workers AI text model and falls back
 * to the rules if the call fails or returns something unusable.
 */
export type TriageHint = { category: CategoryCode; severity: Severity; confidence: number; why: string[] };
export type AfterHint = { garbageVisible: boolean; clearedP: number; why: string[] };

const KEYWORDS: [CategoryCode, RegExp][] = [
  ['dead_animal', /મૃત|ગાય|કૂતર|ભેંસ|પ્રાણી|dead|animal|carcass/i],
  ['burning', /સળગ|ધુમાડ|આગ|burn|smoke|fire/i],
  ['debris', /કાટમાળ|ઈંટ|રેતી|બાંધકામ|debris|rubble|construction|jcb/i],
  ['bin_overflow', /ડબ્બ|કન્ટેનર|bin|dustbin|container/i],
  ['sweeping', /ઝાડુ|સફાઈ નથી|પાંદડ|sweep|litter|leaves/i],
  ['heap', /ઢગલ|કચરો|heap|garbage|pile|dump/i],
];

export function mockTriage(text: string, reported: CategoryCode | null): TriageHint {
  const hit = KEYWORDS.find(([, re]) => re.test(text));
  const category = hit?.[0] ?? reported ?? 'heap';
  const why: string[] = [];
  if (hit) why.push(`kw:${hit[0]}`);
  if (reported && reported === category) why.push('matches_report');
  if (reported && reported !== category) why.push('differs_from_report');
  const big = /મોટ|ટ્રક|ટ્રેક્ટર|jcb|large|huge|ટન/i.test(text);
  const small = /નાન|થોડ|small|little/i.test(text);
  const severity: Severity = big || category === 'debris' ? 'L' : small ? 'S' : 'M';
  if (big) why.push('kw:large');
  const confidence = hit ? (reported === category ? 0.86 : 0.64) : 0.52;
  return { category, severity, confidence, why };
}

export function draftInstruction(t: { category: string; severity: string | null; landmark: string | null; dueAt: number }, lang: 'gu' | 'en' = 'gu') {
  const cat = CATEGORIES[t.category as CategoryCode] ?? CATEGORIES.heap;
  const sev = SEVERITIES[(t.severity ?? 'M') as Severity];
  const due = new Date(t.dueAt).toLocaleString(lang === 'gu' ? 'gu-IN-u-nu-gujr' : 'en-IN', {
    timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false, day: 'numeric', month: 'short',
  });
  if (lang === 'en') {
    return `${t.landmark ?? 'At the pin'}: ${cat.en.toLowerCase()} (${sev.en.toLowerCase()}). Clear it by ${due}. ` +
      `Take the before photo on arrival and the after photo from the same spot.`;
  }
  const extra = t.category === 'dead_animal' ? ' હાથમોજાં પહેરો અને વાહન મંગાવો.' : t.severity === 'L' ? ' જરૂર હોય તો ટ્રેક્ટર મંગાવો.' : '';
  return `${t.landmark ? `સ્થળ: ${t.landmark}.` : 'નકશાની પિન પર.'} ${cat.gu} (${sev.gu}). ${due} સુધીમાં સાફ કરો. ` +
    `પહોંચીને પહેલાંનો ફોટો લો અને સફાઈ પછી એ જ જગ્યાએથી પછીનો ફોટો લો.${extra}`;
}

/** Garbage-still-visible hint from the evidence checks (mock) or a model (live). */
export function mockAfter(c: { nearDupBits: number | null; sharpness?: number | null }): AfterHint {
  const why: string[] = [];
  let p = 0.82;
  if (c.nearDupBits !== null && c.nearDupBits <= RULES.SAME_SCENE_HAMMING) { p = 0.18; why.push('after_like_before'); }
  if (c.sharpness != null && c.sharpness < 60) { p = Math.min(p, 0.45); why.push('blurry'); }
  return { garbageVisible: p < 0.5, clearedP: p, why };
}

const RETURN_TEXT: Record<string, string> = {
  after_far: 'પછીનો ફોટો કામની જગ્યાથી {d} દૂર લેવાયો છે. એ જ જગ્યાએ જઈને ફરી ફોટો લો.',
  photo_reused: 'આ ફોટો પહેલાં બીજી ફરિયાદમાં વપરાયેલો છે. સ્થળ પર નવો ફોટો લો.',
  still_dirty: 'ફોટામાં કચરો હજુ દેખાય છે. પૂરી સફાઈ કરીને ફરી ફોટો લો.',
  after_like_before: 'પહેલાં અને પછીનો ફોટો લગભગ સરખો છે. સફાઈ પછીનો સ્પષ્ટ ફોટો લો.',
  photo_unclear: 'ફોટો ઝાંખો છે. પ્રકાશમાં સ્થિર હાથે ફરી ફોટો લો.',
};

export function draftReturnReason(flags: { code: string; value?: number }[]): { code: string; text: string } {
  const order = ['photo_reused', 'after_far', 'after_like_before', 'still_dirty', 'photo_unclear'];
  const f = order.map((o) => flags.find((x) => x.code === o)).find(Boolean) ?? { code: 'still_dirty' };
  const gu = new Intl.NumberFormat('gu-IN-u-nu-gujr', { maximumFractionDigits: 1 });
  const d = f.value ? (f.value >= 1000 ? `${gu.format(Math.round(f.value / 100) / 10)} કિ.મી.` : `${gu.format(Math.round(f.value))} મીટર`) : '';
  return { code: f.code === 'after_like_before' ? 'still_dirty' : f.code, text: RETURN_TEXT[f.code]!.replace('{d}', d) };
}

export async function triageHint(env: Bindings, text: string, reported: CategoryCode | null): Promise<TriageHint & { model: string }> {
  const rules = mockTriage(text, reported);
  if (env.AI_MODE !== 'live' || !env.AI) return { ...rules, model: 'rules-v1' };
  try {
    const out = (await env.AI.run(env.AI_TEXT_MODEL as keyof AiModels, {
      messages: [
        { role: 'system', content: 'Classify a municipal sanitation complaint from Surat. Reply only with JSON {"category":one of heap|sweeping|dead_animal|bin_overflow|debris|burning,"severity":"S"|"M"|"L","confidence":0..1}.' },
        { role: 'user', content: text.slice(0, 600) },
      ],
      max_tokens: 60,
    } as never)) as { response?: string };
    const j = JSON.parse(out.response?.match(/\{[^}]+\}/)?.[0] ?? '{}');
    if (!(j.category in CATEGORIES) || !['S', 'M', 'L'].includes(j.severity)) throw new Error('unusable');
    return { category: j.category, severity: j.severity, confidence: Math.min(0.95, Number(j.confidence) || 0.6), why: ['model'], model: env.AI_TEXT_MODEL };
  } catch {
    return { ...rules, model: 'rules-v1 (live fallback)' };
  }
}

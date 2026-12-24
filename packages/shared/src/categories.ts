export type CategoryCode = 'heap' | 'sweeping' | 'dead_animal' | 'bin_overflow' | 'debris' | 'burning';
export type Severity = 'S' | 'M' | 'L';
export type Source = 'cms' | 'swachhata' | 'staff' | 'cctv';

export const CATEGORIES: Record<CategoryCode, { gu: string; en: string; p1: boolean; slaH: number; icon: string }> = {
  heap:         { gu: 'કચરાનો ઢગલો', en: 'Garbage heap', p1: true, slaH: 24, icon: 'trash' },
  sweeping:     { gu: 'સફાઈ બાકી', en: 'Sweeping not done', p1: false, slaH: 48, icon: 'brush' },
  dead_animal:  { gu: 'મૃત પ્રાણી', en: 'Dead animal', p1: true, slaH: 24, icon: 'alert' },
  bin_overflow: { gu: 'ડબ્બો ભરાઈ ગયો', en: 'Bin overflowing', p1: false, slaH: 48, icon: 'bin' },
  debris:       { gu: 'બાંધકામ કાટમાળ', en: 'Construction debris', p1: false, slaH: 48, icon: 'brick' },
  burning:      { gu: 'કચરો સળગાવવો', en: 'Garbage burning', p1: true, slaH: 24, icon: 'flame' },
};

export const SEVERITIES: Record<Severity, { gu: string; en: string }> = {
  S: { gu: 'નાનો', en: 'Small' },
  M: { gu: 'મધ્યમ', en: 'Medium' },
  L: { gu: 'મોટો', en: 'Large' },
};

export const SOURCES: Record<Source, { gu: string; en: string }> = {
  cms: { gu: 'CMS', en: 'CMS' },
  swachhata: { gu: 'સ્વચ્છતા', en: 'Swachhata' },
  staff: { gu: 'સ્ટાફ', en: 'Staff' },
  cctv: { gu: 'CCTV', en: 'CCTV' },
};

/** Swachhata-app complaints carry a 12-hour deadline that is stricter than the category SLA. */
export const SWACHHATA_SLA_H = 24 / 2;

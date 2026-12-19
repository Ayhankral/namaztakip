export type SpecialDayKind = 'ramazan' | 'kandil' | 'bayram' | 'cuma';

export interface SpecialIslamicDay {
  dateKey: string;
  label: string;
  kind: SpecialDayKind;
}

const RAMADAN_RANGES: readonly { start: string; end: string; label: string }[] = [
  { start: '2025-03-01', end: '2025-03-29', label: 'Ramazan' },
  { start: '2026-02-19', end: '2026-03-19', label: 'Ramazan' },
  { start: '2027-02-08', end: '2027-03-08', label: 'Ramazan' },
  { start: '2028-01-28', end: '2028-02-26', label: 'Ramazan' },
  { start: '2029-01-16', end: '2029-02-14', label: 'Ramazan' },
  { start: '2030-01-05', end: '2030-02-03', label: 'Ramazan' },
];

const SPECIAL_DATES: Record<string, { label: string; kind: SpecialDayKind }> = {
  // 2025
  '2025-01-02': { label: 'Regaip Kandili', kind: 'kandil' },
  '2025-01-26': { label: 'Miraç Kandili', kind: 'kandil' },
  '2025-02-13': { label: 'Berat Kandili', kind: 'kandil' },
  '2025-03-26': { label: 'Kadir Gecesi', kind: 'kandil' },
  '2025-03-30': { label: 'Ramazan Bayramı', kind: 'bayram' },
  '2025-06-06': { label: 'Kurban Bayramı', kind: 'bayram' },
  '2025-09-03': { label: 'Mevlit Kandili', kind: 'kandil' },
  '2025-12-25': { label: 'Regaip Kandili', kind: 'kandil' },
  // 2026
  '2026-01-15': { label: 'Miraç Kandili', kind: 'kandil' },
  '2026-02-02': { label: 'Berat Kandili', kind: 'kandil' },
  '2026-03-16': { label: 'Kadir Gecesi', kind: 'kandil' },
  '2026-03-20': { label: 'Ramazan Bayramı', kind: 'bayram' },
  '2026-05-27': { label: 'Kurban Bayramı', kind: 'bayram' },
  '2026-08-24': { label: 'Mevlit Kandili', kind: 'kandil' },
  '2026-12-10': { label: 'Regaip Kandili', kind: 'kandil' },
  // 2027
  '2027-01-04': { label: 'Miraç Kandili', kind: 'kandil' },
  '2027-01-22': { label: 'Berat Kandili', kind: 'kandil' },
  '2027-03-05': { label: 'Kadir Gecesi', kind: 'kandil' },
  '2027-03-09': { label: 'Ramazan Bayramı', kind: 'bayram' },
  '2027-05-16': { label: 'Kurban Bayramı', kind: 'bayram' },
  '2027-08-14': { label: 'Mevlit Kandili', kind: 'kandil' },
  '2027-12-02': { label: 'Regaip Kandili', kind: 'kandil' },
  // 2028
  '2028-01-11': { label: 'Berat Kandili', kind: 'kandil' },
  '2028-02-22': { label: 'Kadir Gecesi', kind: 'kandil' },
  '2028-02-27': { label: 'Ramazan Bayramı', kind: 'bayram' },
  '2028-05-05': { label: 'Kurban Bayramı', kind: 'bayram' },
  '2028-08-03': { label: 'Mevlit Kandili', kind: 'kandil' },
  // 2029
  '2029-02-10': { label: 'Kadir Gecesi', kind: 'kandil' },
  '2029-02-15': { label: 'Ramazan Bayramı', kind: 'bayram' },
  '2029-04-24': { label: 'Kurban Bayramı', kind: 'bayram' },
  // 2030
  '2030-01-30': { label: 'Kadir Gecesi', kind: 'kandil' },
  '2030-02-04': { label: 'Ramazan Bayramı', kind: 'bayram' },
  '2030-04-13': { label: 'Kurban Bayramı', kind: 'bayram' },
};

export function formatLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function lookupSpecialIslamicDay(date: Date): SpecialIslamicDay | null {
  const key = formatLocalDateKey(date);
  const exact = SPECIAL_DATES[key];
  if (exact) {
    return { dateKey: key, label: exact.label, kind: exact.kind };
  }
  for (const range of RAMADAN_RANGES) {
    if (key >= range.start && key <= range.end) {
      return { dateKey: key, label: range.label, kind: 'ramazan' };
    }
  }
  if (date.getDay() === 5) {
    return { dateKey: key, label: 'Cuma', kind: 'cuma' };
  }
  return null;
}

export function isFridayDate(date: Date): boolean {
  return date.getDay() === 5;
}

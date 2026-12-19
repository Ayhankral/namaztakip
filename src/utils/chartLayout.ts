import type {
  BorderWeightId,
  ChartConfig,
  DayLabelFormat,
  DensityPresetId,
  DensitySpec,
  FillMap,
  KazaTemplateSpec,
  LayoutMetrics,
  PagePlan,
  PenColorOption,
  PrayerKey,
} from '../types/chart';

export const A4_WIDTH_MM = 210;
export const A4_HEIGHT_MM = 297;
export const PAGE_MARGIN_MM = 10;
export const CONTENT_WIDTH_MM = A4_WIDTH_MM - PAGE_MARGIN_MM * 2; // 190mm
export const CONTENT_HEIGHT_MM = A4_HEIGHT_MM - PAGE_MARGIN_MM * 2; // 277mm
export const COLUMNS_PER_PAGE = 3;
export const COLUMN_GAP_MM = 4;
export const COLUMN_WIDTH_MM = (CONTENT_WIDTH_MM - COLUMN_GAP_MM * (COLUMNS_PER_PAGE - 1)) / COLUMNS_PER_PAGE; // 60.6667mm
export const FIRST_PAGE_HEADER_MM = 16.5;
export const CONT_PAGE_HEADER_MM = 9.5;
export const FOOTER_HEIGHT_MM = 7;
export const BOXES_PER_PRAYER = 3;

export const BASE_PRAYERS: readonly PrayerKey[] = ['sabah', 'ogle', 'ikindi', 'aksam', 'yatsi'];

export const PRAYER_LABELS: Record<PrayerKey, string> = {
  sabah: 'Sabah:',
  ogle: 'Öğle:',
  ikindi: 'İkindi:',
  aksam: 'Akşam:',
  yatsi: 'Yatsı:',
  vitir: 'Vitir:',
};

export const PRAYER_NAMES_PLAIN: Record<PrayerKey, string> = {
  sabah: 'Sabah',
  ogle: 'Öğle',
  ikindi: 'İkindi',
  aksam: 'Akşam',
  yatsi: 'Yatsı',
  vitir: 'Vitir',
};

export const KAZA_TEMPLATES: readonly KazaTemplateSpec[] = [
  {
    id: 'classic_1883',
    label: 'Klasik 1883 Gün',
    description: "3'lü setle 627 tam gün + 2 günlük kalan borç (628 satır)",
    totalDebtDays: 1883,
    dailyTarget: 3,
    printTotalDays: 628,
    locksDebt: false,
  },
  {
    id: 'intensive_2000',
    label: '2000 Günlük Yoğun Plan',
    description: "3'lü setle 666 tam gün + 2 günlük kalan borç (667 satır)",
    totalDebtDays: 2000,
    dailyTarget: 3,
    printTotalDays: 667,
    locksDebt: false,
  },
  {
    id: 'phased_200',
    label: '200 Günlük Fazlı Plan',
    description: 'Başlangıç için motive edici ilk 200 gün',
    totalDebtDays: 200,
    dailyTarget: 3,
    printTotalDays: 67,
    locksDebt: false,
  },
  {
    id: 'phased_300',
    label: '300 Günlük Fazlı Plan',
    description: 'Orta vadeli 300 günlük kararlı takip planı',
    totalDebtDays: 300,
    dailyTarget: 3,
    printTotalDays: 100,
    locksDebt: false,
  },
  {
    id: 'custom_locked',
    label: 'Özel Borç & Kilit',
    description: 'Mevcut borç gününü sabitle ve yanlışlıkla değişmesin diye kilitle',
    totalDebtDays: 2000,
    dailyTarget: 3,
    printTotalDays: 667,
    locksDebt: true,
  },
];

export const DENSITY_PRESETS: Record<DensityPresetId, DensitySpec> = {
  economy: {
    id: 'economy',
    label: 'Ekonomi',
    description: '3,8 mm kutu · En az sayfa',
    boxSizeMm: 3.8,
    boxGapMm: 2.0,
    dayHeaderHeightMm: 4.5,
    rowHeightMm: 4.5,
    cardPaddingXMm: 2.2,
    cardPaddingYMm: 1.4,
    cardGapMm: 1.6,
    dayTitlePt: 8.0,
    prayerLabelPt: 7.5,
  },
  compact: {
    id: 'compact',
    label: 'Kompakt',
    description: '4,4 mm kutu · Dengeli yoğunluk',
    boxSizeMm: 4.4,
    boxGapMm: 2.2,
    dayHeaderHeightMm: 4.8,
    rowHeightMm: 5.15,
    cardPaddingXMm: 2.4,
    cardPaddingYMm: 1.6,
    cardGapMm: 2.0,
    dayTitlePt: 8.5,
    prayerLabelPt: 8.0,
  },
  standard: {
    id: 'standard',
    label: 'Standart',
    description: '5,0 mm kutu · Rahat boyama',
    boxSizeMm: 5.0,
    boxGapMm: 2.4,
    dayHeaderHeightMm: 5.4,
    rowHeightMm: 5.9,
    cardPaddingXMm: 2.6,
    cardPaddingYMm: 1.95,
    cardGapMm: 2.5,
    dayTitlePt: 9.4,
    prayerLabelPt: 8.8,
  },
  large: {
    id: 'large',
    label: 'Geniş',
    description: '5,8 mm kutu · En ferah görünüm',
    boxSizeMm: 5.8,
    boxGapMm: 2.6,
    dayHeaderHeightMm: 5.8,
    rowHeightMm: 6.8,
    cardPaddingXMm: 2.8,
    cardPaddingYMm: 2.4,
    cardGapMm: 3.0,
    dayTitlePt: 10.0,
    prayerLabelPt: 9.2,
  },
};

export const BORDER_WEIGHT_MM: Record<BorderWeightId, number> = {
  normal: 0.35,
  bold: 0.5,
  heavy: 0.68,
};

export const PEN_COLORS: readonly PenColorOption[] = [
  { id: 'burgundy', label: 'Gül Kurusu', hex: '#881337' },
  { id: 'forest', label: 'Zümrüt Yeşili', hex: '#14532D' },
  { id: 'ink', label: 'Siyah Kalem', hex: '#18181B' },
  { id: 'navy', label: 'Lacivert', hex: '#1E3A8A' },
  { id: 'plum', label: 'Mürdüm', hex: '#581C87' },
  { id: 'amber', label: 'Kehribar', hex: '#92400E' },
  { id: 'sage', label: 'Adaçayı', hex: '#3F6212' },
];

export const ACCENT_PRESETS: readonly PenColorOption[] = [
  { id: 'rose', label: 'Gül Kurusu', hex: '#881337' },
  { id: 'blush', label: 'Zarif Pudra', hex: '#BE185D' },
  { id: 'emerald', label: 'Zümrüt', hex: '#14532D' },
  { id: 'ocean', label: 'Lacivert', hex: '#1E3A8A' },
  { id: 'plum', label: 'Mürdüm', hex: '#581C87' },
  { id: 'bronze', label: 'Altın Kahve', hex: '#92400E' },
];

export const DEFAULT_CONFIG: ChartConfig = {
  title: 'Kaza Namazı Takip Çizelgesi',
  customAppTitle: 'Nazdar · Kaza Takip',
  ownerName: 'Nazdar',
  senderName: '',
  dedicationMessage: 'Nazdar için hazırlandı. Her adımında yanında olmak dileğiyle, Allah kabul etsin.',
  showGiftBanner: true,
  lockDedication: false,
  hideIdentityInPrivacy: true,
  decoyModeEnabled: false,
  showDailyQuote: true,
  startDay: 1,
  totalDays: 200,
  totalDebtDays: 2000,
  dailyTarget: 3,
  debtLocked: false,
  themeMode: 'rose',
  customAccentHex: null,
  largeText: false,
  wideBoxesMode: false,
  density: 'standard',
  borderWeight: 'bold',
  boxShape: 'square',
  dayLabelFormat: 'gun-n',
  flowOrder: 'column',
  includeVitir: false,
  showOwnerLine: true,
  showCardBorder: true,
  showColumnGuidesOnSample: true,
  printFilledBoxes: false,
  onlyIncompletePrint: false,
  activePenColor: '#881337',
  weeklyGoalMinPrayers: 75,
  streakFreezeAllowance: 2,
  backupReminderDays: 7,
  lastBackupEpochMs: 0,
};

export function clampStartDay(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.max(1, Math.min(99999, Math.round(value)));
}

export function clampTotalDays(value: number): number {
  if (!Number.isFinite(value)) return 200;
  return Math.max(1, Math.min(5000, Math.round(value)));
}

export function getActivePrayers(includeVitir: boolean): PrayerKey[] {
  return includeVitir ? [...BASE_PRAYERS, 'vitir'] : [...BASE_PRAYERS];
}

export function formatDayLabel(day: number, format: DayLabelFormat): string {
  switch (format) {
    case 'n-gun':
      return `${day}. Gün`;
    case 'n-gun-eq':
      return `${day}. gün =`;
    case 'gun-n':
    default:
      return `Gün ${day}`;
  }
}

export function getBoxKey(day: number, prayer: PrayerKey, boxIndex: number): string {
  return `${day}:${prayer}:${boxIndex}`;
}

export function computeDaysPerColumn(
  availableHeightMm: number,
  cardHeightMm: number,
  cardGapMm: number,
): number {
  const fit = Math.floor((availableHeightMm + cardGapMm) / (cardHeightMm + cardGapMm));
  return Math.max(1, fit);
}

export function computeLayoutMetrics(config: ChartConfig): LayoutMetrics {
  const spec = DENSITY_PRESETS[config.density];
  const prayers = getActivePrayers(config.includeVitir);
  const boxBorderMm = BORDER_WEIGHT_MM[config.borderWeight];
  const boxRadiusMm = config.boxShape === 'soft' ? 0.7 : 0;

  const cardHeightMm = Number(
    (
      spec.cardPaddingYMm * 2 +
      spec.dayHeaderHeightMm +
      prayers.length * spec.rowHeightMm
    ).toFixed(2),
  );

  const availableHeightPage1Mm = Number(
    (CONTENT_HEIGHT_MM - FIRST_PAGE_HEADER_MM - FOOTER_HEIGHT_MM).toFixed(2),
  );
  const availableHeightContMm = Number(
    (CONTENT_HEIGHT_MM - CONT_PAGE_HEADER_MM - FOOTER_HEIGHT_MM).toFixed(2),
  );

  const daysPerColumnPage1 = computeDaysPerColumn(
    availableHeightPage1Mm,
    cardHeightMm,
    spec.cardGapMm,
  );
  const daysPerColumnCont = computeDaysPerColumn(
    availableHeightContMm,
    cardHeightMm,
    spec.cardGapMm,
  );

  const usedHeightPage1Mm = Number(
    (daysPerColumnPage1 * cardHeightMm + (daysPerColumnPage1 - 1) * spec.cardGapMm).toFixed(2),
  );
  const usedHeightContMm = Number(
    (daysPerColumnCont * cardHeightMm + (daysPerColumnCont - 1) * spec.cardGapMm).toFixed(2),
  );

  const daysPerPage1 = daysPerColumnPage1 * COLUMNS_PER_PAGE;
  const daysPerPageCont = daysPerColumnCont * COLUMNS_PER_PAGE;
  const totalDays = clampTotalDays(config.totalDays);

  let totalPages = 1;
  if (totalDays > daysPerPage1) {
    totalPages += Math.ceil((totalDays - daysPerPage1) / daysPerPageCont);
  }

  return {
    spec,
    boxBorderMm,
    boxRadiusMm,
    cardHeightMm,
    prayers,
    daysPerColumnPage1,
    daysPerColumnCont,
    daysPerPage1,
    daysPerPageCont,
    usedHeightPage1Mm,
    usedHeightContMm,
    spareHeightPage1Mm: Number((availableHeightPage1Mm - usedHeightPage1Mm).toFixed(2)),
    spareHeightContMm: Number((availableHeightContMm - usedHeightContMm).toFixed(2)),
    availableHeightPage1Mm,
    availableHeightContMm,
    columnWidthMm: Number(COLUMN_WIDTH_MM.toFixed(2)),
    columnGapMm: COLUMN_GAP_MM,
    totalPages,
  };
}

export function buildPages(config: ChartConfig, dayOverrideList?: number[]): PagePlan[] {
  const startDay = clampStartDay(config.startDay);
  const totalDays = clampTotalDays(config.totalDays);
  const metrics = computeLayoutMetrics({ ...config, startDay, totalDays });

  const allDays: number[] =
    dayOverrideList && dayOverrideList.length > 0
      ? dayOverrideList
      : Array.from({ length: totalDays }, (_, i) => startDay + i);

  const pages: PagePlan[] = [];
  let cursorIdx = 0;
  let pageNumber = 1;

  const estimatedPages = (() => {
    if (allDays.length <= metrics.daysPerPage1) return 1;
    return 1 + Math.ceil((allDays.length - metrics.daysPerPage1) / metrics.daysPerPageCont);
  })();

  while (cursorIdx < allDays.length) {
    const isFirstPage = pageNumber === 1;
    const daysPerColumn = isFirstPage ? metrics.daysPerColumnPage1 : metrics.daysPerColumnCont;
    const capacity = daysPerColumn * COLUMNS_PER_PAGE;
    const pageDays = allDays.slice(cursorIdx, cursorIdx + capacity);

    const columns: (number | null)[][] = [[], [], []];

    if (config.flowOrder === 'column') {
      for (let col = 0; col < COLUMNS_PER_PAGE; col += 1) {
        for (let row = 0; row < daysPerColumn; row += 1) {
          const idx = col * daysPerColumn + row;
          columns[col].push(idx < pageDays.length ? pageDays[idx] : null);
        }
      }
    } else {
      for (let row = 0; row < daysPerColumn; row += 1) {
        for (let col = 0; col < COLUMNS_PER_PAGE; col += 1) {
          const idx = row * COLUMNS_PER_PAGE + col;
          columns[col].push(idx < pageDays.length ? pageDays[idx] : null);
        }
      }
    }

    pages.push({
      pageNumber,
      totalPages: estimatedPages,
      isFirstPage,
      daysPerColumn,
      startDay: pageDays[0],
      endDay: pageDays[pageDays.length - 1],
      columns,
    });

    cursorIdx += capacity;
    pageNumber += 1;
  }

  return pages;
}

export function countProgressInRange(
  config: ChartConfig,
  fills: FillMap,
): { filledBoxes: number; totalBoxes: number; completedDays: number; percent: number } {
  const startDay = clampStartDay(config.startDay);
  const totalDays = clampTotalDays(config.totalDays);
  const prayers = getActivePrayers(config.includeVitir);
  const totalBoxes = totalDays * prayers.length * BOXES_PER_PRAYER;

  let filledBoxes = 0;
  let completedDays = 0;

  for (let d = startDay; d < startDay + totalDays; d += 1) {
    let dayFilled = 0;
    const dayTotal = prayers.length * BOXES_PER_PRAYER;
    for (const prayer of prayers) {
      for (let b = 0; b < BOXES_PER_PRAYER; b += 1) {
        if (fills[getBoxKey(d, prayer, b)]) {
          filledBoxes += 1;
          dayFilled += 1;
        }
      }
    }
    if (dayFilled === dayTotal) {
      completedDays += 1;
    }
  }

  const percent = totalBoxes === 0 ? 0 : Math.round((filledBoxes / totalBoxes) * 100);
  return { filledBoxes, totalBoxes, completedDays, percent };
}

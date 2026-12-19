export type PrayerKey = 'sabah' | 'ogle' | 'ikindi' | 'aksam' | 'yatsi' | 'vitir';

export type DensityPresetId = 'economy' | 'compact' | 'standard' | 'large';

export type BorderWeightId = 'normal' | 'bold' | 'heavy';

export type BoxShapeId = 'square' | 'soft';

export type DayLabelFormat = 'gun-n' | 'n-gun' | 'n-gun-eq';

export type FlowOrder = 'column' | 'row';

export type AppThemeMode = 'rose' | 'midnight' | 'emerald' | 'paper' | 'light' | 'dark';

export type KazaTemplateId =
  | 'classic_1883'
  | 'intensive_2000'
  | 'phased_200'
  | 'phased_300'
  | 'custom_locked';

export interface KazaTemplateSpec {
  id: KazaTemplateId;
  label: string;
  description: string;
  totalDebtDays: number;
  dailyTarget: number;
  printTotalDays: number;
  locksDebt: boolean;
}

export interface HistoryChange {
  key: string;
  previousColor: string | null;
  nextColor: string | null;
  previousTimestamp: number | null;
  nextTimestamp: number | null;
}

export interface HistoryRecord {
  id: string;
  summary: string;
  timestamp: number;
  changes: HistoryChange[];
}

export interface PenColorOption {
  id: string;
  label: string;
  hex: string;
}

export interface ChartConfig {
  title: string;
  customAppTitle: string;
  ownerName: string;
  senderName: string;
  dedicationMessage: string;
  showGiftBanner: boolean;
  lockDedication: boolean;
  hideIdentityInPrivacy: boolean;
  decoyModeEnabled: boolean;
  showDailyQuote: boolean;
  startDay: number;
  totalDays: number;
  totalDebtDays: number;
  dailyTarget: number;
  debtLocked: boolean;
  themeMode: AppThemeMode;
  customAccentHex: string | null;
  largeText: boolean;
  wideBoxesMode: boolean;
  density: DensityPresetId;
  borderWeight: BorderWeightId;
  boxShape: BoxShapeId;
  dayLabelFormat: DayLabelFormat;
  flowOrder: FlowOrder;
  includeVitir: boolean;
  showOwnerLine: boolean;
  showCardBorder: boolean;
  showColumnGuidesOnSample: boolean;
  printFilledBoxes: boolean;
  onlyIncompletePrint: boolean;
  activePenColor: string;
  weeklyGoalMinPrayers: number;
  streakFreezeAllowance: number;
  backupReminderDays: number;
  lastBackupEpochMs: number;
}

export interface DensitySpec {
  id: DensityPresetId;
  label: string;
  description: string;
  boxSizeMm: number;
  boxGapMm: number;
  dayHeaderHeightMm: number;
  rowHeightMm: number;
  cardPaddingXMm: number;
  cardPaddingYMm: number;
  cardGapMm: number;
  dayTitlePt: number;
  prayerLabelPt: number;
}

export interface LayoutMetrics {
  spec: DensitySpec;
  boxBorderMm: number;
  boxRadiusMm: number;
  cardHeightMm: number;
  prayers: PrayerKey[];
  daysPerColumnPage1: number;
  daysPerColumnCont: number;
  daysPerPage1: number;
  daysPerPageCont: number;
  usedHeightPage1Mm: number;
  usedHeightContMm: number;
  spareHeightPage1Mm: number;
  spareHeightContMm: number;
  availableHeightPage1Mm: number;
  availableHeightContMm: number;
  columnWidthMm: number;
  columnGapMm: number;
  totalPages: number;
}

export interface PagePlan {
  pageNumber: number;
  totalPages: number;
  isFirstPage: boolean;
  daysPerColumn: number;
  startDay: number;
  endDay: number;
  /** Always length 3. Each inner array holds day numbers rendered top-to-bottom in that column. */
  columns: (number | null)[][];
}

/** Key format: `${day}:${prayer}:${boxIndex}` -> hex color */
export type FillMap = Record<string, string>;

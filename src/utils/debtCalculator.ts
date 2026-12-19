import type { ChartConfig, FillMap, HistoryRecord, PrayerKey } from '../types/chart';
import { PRAYER_NAMES_PLAIN, getActivePrayers, getBoxKey } from './chartLayout';

export interface MilestoneInfo {
  targetDays: number;
  label: string;
  completedDays: number;
  remainingDays: number;
  ratio: number;
  reached: boolean;
}

export interface PrayerBreakdownItem {
  prayer: PrayerKey;
  label: string;
  completed: number;
  total: number;
  ratio: number;
}

export interface DailyActivityPoint {
  dateKey: string;
  label: string;
  count: number;
}

export interface DebtMetricsSummary {
  totalDebtDays: number;
  dailyTarget: number;
  fullTrackingDays: number;
  remainderDebtDays: number;
  totalTrackingDays: number;
  prayersPerDay: number;
  totalPrayerDebt: number;
  completedPrayerCount: number;
  remainingPrayerCount: number;
  completedTrackingDays: number;
  remainingTrackingDays: number;
  completionPercent: number;
  currentStreakDays: number;
  bestStreakDays: number;
  todayPrayersCount: number;
  dailyVelocity: number;
  weeklyVelocity: number;
  estimatedFinishDateIso: string;
  milestones: MilestoneInfo[];
  prayerBreakdown: PrayerBreakdownItem[];
  last7Days: DailyActivityPoint[];
}

export interface BackupDocument {
  schemaVersion: number;
  exportedAt: string;
  config: ChartConfig;
  fills: FillMap;
  markTimestamps: Record<string, number>;
  notes: Record<number, string>;
  history: HistoryRecord[];
}

const WEEKDAY_SHORT_TR = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'] as const;

export function getRequiredSlotsForDay(
  dayNumber: number,
  totalDebtDays: number,
  dailyTarget: number,
): number {
  const safeDebt = Math.max(1, Math.round(totalDebtDays));
  const safeTarget = Math.max(1, Math.round(dailyTarget));
  const full = Math.floor(safeDebt / safeTarget);
  const rem = safeDebt % safeTarget;
  if (rem > 0 && dayNumber === full + 1) return rem;
  return safeTarget;
}

function toLocalDateKey(epochMs: number): string {
  const d = new Date(epochMs);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function buildMilestoneLabel(targetDays: number, totalTrackingDays: number): string {
  if (targetDays === totalTrackingDays) {
    return `Tamamlanan Yolculuk (${totalTrackingDays} Gün)`;
  }
  if (targetDays === 50) return 'İlk 50 Gün';
  if (targetDays === 100) return '100 Gün Eşiği';
  if (targetDays === 200) return '1. Büyük Aşama (200 Gün)';
  if (targetDays === 300) return '300 Gün Eşiği';
  if (targetDays === 500) return '500 Gün Eşiği';
  return `${targetDays} Gün`;
}

export function computeDebtSummary(params: {
  totalDebtDays: number;
  dailyTarget: number;
  includeVitir: boolean;
  fills: FillMap;
  markTimestamps: Record<string, number>;
  nowMs?: number;
}): DebtMetricsSummary {
  const nowMs = params.nowMs ?? Date.now();
  const totalDebtDays = Math.max(1, Math.round(params.totalDebtDays));
  const dailyTarget = Math.max(1, Math.round(params.dailyTarget));
  const prayers = getActivePrayers(params.includeVitir);
  const prayersPerDay = prayers.length;

  const fullTrackingDays = Math.floor(totalDebtDays / dailyTarget);
  const remainderDebtDays = totalDebtDays % dailyTarget;
  const totalTrackingDays = fullTrackingDays + (remainderDebtDays > 0 ? 1 : 0);
  const totalPrayerDebt = totalDebtDays * prayersPerDay;

  let completedPrayerCount = 0;
  let completedTrackingDays = 0;
  const activeDateKeys = new Set<string>();
  const dateCounts = new Map<string, number>();
  const perPrayerCompleted: Record<string, number> = {};
  for (const prayer of prayers) {
    perPrayerCompleted[prayer] = 0;
  }

  for (let d = 1; d <= totalTrackingDays; d += 1) {
    const reqSlots = getRequiredSlotsForDay(d, totalDebtDays, dailyTarget);
    let dayFilled = 0;
    const dayTotal = reqSlots * prayersPerDay;

    for (const prayer of prayers) {
      for (let s = 0; s < reqSlots; s += 1) {
        const key = getBoxKey(d, prayer, s);
        if (params.fills[key]) {
          completedPrayerCount += 1;
          perPrayerCompleted[prayer] += 1;
          dayFilled += 1;
          const ts = params.markTimestamps[key];
          if (ts) {
            const dk = toLocalDateKey(ts);
            activeDateKeys.add(dk);
            dateCounts.set(dk, (dateCounts.get(dk) ?? 0) + 1);
          }
        }
      }
    }

    if (dayFilled >= dayTotal) {
      completedTrackingDays += 1;
    }
  }

  const remainingPrayerCount = Math.max(0, totalPrayerDebt - completedPrayerCount);
  const remainingTrackingDays = Math.max(0, totalTrackingDays - completedTrackingDays);
  const completionPercent =
    totalPrayerDebt === 0 ? 0 : Math.min(100, (completedPrayerCount / totalPrayerDebt) * 100);

  // Streaks
  const sortedDates = Array.from(activeDateKeys).sort();
  let bestStreakDays = sortedDates.length > 0 ? 1 : 0;
  let run = 1;
  for (let i = 1; i < sortedDates.length; i += 1) {
    const prev = parseDateKey(sortedDates[i - 1]);
    const curr = parseDateKey(sortedDates[i]);
    const diffDays = Math.round((curr.getTime() - prev.getTime()) / 86_400_000);
    if (diffDays === 1) {
      run += 1;
      if (run > bestStreakDays) bestStreakDays = run;
    } else if (diffDays > 1) {
      run = 1;
    }
  }

  const todayKey = toLocalDateKey(nowMs);
  const yesterdayKey = toLocalDateKey(nowMs - 86_400_000);
  const todayPrayersCount = dateCounts.get(todayKey) ?? 0;

  let currentStreakDays = 0;
  let cursorKey: string | null = activeDateKeys.has(todayKey)
    ? todayKey
    : activeDateKeys.has(yesterdayKey)
      ? yesterdayKey
      : null;

  while (cursorKey && activeDateKeys.has(cursorKey)) {
    currentStreakDays += 1;
    const prev = parseDateKey(cursorKey);
    prev.setDate(prev.getDate() - 1);
    const nextKey = toLocalDateKey(prev.getTime());
    cursorKey = activeDateKeys.has(nextKey) ? nextKey : null;
  }

  // Last 7 days activity strip (oldest -> today)
  const last7Days: DailyActivityPoint[] = [];
  let weeklyVelocity = 0;
  for (let offset = 6; offset >= 0; offset -= 1) {
    const dayDate = new Date(nowMs);
    dayDate.setHours(0, 0, 0, 0);
    dayDate.setDate(dayDate.getDate() - offset);
    const dk = toLocalDateKey(dayDate.getTime());
    const count = dateCounts.get(dk) ?? 0;
    weeklyVelocity += count;
    last7Days.push({
      dateKey: dk,
      label: offset === 0 ? 'Bugün' : WEEKDAY_SHORT_TR[dayDate.getDay()],
      count,
    });
  }

  const dailyVelocity = weeklyVelocity / 7;
  const activeDaysInLast7 = last7Days.filter((d) => d.count > 0).length;
  const pace = activeDaysInLast7 >= 3 && dailyVelocity >= 1 ? dailyVelocity : dailyTarget * prayersPerDay;
  const daysNeeded = remainingPrayerCount === 0 ? 0 : Math.ceil(remainingPrayerCount / pace);
  const finishDate = new Date(nowMs);
  finishDate.setHours(0, 0, 0, 0);
  finishDate.setDate(finishDate.getDate() + daysNeeded);

  const rawTargets = [50, 100, 200, 300, 500].filter((t) => t < totalTrackingDays);
  rawTargets.push(totalTrackingDays);
  const uniqueTargets = Array.from(new Set(rawTargets)).sort((a, b) => a - b);

  const milestones: MilestoneInfo[] = uniqueTargets.map((targetDays) => ({
    targetDays,
    label: buildMilestoneLabel(targetDays, totalTrackingDays),
    completedDays: completedTrackingDays,
    remainingDays: Math.max(0, targetDays - completedTrackingDays),
    ratio: targetDays === 0 ? 0 : Math.min(1, completedTrackingDays / targetDays),
    reached: completedTrackingDays >= targetDays,
  }));

  const prayerBreakdown: PrayerBreakdownItem[] = prayers.map((prayer) => ({
    prayer,
    label: PRAYER_NAMES_PLAIN[prayer],
    completed: perPrayerCompleted[prayer] ?? 0,
    total: totalDebtDays,
    ratio: totalDebtDays === 0 ? 0 : Math.min(1, (perPrayerCompleted[prayer] ?? 0) / totalDebtDays),
  }));

  return {
    totalDebtDays,
    dailyTarget,
    fullTrackingDays,
    remainderDebtDays,
    totalTrackingDays,
    prayersPerDay,
    totalPrayerDebt,
    completedPrayerCount,
    remainingPrayerCount,
    completedTrackingDays,
    remainingTrackingDays,
    completionPercent,
    currentStreakDays,
    bestStreakDays,
    todayPrayersCount,
    dailyVelocity,
    weeklyVelocity,
    estimatedFinishDateIso: toLocalDateKey(finishDate.getTime()),
    milestones,
    prayerBreakdown,
    last7Days,
  };
}

export function findNextIncompleteDay(params: {
  totalDebtDays: number;
  dailyTarget: number;
  includeVitir: boolean;
  fills: FillMap;
}): number {
  const full = Math.floor(params.totalDebtDays / params.dailyTarget);
  const rem = params.totalDebtDays % params.dailyTarget;
  const totalTrackingDays = full + (rem > 0 ? 1 : 0);
  const prayers = getActivePrayers(params.includeVitir);

  for (let d = 1; d <= totalTrackingDays; d += 1) {
    const reqSlots = getRequiredSlotsForDay(d, params.totalDebtDays, params.dailyTarget);
    for (const prayer of prayers) {
      for (let s = 0; s < reqSlots; s += 1) {
        if (!params.fills[getBoxKey(d, prayer, s)]) {
          return d;
        }
      }
    }
  }
  return totalTrackingDays;
}

export function serializeBackup(doc: BackupDocument): string {
  return JSON.stringify(doc, null, 2);
}

export function parseBackup(rawJson: string): BackupDocument {
  const parsed = JSON.parse(rawJson) as Partial<BackupDocument>;
  if (!parsed || typeof parsed !== 'object' || !parsed.config || !parsed.fills) {
    throw new Error('Geçersiz yedek dosyası formatı.');
  }
  return {
    schemaVersion: typeof parsed.schemaVersion === 'number' ? parsed.schemaVersion : 1,
    exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : new Date().toISOString(),
    config: parsed.config,
    fills: parsed.fills,
    markTimestamps: parsed.markTimestamps ?? {},
    notes: parsed.notes ?? {},
    history: Array.isArray(parsed.history) ? parsed.history : [],
  };
}

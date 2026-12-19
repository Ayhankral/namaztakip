import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeDebtSummary,
  findNextIncompleteDay,
  getRequiredSlotsForDay,
  parseBackup,
  serializeBackup,
} from './debtCalculator';
import { DEFAULT_CONFIG, getBoxKey } from './chartLayout';

test('1883 debt days at 3/day equals 627 full days + 2 remainder = 628 tracking days', () => {
  const summary = computeDebtSummary({
    totalDebtDays: 1883,
    dailyTarget: 3,
    includeVitir: false,
    fills: {},
    markTimestamps: {},
    nowMs: new Date(2026, 4, 1).getTime(),
  });

  assert.equal(summary.fullTrackingDays, 627);
  assert.equal(summary.remainderDebtDays, 2);
  assert.equal(summary.totalTrackingDays, 628);
  assert.equal(summary.totalPrayerDebt, 1883 * 5);
  assert.equal(getRequiredSlotsForDay(627, 1883, 3), 3);
  assert.equal(getRequiredSlotsForDay(628, 1883, 3), 2);
});

test('completing day 1 updates remaining prayers, streak, next day, and milestones', () => {
  const nowMs = new Date(2026, 4, 10, 12, 0).getTime();
  const fills: Record<string, string> = {};
  const ts: Record<string, number> = {};

  for (const prayer of ['sabah', 'ogle', 'ikindi', 'aksam', 'yatsi'] as const) {
    for (let s = 0; s < 3; s += 1) {
      const k = getBoxKey(1, prayer, s);
      fills[k] = '#14532D';
      ts[k] = nowMs;
    }
  }

  const summary = computeDebtSummary({
    totalDebtDays: 1883,
    dailyTarget: 3,
    includeVitir: false,
    fills,
    markTimestamps: ts,
    nowMs,
  });

  assert.equal(summary.completedPrayerCount, 15);
  assert.equal(summary.completedTrackingDays, 1);
  assert.equal(summary.remainingTrackingDays, 627);
  assert.equal(summary.currentStreakDays, 1);
  assert.equal(summary.milestones[0].targetDays, 200);
  assert.equal(summary.milestones[0].remainingDays, 199);

  assert.equal(
    findNextIncompleteDay({
      totalDebtDays: 1883,
      dailyTarget: 3,
      includeVitir: false,
      fills,
    }),
    2,
  );
});

test('JSON backup round-trip preserves config, fills, notes, and history', () => {
  const doc = {
    schemaVersion: 1,
    exportedAt: '2026-05-10T10:00:00.000Z',
    config: DEFAULT_CONFIG,
    fills: { [getBoxKey(1, 'sabah', 0)]: '#14532D' },
    markTimestamps: { [getBoxKey(1, 'sabah', 0)]: 1778400000000 },
    notes: { 1: 'Yatsı sonrası tamamlandı' },
    history: [
      {
        id: 'h1',
        summary: 'Gün 1 · Sabah 1. kutu boyandı',
        timestamp: 1778400000000,
        changes: [],
      },
    ],
  };

  const raw = serializeBackup(doc);
  const restored = parseBackup(raw);
  assert.equal(restored.notes[1], 'Yatsı sonrası tamamlandı');
  assert.equal(restored.fills[getBoxKey(1, 'sabah', 0)], '#14532D');
  assert.equal(restored.history.length, 1);
});

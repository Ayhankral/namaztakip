import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateSmartDebt,
  computeDebtSummary,
  findNextIncompleteDay,
  getIncompleteDayNumbers,
  getRequiredSlotsForDay,
  parseBackup,
  serializeBackup,
} from './debtCalculator';
import {
  buildVerificationCard,
  decryptBackupIfEncrypted,
  encryptBackupJson,
  isEncryptedBackupEnvelope,
  mergeBackupDiff,
} from './backupCrypto';
import { lookupSpecialIslamicDay } from './islamicCalendar';
import { DEFAULT_CONFIG, KAZA_TEMPLATES, getBoxKey } from './chartLayout';

test('2000 debt days at 3/day equals 666 full days + 2 remainder = 667 tracking days and 10000 prayers', () => {
  const summary = computeDebtSummary({
    totalDebtDays: 2000,
    dailyTarget: 3,
    includeVitir: false,
    fills: {},
    markTimestamps: {},
    nowMs: new Date(2026, 4, 1).getTime(),
  });

  assert.equal(summary.fullTrackingDays, 666);
  assert.equal(summary.remainderDebtDays, 2);
  assert.equal(summary.totalTrackingDays, 667);
  assert.equal(summary.totalPrayerDebt, 10000);
  assert.equal(getRequiredSlotsForDay(666, 2000, 3), 3);
  assert.equal(getRequiredSlotsForDay(667, 2000, 3), 2);
  assert.equal(summary.heatmapCells.length, 84);
});

test('templates include classic 1883, intensive 2000, phased 200/300, and custom locked', () => {
  const ids = KAZA_TEMPLATES.map((t) => t.id);
  assert.ok(ids.includes('classic_1883'));
  assert.ok(ids.includes('intensive_2000'));
  assert.ok(ids.includes('phased_200'));
  assert.ok(ids.includes('phased_300'));
  assert.ok(ids.includes('custom_locked'));
});

test('completing day 1 updates remaining prayers, breakdown, 7-day strip, streak, and incomplete filter', () => {
  const nowMs = new Date(2026, 4, 10, 12, 0).getTime();
  const fills: Record<string, string> = {};
  const ts: Record<string, number> = {};

  for (const prayer of ['sabah', 'ogle', 'ikindi', 'aksam', 'yatsi'] as const) {
    for (let s = 0; s < 3; s += 1) {
      const k = getBoxKey(1, prayer, s);
      fills[k] = '#881337';
      ts[k] = nowMs;
    }
  }

  const summary = computeDebtSummary({
    totalDebtDays: 2000,
    dailyTarget: 3,
    includeVitir: false,
    fills,
    markTimestamps: ts,
    nowMs,
  });

  assert.equal(summary.completedPrayerCount, 15);
  assert.equal(summary.completedTrackingDays, 1);
  assert.equal(summary.remainingTrackingDays, 666);
  assert.equal(summary.currentStreakDays, 1);
  assert.ok(summary.estimatedFinishDateIso.startsWith('2028-'));

  assert.equal(
    findNextIncompleteDay({
      totalDebtDays: 2000,
      dailyTarget: 3,
      includeVitir: false,
      fills,
    }),
    2,
  );

  const incomplete = getIncompleteDayNumbers({
    startDay: 1,
    totalDays: 5,
    totalDebtDays: 2000,
    dailyTarget: 3,
    includeVitir: false,
    fills,
  });
  assert.deepEqual(incomplete, [2, 3, 4, 5]);
});

test('streak freeze bridges a single missed day', () => {
  const nowMs = new Date(2026, 4, 10, 12, 0).getTime();
  const fills: Record<string, string> = {
    [getBoxKey(1, 'sabah', 0)]: '#881337',
    [getBoxKey(2, 'sabah', 0)]: '#881337',
  };
  const ts: Record<string, number> = {
    [getBoxKey(1, 'sabah', 0)]: new Date(2026, 4, 8, 9, 0).getTime(),
    [getBoxKey(2, 'sabah', 0)]: new Date(2026, 4, 10, 9, 0).getTime(),
  };

  const withoutFreeze = computeDebtSummary({
    totalDebtDays: 2000,
    dailyTarget: 3,
    includeVitir: false,
    fills,
    markTimestamps: ts,
    nowMs,
  });
  assert.equal(withoutFreeze.currentStreakDays, 1);

  const withFreeze = computeDebtSummary({
    totalDebtDays: 2000,
    dailyTarget: 3,
    includeVitir: false,
    fills,
    markTimestamps: ts,
    streakFreezes: ['2026-05-09'],
    nowMs,
  });
  assert.equal(withFreeze.currentStreakDays, 2);
  assert.equal(withFreeze.usedFreezesCount, 1);
});

test('smart calculator deducts regular years and travel days and simulates extra daily prayers', () => {
  const res = calculateSmartDebt(
    {
      currentAge: 26,
      pubertyAge: 14,
      regularYears: 2,
      travelDays: 30,
      customDeductionDays: 0,
      dailyTargetSlots: 3,
      includeVitir: false,
    },
    new Date(2026, 4, 1).getTime(),
  );

  assert.equal(res.grossDays, 12 * 365);
  assert.equal(res.deductedDays, 2 * 365 + 30);
  assert.equal(res.netDebtDays, 10 * 365 - 30);
  assert.equal(res.simulations.length, 4);
  assert.ok(res.simulations[0].daysSaved > 0);
});

test('Islamic calendar highlights Ramadan, Kandil, and Friday', () => {
  assert.equal(lookupSpecialIslamicDay(new Date(2026, 1, 20))?.kind, 'ramazan');
  assert.equal(lookupSpecialIslamicDay(new Date(2026, 2, 16))?.label, 'Kadir Gecesi');
  assert.equal(lookupSpecialIslamicDay(new Date(2026, 4, 1))?.kind, 'cuma');
});

test('encrypted backup round-trip, wrong-passphrase rejection, verification card, and diff merge', () => {
  const plainDoc = {
    schemaVersion: 3,
    exportedAt: '2026-05-10T10:00:00.000Z',
    config: DEFAULT_CONFIG,
    fills: { [getBoxKey(1, 'sabah', 0)]: '#881337' },
    markTimestamps: { [getBoxKey(1, 'sabah', 0)]: 1778400000000 },
    notes: { 1: 'Yatsı sonrası tamamlandı' },
    history: [],
    streakFreezes: ['2026-05-09'],
  };
  const raw = serializeBackup(plainDoc);
  const encrypted = encryptBackupJson(raw, 'nazdar-2026');
  assert.equal(isEncryptedBackupEnvelope(encrypted), true);

  const decrypted = decryptBackupIfEncrypted(encrypted, 'nazdar-2026');
  const restored = parseBackup(decrypted);
  assert.equal(restored.notes[1], 'Yatsı sonrası tamamlandı');
  assert.deepEqual(restored.streakFreezes, ['2026-05-09']);

  assert.throws(() => decryptBackupIfEncrypted(encrypted, 'yanlis-sifre'));

  const card = buildVerificationCard({
    totalDebtDays: 2000,
    dailyTarget: 3,
    includeVitir: false,
    fills: restored.fills,
    markTimestamps: restored.markTimestamps,
    notes: restored.notes,
  });
  assert.equal(card.matrix.length, 11);
  assert.match(card.shortCode, /^[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}$/);

  const merged = mergeBackupDiff(
    {
      fills: { [getBoxKey(1, 'sabah', 0)]: '#14532D' },
      markTimestamps: { [getBoxKey(1, 'sabah', 0)]: 1778300000000 },
      notes: {},
      streakFreezes: [],
    },
    {
      ...plainDoc,
      fills: {
        [getBoxKey(1, 'sabah', 0)]: '#881337',
        [getBoxKey(1, 'ogle', 0)]: '#881337',
      },
      markTimestamps: {
        [getBoxKey(1, 'sabah', 0)]: 1778400000000,
        [getBoxKey(1, 'ogle', 0)]: 1778400000000,
      },
    },
  );
  assert.equal(merged.addedMarks, 1);
  assert.equal(merged.updatedMarks, 1);
  assert.equal(merged.mergedNoteCount, 1);
  assert.equal(merged.addedFreezes, 1);
  assert.equal(merged.mergedFills[getBoxKey(1, 'sabah', 0)], '#881337');
});

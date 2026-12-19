import 'package:flutter_test/flutter_test.dart';
import 'package:kaza_namazi_takip/models/kaza_models.dart';
import 'package:kaza_namazi_takip/services/calculation_service.dart';

void main() {
  test('1883 debt days at 3/day equals 627 full days + 2 remainder days = 628 tracking days', () {
    const settings = DebtSettings(totalDebtDays: 1883, dailyTarget: 3, includeVitir: false);
    final summary = CalculationService.calculateSummary(
      settings: settings,
      marks: const {},
      now: DateTime(2026, 5, 1),
    );

    expect(summary.fullTrackingDays, 627);
    expect(summary.remainderDebtDays, 2);
    expect(summary.totalTrackingDays, 628);
    expect(summary.totalPrayerDebt, 1883 * 5);
    expect(CalculationService.slotsRequiredForDay(dayNumber: 627, settings: settings), 3);
    expect(CalculationService.slotsRequiredForDay(dayNumber: 628, settings: settings), 2);
  });

  test('completing day 1 updates remaining prayers, percent, streak, and milestones', () {
    const settings = DebtSettings(totalDebtDays: 1883, dailyTarget: 3, includeVitir: false);
    final now = DateTime(2026, 5, 10, 12);
    final marks = <String, PrayerMark>{};

    for (final prayer in PrayerType.activePrayers(includeVitir: false)) {
      for (int s = 0; s < 3; s += 1) {
        final mark = PrayerMark(
          dayNumber: 1,
          prayer: prayer,
          slotIndex: s,
          colorHex: 0xFF14532D,
          markedAtEpochMs: now.millisecondsSinceEpoch,
        );
        marks[mark.key] = mark;
      }
    }

    final summary = CalculationService.calculateSummary(
      settings: settings,
      marks: marks,
      now: now,
    );

    expect(summary.completedPrayerCount, 15);
    expect(summary.completedTrackingDays, 1);
    expect(summary.remainingTrackingDays, 627);
    expect(summary.currentStreakDays, 1);
    expect(summary.milestones.first.targetDays, 200);
    expect(summary.milestones.first.remainingDays, 199);
  });
}

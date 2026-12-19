import 'package:flutter_test/flutter_test.dart';
import 'package:kaza_namazi_takip/models/kaza_models.dart';
import 'package:kaza_namazi_takip/services/calculation_service.dart';

void main() {
  test('2000 debt days at 3/day equals 666 full days + 2 remainder days = 667 tracking days', () {
    const settings = DebtSettings(totalDebtDays: 2000, dailyTarget: 3, includeVitir: false);
    final summary = CalculationService.calculateSummary(
      settings: settings,
      marks: const {},
      now: DateTime(2026, 5, 1),
    );

    expect(summary.fullTrackingDays, 666);
    expect(summary.remainderDebtDays, 2);
    expect(summary.totalTrackingDays, 667);
    expect(summary.totalPrayerDebt, 10000);
    expect(CalculationService.slotsRequiredForDay(dayNumber: 666, settings: settings), 3);
    expect(CalculationService.slotsRequiredForDay(dayNumber: 667, settings: settings), 2);
    expect(summary.prayerBreakdown.length, 5);
    expect(summary.last7Days.length, 7);
  });

  test('completing day 1 updates remaining prayers, percent, streak, breakdown, and milestones', () {
    const settings = DebtSettings(totalDebtDays: 2000, dailyTarget: 3, includeVitir: false);
    final now = DateTime(2026, 5, 10, 12);
    final marks = <String, PrayerMark>{};

    for (final prayer in PrayerType.activePrayers(includeVitir: false)) {
      for (int s = 0; s < 3; s += 1) {
        final mark = PrayerMark(
          dayNumber: 1,
          prayer: prayer,
          slotIndex: s,
          colorHex: 0xFF881337,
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
    expect(summary.remainingTrackingDays, 666);
    expect(summary.currentStreakDays, 1);
    expect(summary.todayPrayersCount, 15);
    expect(summary.prayerBreakdown.first.completed, 3);
    expect(summary.milestones.first.targetDays, 50);
    expect(summary.milestones.first.remainingDays, 49);
  });
}

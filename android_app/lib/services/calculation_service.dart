import '../models/kaza_models.dart';

class CalculationService {
  const CalculationService._();

  /// Computes complete debt statistics dynamically.
  /// Example: 1883 debt days at 3/day => 627 full days + 2 remainder debt days => 628 tracking days.
  static DebtSummary calculateSummary({
    required DebtSettings settings,
    required Map<String, PrayerMark> marks,
    DateTime? now,
  }) {
    final referenceNow = now ?? DateTime.now();
    final totalDebtDays = settings.totalDebtDays < 1 ? 1 : settings.totalDebtDays;
    final dailyTarget = settings.dailyTarget < 1 ? 1 : settings.dailyTarget;
    final prayersPerDay = settings.prayersPerDay;

    final fullTrackingDays = totalDebtDays ~/ dailyTarget;
    final remainderDebtDays = totalDebtDays % dailyTarget;
    final totalTrackingDays = fullTrackingDays + (remainderDebtDays > 0 ? 1 : 0);

    final totalPrayerDebt = totalDebtDays * prayersPerDay;

    final activePrayerIds = PrayerType.activePrayers(
      includeVitir: settings.includeVitir,
    ).map((p) => p.id).toSet();

    int completedPrayerCount = 0;
    final Map<int, int> perDayCount = {};
    final Set<DateTime> activeCalendarDays = {};

    for (final mark in marks.values) {
      if (!activePrayerIds.contains(mark.prayer.id)) continue;
      if (mark.dayNumber < 1 || mark.dayNumber > totalTrackingDays) continue;
      completedPrayerCount += 1;
      perDayCount[mark.dayNumber] = (perDayCount[mark.dayNumber] ?? 0) + 1;

      final dt = DateTime.fromMillisecondsSinceEpoch(mark.markedAtEpochMs);
      activeCalendarDays.add(DateTime(dt.year, dt.month, dt.day));
    }

    int completedTrackingDays = 0;
    for (int d = 1; d <= totalTrackingDays; d += 1) {
      final requiredSlotsForDay = slotsRequiredForDay(
        dayNumber: d,
        settings: settings,
        fullTrackingDays: fullTrackingDays,
        remainderDebtDays: remainderDebtDays,
      );
      final totalSlotsForDay = requiredSlotsForDay * prayersPerDay;
      if ((perDayCount[d] ?? 0) >= totalSlotsForDay) {
        completedTrackingDays += 1;
      }
    }

    final remainingPrayerCount =
        (totalPrayerDebt - completedPrayerCount).clamp(0, totalPrayerDebt);
    final remainingTrackingDays =
        (totalTrackingDays - completedTrackingDays).clamp(0, totalTrackingDays);
    final completionPercent = totalPrayerDebt == 0
        ? 0.0
        : (completedPrayerCount / totalPrayerDebt * 100).clamp(0.0, 100.0);

    final streaks = _computeStreaks(activeCalendarDays, referenceNow);

    final sevenDaysAgo = DateTime(
      referenceNow.year,
      referenceNow.month,
      referenceNow.day,
    ).subtract(const Duration(days: 6));

    int last7DaysPrayers = 0;
    for (final mark in marks.values) {
      if (!activePrayerIds.contains(mark.prayer.id)) continue;
      final dt = DateTime.fromMillisecondsSinceEpoch(mark.markedAtEpochMs);
      final normalized = DateTime(dt.year, dt.month, dt.day);
      if (!normalized.isBefore(sevenDaysAgo)) {
        last7DaysPrayers += 1;
      }
    }

    final expectedPrayersPerDay = dailyTarget * prayersPerDay;
    final dailyVelocity = last7DaysPrayers / 7.0;
    final weeklyVelocity = last7DaysPrayers.toDouble();

    DateTime? estimatedFinishDate;
    if (remainingPrayerCount == 0) {
      estimatedFinishDate = DateTime(
        referenceNow.year,
        referenceNow.month,
        referenceNow.day,
      );
    } else {
      final pace = dailyVelocity >= 1 ? dailyVelocity : expectedPrayersPerDay.toDouble();
      final daysNeeded = (remainingPrayerCount / pace).ceil();
      estimatedFinishDate = DateTime(
        referenceNow.year,
        referenceNow.month,
        referenceNow.day,
      ).add(Duration(days: daysNeeded));
    }

    final milestones = <MilestoneProgress>[
      MilestoneProgress(
        targetDays: 200,
        label: '1. Aşama (200 Gün)',
        completedDays: completedTrackingDays,
      ),
      MilestoneProgress(
        targetDays: 300,
        label: 'Ara Hedef (300 Gün)',
        completedDays: completedTrackingDays,
      ),
      MilestoneProgress(
        targetDays: totalTrackingDays,
        label: 'Tüm Borç ($totalTrackingDays Gün)',
        completedDays: completedTrackingDays,
      ),
    ];

    return DebtSummary(
      totalDebtDays: totalDebtDays,
      dailyTarget: dailyTarget,
      fullTrackingDays: fullTrackingDays,
      remainderDebtDays: remainderDebtDays,
      totalTrackingDays: totalTrackingDays,
      prayersPerDay: prayersPerDay,
      totalPrayerDebt: totalPrayerDebt,
      completedPrayerCount: completedPrayerCount,
      remainingPrayerCount: remainingPrayerCount,
      completedTrackingDays: completedTrackingDays,
      remainingTrackingDays: remainingTrackingDays,
      completionPercent: completionPercent,
      currentStreakDays: streaks.current,
      bestStreakDays: streaks.best,
      dailyVelocity: dailyVelocity,
      weeklyVelocity: weeklyVelocity,
      estimatedFinishDate: estimatedFinishDate,
      milestones: milestones,
    );
  }

  /// On the final remainder day (e.g. day 628 when 1883 % 3 == 2), only 2 boxes are required.
  static int slotsRequiredForDay({
    required int dayNumber,
    required DebtSettings settings,
    int? fullTrackingDays,
    int? remainderDebtDays,
  }) {
    final full = fullTrackingDays ?? (settings.totalDebtDays ~/ settings.dailyTarget);
    final rem = remainderDebtDays ?? (settings.totalDebtDays % settings.dailyTarget);
    if (rem > 0 && dayNumber == full + 1) {
      return rem;
    }
    return settings.dailyTarget;
  }

  static ({int current, int best}) _computeStreaks(
    Set<DateTime> activeDays,
    DateTime now,
  ) {
    if (activeDays.isEmpty) return (current: 0, best: 0);

    final sorted = activeDays.toList()..sort();
    int best = 1;
    int run = 1;

    for (int i = 1; i < sorted.length; i += 1) {
      final diff = sorted[i].difference(sorted[i - 1]).inDays;
      if (diff == 1) {
        run += 1;
        if (run > best) best = run;
      } else if (diff > 1) {
        run = 1;
      }
    }

    final today = DateTime(now.year, now.month, now.day);
    final yesterday = today.subtract(const Duration(days: 1));
    int current = 0;
    DateTime? cursor;

    if (activeDays.contains(today)) {
      cursor = today;
    } else if (activeDays.contains(yesterday)) {
      cursor = yesterday;
    }

    while (cursor != null && activeDays.contains(cursor)) {
      current += 1;
      final prev = cursor.subtract(const Duration(days: 1));
      cursor = activeDays.contains(prev) ? prev : null;
    }

    return (current: current, best: best);
  }
}

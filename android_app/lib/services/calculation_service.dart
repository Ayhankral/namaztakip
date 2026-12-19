import '../models/kaza_models.dart';

class CalculationService {
  const CalculationService._();

  static const List<String> _weekdayShortTr = [
    'Pzt',
    'Sal',
    'Çar',
    'Per',
    'Cum',
    'Cmt',
    'Paz',
  ];

  /// Computes complete debt statistics dynamically.
  /// Example: 2000 debt days at 3/day => 666 full days + 2 remainder debt days => 667 tracking days.
  static DebtSummary calculateSummary({
    required DebtSettings settings,
    required Map<String, PrayerMark> marks,
    DateTime? now,
  }) {
    final referenceNow = now ?? DateTime.now();
    final today = DateTime(referenceNow.year, referenceNow.month, referenceNow.day);
    final totalDebtDays = settings.totalDebtDays < 1 ? 1 : settings.totalDebtDays;
    final dailyTarget = settings.dailyTarget < 1 ? 1 : settings.dailyTarget;
    final prayersPerDay = settings.prayersPerDay;

    final fullTrackingDays = totalDebtDays ~/ dailyTarget;
    final remainderDebtDays = totalDebtDays % dailyTarget;
    final totalTrackingDays = fullTrackingDays + (remainderDebtDays > 0 ? 1 : 0);
    final totalPrayerDebt = totalDebtDays * prayersPerDay;

    final activePrayers = PrayerType.activePrayers(
      includeVitir: settings.includeVitir,
    );
    final activePrayerIds = activePrayers.map((p) => p.id).toSet();

    int completedPrayerCount = 0;
    final Map<int, int> perDayCount = {};
    final Map<String, int> perPrayerCount = {};
    final Map<DateTime, int> perCalendarDayCount = {};

    for (final mark in marks.values) {
      if (!activePrayerIds.contains(mark.prayer.id)) continue;
      if (mark.dayNumber < 1 || mark.dayNumber > totalTrackingDays) continue;

      completedPrayerCount += 1;
      perDayCount[mark.dayNumber] = (perDayCount[mark.dayNumber] ?? 0) + 1;
      perPrayerCount[mark.prayer.id] = (perPrayerCount[mark.prayer.id] ?? 0) + 1;

      final dt = DateTime.fromMillisecondsSinceEpoch(mark.markedAtEpochMs);
      final normalized = DateTime(dt.year, dt.month, dt.day);
      perCalendarDayCount[normalized] = (perCalendarDayCount[normalized] ?? 0) + 1;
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

    final streaks = _computeStreaks(perCalendarDayCount.keys.toSet(), referenceNow);

    final last7Days = <DailyActivityPoint>[];
    int last7DaysPrayers = 0;
    for (int offset = 6; offset >= 0; offset -= 1) {
      final dayDate = today.subtract(Duration(days: offset));
      final count = perCalendarDayCount[dayDate] ?? 0;
      last7DaysPrayers += count;
      final label = offset == 0 ? 'Bug' : _weekdayShortTr[dayDate.weekday - 1];
      last7Days.add(
        DailyActivityPoint(date: dayDate, shortLabel: label, count: count),
      );
    }

    final todayPrayersCount = perCalendarDayCount[today] ?? 0;
    final expectedPrayersPerDay = dailyTarget * prayersPerDay;
    final dailyVelocity = last7DaysPrayers / 7.0;
    final weeklyVelocity = last7DaysPrayers.toDouble();

    DateTime? estimatedFinishDate;
    if (remainingPrayerCount == 0) {
      estimatedFinishDate = today;
    } else {
      final activeDaysInLast7 = last7Days.where((d) => d.count > 0).length;
      final pace = activeDaysInLast7 >= 3 && dailyVelocity >= 1
          ? dailyVelocity
          : expectedPrayersPerDay.toDouble();
      final daysNeeded = (remainingPrayerCount / pace).ceil();
      estimatedFinishDate = today.add(Duration(days: daysNeeded));
    }

    final rawMilestones = <int>[
      50,
      100,
      200,
      300,
      500,
      totalTrackingDays,
    ];
    final uniqueTargets = rawMilestones.where((t) => t > 0 && t <= totalTrackingDays).toSet().toList()
      ..sort();

    final milestones = uniqueTargets.map((target) {
      final String label;
      if (target == totalTrackingDays) {
        label = 'Tüm Borç ($totalTrackingDays Gün)';
      } else if (target == 200) {
        label = '1. Büyük Aşama (200 Gün)';
      } else if (target == 50) {
        label = 'İlk Adım (50 Gün)';
      } else {
        label = 'Ara Hedef ($target Gün)';
      }
      return MilestoneProgress(
        targetDays: target,
        label: label,
        completedDays: completedTrackingDays,
      );
    }).toList();

    final prayerBreakdown = activePrayers
        .map(
          (prayer) => PrayerBreakdown(
            prayer: prayer,
            completed: perPrayerCount[prayer.id] ?? 0,
            total: totalDebtDays,
          ),
        )
        .toList();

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
      prayerBreakdown: prayerBreakdown,
      last7Days: last7Days,
      todayPrayersCount: todayPrayersCount,
    );
  }

  /// On the final remainder day (e.g. day 667 when 2000 % 3 == 2), only 2 boxes are required.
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

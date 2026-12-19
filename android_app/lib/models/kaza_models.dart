import 'package:flutter/foundation.dart';

enum PrayerType {
  sabah('sabah', 'Sabah'),
  ogle('ogle', 'Öğle'),
  ikindi('ikindi', 'İkindi'),
  aksam('aksam', 'Akşam'),
  yatsi('yatsi', 'Yatsı'),
  vitir('vitir', 'Vitir');

  const PrayerType(this.id, this.label);
  final String id;
  final String label;

  static PrayerType fromId(String id) {
    return PrayerType.values.firstWhere(
      (p) => p.id == id,
      orElse: () => PrayerType.sabah,
    );
  }

  static List<PrayerType> activePrayers({required bool includeVitir}) {
    if (includeVitir) return PrayerType.values;
    return const [sabah, ogle, ikindi, aksam, yatsi];
  }
}

enum AppThemeChoice {
  rose('rose', 'Gül Kurusu'),
  paper('paper', 'Kağıt Dokulu'),
  light('light', 'Açık'),
  dark('dark', 'Koyu');

  const AppThemeChoice(this.id, this.label);
  final String id;
  final String label;

  static AppThemeChoice fromId(String id) {
    return AppThemeChoice.values.firstWhere(
      (t) => t.id == id,
      orElse: () => AppThemeChoice.rose,
    );
  }
}

enum ReminderMode {
  off('off', 'Kapalı'),
  daily('daily', 'Günde 1 Kez'),
  perPrayer('per_prayer', 'Vakit Bazlı');

  const ReminderMode(this.id, this.label);
  final String id;
  final String label;

  static ReminderMode fromId(String id) {
    return ReminderMode.values.firstWhere(
      (r) => r.id == id,
      orElse: () => ReminderMode.off,
    );
  }
}

@immutable
class DebtSettings {
  const DebtSettings({
    this.totalDebtDays = 2000,
    this.dailyTarget = 3,
    this.phaseGoalDays = 200,
    this.includeVitir = false,
    this.theme = AppThemeChoice.rose,
    this.largeTextMode = false,
    this.reminderMode = ReminderMode.off,
    this.dailyReminderHour = 21,
    this.dailyReminderMinute = 0,
    this.biometricEnabled = false,
    this.pinLockEnabled = false,
    this.activePenColorHex = 0xFF881337,
    this.startDateIso = '2026-01-01',
    this.ownerName = '',
    this.senderName = '',
    this.dedicationMessage =
        'Her adımında yanında olmak dileğiyle. Allah kabul etsin.',
    this.showDailyQuote = true,
    this.compactThreeColMobile = false,
  });

  final int totalDebtDays;
  final int dailyTarget;
  final int phaseGoalDays;
  final bool includeVitir;
  final AppThemeChoice theme;
  final bool largeTextMode;
  final ReminderMode reminderMode;
  final int dailyReminderHour;
  final int dailyReminderMinute;
  final bool biometricEnabled;
  final bool pinLockEnabled;
  final int activePenColorHex;
  final String startDateIso;
  final String ownerName;
  final String senderName;
  final String dedicationMessage;
  final bool showDailyQuote;
  final bool compactThreeColMobile;

  int get prayersPerDay => includeVitir ? 6 : 5;

  DebtSettings copyWith({
    int? totalDebtDays,
    int? dailyTarget,
    int? phaseGoalDays,
    bool? includeVitir,
    AppThemeChoice? theme,
    bool? largeTextMode,
    ReminderMode? reminderMode,
    int? dailyReminderHour,
    int? dailyReminderMinute,
    bool? biometricEnabled,
    bool? pinLockEnabled,
    int? activePenColorHex,
    String? startDateIso,
    String? ownerName,
    String? senderName,
    String? dedicationMessage,
    bool? showDailyQuote,
    bool? compactThreeColMobile,
  }) {
    return DebtSettings(
      totalDebtDays: totalDebtDays ?? this.totalDebtDays,
      dailyTarget: dailyTarget ?? this.dailyTarget,
      phaseGoalDays: phaseGoalDays ?? this.phaseGoalDays,
      includeVitir: includeVitir ?? this.includeVitir,
      theme: theme ?? this.theme,
      largeTextMode: largeTextMode ?? this.largeTextMode,
      reminderMode: reminderMode ?? this.reminderMode,
      dailyReminderHour: dailyReminderHour ?? this.dailyReminderHour,
      dailyReminderMinute: dailyReminderMinute ?? this.dailyReminderMinute,
      biometricEnabled: biometricEnabled ?? this.biometricEnabled,
      pinLockEnabled: pinLockEnabled ?? this.pinLockEnabled,
      activePenColorHex: activePenColorHex ?? this.activePenColorHex,
      startDateIso: startDateIso ?? this.startDateIso,
      ownerName: ownerName ?? this.ownerName,
      senderName: senderName ?? this.senderName,
      dedicationMessage: dedicationMessage ?? this.dedicationMessage,
      showDailyQuote: showDailyQuote ?? this.showDailyQuote,
      compactThreeColMobile: compactThreeColMobile ?? this.compactThreeColMobile,
    );
  }

  Map<String, dynamic> toMap() {
    return {
      'id': 1,
      'total_debt_days': totalDebtDays,
      'daily_target': dailyTarget,
      'phase_goal_days': phaseGoalDays,
      'include_vitir': includeVitir ? 1 : 0,
      'theme': theme.id,
      'large_text_mode': largeTextMode ? 1 : 0,
      'reminder_mode': reminderMode.id,
      'daily_reminder_hour': dailyReminderHour,
      'daily_reminder_minute': dailyReminderMinute,
      'biometric_enabled': biometricEnabled ? 1 : 0,
      'pin_lock_enabled': pinLockEnabled ? 1 : 0,
      'active_pen_color': activePenColorHex,
      'start_date_iso': startDateIso,
      'owner_name': ownerName,
      'sender_name': senderName,
      'dedication_message': dedicationMessage,
      'show_daily_quote': showDailyQuote ? 1 : 0,
      'compact_three_col_mobile': compactThreeColMobile ? 1 : 0,
    };
  }

  factory DebtSettings.fromMap(Map<String, dynamic> map) {
    return DebtSettings(
      totalDebtDays: (map['total_debt_days'] as num?)?.toInt() ?? 2000,
      dailyTarget: ((map['daily_target'] as num?)?.toInt() ?? 3).clamp(1, 20),
      phaseGoalDays: ((map['phase_goal_days'] as num?)?.toInt() ?? 200).clamp(1, 2000),
      includeVitir: (map['include_vitir'] as int?) == 1,
      theme: AppThemeChoice.fromId((map['theme'] as String?) ?? 'rose'),
      largeTextMode: (map['large_text_mode'] as int?) == 1,
      reminderMode: ReminderMode.fromId((map['reminder_mode'] as String?) ?? 'off'),
      dailyReminderHour: (map['daily_reminder_hour'] as num?)?.toInt() ?? 21,
      dailyReminderMinute: (map['daily_reminder_minute'] as num?)?.toInt() ?? 0,
      biometricEnabled: (map['biometric_enabled'] as int?) == 1,
      pinLockEnabled: (map['pin_lock_enabled'] as int?) == 1,
      activePenColorHex: (map['active_pen_color'] as num?)?.toInt() ?? 0xFF881337,
      startDateIso: (map['start_date_iso'] as String?) ?? '2026-01-01',
      ownerName: (map['owner_name'] as String?) ?? '',
      senderName: (map['sender_name'] as String?) ?? '',
      dedicationMessage: (map['dedication_message'] as String?) ??
          'Her adımında yanında olmak dileğiyle. Allah kabul etsin.',
      showDailyQuote: (map['show_daily_quote'] as int?) != 0,
      compactThreeColMobile: (map['compact_three_col_mobile'] as int?) == 1,
    );
  }
}

@immutable
class PrayerMark {
  const PrayerMark({
    required this.dayNumber,
    required this.prayer,
    required this.slotIndex,
    required this.colorHex,
    required this.markedAtEpochMs,
  });

  final int dayNumber;
  final PrayerType prayer;
  final int slotIndex;
  final int colorHex;
  final int markedAtEpochMs;

  static String composeKey(int dayNumber, PrayerType prayer, int slotIndex) {
    return '$dayNumber:${prayer.id}:$slotIndex';
  }

  String get key => composeKey(dayNumber, prayer, slotIndex);

  Map<String, dynamic> toMap() {
    return {
      'day_number': dayNumber,
      'prayer_id': prayer.id,
      'slot_index': slotIndex,
      'color_hex': colorHex,
      'marked_at': markedAtEpochMs,
    };
  }

  factory PrayerMark.fromMap(Map<String, dynamic> map) {
    return PrayerMark(
      dayNumber: (map['day_number'] as num).toInt(),
      prayer: PrayerType.fromId(map['prayer_id'] as String),
      slotIndex: (map['slot_index'] as num).toInt(),
      colorHex: (map['color_hex'] as num).toInt(),
      markedAtEpochMs: (map['marked_at'] as num).toInt(),
    );
  }
}

@immutable
class DayNote {
  const DayNote({
    required this.dayNumber,
    required this.note,
    required this.updatedAtEpochMs,
  });

  final int dayNumber;
  final String note;
  final int updatedAtEpochMs;

  Map<String, dynamic> toMap() {
    return {
      'day_number': dayNumber,
      'note': note,
      'updated_at': updatedAtEpochMs,
    };
  }

  factory DayNote.fromMap(Map<String, dynamic> map) {
    return DayNote(
      dayNumber: (map['day_number'] as num).toInt(),
      note: map['note'] as String,
      updatedAtEpochMs: (map['updated_at'] as num).toInt(),
    );
  }
}

@immutable
class HistoryEntry {
  const HistoryEntry({
    this.id,
    required this.actionType,
    required this.summary,
    required this.payloadJson,
    required this.createdAtEpochMs,
  });

  final int? id;
  final String actionType;
  final String summary;
  final String payloadJson;
  final int createdAtEpochMs;

  Map<String, dynamic> toMap() {
    return {
      if (id != null) 'id': id,
      'action_type': actionType,
      'summary': summary,
      'payload_json': payloadJson,
      'created_at': createdAtEpochMs,
    };
  }

  factory HistoryEntry.fromMap(Map<String, dynamic> map) {
    return HistoryEntry(
      id: (map['id'] as num?)?.toInt(),
      actionType: map['action_type'] as String,
      summary: map['summary'] as String,
      payloadJson: map['payload_json'] as String,
      createdAtEpochMs: (map['created_at'] as num).toInt(),
    );
  }
}

@immutable
class MilestoneProgress {
  const MilestoneProgress({
    required this.targetDays,
    required this.label,
    required this.completedDays,
  });

  final int targetDays;
  final String label;
  final int completedDays;

  double get ratio => targetDays <= 0 ? 0 : (completedDays / targetDays).clamp(0, 1);
  bool get reached => completedDays >= targetDays;
  int get remainingDays => (targetDays - completedDays).clamp(0, targetDays);
}

@immutable
class PrayerBreakdown {
  const PrayerBreakdown({
    required this.prayer,
    required this.completed,
    required this.total,
  });

  final PrayerType prayer;
  final int completed;
  final int total;

  double get ratio => total <= 0 ? 0 : (completed / total).clamp(0, 1);
}

@immutable
class DailyActivityPoint {
  const DailyActivityPoint({
    required this.date,
    required this.shortLabel,
    required this.count,
  });

  final DateTime date;
  final String shortLabel;
  final int count;
}

@immutable
class DebtSummary {
  const DebtSummary({
    required this.totalDebtDays,
    required this.dailyTarget,
    required this.fullTrackingDays,
    required this.remainderDebtDays,
    required this.totalTrackingDays,
    required this.prayersPerDay,
    required this.totalPrayerDebt,
    required this.completedPrayerCount,
    required this.remainingPrayerCount,
    required this.completedTrackingDays,
    required this.remainingTrackingDays,
    required this.completionPercent,
    required this.currentStreakDays,
    required this.bestStreakDays,
    required this.dailyVelocity,
    required this.weeklyVelocity,
    required this.estimatedFinishDate,
    required this.milestones,
    required this.prayerBreakdown,
    required this.last7Days,
    required this.todayPrayersCount,
  });

  final int totalDebtDays;
  final int dailyTarget;
  final int fullTrackingDays;
  final int remainderDebtDays;
  final int totalTrackingDays;
  final int prayersPerDay;
  final int totalPrayerDebt;
  final int completedPrayerCount;
  final int remainingPrayerCount;
  final int completedTrackingDays;
  final int remainingTrackingDays;
  final double completionPercent;
  final int currentStreakDays;
  final int bestStreakDays;
  final double dailyVelocity;
  final double weeklyVelocity;
  final DateTime? estimatedFinishDate;
  final List<MilestoneProgress> milestones;
  final List<PrayerBreakdown> prayerBreakdown;
  final List<DailyActivityPoint> last7Days;
  final int todayPrayersCount;
}

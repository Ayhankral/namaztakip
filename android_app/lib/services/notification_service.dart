import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:timezone/data/latest_all.dart' as tz_data;
import 'package:timezone/timezone.dart' as tz;
import '../models/kaza_models.dart';

class NotificationService {
  NotificationService._();
  static final NotificationService instance = NotificationService._();

  final FlutterLocalNotificationsPlugin _plugin = FlutterLocalNotificationsPlugin();
  bool _initialized = false;

  static const int _dailyId = 1001;
  static const List<(int id, String label, int hour, int minute)> _prayerSchedule = [
    (2001, 'Sabah kaza hatırlatıcısı', 6, 30),
    (2002, 'Öğle kaza hatırlatıcısı', 13, 15),
    (2003, 'İkindi kaza hatırlatıcısı', 16, 45),
    (2004, 'Akşam kaza hatırlatıcısı', 19, 30),
    (2005, 'Yatsı kaza hatırlatıcısı', 21, 15),
  ];

  Future<void> initialize() async {
    if (_initialized) return;
    tz_data.initializeTimeZones();
    tz.setLocalLocation(tz.getLocation('Europe/Istanbul'));

    const androidInit = AndroidInitializationSettings('@mipmap/ic_launcher');
    const settings = InitializationSettings(android: androidInit);
    await _plugin.initialize(settings);
    _initialized = true;
  }

  Future<bool> requestPermission() async {
    await initialize();
    final android = _plugin.resolvePlatformSpecificImplementation<
        AndroidFlutterLocalNotificationsPlugin>();
    final granted = await android?.requestNotificationsPermission();
    return granted ?? true;
  }

  Future<void> applySchedule(DebtSettings settings) async {
    await initialize();
    await _plugin.cancelAll();

    if (settings.reminderMode == ReminderMode.off) return;

    const details = NotificationDetails(
      android: AndroidNotificationDetails(
        'kaza_reminders',
        'Kaza Namazı Hatırlatıcıları',
        channelDescription: 'Günlük veya vakit bazlı çevrimdışı kaza namazı hatırlatmaları',
        importance: Importance.defaultImportance,
        priority: Priority.defaultPriority,
      ),
    );

    if (settings.reminderMode == ReminderMode.daily) {
      await _plugin.zonedSchedule(
        _dailyId,
        'Kaza Namazı Takip',
        'Bugünkü ${settings.dailyTarget}\'lü kaza hedefinizi işaretlemeyi unutmayın.',
        _nextInstanceOfTime(settings.dailyReminderHour, settings.dailyReminderMinute),
        details,
        androidScheduleMode: AndroidScheduleMode.inexactAllowWhileIdle,
        uiLocalNotificationDateInterpretation:
            UILocalNotificationDateInterpretation.absoluteTime,
        matchDateTimeComponents: DateTimeComponents.time,
      );
      return;
    }

    for (final item in _prayerSchedule) {
      await _plugin.zonedSchedule(
        item.$1,
        'Kaza Vakti Hatırlatması',
        item.$2,
        _nextInstanceOfTime(item.$3, item.$4),
        details,
        androidScheduleMode: AndroidScheduleMode.inexactAllowWhileIdle,
        uiLocalNotificationDateInterpretation:
            UILocalNotificationDateInterpretation.absoluteTime,
        matchDateTimeComponents: DateTimeComponents.time,
      );
    }
  }

  Future<void> syncSchedules(DebtSettings settings) => applySchedule(settings);

  tz.TZDateTime _nextInstanceOfTime(int hour, int minute) {
    final now = tz.TZDateTime.now(tz.local);
    var scheduled = tz.TZDateTime(tz.local, now.year, now.month, now.day, hour, minute);
    if (scheduled.isBefore(now)) {
      scheduled = scheduled.add(const Duration(days: 1));
    }
    return scheduled;
  }
}

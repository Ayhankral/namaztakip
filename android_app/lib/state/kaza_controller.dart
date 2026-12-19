import 'package:flutter/foundation.dart';
import '../data/database_helper.dart';
import '../models/kaza_models.dart';
import '../services/calculation_service.dart';
import '../services/notification_service.dart';
import '../services/security_service.dart';

class KazaController extends ChangeNotifier {
  final DatabaseHelper _db = DatabaseHelper.instance;
  final SecurityService _security = SecurityService.instance;
  final NotificationService _notifications = NotificationService.instance;

  DebtSettings settings = const DebtSettings();
  Map<String, PrayerMark> marks = {};
  Map<int, DayNote> notes = {};
  List<HistoryEntry> history = [];
  bool isLoading = true;
  bool isLocked = false;
  int currentTab = 0;

  DebtSummary get summary => CalculationService.calculateSummary(
        settings: settings,
        marks: marks,
      );

  Future<void> bootstrap() async {
    isLoading = true;
    notifyListeners();

    settings = await _db.loadSettings();
    marks = await _db.loadAllMarks();
    notes = await _db.loadAllNotes();
    history = await _db.loadHistory();

    final hasPin = await _security.hasPin();
    isLocked = (settings.pinLockEnabled && hasPin) || settings.biometricEnabled;

    isLoading = false;
    notifyListeners();
  }

  void setTab(int index) {
    currentTab = index;
    notifyListeners();
  }

  void unlock() {
    isLocked = false;
    notifyListeners();
  }

  Future<bool> verifyPin(String pin) async {
    final ok = await _security.verifyPin(pin);
    if (ok) {
      isLocked = false;
      notifyListeners();
    }
    return ok;
  }

  Future<bool> tryBiometricUnlock() async {
    final ok = await _security.authenticateWithBiometrics();
    if (ok) {
      isLocked = false;
      notifyListeners();
    }
    return ok;
  }

  Future<void> updateSettings(DebtSettings updated) async {
    settings = updated;
    await _db.saveSettings(updated);
    await _notifications.applySchedule(updated);
    notifyListeners();
  }

  Future<void> toggleBox({
    required int dayNumber,
    required PrayerType prayer,
    required int slotIndex,
  }) async {
    await _db.toggleMark(
      dayNumber: dayNumber,
      prayer: prayer,
      slotIndex: slotIndex,
      colorHex: settings.activePenColorHex,
    );
    await _reloadData();
  }

  Future<void> completeDay(int dayNumber) async {
    final prayers = PrayerType.activePrayers(includeVitir: settings.includeVitir);
    final slots = CalculationService.slotsRequiredForDay(
      dayNumber: dayNumber,
      settings: settings,
    );
    await _db.completeDaySet(
      dayNumber: dayNumber,
      prayers: prayers,
      slotCount: slots,
      colorHex: settings.activePenColorHex,
    );
    await _reloadData();
  }

  Future<bool> undo() async {
    final ok = await _db.undoLastAction();
    if (ok) {
      await _reloadData();
    }
    return ok;
  }

  Future<void> saveNote(int dayNumber, String noteText) async {
    await _db.saveNote(dayNumber, noteText);
    notes = await _db.loadAllNotes();
    notifyListeners();
  }

  int nextIncompleteDay() {
    final total = summary.totalTrackingDays;
    final prayers = PrayerType.activePrayers(includeVitir: settings.includeVitir);
    for (int d = 1; d <= total; d += 1) {
      final slots = CalculationService.slotsRequiredForDay(
        dayNumber: d,
        settings: settings,
      );
      for (final p in prayers) {
        for (int s = 0; s < slots; s += 1) {
          if (!marks.containsKey(PrayerMark.composeKey(d, p, s))) {
            return d;
          }
        }
      }
    }
    return total;
  }

  Future<String> exportJsonBackup() => _db.exportBackupJson();

  Future<void> importJsonBackup(String rawJson) async {
    await _db.restoreBackupJson(rawJson);
    await bootstrap();
  }

  Future<void> _reloadData() async {
    marks = await _db.loadAllMarks();
    history = await _db.loadHistory();
    notifyListeners();
  }
}

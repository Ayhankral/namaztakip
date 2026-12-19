import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import '../data/database_helper.dart';
import '../models/kaza_models.dart';
import '../services/backup_crypto_service.dart';
import '../services/calculation_service.dart';
import '../services/notification_service.dart';
import '../services/quick_bridge_service.dart';
import '../services/security_service.dart';

class KazaController extends ChangeNotifier {
  KazaController();

  final DatabaseHelper _db = DatabaseHelper.instance;
  final SecurityService _security = SecurityService.instance;
  final NotificationService _notifications = NotificationService.instance;
  final QuickBridgeService _quickBridge = QuickBridgeService.instance;

  bool isLoading = true;
  bool isLocked = false;
  bool isDecoyActive = false;
  bool hasPinConfigured = false;
  bool canUseBiometrics = false;
  bool shouldShowWelcomeCard = false;

  DebtSettings settings = const DebtSettings();
  Map<String, PrayerMark> marks = {};
  Map<int, int> dayCounts = {};
  Map<int, DayNote> notes = {};
  Set<String> streakFreezes = {};
  List<HistoryEntry> history = [];
  DebtSummary? summary;

  Future<void> initialize() async {
    isLoading = true;
    notifyListeners();

    await _notifications.initialize();
    settings = await _db.loadSettings();
    marks = await _db.loadAllMarks();
    dayCounts = await _db.loadMarksCountByDay();
    notes = await _db.loadAllNotes();
    streakFreezes = await _db.loadStreakFreezes();
    history = await _db.loadHistory();
    hasPinConfigured = await _security.hasPin();
    canUseBiometrics = await _security.canCheckBiometrics();

    isLocked = settings.pinLockEnabled || settings.biometricEnabled;
    isDecoyActive = isLocked && settings.decoyModeEnabled;
    shouldShowWelcomeCard = !isLocked && settings.showGiftBanner && marks.isEmpty;

    final pendingDays = await _quickBridge.consumePendingQuickCompleteDays();
    if (pendingDays.isNotEmpty) {
      final prayers = PrayerType.activePrayers(includeVitir: settings.includeVitir);
      for (final day in pendingDays) {
        final requiredSlots = CalculationService.slotsRequiredForDay(
          dayNumber: day,
          settings: settings,
        );
        await _db.completeDaySet(
          dayNumber: day,
          prayers: prayers,
          slotCount: requiredSlots,
          colorHex: settings.activePenColorHex,
        );
      }
      marks = await _db.loadAllMarks();
      dayCounts = await _db.loadMarksCountByDay();
      history = await _db.loadHistory();
    }

    _recomputeSummary();
    await _quickBridge.syncWidgetState(settings: settings, summary: summary!);
    isLoading = false;
    notifyListeners();
  }

  void _recomputeSummary() {
    summary = CalculationService.calculateSummary(
      settings: settings,
      marks: marks,
      frozenDateKeys: streakFreezes,
    );
  }

  Future<void> _reloadData() async {
    marks = await _db.loadAllMarks();
    dayCounts = await _db.loadMarksCountByDay();
    notes = await _db.loadAllNotes();
    streakFreezes = await _db.loadStreakFreezes();
    history = await _db.loadHistory();
    _recomputeSummary();
    await _quickBridge.syncWidgetState(settings: settings, summary: summary!);
    notifyListeners();
  }

  void dismissWelcomeCard() {
    shouldShowWelcomeCard = false;
    notifyListeners();
  }

  void openWelcomeCard() {
    shouldShowWelcomeCard = true;
    notifyListeners();
  }

  void exitDecoyToLockScreen() {
    isDecoyActive = false;
    notifyListeners();
  }

  void enterDecoyScreen() {
    isDecoyActive = true;
    notifyListeners();
  }

  void lockAppNow() {
    if (settings.pinLockEnabled || settings.biometricEnabled) {
      isLocked = true;
      isDecoyActive = settings.decoyModeEnabled;
      notifyListeners();
    }
  }

  Future<void> _triggerFeedback() async {
    if (settings.hapticEnabled) {
      await HapticFeedback.lightImpact();
    }
    if (settings.soundEnabled) {
      await SystemSound.play(SystemSoundType.click);
    }
  }

  Future<void> toggleMark({
    required int dayNumber,
    required PrayerType prayer,
    required int slotIndex,
  }) async {
    await _triggerFeedback();
    await _db.toggleMark(
      dayNumber: dayNumber,
      prayer: prayer,
      slotIndex: slotIndex,
      colorHex: settings.activePenColorHex,
    );
    await _reloadData();
  }

  Future<void> completeDaySet(int dayNumber) async {
    await _triggerFeedback();
    final prayers = PrayerType.activePrayers(includeVitir: settings.includeVitir);
    final requiredSlots = CalculationService.slotsRequiredForDay(
      dayNumber: dayNumber,
      settings: settings,
    );
    await _db.completeDaySet(
      dayNumber: dayNumber,
      prayers: prayers,
      slotCount: requiredSlots,
      colorHex: settings.activePenColorHex,
    );
    await _reloadData();
  }

  Future<void> clearDay(int dayNumber) async {
    await _triggerFeedback();
    await _db.clearDayMarks(dayNumber);
    await _reloadData();
  }

  Future<bool> undoLastAction() async {
    await _triggerFeedback();
    final didUndo = await _db.undoLastAction();
    if (didUndo) {
      await _reloadData();
    }
    return didUndo;
  }

  Future<void> saveNote(int dayNumber, String note) async {
    await _db.saveNote(dayNumber, note);
    notes = await _db.loadAllNotes();
    notifyListeners();
  }

  Future<bool> toggleStreakFreeze(String dateKey) async {
    final alreadyFrozen = streakFreezes.contains(dateKey);
    if (!alreadyFrozen && (summary?.remainingFreezesCount ?? 0) <= 0) {
      return false;
    }
    final added = await _db.toggleStreakFreeze(dateKey);
    streakFreezes = await _db.loadStreakFreezes();
    _recomputeSummary();
    await _quickBridge.syncWidgetState(settings: settings, summary: summary!);
    notifyListeners();
    return added;
  }

  Future<void> applyTemplate(KazaTemplate template) async {
    if (settings.debtLocked && template != KazaTemplate.customLocked) {
      return;
    }
    await updateSettings(
      settings.copyWith(
        totalDebtDays: template.debtDays,
        dailyTarget: template.dailyTarget,
        phaseGoalDays: template.phaseGoalDays,
        debtLocked: template.locksDebt,
      ),
    );
  }

  Future<void> updateSettings(DebtSettings next) async {
    settings = next;
    await _db.saveSettings(next);
    _recomputeSummary();
    await _notifications.applySchedule(next);
    await _quickBridge.syncWidgetState(settings: next, summary: summary!);
    notifyListeners();
  }

  Future<void> setActivePenColor(int colorHex) async {
    await updateSettings(settings.copyWith(activePenColorHex: colorHex));
  }

  Future<void> setTheme(AppThemeChoice theme) async {
    await updateSettings(settings.copyWith(theme: theme));
  }

  Future<void> setPin(String pin) async {
    await _security.setPin(pin);
    hasPinConfigured = true;
    await updateSettings(settings.copyWith(pinLockEnabled: true));
  }

  Future<void> clearPin() async {
    await _security.clearPin();
    hasPinConfigured = false;
    await updateSettings(settings.copyWith(pinLockEnabled: false));
  }

  Future<bool> unlockWithPin(String pin) async {
    final ok = await _security.verifyPin(pin);
    if (ok) {
      isLocked = false;
      isDecoyActive = false;
      notifyListeners();
    }
    return ok;
  }

  Future<bool> unlockWithBiometrics() async {
    final ok = await _security.authenticateWithBiometrics();
    if (ok) {
      isLocked = false;
      isDecoyActive = false;
      notifyListeners();
    }
    return ok;
  }

  VerificationSummary getVerificationSummary() {
    return BackupCryptoService.buildVerificationSummary(
      settings: settings,
      marks: marks,
      notes: notes,
    );
  }

  bool get isBackupOverdue => BackupCryptoService.isBackupOverdue(settings);

  Future<String> exportBackupJson({String? passphrase}) async {
    final plain = await _db.exportBackupJson();
    await _db.recordBackupCompleted();
    settings = await _db.loadSettings();
    notifyListeners();
    if (passphrase != null && passphrase.trim().isNotEmpty) {
      return BackupCryptoService.encryptJson(
        plainJson: plain,
        passphrase: passphrase,
      );
    }
    return plain;
  }

  Future<String> exportCsvString() async {
    return _db.exportCsvString();
  }

  Future<void> restoreBackupJson(String jsonString, {String? passphrase}) async {
    final plain = BackupCryptoService.decryptIfEncrypted(
      rawJson: jsonString,
      passphrase: passphrase,
    );
    await _db.restoreBackupJson(plain);
    settings = await _db.loadSettings();
    await _reloadData();
    await _notifications.applySchedule(settings);
  }

  Future<MergeResult> mergeBackupJson(String jsonString, {String? passphrase}) async {
    final plain = BackupCryptoService.decryptIfEncrypted(
      rawJson: jsonString,
      passphrase: passphrase,
    );
    final result = await _db.mergeBackupJson(plain);
    settings = await _db.loadSettings();
    await _reloadData();
    return result;
  }

  int countMarkedForDay(int dayNumber) => dayCounts[dayNumber] ?? 0;

  bool isDayComplete(int dayNumber) {
    final requiredSlots = CalculationService.slotsRequiredForDay(
      dayNumber: dayNumber,
      settings: settings,
    );
    final target = requiredSlots * settings.prayersPerDay;
    return countMarkedForDay(dayNumber) >= target;
  }
}

import 'dart:convert';
import 'package:path/path.dart' as p;
import 'package:sqflite/sqflite.dart';
import '../models/kaza_models.dart';

class DatabaseHelper {
  DatabaseHelper._();
  static final DatabaseHelper instance = DatabaseHelper._();

  static const String _dbName = 'kaza_namazi_takip.db';
  static const int _dbVersion = 2;

  Database? _database;

  Future<Database> get database async {
    if (_database != null) return _database!;
    final dbPath = await getDatabasesPath();
    final fullPath = p.join(dbPath, _dbName);
    _database = await openDatabase(
      fullPath,
      version: _dbVersion,
      onCreate: _onCreate,
      onUpgrade: _onUpgrade,
    );
    return _database!;
  }

  Future<void> _onCreate(Database db, int version) async {
    await db.execute('''
      CREATE TABLE settings (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        total_debt_days INTEGER NOT NULL DEFAULT 2000,
        daily_target INTEGER NOT NULL DEFAULT 3,
        phase_goal_days INTEGER NOT NULL DEFAULT 200,
        include_vitir INTEGER NOT NULL DEFAULT 0,
        theme TEXT NOT NULL DEFAULT 'rose',
        large_text_mode INTEGER NOT NULL DEFAULT 0,
        reminder_mode TEXT NOT NULL DEFAULT 'off',
        daily_reminder_hour INTEGER NOT NULL DEFAULT 21,
        daily_reminder_minute INTEGER NOT NULL DEFAULT 0,
        biometric_enabled INTEGER NOT NULL DEFAULT 0,
        pin_lock_enabled INTEGER NOT NULL DEFAULT 0,
        active_pen_color INTEGER NOT NULL DEFAULT 4287107895,
        start_date_iso TEXT NOT NULL DEFAULT '2026-01-01',
        owner_name TEXT NOT NULL DEFAULT '',
        sender_name TEXT NOT NULL DEFAULT '',
        dedication_message TEXT NOT NULL DEFAULT 'Her adımında yanında olmak dileğiyle. Allah kabul etsin.',
        show_daily_quote INTEGER NOT NULL DEFAULT 1,
        compact_three_col_mobile INTEGER NOT NULL DEFAULT 0
      )
    ''');

    await db.execute('''
      CREATE TABLE prayer_marks (
        day_number INTEGER NOT NULL,
        prayer_id TEXT NOT NULL,
        slot_index INTEGER NOT NULL,
        color_hex INTEGER NOT NULL,
        marked_at INTEGER NOT NULL,
        PRIMARY KEY (day_number, prayer_id, slot_index)
      )
    ''');

    await db.execute(
      'CREATE INDEX idx_marks_marked_at ON prayer_marks(marked_at)',
    );

    await db.execute('''
      CREATE TABLE day_notes (
        day_number INTEGER PRIMARY KEY,
        note TEXT NOT NULL,
        updated_at INTEGER NOT NULL
      )
    ''');

    await db.execute('''
      CREATE TABLE action_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        action_type TEXT NOT NULL,
        summary TEXT NOT NULL,
        payload_json TEXT NOT NULL,
        created_at INTEGER NOT NULL
      )
    ''');

    await db.insert('settings', const DebtSettings().toMap());
  }

  Future<void> _onUpgrade(Database db, int oldVersion, int newVersion) async {
    if (oldVersion < 2) {
      await db.execute(
        "ALTER TABLE settings ADD COLUMN sender_name TEXT NOT NULL DEFAULT ''",
      );
      await db.execute(
        "ALTER TABLE settings ADD COLUMN dedication_message TEXT NOT NULL DEFAULT 'Her adımında yanında olmak dileğiyle. Allah kabul etsin.'",
      );
      await db.execute(
        'ALTER TABLE settings ADD COLUMN show_daily_quote INTEGER NOT NULL DEFAULT 1',
      );
      await db.execute(
        'ALTER TABLE settings ADD COLUMN compact_three_col_mobile INTEGER NOT NULL DEFAULT 0',
      );
    }
  }

  Future<DebtSettings> loadSettings() async {
    final db = await database;
    final rows = await db.query('settings', where: 'id = ?', whereArgs: [1]);
    if (rows.isEmpty) {
      const defaults = DebtSettings();
      await db.insert('settings', defaults.toMap());
      return defaults;
    }
    return DebtSettings.fromMap(rows.first);
  }

  Future<void> saveSettings(DebtSettings settings) async {
    final db = await database;
    await db.insert(
      'settings',
      settings.toMap(),
      conflictAlgorithm: ConflictAlgorithm.replace,
    );
  }

  Future<Map<String, PrayerMark>> loadAllMarks() async {
    final db = await database;
    final rows = await db.query('prayer_marks');
    final map = <String, PrayerMark>{};
    for (final row in rows) {
      final mark = PrayerMark.fromMap(row);
      map[mark.key] = mark;
    }
    return map;
  }

  Future<Map<int, DayNote>> loadAllNotes() async {
    final db = await database;
    final rows = await db.query('day_notes');
    final map = <int, DayNote>{};
    for (final row in rows) {
      final note = DayNote.fromMap(row);
      map[note.dayNumber] = note;
    }
    return map;
  }

  Future<List<HistoryEntry>> loadHistory({int limit = 100}) async {
    final db = await database;
    final rows = await db.query(
      'action_history',
      orderBy: 'id DESC',
      limit: limit,
    );
    return rows.map(HistoryEntry.fromMap).toList();
  }

  /// Toggles a single box and records an undoable snapshot in action_history.
  Future<void> toggleMark({
    required int dayNumber,
    required PrayerType prayer,
    required int slotIndex,
    required int colorHex,
  }) async {
    final db = await database;
    final now = DateTime.now().millisecondsSinceEpoch;

    await db.transaction((txn) async {
      final existing = await txn.query(
        'prayer_marks',
        where: 'day_number = ? AND prayer_id = ? AND slot_index = ?',
        whereArgs: [dayNumber, prayer.id, slotIndex],
      );

      if (existing.isNotEmpty) {
        final prev = PrayerMark.fromMap(existing.first);
        await txn.delete(
          'prayer_marks',
          where: 'day_number = ? AND prayer_id = ? AND slot_index = ?',
          whereArgs: [dayNumber, prayer.id, slotIndex],
        );
        await txn.insert(
          'action_history',
          HistoryEntry(
            actionType: 'toggle_off',
            summary: 'Gün $dayNumber · ${prayer.label} ${slotIndex + 1}. kutu temizlendi',
            payloadJson: jsonEncode({'previous': [prev.toMap()], 'added': []}),
            createdAtEpochMs: now,
          ).toMap(),
        );
      } else {
        final mark = PrayerMark(
          dayNumber: dayNumber,
          prayer: prayer,
          slotIndex: slotIndex,
          colorHex: colorHex,
          markedAtEpochMs: now,
        );
        await txn.insert(
          'prayer_marks',
          mark.toMap(),
          conflictAlgorithm: ConflictAlgorithm.replace,
        );
        await txn.insert(
          'action_history',
          HistoryEntry(
            actionType: 'toggle_on',
            summary: 'Gün $dayNumber · ${prayer.label} ${slotIndex + 1}. kutu boyandı',
            payloadJson: jsonEncode({'previous': [], 'added': [mark.toMap()]}),
            createdAtEpochMs: now,
          ).toMap(),
        );
      }
    });
  }

  /// Marks all remaining boxes of a given day (e.g. "Bugün 3'lü seti tamamla").
  Future<void> completeDaySet({
    required int dayNumber,
    required List<PrayerType> prayers,
    required int slotCount,
    required int colorHex,
  }) async {
    final db = await database;
    final now = DateTime.now().millisecondsSinceEpoch;

    await db.transaction((txn) async {
      final List<Map<String, dynamic>> added = [];

      for (final prayer in prayers) {
        for (int s = 0; s < slotCount; s += 1) {
          final existing = await txn.query(
            'prayer_marks',
            where: 'day_number = ? AND prayer_id = ? AND slot_index = ?',
            whereArgs: [dayNumber, prayer.id, s],
          );
          if (existing.isEmpty) {
            final mark = PrayerMark(
              dayNumber: dayNumber,
              prayer: prayer,
              slotIndex: s,
              colorHex: colorHex,
              markedAtEpochMs: now,
            );
            await txn.insert('prayer_marks', mark.toMap());
            added.add(mark.toMap());
          }
        }
      }

      if (added.isNotEmpty) {
        await txn.insert(
          'action_history',
          HistoryEntry(
            actionType: 'complete_day',
            summary: 'Gün $dayNumber · ${added.length} vakit toplu tamamlandı',
            payloadJson: jsonEncode({'previous': [], 'added': added}),
            createdAtEpochMs: now,
          ).toMap(),
        );
      }
    });
  }

  /// Undoes the latest recorded action atomically.
  Future<bool> undoLastAction() async {
    final db = await database;
    return db.transaction<bool>((txn) async {
      final rows = await txn.query(
        'action_history',
        orderBy: 'id DESC',
        limit: 1,
      );
      if (rows.isEmpty) return false;

      final entry = HistoryEntry.fromMap(rows.first);
      final decoded = jsonDecode(entry.payloadJson) as Map<String, dynamic>;
      final added = (decoded['added'] as List<dynamic>? ?? [])
          .cast<Map<String, dynamic>>();
      final previous = (decoded['previous'] as List<dynamic>? ?? [])
          .cast<Map<String, dynamic>>();

      for (final m in added) {
        await txn.delete(
          'prayer_marks',
          where: 'day_number = ? AND prayer_id = ? AND slot_index = ?',
          whereArgs: [m['day_number'], m['prayer_id'], m['slot_index']],
        );
      }

      for (final m in previous) {
        await txn.insert(
          'prayer_marks',
          m,
          conflictAlgorithm: ConflictAlgorithm.replace,
        );
      }

      await txn.delete(
        'action_history',
        where: 'id = ?',
        whereArgs: [entry.id],
      );
      return true;
    });
  }

  Future<void> saveNote(int dayNumber, String noteText) async {
    final db = await database;
    final trimmed = noteText.trim();
    if (trimmed.isEmpty) {
      await db.delete('day_notes', where: 'day_number = ?', whereArgs: [dayNumber]);
      return;
    }
    await db.insert(
      'day_notes',
      DayNote(
        dayNumber: dayNumber,
        note: trimmed,
        updatedAtEpochMs: DateTime.now().millisecondsSinceEpoch,
      ).toMap(),
      conflictAlgorithm: ConflictAlgorithm.replace,
    );
  }

  Future<String> exportBackupJson() async {
    final settings = await loadSettings();
    final marks = await loadAllMarks();
    final notes = await loadAllNotes();
    final history = await loadHistory(limit: 500);

    final payload = {
      'schema_version': 1,
      'exported_at': DateTime.now().toIso8601String(),
      'settings': settings.toMap(),
      'marks': marks.values.map((m) => m.toMap()).toList(),
      'notes': notes.values.map((n) => n.toMap()).toList(),
      'history': history.map((h) => h.toMap()).toList(),
    };
    return const JsonEncoder.withIndent('  ').convert(payload);
  }

  Future<void> restoreBackupJson(String jsonString) async {
    final decoded = jsonDecode(jsonString) as Map<String, dynamic>;
    final db = await database;

    await db.transaction((txn) async {
      await txn.delete('prayer_marks');
      await txn.delete('day_notes');
      await txn.delete('action_history');

      if (decoded['settings'] is Map<String, dynamic>) {
        final settings = DebtSettings.fromMap(decoded['settings'] as Map<String, dynamic>);
        await txn.insert(
          'settings',
          settings.toMap(),
          conflictAlgorithm: ConflictAlgorithm.replace,
        );
      }

      for (final rawMark in (decoded['marks'] as List<dynamic>? ?? [])) {
        await txn.insert(
          'prayer_marks',
          PrayerMark.fromMap(rawMark as Map<String, dynamic>).toMap(),
          conflictAlgorithm: ConflictAlgorithm.replace,
        );
      }

      for (final rawNote in (decoded['notes'] as List<dynamic>? ?? [])) {
        await txn.insert(
          'day_notes',
          DayNote.fromMap(rawNote as Map<String, dynamic>).toMap(),
          conflictAlgorithm: ConflictAlgorithm.replace,
        );
      }

      for (final rawHist in (decoded['history'] as List<dynamic>? ?? [])) {
        final entry = HistoryEntry.fromMap(rawHist as Map<String, dynamic>);
        await txn.insert(
          'action_history',
          HistoryEntry(
            actionType: entry.actionType,
            summary: entry.summary,
            payloadJson: entry.payloadJson,
            createdAtEpochMs: entry.createdAtEpochMs,
          ).toMap(),
        );
      }
    });
  }
}

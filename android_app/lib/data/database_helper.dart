import 'dart:convert';
import 'package:path/path.dart' as p;
import 'package:sqflite/sqflite.dart';
import '../models/kaza_models.dart';
import '../services/backup_crypto_service.dart';

class DatabaseHelper {
  DatabaseHelper._();
  static final DatabaseHelper instance = DatabaseHelper._();

  static const String _dbName = 'kaza_namazi_takip.db';
  static const int _dbVersion = 3;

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
        owner_name TEXT NOT NULL DEFAULT 'Nazdar',
        sender_name TEXT NOT NULL DEFAULT '',
        dedication_message TEXT NOT NULL DEFAULT 'Nazdar için hazırlandı. Her adımında yanında olmak dileğiyle, Allah kabul etsin.',
        show_daily_quote INTEGER NOT NULL DEFAULT 1,
        compact_three_col_mobile INTEGER NOT NULL DEFAULT 0,
        custom_app_title TEXT NOT NULL DEFAULT 'Nazdar · Kaza Takip',
        custom_accent_hex INTEGER,
        show_gift_banner INTEGER NOT NULL DEFAULT 1,
        lock_dedication INTEGER NOT NULL DEFAULT 0,
        hide_identity_in_privacy INTEGER NOT NULL DEFAULT 1,
        decoy_mode_enabled INTEGER NOT NULL DEFAULT 0,
        haptic_enabled INTEGER NOT NULL DEFAULT 1,
        sound_enabled INTEGER NOT NULL DEFAULT 0,
        wide_boxes_mode INTEGER NOT NULL DEFAULT 0,
        one_handed_mode INTEGER NOT NULL DEFAULT 0,
        backup_reminder_days INTEGER NOT NULL DEFAULT 7,
        last_backup_epoch_ms INTEGER NOT NULL DEFAULT 0,
        weekly_goal_min_prayers INTEGER NOT NULL DEFAULT 75,
        streak_freeze_allowance INTEGER NOT NULL DEFAULT 2,
        debt_locked INTEGER NOT NULL DEFAULT 0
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

    await _createIndexes(db);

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

    await db.execute(
      'CREATE INDEX IF NOT EXISTS idx_history_created ON action_history(created_at DESC)',
    );

    await db.execute('''
      CREATE TABLE streak_freezes (
        date_key TEXT PRIMARY KEY,
        created_at INTEGER NOT NULL
      )
    ''');

    await db.insert('settings', const DebtSettings().toMap());
  }

  Future<void> _onUpgrade(Database db, int oldVersion, int newVersion) async {
    if (oldVersion < 2) {
      await _addColumnIfMissing(
        db,
        'settings',
        'sender_name',
        "TEXT NOT NULL DEFAULT ''",
      );
      await _addColumnIfMissing(
        db,
        'settings',
        'dedication_message',
        "TEXT NOT NULL DEFAULT 'Her adımında yanında olmak dileğiyle. Allah kabul etsin.'",
      );
      await _addColumnIfMissing(
        db,
        'settings',
        'show_daily_quote',
        'INTEGER NOT NULL DEFAULT 1',
      );
      await _addColumnIfMissing(
        db,
        'settings',
        'compact_three_col_mobile',
        'INTEGER NOT NULL DEFAULT 0',
      );
    }

    if (oldVersion < 3) {
      await _addColumnIfMissing(
        db,
        'settings',
        'custom_app_title',
        "TEXT NOT NULL DEFAULT 'Nazdar · Kaza Takip'",
      );
      await _addColumnIfMissing(
        db,
        'settings',
        'custom_accent_hex',
        'INTEGER',
      );
      await _addColumnIfMissing(
        db,
        'settings',
        'show_gift_banner',
        'INTEGER NOT NULL DEFAULT 1',
      );
      await _addColumnIfMissing(
        db,
        'settings',
        'lock_dedication',
        'INTEGER NOT NULL DEFAULT 0',
      );
      await _addColumnIfMissing(
        db,
        'settings',
        'hide_identity_in_privacy',
        'INTEGER NOT NULL DEFAULT 1',
      );
      await _addColumnIfMissing(
        db,
        'settings',
        'decoy_mode_enabled',
        'INTEGER NOT NULL DEFAULT 0',
      );
      await _addColumnIfMissing(
        db,
        'settings',
        'haptic_enabled',
        'INTEGER NOT NULL DEFAULT 1',
      );
      await _addColumnIfMissing(
        db,
        'settings',
        'sound_enabled',
        'INTEGER NOT NULL DEFAULT 0',
      );
      await _addColumnIfMissing(
        db,
        'settings',
        'wide_boxes_mode',
        'INTEGER NOT NULL DEFAULT 0',
      );
      await _addColumnIfMissing(
        db,
        'settings',
        'one_handed_mode',
        'INTEGER NOT NULL DEFAULT 0',
      );
      await _addColumnIfMissing(
        db,
        'settings',
        'backup_reminder_days',
        'INTEGER NOT NULL DEFAULT 7',
      );
      await _addColumnIfMissing(
        db,
        'settings',
        'last_backup_epoch_ms',
        'INTEGER NOT NULL DEFAULT 0',
      );
      await _addColumnIfMissing(
        db,
        'settings',
        'weekly_goal_min_prayers',
        'INTEGER NOT NULL DEFAULT 75',
      );
      await _addColumnIfMissing(
        db,
        'settings',
        'streak_freeze_allowance',
        'INTEGER NOT NULL DEFAULT 2',
      );
      await _addColumnIfMissing(
        db,
        'settings',
        'debt_locked',
        'INTEGER NOT NULL DEFAULT 0',
      );

      await _createIndexes(db);
      await db.execute(
        'CREATE INDEX IF NOT EXISTS idx_history_created ON action_history(created_at DESC)',
      );
      await db.execute('''
        CREATE TABLE IF NOT EXISTS streak_freezes (
          date_key TEXT PRIMARY KEY,
          created_at INTEGER NOT NULL
        )
      ''');
    }
  }

  Future<void> _createIndexes(Database db) async {
    await db.execute(
      'CREATE INDEX IF NOT EXISTS idx_marks_marked_at ON prayer_marks(marked_at)',
    );
    await db.execute(
      'CREATE INDEX IF NOT EXISTS idx_marks_day ON prayer_marks(day_number)',
    );
    await db.execute(
      'CREATE INDEX IF NOT EXISTS idx_marks_day_prayer ON prayer_marks(day_number, prayer_id)',
    );
    await db.execute(
      'CREATE INDEX IF NOT EXISTS idx_marks_prayer_day ON prayer_marks(prayer_id, day_number)',
    );
  }

  Future<void> _addColumnIfMissing(
    Database db,
    String table,
    String column,
    String definition,
  ) async {
    final cols = await db.rawQuery('PRAGMA table_info($table)');
    final exists = cols.any((row) => row['name'] == column);
    if (!exists) {
      await db.execute('ALTER TABLE $table ADD COLUMN $column $definition');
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

  /// Indexed aggregation for fast lazy-loading & filtering over 2000+ days (10,000+ prayers).
  Future<Map<int, int>> loadMarksCountByDay() async {
    final db = await database;
    final rows = await db.rawQuery(
      'SELECT day_number, COUNT(*) AS cnt FROM prayer_marks GROUP BY day_number',
    );
    final result = <int, int>{};
    for (final row in rows) {
      final day = (row['day_number'] as num).toInt();
      final count = (row['cnt'] as num).toInt();
      result[day] = count;
    }
    return result;
  }

  /// Windowed lazy loader for rendering a specific range of tracking days.
  Future<Map<String, PrayerMark>> loadMarksForDayRange(int startDay, int endDay) async {
    final db = await database;
    final rows = await db.query(
      'prayer_marks',
      where: 'day_number BETWEEN ? AND ?',
      whereArgs: [startDay, endDay],
    );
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

  Future<Set<String>> loadStreakFreezes() async {
    final db = await database;
    final rows = await db.query('streak_freezes');
    return rows.map((r) => r['date_key'] as String).toSet();
  }

  Future<bool> toggleStreakFreeze(String dateKey) async {
    final db = await database;
    final existing = await db.query(
      'streak_freezes',
      where: 'date_key = ?',
      whereArgs: [dateKey],
    );
    if (existing.isNotEmpty) {
      await db.delete('streak_freezes', where: 'date_key = ?', whereArgs: [dateKey]);
      return false;
    }
    await db.insert(
      'streak_freezes',
      {
        'date_key': dateKey,
        'created_at': DateTime.now().millisecondsSinceEpoch,
      },
      conflictAlgorithm: ConflictAlgorithm.replace,
    );
    return true;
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

  /// Marks all remaining boxes of a given day (e.g. "3'lü seti tamamla").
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

  /// Clears all marks of a specific day (undoable).
  Future<void> clearDayMarks(int dayNumber) async {
    final db = await database;
    final now = DateTime.now().millisecondsSinceEpoch;
    await db.transaction((txn) async {
      final rows = await txn.query(
        'prayer_marks',
        where: 'day_number = ?',
        whereArgs: [dayNumber],
      );
      if (rows.isEmpty) return;
      await txn.delete('prayer_marks', where: 'day_number = ?', whereArgs: [dayNumber]);
      await txn.insert(
        'action_history',
        HistoryEntry(
          actionType: 'clear_day',
          summary: 'Gün $dayNumber · ${rows.length} kutu sıfırlandı',
          payloadJson: jsonEncode({'previous': rows, 'added': []}),
          createdAtEpochMs: now,
        ).toMap(),
      );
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

  Future<void> recordBackupCompleted() async {
    final current = await loadSettings();
    await saveSettings(
      current.copyWith(lastBackupEpochMs: DateTime.now().millisecondsSinceEpoch),
    );
  }

  Future<String> exportBackupJson() async {
    final settings = await loadSettings();
    final marks = await loadAllMarks();
    final notes = await loadAllNotes();
    final history = await loadHistory(limit: 500);
    final freezes = await loadStreakFreezes();
    final verification = BackupCryptoService.buildVerificationSummary(
      settings: settings,
      marks: marks,
      notes: notes,
    );

    final payload = {
      'schema_version': 3,
      'exported_at': DateTime.now().toIso8601String(),
      'verification_code': verification.shortCode,
      'verification_sha256': verification.fingerprint,
      'settings': settings.toMap(),
      'marks': marks.values.map((m) => m.toMap()).toList(),
      'notes': notes.values.map((n) => n.toMap()).toList(),
      'streak_freezes': freezes.toList()..sort(),
      'history': history.map((h) => h.toMap()).toList(),
    };
    return const JsonEncoder.withIndent('  ').convert(payload);
  }

  Future<String> exportCsvString() async {
    final marks = await loadAllMarks();
    final notes = await loadAllNotes();
    return BackupCryptoService.buildCsv(marks: marks, notes: notes);
  }

  Future<void> restoreBackupJson(String jsonString) async {
    final decoded = jsonDecode(jsonString) as Map<String, dynamic>;
    final db = await database;

    await db.transaction((txn) async {
      await txn.delete('prayer_marks');
      await txn.delete('day_notes');
      await txn.delete('action_history');
      await txn.delete('streak_freezes');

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

      final now = DateTime.now().millisecondsSinceEpoch;
      for (final rawFreeze in (decoded['streak_freezes'] as List<dynamic>? ?? [])) {
        if (rawFreeze is String && rawFreeze.isNotEmpty) {
          await txn.insert(
            'streak_freezes',
            {'date_key': rawFreeze, 'created_at': now},
            conflictAlgorithm: ConflictAlgorithm.replace,
          );
        }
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

  /// Non-destructive cross-device diff merge: keeps newer timestamps and unions missing marks/notes/freezes.
  Future<MergeResult> mergeBackupJson(String jsonString) async {
    final decoded = jsonDecode(jsonString) as Map<String, dynamic>;
    final db = await database;

    int addedMarks = 0;
    int updatedMarks = 0;
    int keptLocalMarks = 0;
    int mergedNotes = 0;
    int mergedFreezes = 0;

    await db.transaction((txn) async {
      final localMarkRows = await txn.query('prayer_marks');
      final localMarks = <String, PrayerMark>{};
      for (final row in localMarkRows) {
        final m = PrayerMark.fromMap(row);
        localMarks[m.key] = m;
      }

      for (final rawMark in (decoded['marks'] as List<dynamic>? ?? [])) {
        final incoming = PrayerMark.fromMap(rawMark as Map<String, dynamic>);
        final existing = localMarks[incoming.key];
        if (existing == null) {
          await txn.insert(
            'prayer_marks',
            incoming.toMap(),
            conflictAlgorithm: ConflictAlgorithm.replace,
          );
          addedMarks += 1;
        } else if (incoming.markedAtEpochMs > existing.markedAtEpochMs) {
          await txn.insert(
            'prayer_marks',
            incoming.toMap(),
            conflictAlgorithm: ConflictAlgorithm.replace,
          );
          updatedMarks += 1;
        } else {
          keptLocalMarks += 1;
        }
      }

      final localNoteRows = await txn.query('day_notes');
      final localNotes = <int, DayNote>{};
      for (final row in localNoteRows) {
        final n = DayNote.fromMap(row);
        localNotes[n.dayNumber] = n;
      }

      for (final rawNote in (decoded['notes'] as List<dynamic>? ?? [])) {
        final incoming = DayNote.fromMap(rawNote as Map<String, dynamic>);
        final existing = localNotes[incoming.dayNumber];
        if (existing == null || incoming.updatedAtEpochMs > existing.updatedAtEpochMs) {
          await txn.insert(
            'day_notes',
            incoming.toMap(),
            conflictAlgorithm: ConflictAlgorithm.replace,
          );
          mergedNotes += 1;
        }
      }

      final localFreezeRows = await txn.query('streak_freezes');
      final localFreezes = localFreezeRows.map((r) => r['date_key'] as String).toSet();
      final now = DateTime.now().millisecondsSinceEpoch;
      for (final rawFreeze in (decoded['streak_freezes'] as List<dynamic>? ?? [])) {
        if (rawFreeze is String && rawFreeze.isNotEmpty && !localFreezes.contains(rawFreeze)) {
          await txn.insert(
            'streak_freezes',
            {'date_key': rawFreeze, 'created_at': now},
            conflictAlgorithm: ConflictAlgorithm.replace,
          );
          mergedFreezes += 1;
        }
      }
    });

    return MergeResult(
      addedMarks: addedMarks,
      updatedMarks: updatedMarks,
      keptLocalMarks: keptLocalMarks,
      mergedNotes: mergedNotes,
      mergedFreezes: mergedFreezes,
    );
  }
}

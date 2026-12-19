import 'dart:convert';
import 'dart:math';
import 'dart:typed_data';
import 'package:crypto/crypto.dart';
import '../models/kaza_models.dart';

class BackupCryptoService {
  const BackupCryptoService._();

  static const String envelopeType = 'kaza_encrypted_v1';

  /// Encrypts a UTF-8 JSON backup using a salted SHA-256 CTR keystream
  /// authenticated with HMAC-SHA256. Zero extra native dependencies required.
  static String encryptJson({
    required String plainJson,
    required String passphrase,
  }) {
    final trimmedPass = passphrase.trim();
    if (trimmedPass.length < 4) {
      throw const FormatException('Şifre en az 4 karakter olmalıdır.');
    }

    final rng = Random.secure();
    final salt = List<int>.generate(16, (_) => rng.nextInt(256));
    final encKey = _deriveKey(trimmedPass, salt, 'enc');
    final macKey = _deriveKey(trimmedPass, salt, 'mac');

    final plainBytes = utf8.encode(plainJson);
    final cipherBytes = _xorKeystream(plainBytes, encKey, salt);
    final macBytes = Hmac(sha256, macKey).convert([...salt, ...cipherBytes]).bytes;

    final envelope = {
      'type': envelopeType,
      'kdf': 'sha256-iter2048',
      'salt': base64Encode(salt),
      'mac': base64Encode(macBytes),
      'data': base64Encode(cipherBytes),
      'created_at': DateTime.now().toIso8601String(),
    };
    return const JsonEncoder.withIndent('  ').convert(envelope);
  }

  /// Decrypts an encrypted envelope produced by [encryptJson] or returns
  /// [rawJson] directly if it is a plain unencrypted backup.
  static String decryptIfEncrypted({
    required String rawJson,
    String? passphrase,
  }) {
    final decoded = jsonDecode(rawJson);
    if (decoded is! Map<String, dynamic>) {
      throw const FormatException('Geçersiz yedek dosyası biçimi.');
    }
    if (decoded['type'] != envelopeType) {
      return rawJson;
    }

    final trimmedPass = (passphrase ?? '').trim();
    if (trimmedPass.isEmpty) {
      throw const FormatException('Bu yedek şifreli. Lütfen şifreyi girin.');
    }

    final salt = base64Decode(decoded['salt'] as String);
    final macExpected = base64Decode(decoded['mac'] as String);
    final cipherBytes = base64Decode(decoded['data'] as String);

    final encKey = _deriveKey(trimmedPass, salt, 'enc');
    final macKey = _deriveKey(trimmedPass, salt, 'mac');
    final macActual = Hmac(sha256, macKey).convert([...salt, ...cipherBytes]).bytes;

    if (!_constantTimeEquals(macExpected, macActual)) {
      throw const FormatException('Şifre hatalı veya yedek dosyası bozulmuş.');
    }

    final plainBytes = _xorKeystream(cipherBytes, encKey, salt);
    return utf8.decode(plainBytes);
  }

  static bool isEncryptedEnvelope(String rawJson) {
    try {
      final decoded = jsonDecode(rawJson);
      return decoded is Map<String, dynamic> && decoded['type'] == envelopeType;
    } catch (_) {
      return false;
    }
  }

  /// Produces a deterministic verification summary fingerprint for offline backup checks.
  static VerificationSummary buildVerificationSummary({
    required DebtSettings settings,
    required Map<String, PrayerMark> marks,
    required Map<int, DayNote> notes,
  }) {
    final sortedKeys = marks.keys.toList()..sort();
    final canonicalBuffer = StringBuffer()
      ..write(settings.totalDebtDays)
      ..write('|')
      ..write(settings.dailyTarget)
      ..write('|')
      ..write(settings.includeVitir ? 1 : 0)
      ..write('|');
    for (final k in sortedKeys) {
      final m = marks[k]!;
      canonicalBuffer
        ..write(k)
        ..write('@')
        ..write(m.markedAtEpochMs)
        ..write(';');
    }
    final noteKeys = notes.keys.toList()..sort();
    for (final nk in noteKeys) {
      final n = notes[nk]!;
      canonicalBuffer
        ..write('N')
        ..write(nk)
        ..write(':')
        ..write(n.note.length)
        ..write(';');
    }

    final digest = sha256.convert(utf8.encode(canonicalBuffer.toString())).toString().toUpperCase();
    final shortCode = '${digest.substring(0, 4)}-${digest.substring(4, 8)}-${digest.substring(8, 12)}';

    return VerificationSummary(
      fingerprint: digest,
      shortCode: shortCode,
      totalMarks: marks.length,
      totalNotes: notes.length,
      generatedAtIso: DateTime.now().toIso8601String(),
    );
  }

  static String buildCsv({
    required Map<String, PrayerMark> marks,
    required Map<int, DayNote> notes,
  }) {
    final lines = <String>['gun,vakit,kutu,renk_hex,isaretlenme_iso,not'];
    final sorted = marks.values.toList()
      ..sort((a, b) {
        final d = a.dayNumber.compareTo(b.dayNumber);
        if (d != 0) return d;
        final p = a.prayer.index.compareTo(b.prayer.index);
        if (p != 0) return p;
        return a.slotIndex.compareTo(b.slotIndex);
      });

    for (final m in sorted) {
      final iso = DateTime.fromMillisecondsSinceEpoch(m.markedAtEpochMs).toIso8601String();
      final hex = '#${(m.colorHex & 0xFFFFFF).toRadixString(16).padLeft(6, '0')}';
      final noteText = (notes[m.dayNumber]?.note ?? '').replaceAll('"', '""');
      lines.add('${m.dayNumber},${m.prayer.label},${m.slotIndex + 1},$hex,$iso,"$noteText"');
    }
    return lines.join('\n');
  }

  static bool isBackupOverdue(DebtSettings settings, {DateTime? now}) {
    if (settings.backupReminderDays <= 0) return false;
    if (settings.lastBackupEpochMs <= 0) return true;
    final ref = now ?? DateTime.now();
    final last = DateTime.fromMillisecondsSinceEpoch(settings.lastBackupEpochMs);
    return ref.difference(last).inDays >= settings.backupReminderDays;
  }

  static List<int> _deriveKey(String passphrase, List<int> salt, String purpose) {
    List<int> block = sha256
        .convert([...utf8.encode('$purpose|'), ...utf8.encode(passphrase), ...salt])
        .bytes;
    for (int i = 0; i < 2048; i += 1) {
      block = sha256.convert([...block, ...salt, i & 0xFF, (i >> 8) & 0xFF]).bytes;
    }
    return block;
  }

  static Uint8List _xorKeystream(List<int> input, List<int> key, List<int> salt) {
    final output = Uint8List(input.length);
    int offset = 0;
    int counter = 0;
    while (offset < input.length) {
      final counterBytes = [
        (counter >> 24) & 0xFF,
        (counter >> 16) & 0xFF,
        (counter >> 8) & 0xFF,
        counter & 0xFF,
      ];
      final block = sha256.convert([...key, ...salt, ...counterBytes]).bytes;
      for (int i = 0; i < block.length && offset < input.length; i += 1, offset += 1) {
        output[offset] = input[offset] ^ block[i];
      }
      counter += 1;
    }
    return output;
  }

  static bool _constantTimeEquals(List<int> a, List<int> b) {
    if (a.length != b.length) return false;
    int diff = 0;
    for (int i = 0; i < a.length; i += 1) {
      diff |= a[i] ^ b[i];
    }
    return diff == 0;
  }
}

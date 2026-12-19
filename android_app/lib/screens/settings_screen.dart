import 'dart:io';
import 'package:file_picker/file_picker.dart';
import 'package:flutter/material.dart';
import 'package:path_provider/path_provider.dart';
import 'package:printing/printing.dart';
import 'package:provider/provider.dart';
import 'package:share_plus/share_plus.dart';
import '../models/kaza_models.dart';
import '../services/notification_service.dart';
import '../services/pdf_export_service.dart';
import '../services/security_service.dart';
import '../state/kaza_controller.dart';
import '../theme/app_theme.dart';

class SettingsScreen extends StatelessWidget {
  const SettingsScreen({super.key});

  Future<void> _editDedication(BuildContext context, KazaController controller) async {
    final settings = controller.settings;
    final ownerCtrl = TextEditingController(text: settings.ownerName);
    final senderCtrl = TextEditingController(text: settings.senderName);
    final msgCtrl = TextEditingController(text: settings.dedicationMessage);

    final saved = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Hediye & İthaf Bilgileri'),
        content: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TextField(
                controller: ownerCtrl,
                decoration: const InputDecoration(
                  labelText: 'Kimin İçin (İsim)',
                  border: OutlineInputBorder(),
                ),
              ),
              const SizedBox(height: 10),
              TextField(
                controller: senderCtrl,
                decoration: const InputDecoration(
                  labelText: 'Gönderen (İsim)',
                  border: OutlineInputBorder(),
                ),
              ),
              const SizedBox(height: 10),
              TextField(
                controller: msgCtrl,
                maxLines: 3,
                decoration: const InputDecoration(
                  labelText: 'Özel İthaf Notu',
                  border: OutlineInputBorder(),
                ),
              ),
            ],
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Vazgeç'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Kaydet'),
          ),
        ],
      ),
    );

    if (saved == true) {
      await controller.updateSettings(
        settings.copyWith(
          ownerName: ownerCtrl.text.trim(),
          senderName: senderCtrl.text.trim(),
          dedicationMessage: msgCtrl.text.trim(),
        ),
      );
    }
  }

  Future<void> _exportPdf(BuildContext context, KazaController controller) async {
    final totalDays = controller.summary.totalTrackingDays;
    final startCtrl = TextEditingController(text: '1');
    final endCtrl = TextEditingController(text: totalDays.toString());
    bool includeFilled = false;
    bool includeCover = true;

    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => AlertDialog(
          title: const Text('Dikey A4 PDF Oluştur'),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TextField(
                controller: startCtrl,
                keyboardType: TextInputType.number,
                decoration: const InputDecoration(
                  labelText: 'Başlangıç Günü',
                  border: OutlineInputBorder(),
                ),
              ),
              const SizedBox(height: 10),
              TextField(
                controller: endCtrl,
                keyboardType: TextInputType.number,
                decoration: InputDecoration(
                  labelText: 'Bitiş Günü (tümü: $totalDays)',
                  border: const OutlineInputBorder(),
                ),
              ),
              const SizedBox(height: 6),
              CheckboxListTile(
                contentPadding: EdgeInsets.zero,
                title: const Text('Hediye ithaf kapak sayfası ekle'),
                value: includeCover,
                onChanged: (v) => setState(() => includeCover = v ?? true),
              ),
              CheckboxListTile(
                contentPadding: EdgeInsets.zero,
                title: const Text('Boyalı kutuları da PDF\'e aktar'),
                value: includeFilled,
                onChanged: (v) => setState(() => includeFilled = v ?? false),
              ),
            ],
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(ctx, false),
              child: const Text('Vazgeç'),
            ),
            FilledButton(
              onPressed: () => Navigator.pop(ctx, true),
              child: const Text('PDF Oluştur'),
            ),
          ],
        ),
      ),
    );

    if (confirmed != true) return;
    final startDay = int.tryParse(startCtrl.text.trim()) ?? 1;
    final endDay = int.tryParse(endCtrl.text.trim()) ?? totalDays;

    final bytes = await PdfExportService.buildPortraitA4Pdf(
      settings: controller.settings,
      marks: controller.marks,
      startDay: startDay,
      endDay: endDay,
      includeFilledMarks: includeFilled,
      includeDedicationCover: includeCover,
    );

    await Printing.layoutPdf(
      onLayout: (_) async => bytes,
      name: 'kaza-namazi-gun-$startDay-$endDay.pdf',
    );
  }

  Future<void> _exportJsonBackup(BuildContext context, KazaController controller) async {
    final jsonText = await controller.exportJsonBackup();
    final dir = await getTemporaryDirectory();
    final file = File('${dir.path}/kaza-yedek-${DateTime.now().millisecondsSinceEpoch}.json');
    await file.writeAsString(jsonText);
    await Share.shareXFiles([XFile(file.path)], text: 'Kaza Namazı Takip JSON Yedeği');
  }

  Future<void> _importJsonBackup(BuildContext context, KazaController controller) async {
    final result = await FilePicker.platform.pickFiles(
      type: FileType.custom,
      allowedExtensions: ['json'],
    );
    if (result == null || result.files.single.path == null) return;

    final content = await File(result.files.single.path!).readAsString();
    await controller.importJsonBackup(content);

    if (context.mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('JSON yedeği başarıyla geri yüklendi')),
      );
    }
  }

  Future<void> _setupPin(BuildContext context, KazaController controller) async {
    final pinCtrl = TextEditingController();
    final saved = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('PIN Belirle (4–6 Hane)'),
        content: TextField(
          controller: pinCtrl,
          keyboardType: TextInputType.number,
          obscureText: true,
          maxLength: 6,
          decoration: const InputDecoration(
            labelText: 'Yeni PIN',
            border: OutlineInputBorder(),
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Vazgeç'),
          ),
          FilledButton(
            onPressed: () {
              if (pinCtrl.text.trim().length >= 4) {
                Navigator.pop(ctx, true);
              }
            },
            child: const Text('Kaydet'),
          ),
        ],
      ),
    );

    if (saved == true) {
      await SecurityService.instance.setPin(pinCtrl.text.trim());
      await controller.updateSettings(
        controller.settings.copyWith(pinLockEnabled: true),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final controller = context.watch<KazaController>();
    final settings = controller.settings;
    final theme = Theme.of(context);

    return Scaffold(
      appBar: AppBar(
        title: const Text(
          'Ayarlar ve Hediye Notu',
          style: TextStyle(fontWeight: FontWeight.w800),
        ),
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Card(
            child: ListTile(
              leading: Icon(Icons.favorite_outline, color: theme.colorScheme.primary),
              title: Text(
                settings.ownerName.trim().isEmpty
                    ? 'Özel İthaf / Hediye Notu Ekle'
                    : '${settings.ownerName.trim()} için Hediye Notu',
                style: const TextStyle(fontWeight: FontWeight.w700),
              ),
              subtitle: Text(
                settings.dedicationMessage,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
              ),
              trailing: const Icon(Icons.edit_outlined),
              onTap: () => _editDedication(context, controller),
            ),
          ),
          const SizedBox(height: 14),
          Card(
            child: Column(
              children: [
                ListTile(
                  title: const Text('Toplam Borç (Gün)'),
                  subtitle: Text('${settings.totalDebtDays} gün (${settings.totalDebtDays * settings.prayersPerDay} vakit)'),
                  trailing: const Icon(Icons.edit_outlined),
                  onTap: () async {
                    final ctrl = TextEditingController(
                      text: settings.totalDebtDays.toString(),
                    );
                    final next = await showDialog<int>(
                      context: context,
                      builder: (ctx) => AlertDialog(
                        title: const Text('Toplam Borç Günü'),
                        content: TextField(
                          controller: ctrl,
                          keyboardType: TextInputType.number,
                          decoration: const InputDecoration(border: OutlineInputBorder()),
                        ),
                        actions: [
                          TextButton(
                            onPressed: () => Navigator.pop(ctx),
                            child: const Text('Vazgeç'),
                          ),
                          FilledButton(
                            onPressed: () {
                              final val = int.tryParse(ctrl.text.trim());
                              if (val != null && val >= 1) Navigator.pop(ctx, val);
                            },
                            child: const Text('Kaydet'),
                          ),
                        ],
                      ),
                    );
                    if (next != null) {
                      await controller.updateSettings(
                        settings.copyWith(totalDebtDays: next),
                      );
                    }
                  },
                ),
                const Divider(height: 1),
                ListTile(
                  title: const Text('Günlük Kaza Hedefi'),
                  subtitle: Text('Günde ${settings.dailyTarget} vakit'),
                  trailing: DropdownButton<int>(
                    value: settings.dailyTarget,
                    underline: const SizedBox.shrink(),
                    items: [1, 2, 3, 4, 5]
                        .map((v) => DropdownMenuItem(value: v, child: Text('$v')))
                        .toList(),
                    onChanged: (v) {
                      if (v != null) {
                        controller.updateSettings(settings.copyWith(dailyTarget: v));
                      }
                    },
                  ),
                ),
                const Divider(height: 1),
                SwitchListTile(
                  title: const Text('Vitir vaktini dahil et'),
                  value: settings.includeVitir,
                  onChanged: (v) => controller.updateSettings(
                    settings.copyWith(includeVitir: v),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 14),
          Card(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(16, 12, 16, 14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Kalem / Boyama Rengi',
                    style: TextStyle(fontWeight: FontWeight.w700, fontSize: 14),
                  ),
                  const SizedBox(height: 10),
                  Wrap(
                    spacing: 10,
                    runSpacing: 10,
                    children: AppTheme.penColors.map((pen) {
                      final active = settings.activePenColorHex == pen.hex;
                      return GestureDetector(
                        onTap: () => controller.updateSettings(
                          settings.copyWith(activePenColorHex: pen.hex),
                        ),
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Container(
                              width: 34,
                              height: 34,
                              decoration: BoxDecoration(
                                color: Color(pen.hex),
                                shape: BoxShape.circle,
                                border: active
                                    ? Border.all(color: theme.colorScheme.onSurface, width: 2.5)
                                    : null,
                              ),
                              child: active
                                  ? const Icon(Icons.check, size: 17, color: Colors.white)
                                  : null,
                            ),
                            const SizedBox(height: 4),
                            Text(
                              pen.label,
                              style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w600),
                            ),
                          ],
                        ),
                      );
                    }).toList(),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 14),
          Card(
            child: Column(
              children: [
                ListTile(
                  title: const Text('Tema'),
                  trailing: DropdownButton<AppThemeChoice>(
                    value: settings.theme,
                    underline: const SizedBox.shrink(),
                    items: AppThemeChoice.values
                        .map((t) => DropdownMenuItem(value: t, child: Text(t.label)))
                        .toList(),
                    onChanged: (t) {
                      if (t != null) {
                        controller.updateSettings(settings.copyWith(theme: t));
                      }
                    },
                  ),
                ),
                const Divider(height: 1),
                SwitchListTile(
                  title: const Text('Günün notu ve duaları göster'),
                  value: settings.showDailyQuote,
                  onChanged: (v) => controller.updateSettings(
                    settings.copyWith(showDailyQuote: v),
                  ),
                ),
                const Divider(height: 1),
                SwitchListTile(
                  title: const Text('Büyük puntolu erişilebilirlik modu'),
                  value: settings.largeTextMode,
                  onChanged: (v) => controller.updateSettings(
                    settings.copyWith(largeTextMode: v),
                  ),
                ),
                const Divider(height: 1),
                ListTile(
                  title: const Text('Hatırlatıcılar'),
                  trailing: DropdownButton<ReminderMode>(
                    value: settings.reminderMode,
                    underline: const SizedBox.shrink(),
                    items: ReminderMode.values
                        .map((r) => DropdownMenuItem(value: r, child: Text(r.label)))
                        .toList(),
                    onChanged: (mode) async {
                      if (mode != null) {
                        if (mode != ReminderMode.off) {
                          await NotificationService.instance.requestPermission();
                        }
                        await controller.updateSettings(
                          settings.copyWith(reminderMode: mode),
                        );
                      }
                    },
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 14),
          Card(
            child: Column(
              children: [
                ListTile(
                  leading: const Icon(Icons.picture_as_pdf_outlined),
                  title: const Text('Dikey A4 PDF Oluştur (Hediye Kapaklı)'),
                  onTap: () => _exportPdf(context, controller),
                ),
                const Divider(height: 1),
                ListTile(
                  leading: const Icon(Icons.upload_file),
                  title: const Text('JSON Yedek Dışa Aktar'),
                  onTap: () => _exportJsonBackup(context, controller),
                ),
                const Divider(height: 1),
                ListTile(
                  leading: const Icon(Icons.download),
                  title: const Text('JSON Yedekten Geri Yükle'),
                  onTap: () => _importJsonBackup(context, controller),
                ),
              ],
            ),
          ),
          const SizedBox(height: 14),
          Card(
            child: Column(
              children: [
                SwitchListTile(
                  title: const Text('PIN Kilidi'),
                  value: settings.pinLockEnabled,
                  onChanged: (v) async {
                    if (v) {
                      await _setupPin(context, controller);
                    } else {
                      await SecurityService.instance.clearPin();
                      await controller.updateSettings(
                        settings.copyWith(pinLockEnabled: false),
                      );
                    }
                  },
                ),
                const Divider(height: 1),
                SwitchListTile(
                  title: const Text('Biyometrik Kilit (Parmak İzi)'),
                  value: settings.biometricEnabled,
                  onChanged: (v) async {
                    final canCheck = await SecurityService.instance.canCheckBiometrics();
                    if (v && !canCheck) {
                      if (context.mounted) {
                        ScaffoldMessenger.of(context).showSnackBar(
                          const SnackBar(
                            content: Text('Bu cihazda biyometrik doğrulama kullanılamıyor'),
                          ),
                        );
                      }
                      return;
                    }
                    await controller.updateSettings(
                      settings.copyWith(biometricEnabled: v),
                    );
                  },
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

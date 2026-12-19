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

class SettingsScreen extends StatelessWidget {
  const SettingsScreen({super.key});

  Future<void> _exportPdf(BuildContext context, KazaController controller) async {
    final startCtrl = TextEditingController(text: '1');
    final endCtrl = TextEditingController(
      text: controller.settings.phaseGoalDays.toString(),
    );
    bool includeFilled = false;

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
                decoration: const InputDecoration(
                  labelText: 'Bitiş Günü (ör. 200)',
                  border: OutlineInputBorder(),
                ),
              ),
              const SizedBox(height: 6),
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
    final endDay = int.tryParse(endCtrl.text.trim()) ?? 200;

    final bytes = await PdfExportService.buildPortraitA4Pdf(
      settings: controller.settings,
      marks: controller.marks,
      startDay: startDay,
      endDay: endDay,
      includeFilledMarks: includeFilled,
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
        title: const Text('4 Haneli PIN Belirle'),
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

    return Scaffold(
      appBar: AppBar(
        title: const Text(
          'Ayarlar ve Dışa Aktarma',
          style: TextStyle(fontWeight: FontWeight.w800),
        ),
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Card(
            child: Column(
              children: [
                ListTile(
                  title: const Text('Toplam Borç (Gün)'),
                  subtitle: Text('${settings.totalDebtDays} gün'),
                  trailing: const Icon(Icons.edit),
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
                  title: const Text('Dikey A4 3 Sütunlu PDF Oluştur'),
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

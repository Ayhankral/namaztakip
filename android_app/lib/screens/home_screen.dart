import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../models/kaza_models.dart';
import '../services/calculation_service.dart';
import '../state/kaza_controller.dart';
import '../widgets/day_kaza_card.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  final ScrollController _scrollController = ScrollController();
  int _phaseFilter = 0; // 0: İlk 200 Gün, 1: Tümü

  @override
  void dispose() {
    _scrollController.dispose();
    super.dispose();
  }

  Future<void> _showJumpDialog(BuildContext context, int maxDay) async {
    final textController = TextEditingController();
    final target = await showDialog<int>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Güne Atla'),
        content: TextField(
          controller: textController,
          keyboardType: TextInputType.number,
          autofocus: true,
          decoration: InputDecoration(
            labelText: 'Gün numarası (1–$maxDay)',
            border: const OutlineInputBorder(),
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('Vazgeç'),
          ),
          FilledButton(
            onPressed: () {
              final parsed = int.tryParse(textController.text.trim());
              if (parsed != null && parsed >= 1 && parsed <= maxDay) {
                Navigator.pop(ctx, parsed);
              }
            },
            child: const Text('Git'),
          ),
        ],
      ),
    );

    if (target != null && mounted) {
      setState(() {
        if (target > 200) _phaseFilter = 1;
      });
      final estimatedOffset = ((target - 1) * 195).toDouble();
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (_scrollController.hasClients) {
          _scrollController.animateTo(
            estimatedOffset.clamp(0, _scrollController.position.maxScrollExtent),
            duration: const Duration(milliseconds: 350),
            curve: Curves.easeOut,
          );
        }
      });
    }
  }

  Future<void> _showNoteSheet(
    BuildContext context,
    KazaController controller,
    int dayNumber,
  ) async {
    final existing = controller.notes[dayNumber]?.note ?? '';
    final textController = TextEditingController(text: existing);

    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      builder: (ctx) => Padding(
        padding: EdgeInsets.only(
          left: 20,
          right: 20,
          top: 20,
          bottom: MediaQuery.of(ctx).viewInsets.bottom + 20,
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              'Gün $dayNumber Notu',
              style: Theme.of(ctx).textTheme.titleMedium?.copyWith(
                    fontWeight: FontWeight.w800,
                  ),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: textController,
              maxLines: 3,
              decoration: const InputDecoration(
                hintText: 'Örn: Yatsı sonrası 3 vakit kılındı',
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 12),
            FilledButton(
              onPressed: () async {
                await controller.saveNote(dayNumber, textController.text);
                if (ctx.mounted) Navigator.pop(ctx);
              },
              child: const Text('Kaydet'),
            ),
          ],
        ),
      ),
    );
  }

  void _showHistorySheet(BuildContext context, KazaController controller) {
    showModalBottomSheet<void>(
      context: context,
      builder: (ctx) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                'İşlem Geçmişi',
                style: Theme.of(ctx).textTheme.titleMedium?.copyWith(
                      fontWeight: FontWeight.w800,
                    ),
              ),
              const SizedBox(height: 8),
              Expanded(
                child: controller.history.isEmpty
                    ? const Center(child: Text('Henüz kayıtlı işlem yok.'))
                    : ListView.separated(
                        itemCount: controller.history.length,
                        separatorBuilder: (_, __) => const Divider(height: 1),
                        itemBuilder: (_, idx) {
                          final entry = controller.history[idx];
                          final dt = DateTime.fromMillisecondsSinceEpoch(
                            entry.createdAtEpochMs,
                          );
                          return ListTile(
                            dense: true,
                            title: Text(entry.summary),
                            subtitle: Text(
                              '${dt.day.toString().padLeft(2, '0')}.${dt.month.toString().padLeft(2, '0')}.${dt.year} '
                              '${dt.hour.toString().padLeft(2, '0')}:${dt.minute.toString().padLeft(2, '0')}',
                            ),
                          );
                        },
                      ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final controller = context.watch<KazaController>();
    final summary = controller.summary;
    final prayers = PrayerType.activePrayers(
      includeVitir: controller.settings.includeVitir,
    );

    final int displayCount = _phaseFilter == 0
        ? summary.totalTrackingDays.clamp(1, controller.settings.phaseGoalDays)
        : summary.totalTrackingDays;

    return Scaffold(
      appBar: AppBar(
        title: const Text(
          'Kaza Namazı Takip',
          style: TextStyle(fontWeight: FontWeight.w800),
        ),
        actions: [
          IconButton(
            tooltip: 'Son işlemi geri al',
            onPressed: controller.history.isEmpty
                ? null
                : () async {
                    final ok = await controller.undo();
                    if (ok && context.mounted) {
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(
                          content: Text('Son işlem geri alındı'),
                          duration: Duration(seconds: 2),
                        ),
                      );
                    }
                  },
            icon: const Icon(Icons.undo),
          ),
          IconButton(
            tooltip: 'İşlem geçmişi',
            onPressed: () => _showHistorySheet(context, controller),
            icon: const Icon(Icons.history),
          ),
          IconButton(
            tooltip: 'Güne atla',
            onPressed: () => _showJumpDialog(context, summary.totalTrackingDays),
            icon: const Icon(Icons.search),
          ),
        ],
      ),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(12, 4, 12, 8),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text(
                  '${summary.totalDebtDays} gün borç · Günde ${summary.dailyTarget} kaza = ${summary.fullTrackingDays} tam gün'
                  '${summary.remainderDebtDays > 0 ? " + ${summary.remainderDebtDays} gün küsurat" : ""}',
                  style: Theme.of(context).textTheme.bodySmall?.copyWith(
                        fontWeight: FontWeight.w700,
                      ),
                ),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  crossAxisAlignment: WrapCrossAlignment.center,
                  children: [
                    ChoiceChip(
                      label: Text('İlk ${controller.settings.phaseGoalDays} Gün'),
                      selected: _phaseFilter == 0,
                      onSelected: (_) => setState(() => _phaseFilter = 0),
                    ),
                    ChoiceChip(
                      label: Text('Tümü (${summary.totalTrackingDays})'),
                      selected: _phaseFilter == 1,
                      onSelected: (_) => setState(() => _phaseFilter = 1),
                    ),
                    FilledButton.icon(
                      onPressed: () async {
                        final targetDay = controller.nextIncompleteDay();
                        await controller.completeDay(targetDay);
                        if (context.mounted) {
                          ScaffoldMessenger.of(context).showSnackBar(
                            SnackBar(
                              content: Text('Gün $targetDay tamamlandı'),
                              duration: const Duration(seconds: 2),
                            ),
                          );
                        }
                      },
                      icon: const Icon(Icons.done_all, size: 18),
                      label: Text("Bugün ${controller.settings.dailyTarget}'lü Seti Tamamla"),
                    ),
                  ],
                ),
              ],
            ),
          ),
          Expanded(
            child: LayoutBuilder(
              builder: (context, constraints) {
                final int crossAxisCount = constraints.maxWidth >= 720 ? 3 : 1;
                final double mainExtent = controller.settings.includeVitir ? 242 : 206;

                return GridView.builder(
                  controller: _scrollController,
                  padding: const EdgeInsets.fromLTRB(12, 4, 12, 24),
                  gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
                    crossAxisCount: crossAxisCount,
                    crossAxisSpacing: 10,
                    mainAxisSpacing: 10,
                    mainAxisExtent: mainExtent,
                  ),
                  itemCount: displayCount,
                  itemBuilder: (context, index) {
                    final dayNumber = index + 1;
                    final slots = CalculationService.slotsRequiredForDay(
                      dayNumber: dayNumber,
                      settings: controller.settings,
                      fullTrackingDays: summary.fullTrackingDays,
                      remainderDebtDays: summary.remainderDebtDays,
                    );

                    return DayKazaCard(
                      dayNumber: dayNumber,
                      requiredSlots: slots,
                      prayers: prayers,
                      marks: controller.marks,
                      noteText: controller.notes[dayNumber]?.note,
                      onToggleBox: (prayer, slotIdx) {
                        controller.toggleBox(
                          dayNumber: dayNumber,
                          prayer: prayer,
                          slotIndex: slotIdx,
                        );
                      },
                      onLongPressNote: () => _showNoteSheet(
                        context,
                        controller,
                        dayNumber,
                      ),
                    );
                  },
                );
              },
            ),
          ),
        ],
      ),
    );
  }
}

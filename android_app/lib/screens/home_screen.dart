import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../data/gift_quotes.dart';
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
  int _phaseFilter = 0; // 0: Tümü, 1: Kalanlar, 2: Tamamlananlar, 3: İlk 200
  int _quoteOffset = 0;

  @override
  void dispose() {
    _scrollController.dispose();
    super.dispose();
  }

  List<int> _filteredDays(KazaController controller, DebtSummary summary) {
    final prayers = PrayerType.activePrayers(
      includeVitir: controller.settings.includeVitir,
    );
    final total = summary.totalTrackingDays;

    if (_phaseFilter == 0) {
      return List<int>.generate(total, (i) => i + 1);
    }
    if (_phaseFilter == 3) {
      final cap = controller.settings.phaseGoalDays.clamp(1, total);
      return List<int>.generate(cap, (i) => i + 1);
    }

    final result = <int>[];
    for (int d = 1; d <= total; d += 1) {
      final slots = CalculationService.slotsRequiredForDay(
        dayNumber: d,
        settings: controller.settings,
        fullTrackingDays: summary.fullTrackingDays,
        remainderDebtDays: summary.remainderDebtDays,
      );
      int filled = 0;
      for (final p in prayers) {
        for (int s = 0; s < slots; s += 1) {
          if (controller.marks.containsKey(PrayerMark.composeKey(d, p, s))) {
            filled += 1;
          }
        }
      }
      final isComplete = filled >= slots * prayers.length;
      if (_phaseFilter == 1 && !isComplete) result.add(d);
      if (_phaseFilter == 2 && isComplete) result.add(d);
    }
    return result;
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
      setState(() => _phaseFilter = 0);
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
                hintText: 'Örn: Akşam sonrası huzurla kılındı',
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

  void _showDedicationDialog(BuildContext context, DebtSettings settings) {
    showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(
          settings.ownerName.trim().isNotEmpty
              ? '${settings.ownerName.trim()} İçin'
              : 'Sana Özel Not',
          style: const TextStyle(fontWeight: FontWeight.w800),
        ),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              settings.dedicationMessage.trim().isEmpty
                  ? 'Her adımında yanında olmak dileğiyle. Allah kabul etsin.'
                  : settings.dedicationMessage.trim(),
              style: const TextStyle(fontSize: 15, height: 1.5),
            ),
            if (settings.senderName.trim().isNotEmpty) ...[
              const SizedBox(height: 16),
              Text(
                '— ${settings.senderName.trim()}',
                style: TextStyle(
                  fontWeight: FontWeight.w700,
                  color: Theme.of(ctx).colorScheme.primary,
                ),
              ),
            ],
          ],
        ),
        actions: [
          FilledButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('Kapat'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final controller = context.watch<KazaController>();
    final settings = controller.settings;
    final summary = controller.summary;
    final prayers = PrayerType.activePrayers(
      includeVitir: settings.includeVitir,
    );
    final days = _filteredDays(controller, summary);
    final quote = GiftQuotes.forDay(DateTime.now(), offset: _quoteOffset);
    final theme = Theme.of(context);
    final bool isDark = theme.brightness == Brightness.dark;

    final String titleText = settings.ownerName.trim().isNotEmpty
        ? '${settings.ownerName.trim()} · Kaza Takip'
        : 'Kaza Namazı Takip';

    return Scaffold(
      appBar: AppBar(
        title: Text(
          titleText,
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 18),
        ),
        actions: [
          IconButton(
            tooltip: 'Hediye notu',
            onPressed: () => _showDedicationDialog(context, settings),
            icon: Icon(Icons.favorite_outline, color: theme.colorScheme.primary),
          ),
          IconButton(
            tooltip: settings.compactThreeColMobile ? '1 sütun görünüm' : '3 sütun görünüm',
            onPressed: () => controller.updateSettings(
              settings.copyWith(compactThreeColMobile: !settings.compactThreeColMobile),
            ),
            icon: Icon(
              settings.compactThreeColMobile ? Icons.view_agenda_outlined : Icons.grid_view_outlined,
            ),
          ),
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
            tooltip: 'Güne atla',
            onPressed: () => _showJumpDialog(context, summary.totalTrackingDays),
            icon: const Icon(Icons.search),
          ),
        ],
      ),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(12, 2, 12, 8),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                if (settings.showDailyQuote)
                  Container(
                    margin: const EdgeInsets.only(bottom: 10),
                    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                    decoration: BoxDecoration(
                      color: theme.colorScheme.surface,
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(
                        color: isDark
                            ? const Color(0xFF3F3F46)
                            : theme.colorScheme.primary.withValues(alpha: 0.2),
                      ),
                    ),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                '“${quote.text}”',
                                style: const TextStyle(
                                  fontSize: 12.5,
                                  fontWeight: FontWeight.w600,
                                  height: 1.4,
                                ),
                              ),
                              const SizedBox(height: 3),
                              Text(
                                quote.source,
                                style: TextStyle(
                                  fontSize: 11,
                                  color: theme.colorScheme.primary,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                            ],
                          ),
                        ),
                        IconButton(
                          tooltip: 'Başka bir söz',
                          visualDensity: VisualDensity.compact,
                          onPressed: () => setState(() => _quoteOffset += 1),
                          icon: const Icon(Icons.refresh, size: 17),
                        ),
                      ],
                    ),
                  ),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                  decoration: BoxDecoration(
                    color: theme.colorScheme.surface,
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(
                      color: isDark ? const Color(0xFF3F3F46) : const Color(0xFFE7D8D6),
                    ),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text(
                            '${summary.totalDebtDays} gün · ${summary.completedTrackingDays}/${summary.totalTrackingDays} takip günü',
                            style: const TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                          Text(
                            '%${summary.completionPercent.toStringAsFixed(1)}',
                            style: TextStyle(
                              fontSize: 13,
                              fontWeight: FontWeight.w800,
                              color: theme.colorScheme.primary,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 6),
                      ClipRRect(
                        borderRadius: BorderRadius.circular(6),
                        child: LinearProgressIndicator(
                          value: summary.completionPercent / 100,
                          minHeight: 7,
                        ),
                      ),
                      const SizedBox(height: 6),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text(
                            'Seri: ${summary.currentStreakDays} gün · Bugün: ${summary.todayPrayersCount} vakit',
                            style: TextStyle(
                              fontSize: 11,
                              color: isDark ? Colors.white60 : const Color(0xFF78716C),
                            ),
                          ),
                          GestureDetector(
                            onTap: () => _showHistorySheet(context, controller),
                            child: Text(
                              'Geçmiş (${controller.history.length})',
                              style: TextStyle(
                                fontSize: 11,
                                fontWeight: FontWeight.w700,
                                color: theme.colorScheme.primary,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 8),
                SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: Row(
                    children: [
                      ChoiceChip(
                        label: Text('Tümü (${summary.totalTrackingDays})'),
                        selected: _phaseFilter == 0,
                        onSelected: (_) => setState(() => _phaseFilter = 0),
                      ),
                      const SizedBox(width: 6),
                      ChoiceChip(
                        label: const Text('Kalanlar'),
                        selected: _phaseFilter == 1,
                        onSelected: (_) => setState(() => _phaseFilter = 1),
                      ),
                      const SizedBox(width: 6),
                      ChoiceChip(
                        label: const Text('Tamamlananlar'),
                        selected: _phaseFilter == 2,
                        onSelected: (_) => setState(() => _phaseFilter = 2),
                      ),
                      const SizedBox(width: 6),
                      ChoiceChip(
                        label: Text('İlk ${settings.phaseGoalDays}'),
                        selected: _phaseFilter == 3,
                        onSelected: (_) => setState(() => _phaseFilter = 3),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 8),
                FilledButton.icon(
                  onPressed: () async {
                    final targetDay = controller.nextIncompleteDay();
                    await controller.completeDay(targetDay);
                    if (context.mounted) {
                      final doneCount = controller.summary.completedTrackingDays;
                      final milestoneHit = const {50, 100, 200, 300, 500}.contains(doneCount) ||
                          doneCount == controller.summary.totalTrackingDays;
                      final msg = milestoneHit
                          ? 'Tebrikler! $doneCount günlük hedefe ulaşıldı. Allah kabul etsin.'
                          : 'Gün $targetDay tamamlandı. Allah kabul etsin.';
                      ScaffoldMessenger.of(context).showSnackBar(
                        SnackBar(
                          content: Text(msg),
                          duration: const Duration(seconds: 3),
                        ),
                      );
                    }
                  },
                  icon: const Icon(Icons.done_all, size: 18),
                  label: Text(
                    "Gün ${controller.nextIncompleteDay()} (${settings.dailyTarget}'lü Seti) Tamamla",
                  ),
                ),
              ],
            ),
          ),
          Expanded(
            child: days.isEmpty
                ? Center(
                    child: Padding(
                      padding: const EdgeInsets.all(24),
                      child: Text(
                        _phaseFilter == 2
                            ? 'Henüz tamamlanan gün yok. İlk kutucukla güzel bir başlangıç yapabilirsin.'
                            : 'Bu görünümde gösterilecek gün yok.',
                        textAlign: TextAlign.center,
                        style: const TextStyle(fontSize: 13.5),
                      ),
                    ),
                  )
                : LayoutBuilder(
                    builder: (context, constraints) {
                      final bool useThreeCols =
                          constraints.maxWidth >= 720 || settings.compactThreeColMobile;
                      final int crossAxisCount = useThreeCols ? 3 : 1;
                      final bool compactCards = useThreeCols && constraints.maxWidth < 720;
                      final double mainExtent = compactCards
                          ? (settings.includeVitir ? 158 : 138)
                          : (settings.includeVitir ? 250 : 216);

                      return GridView.builder(
                        controller: _scrollController,
                        padding: const EdgeInsets.fromLTRB(12, 4, 12, 24),
                        gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
                          crossAxisCount: crossAxisCount,
                          crossAxisSpacing: compactCards ? 6 : 10,
                          mainAxisSpacing: compactCards ? 6 : 10,
                          mainAxisExtent: mainExtent,
                        ),
                        itemCount: days.length,
                        itemBuilder: (context, index) {
                          final dayNumber = days[index];
                          final slots = CalculationService.slotsRequiredForDay(
                            dayNumber: dayNumber,
                            settings: settings,
                            fullTrackingDays: summary.fullTrackingDays,
                            remainderDebtDays: summary.remainderDebtDays,
                          );

                          return DayKazaCard(
                            dayNumber: dayNumber,
                            requiredSlots: slots,
                            prayers: prayers,
                            marks: controller.marks,
                            noteText: controller.notes[dayNumber]?.note,
                            compact: compactCards,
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

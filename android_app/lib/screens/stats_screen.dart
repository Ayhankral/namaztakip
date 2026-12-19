import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import '../models/kaza_models.dart';
import '../services/calculation_service.dart';
import '../state/kaza_controller.dart';
import '../widgets/heatmap_calendar_card.dart';

class StatsScreen extends StatefulWidget {
  const StatsScreen({super.key, required this.controller});

  final KazaController controller;

  @override
  State<StatsScreen> createState() => _StatsScreenState();
}

class _StatsScreenState extends State<StatsScreen> {
  final TextEditingController _ageCtrl = TextEditingController(text: '26');
  final TextEditingController _pubertyCtrl = TextEditingController(text: '14');
  final TextEditingController _regularYearsCtrl = TextEditingController(text: '2');
  final TextEditingController _travelDaysCtrl = TextEditingController(text: '0');
  final TextEditingController _customDeductCtrl = TextEditingController(text: '0');

  @override
  void dispose() {
    _ageCtrl.dispose();
    _pubertyCtrl.dispose();
    _regularYearsCtrl.dispose();
    _travelDaysCtrl.dispose();
    _customDeductCtrl.dispose();
    super.dispose();
  }

  CalculatorResult _computeCalculator() {
    return CalculationService.calculateCustomDebt(
      CalculatorInput(
        currentAge: int.tryParse(_ageCtrl.text.trim()) ?? 26,
        pubertyAge: int.tryParse(_pubertyCtrl.text.trim()) ?? 14,
        regularYears: double.tryParse(_regularYearsCtrl.text.trim().replaceAll(',', '.')) ?? 0,
        travelDays: int.tryParse(_travelDaysCtrl.text.trim()) ?? 0,
        customDeductionDays: int.tryParse(_customDeductCtrl.text.trim()) ?? 0,
        dailyTargetSlots: widget.controller.settings.dailyTarget,
        includeVitir: widget.controller.settings.includeVitir,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final c = widget.controller;
    final summary = c.summary!;
    final dateFmt = DateFormat('d MMM yyyy', 'tr_TR');
    final primary = Theme.of(context).colorScheme.primary;
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final simulations = CalculationService.simulateRemainingDebt(
      remainingPrayers: summary.remainingPrayerCount,
      dailyTargetPrayers: summary.dailyTarget * summary.prayersPerDay,
    );
    final maxLast7 = summary.last7Days.fold<int>(
      1,
      (prev, item) => item.count > prev ? item.count : prev,
    );

    final (paceTitle, paceColor, paceIcon) = switch (summary.weeklyPaceStatus) {
      WeeklyPaceStatus.ahead => (
          'Harika Tempo! Haftalık hedefin üzerindesiniz.',
          const Color(0xFF059669),
          Icons.trending_up,
        ),
      WeeklyPaceStatus.onTrack => (
          'Dengeli İlerleyiş · Haftalık hedefinize ulaştınız.',
          primary,
          Icons.check_circle_outline,
        ),
      WeeklyPaceStatus.behind => (
          'Nazik Hatırlatma: Haftalık hedefinize ${((c.settings.weeklyGoalMinPrayers - summary.weeklyVelocity).clamp(0, 999)).round()} vakit kaldı.',
          const Color(0xFFD97706),
          Icons.bolt_outlined,
        ),
    };

    final calcResult = _computeCalculator();

    return Scaffold(
      appBar: AppBar(
        title: const Text('İstatistik & Hesaplayıcı', style: TextStyle(fontWeight: FontWeight.w800)),
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(14, 6, 14, 28),
        children: [
          // Weekly Pace Coach banner
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
            decoration: BoxDecoration(
              color: paceColor.withValues(alpha: isDark ? 0.16 : 0.08),
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: paceColor.withValues(alpha: 0.35)),
            ),
            child: Row(
              children: [
                Icon(paceIcon, color: paceColor, size: 22),
                const SizedBox(width: 10),
                Expanded(
                  child: Text(
                    paceTitle,
                    style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 12.5),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          // Core KPI Grid
          Row(
            children: [
              Expanded(
                child: _StatTile(
                  label: 'Tamamlanan Vakit',
                  value: '${summary.completedPrayerCount}',
                  sub: '/ ${summary.totalPrayerDebt}',
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: _StatTile(
                  label: 'Tahmini Bitiş',
                  value: summary.estimatedFinishDate == null
                      ? '—'
                      : dateFmt.format(summary.estimatedFinishDate!),
                  sub: 'Günde ~${summary.dailyVelocity.toStringAsFixed(1)} vakit',
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          Row(
            children: [
              Expanded(
                child: _StatTile(
                  label: 'Mevcut Seri',
                  value: '${summary.currentStreakDays} gün',
                  sub: 'En iyi: ${summary.bestStreakDays} gün',
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: _StatTile(
                  label: 'Kalan Gün',
                  value: '${summary.remainingTrackingDays}',
                  sub: 'Bugün ${summary.todayPrayersCount} vakit',
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),
          // 12-week heatmap calendar + streak freeze
          HeatmapCalendarCard(
            cells: summary.heatmapCells,
            remainingFreezes: summary.remainingFreezesCount,
            onToggleFreeze: c.toggleStreakFreeze,
          ),
          const SizedBox(height: 14),
          // What-if Simulator (+1/+2/+3/+5 extra prayers/day)
          Card(
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Hızlandırma Simülatörü',
                    style: TextStyle(fontWeight: FontWeight.w800, fontSize: 15),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    'Mevcut planınıza ek her gün fazladan kaza kılarsanız ne kadar erken biter?',
                    style: TextStyle(
                      fontSize: 11.5,
                      color: Theme.of(context).colorScheme.onSurface.withValues(alpha: 0.7),
                    ),
                  ),
                  const SizedBox(height: 10),
                  ...simulations.map((sim) {
                    return Padding(
                      padding: const EdgeInsets.only(bottom: 7),
                      child: Row(
                        children: [
                          Container(
                            width: 48,
                            padding: const EdgeInsets.symmetric(vertical: 5),
                            alignment: Alignment.center,
                            decoration: BoxDecoration(
                              color: primary.withValues(alpha: isDark ? 0.22 : 0.1),
                              borderRadius: BorderRadius.circular(8),
                            ),
                            child: Text(
                              '+${sim.extraPrayersPerDay}',
                              style: TextStyle(
                                fontWeight: FontWeight.w900,
                                color: primary,
                                fontSize: 13,
                              ),
                            ),
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Text(
                              '${sim.daysSaved} gün erken biter',
                              style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 13),
                            ),
                          ),
                          Text(
                            dateFmt.format(sim.estimatedDate),
                            style: TextStyle(
                              fontWeight: FontWeight.w700,
                              fontSize: 12,
                              color: Theme.of(context).colorScheme.onSurface.withValues(alpha: 0.7),
                            ),
                          ),
                        ],
                      ),
                    );
                  }),
                ],
              ),
            ),
          ),
          const SizedBox(height: 14),
          // Smart Kaza Calculator
          Card(
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Akıllı Kaza Hesaplayıcı',
                    style: TextStyle(fontWeight: FontWeight.w800, fontSize: 15),
                  ),
                  const SizedBox(height: 10),
                  Row(
                    children: [
                      Expanded(
                        child: TextField(
                          controller: _ageCtrl,
                          keyboardType: TextInputType.number,
                          decoration: const InputDecoration(
                            labelText: 'Yaş',
                            border: OutlineInputBorder(),
                            isDense: true,
                          ),
                          onChanged: (_) => setState(() {}),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: TextField(
                          controller: _pubertyCtrl,
                          keyboardType: TextInputType.number,
                          decoration: const InputDecoration(
                            labelText: 'Buluğ Yaşı',
                            border: OutlineInputBorder(),
                            isDense: true,
                          ),
                          onChanged: (_) => setState(() {}),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: TextField(
                          controller: _regularYearsCtrl,
                          keyboardType: const TextInputType.numberWithOptions(decimal: true),
                          decoration: const InputDecoration(
                            labelText: 'Düzenli Yıl',
                            border: OutlineInputBorder(),
                            isDense: true,
                          ),
                          onChanged: (_) => setState(() {}),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      Expanded(
                        child: TextField(
                          controller: _travelDaysCtrl,
                          keyboardType: TextInputType.number,
                          decoration: const InputDecoration(
                            labelText: 'Yolculuk / Düşüm (gün)',
                            border: OutlineInputBorder(),
                            isDense: true,
                          ),
                          onChanged: (_) => setState(() {}),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: TextField(
                          controller: _customDeductCtrl,
                          keyboardType: TextInputType.number,
                          decoration: const InputDecoration(
                            labelText: 'Özel Düşüm (gün)',
                            border: OutlineInputBorder(),
                            isDense: true,
                          ),
                          onChanged: (_) => setState(() {}),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: primary.withValues(alpha: isDark ? 0.14 : 0.06),
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Net Tahmini Borç: ${calcResult.netDebtDays} gün (${calcResult.totalPrayers} vakit)',
                          style: TextStyle(
                            fontWeight: FontWeight.w900,
                            fontSize: 13.5,
                            color: primary,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          'Brüt ${calcResult.grossDays} gün − ${calcResult.deductedDays} gün düşüm · ${calcResult.trackingDays} takip satırı',
                          style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w600),
                        ),
                        const SizedBox(height: 8),
                        FilledButton.tonalIcon(
                          onPressed: c.settings.debtLocked || calcResult.netDebtDays < 1
                              ? null
                              : () async {
                                  await c.updateSettings(
                                    c.settings.copyWith(totalDebtDays: calcResult.netDebtDays),
                                  );
                                  if (context.mounted) {
                                    ScaffoldMessenger.of(context).showSnackBar(
                                      SnackBar(
                                        content: Text(
                                          'Toplam borç ${calcResult.netDebtDays} gün olarak güncellendi.',
                                        ),
                                      ),
                                    );
                                  }
                                },
                          icon: const Icon(Icons.check, size: 17),
                          label: Text(
                            c.settings.debtLocked
                                ? 'Borç Kilidi Açık'
                                : 'Bu Hesabı Plana Uygula',
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 14),
          // 7-day strip chart
          Card(
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Son 7 Gün',
                    style: TextStyle(fontWeight: FontWeight.w800, fontSize: 15),
                  ),
                  const SizedBox(height: 12),
                  SizedBox(
                    height: 120,
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.end,
                      children: summary.last7Days.map((pt) {
                        final ratio = pt.count / maxLast7;
                        return Expanded(
                          child: Column(
                            mainAxisAlignment: MainAxisAlignment.end,
                            children: [
                              Text(
                                '${pt.count}',
                                style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w800),
                              ),
                              const SizedBox(height: 4),
                              Container(
                                height: (76 * ratio).clamp(6, 76),
                                margin: const EdgeInsets.symmetric(horizontal: 5),
                                decoration: BoxDecoration(
                                  color: pt.count > 0
                                      ? primary
                                      : (isDark ? const Color(0xFF27272A) : const Color(0xFFE5E0DE)),
                                  borderRadius: BorderRadius.circular(5),
                                ),
                              ),
                              const SizedBox(height: 5),
                              Text(
                                pt.shortLabel,
                                style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w700),
                              ),
                            ],
                          ),
                        );
                      }).toList(),
                    ),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 14),
          // Prayer breakdown
          Card(
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Vakit Dağılımı',
                    style: TextStyle(fontWeight: FontWeight.w800, fontSize: 15),
                  ),
                  const SizedBox(height: 10),
                  ...summary.prayerBreakdown.map((item) {
                    return Padding(
                      padding: const EdgeInsets.only(bottom: 10),
                      child: Column(
                        children: [
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Text(
                                item.prayer.label,
                                style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 13),
                              ),
                              Text(
                                '${item.completed} / ${item.total}',
                                style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 12),
                              ),
                            ],
                          ),
                          const SizedBox(height: 4),
                          ClipRRect(
                            borderRadius: BorderRadius.circular(99),
                            child: LinearProgressIndicator(value: item.ratio, minHeight: 7),
                          ),
                        ],
                      ),
                    );
                  }),
                ],
              ),
            ),
          ),
          const SizedBox(height: 14),
          // Milestones
          Card(
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Kilometre Taşları',
                    style: TextStyle(fontWeight: FontWeight.w800, fontSize: 15),
                  ),
                  const SizedBox(height: 10),
                  ...summary.milestones.map((m) {
                    return Padding(
                      padding: const EdgeInsets.only(bottom: 10),
                      child: Column(
                        children: [
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Expanded(
                                child: Text(
                                  m.label,
                                  style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 13),
                                ),
                              ),
                              Text(
                                m.reached ? 'Tamamlandı' : '${m.remainingDays} gün kaldı',
                                style: TextStyle(
                                  fontWeight: FontWeight.w700,
                                  fontSize: 11.5,
                                  color: m.reached ? primary : null,
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 4),
                          ClipRRect(
                            borderRadius: BorderRadius.circular(99),
                            child: LinearProgressIndicator(value: m.ratio, minHeight: 7),
                          ),
                        ],
                      ),
                    );
                  }),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _StatTile extends StatelessWidget {
  const _StatTile({
    required this.label,
    required this.value,
    required this.sub,
  });

  final String label;
  final String value;
  final String sub;

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: EdgeInsets.zero,
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              label,
              style: TextStyle(
                fontSize: 11.5,
                fontWeight: FontWeight.w700,
                color: Theme.of(context).colorScheme.onSurface.withValues(alpha: 0.65),
              ),
            ),
            const SizedBox(height: 4),
            Text(
              value,
              style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w900),
            ),
            Text(
              sub,
              style: TextStyle(
                fontSize: 11,
                fontWeight: FontWeight.w600,
                color: Theme.of(context).colorScheme.onSurface.withValues(alpha: 0.62),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

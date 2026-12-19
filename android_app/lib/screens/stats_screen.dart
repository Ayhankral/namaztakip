import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:provider/provider.dart';
import '../state/kaza_controller.dart';

class StatsScreen extends StatelessWidget {
  const StatsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final controller = context.watch<KazaController>();
    final summary = controller.summary;
    final dateFmt = DateFormat('d MMMM yyyy', 'tr_TR');
    final theme = Theme.of(context);
    final bool isDark = theme.brightness == Brightness.dark;

    int maxDaily = 1;
    for (final p in summary.last7Days) {
      if (p.count > maxDaily) maxDaily = p.count;
    }

    return Scaffold(
      appBar: AppBar(
        title: const Text(
          'İlerleme ve İstatistik',
          style: TextStyle(fontWeight: FontWeight.w800),
        ),
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Card(
            child: Padding(
              padding: const EdgeInsets.all(18),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    crossAxisAlignment: CrossAxisAlignment.baseline,
                    textBaseline: TextBaseline.alphabetic,
                    children: [
                      const Text(
                        'Genel Yolculuk Özeti',
                        style: TextStyle(fontWeight: FontWeight.w800, fontSize: 16),
                      ),
                      Text(
                        '%${summary.completionPercent.toStringAsFixed(1)}',
                        style: TextStyle(
                          fontWeight: FontWeight.w800,
                          fontSize: 22,
                          color: theme.colorScheme.primary,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  ClipRRect(
                    borderRadius: BorderRadius.circular(8),
                    child: LinearProgressIndicator(
                      value: summary.completionPercent / 100,
                      minHeight: 10,
                    ),
                  ),
                  const SizedBox(height: 14),
                  _StatRow(
                    label: 'Toplam Borç (Gün)',
                    value: '${summary.totalDebtDays} gün',
                  ),
                  _StatRow(
                    label: 'Hedef Bölümü (${summary.dailyTarget}/gün)',
                    value:
                        '${summary.fullTrackingDays} tam gün${summary.remainderDebtDays > 0 ? " + ${summary.remainderDebtDays} gün küsurat" : ""}',
                  ),
                  _StatRow(
                    label: 'Kalan Takip Günü',
                    value: '${summary.remainingTrackingDays} / ${summary.totalTrackingDays}',
                  ),
                  _StatRow(
                    label: 'Kalan Vakit Sayısı',
                    value: '${summary.remainingPrayerCount} / ${summary.totalPrayerDebt}',
                  ),
                  _StatRow(
                    label: 'Günlük Hız (7 gün ort.)',
                    value: '${summary.dailyVelocity.toStringAsFixed(1)} vakit/gün',
                  ),
                  _StatRow(
                    label: 'Haftalık Toplam',
                    value: '${summary.weeklyVelocity.toInt()} vakit/hafta',
                  ),
                  _StatRow(
                    label: 'Aktif Seri (Streak)',
                    value: '${summary.currentStreakDays} gün (En iyi: ${summary.bestStreakDays})',
                  ),
                  _StatRow(
                    label: 'Tahmini Bitiş Tarihi',
                    value: summary.estimatedFinishDate == null
                        ? '-'
                        : dateFmt.format(summary.estimatedFinishDate!),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 14),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(18),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Son 7 Gün Aktivitesi',
                    style: TextStyle(fontWeight: FontWeight.w800, fontSize: 15),
                  ),
                  const SizedBox(height: 16),
                  SizedBox(
                    height: 112,
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.end,
                      children: summary.last7Days.map((point) {
                        final ratio = point.count / maxDaily;
                        final barHeight = point.count == 0 ? 4.0 : (ratio * 68).clamp(8.0, 68.0);
                        return Expanded(
                          child: Column(
                            mainAxisAlignment: MainAxisAlignment.end,
                            children: [
                              Text(
                                point.count == 0 ? '' : '${point.count}',
                                style: const TextStyle(
                                  fontSize: 10.5,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                              const SizedBox(height: 4),
                              Container(
                                height: barHeight,
                                margin: const EdgeInsets.symmetric(horizontal: 5),
                                decoration: BoxDecoration(
                                  color: point.count > 0
                                      ? theme.colorScheme.primary
                                      : (isDark
                                          ? const Color(0xFF27272A)
                                          : const Color(0xFFE7E5E4)),
                                  borderRadius: BorderRadius.circular(5),
                                ),
                              ),
                              const SizedBox(height: 6),
                              Text(
                                point.shortLabel,
                                style: TextStyle(
                                  fontSize: 11,
                                  fontWeight: FontWeight.w600,
                                  color: isDark ? Colors.white60 : const Color(0xFF78716C),
                                ),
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
          Card(
            child: Padding(
              padding: const EdgeInsets.all(18),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Vakit Bazlı İlerleme',
                    style: TextStyle(fontWeight: FontWeight.w800, fontSize: 15),
                  ),
                  const SizedBox(height: 12),
                  ...summary.prayerBreakdown.map((item) {
                    return Padding(
                      padding: const EdgeInsets.only(bottom: 10),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Text(
                                item.prayer.label,
                                style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13),
                              ),
                              Text(
                                '${item.completed} / ${item.total}',
                                style: TextStyle(
                                  fontSize: 12,
                                  fontWeight: FontWeight.w600,
                                  color: isDark ? Colors.white70 : const Color(0xFF57534E),
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 5),
                          ClipRRect(
                            borderRadius: BorderRadius.circular(5),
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
          const SizedBox(height: 16),
          const Text(
            'Kilometre Taşları',
            style: TextStyle(fontWeight: FontWeight.w800, fontSize: 16),
          ),
          const SizedBox(height: 8),
          ...summary.milestones.map((m) {
            return Card(
              margin: const EdgeInsets.only(bottom: 10),
              child: Padding(
                padding: const EdgeInsets.all(14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          m.label,
                          style: const TextStyle(fontWeight: FontWeight.w700),
                        ),
                        Text(
                          m.reached ? 'Tamamlandı' : '${m.remainingDays} gün kaldı',
                          style: TextStyle(
                            fontWeight: FontWeight.w600,
                            color: m.reached ? theme.colorScheme.primary : null,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    ClipRRect(
                      borderRadius: BorderRadius.circular(6),
                      child: LinearProgressIndicator(value: m.ratio, minHeight: 8),
                    ),
                  ],
                ),
              ),
            );
          }),
        ],
      ),
    );
  }
}

class _StatRow extends StatelessWidget {
  const _StatRow({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Flexible(child: Text(label)),
          const SizedBox(width: 12),
          Text(
            value,
            style: const TextStyle(fontWeight: FontWeight.w700),
          ),
        ],
      ),
    );
  }
}

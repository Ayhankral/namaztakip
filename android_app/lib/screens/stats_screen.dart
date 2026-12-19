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

    return Scaffold(
      appBar: AppBar(
        title: const Text(
          'Hesaplama ve İstatistik',
          style: TextStyle(fontWeight: FontWeight.w800),
        ),
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Genel Borç Özeti',
                    style: TextStyle(fontWeight: FontWeight.w800, fontSize: 16),
                  ),
                  const SizedBox(height: 12),
                  LinearProgressIndicator(
                    value: summary.completionPercent / 100,
                    minHeight: 10,
                  ),
                  const SizedBox(height: 10),
                  Text(
                    '%${summary.completionPercent.toStringAsFixed(1)} tamamlandı',
                    style: const TextStyle(fontWeight: FontWeight.w700),
                  ),
                  const SizedBox(height: 12),
                  _StatRow(
                    label: 'Toplam Borç (Gün)',
                    value: '${summary.totalDebtDays} gün',
                  ),
                  _StatRow(
                    label: 'Hedef Bölümü (${summary.dailyTarget}/gün)',
                    value:
                        '${summary.fullTrackingDays} tam gün + ${summary.remainderDebtDays} kalan gün',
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
                    label: 'Haftalık Hız',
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
          const SizedBox(height: 16),
          const Text(
            'Ara Kilometre Taşları',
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
                          style: const TextStyle(fontWeight: FontWeight.w600),
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    LinearProgressIndicator(value: m.ratio, minHeight: 8),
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

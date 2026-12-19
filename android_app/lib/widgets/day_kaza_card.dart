import 'package:flutter/material.dart';
import '../models/kaza_models.dart';

class DayKazaCard extends StatelessWidget {
  const DayKazaCard({
    super.key,
    required this.dayNumber,
    required this.requiredSlots,
    required this.prayers,
    required this.marks,
    required this.onToggleBox,
    required this.onLongPressNote,
    this.noteText,
  });

  final int dayNumber;
  final int requiredSlots;
  final List<PrayerType> prayers;
  final Map<String, PrayerMark> marks;
  final void Function(PrayerType prayer, int slotIndex) onToggleBox;
  final VoidCallback onLongPressNote;
  final String? noteText;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final bool isDark = theme.brightness == Brightness.dark;
    final Color borderColor = isDark ? const Color(0xFFE4E4E7) : const Color(0xFF111111);
    final Color cardBg = theme.colorScheme.surface;

    final int totalSlots = prayers.length * requiredSlots;
    int filledSlots = 0;
    for (final p in prayers) {
      for (int s = 0; s < requiredSlots; s += 1) {
        if (marks.containsKey(PrayerMark.composeKey(dayNumber, p, s))) {
          filledSlots += 1;
        }
      }
    }
    final bool isDayComplete = filledSlots >= totalSlots;

    return InkWell(
      onLongPress: onLongPressNote,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
        decoration: BoxDecoration(
          color: cardBg,
          border: Border.all(
            color: isDayComplete ? theme.colorScheme.primary : borderColor,
            width: isDayComplete ? 2.0 : 1.4,
          ),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              padding: const EdgeInsets.only(bottom: 4),
              margin: const EdgeInsets.only(bottom: 6),
              decoration: BoxDecoration(
                border: Border(
                  bottom: BorderSide(color: borderColor, width: 1.2),
                ),
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    'Gün $dayNumber',
                    style: theme.textTheme.titleSmall?.copyWith(
                      fontWeight: FontWeight.w800,
                      letterSpacing: -0.2,
                    ),
                  ),
                  Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      if (noteText != null && noteText!.isNotEmpty)
                        Padding(
                          padding: const EdgeInsets.only(right: 6),
                          child: Icon(
                            Icons.sticky_note_2_outlined,
                            size: 14,
                            color: theme.colorScheme.primary,
                          ),
                        ),
                      Text(
                        '$filledSlots/$totalSlots',
                        style: theme.textTheme.labelSmall?.copyWith(
                          fontWeight: FontWeight.w700,
                          color: isDayComplete ? theme.colorScheme.primary : null,
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            ...prayers.map((prayer) {
              return Padding(
                padding: const EdgeInsets.symmetric(vertical: 3),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      '${prayer.label}:',
                      style: theme.textTheme.bodyMedium?.copyWith(
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    Row(
                      mainAxisSize: MainAxisSize.min,
                      children: List.generate(requiredSlots, (slotIdx) {
                        final key = PrayerMark.composeKey(dayNumber, prayer, slotIdx);
                        final mark = marks[key];
                        final isFilled = mark != null;
                        final boxColor = isFilled ? Color(mark.colorHex) : Colors.transparent;

                        return Semantics(
                          button: true,
                          toggled: isFilled,
                          label: 'Gün $dayNumber ${prayer.label} ${slotIdx + 1}. kutu',
                          child: GestureDetector(
                            onTap: () => onToggleBox(prayer, slotIdx),
                            child: Container(
                              width: 26,
                              height: 26,
                              margin: EdgeInsets.only(left: slotIdx == 0 ? 0 : 8),
                              decoration: BoxDecoration(
                                color: boxColor,
                                border: Border.all(
                                  color: borderColor,
                                  width: 1.8,
                                ),
                              ),
                            ),
                          ),
                        );
                      }),
                    ),
                  ],
                ),
              );
            }),
          ],
        ),
      ),
    );
  }
}

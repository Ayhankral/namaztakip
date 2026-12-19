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
    this.compact = false,
  });

  final int dayNumber;
  final int requiredSlots;
  final List<PrayerType> prayers;
  final Map<String, PrayerMark> marks;
  final void Function(PrayerType prayer, int slotIndex) onToggleBox;
  final VoidCallback onLongPressNote;
  final String? noteText;
  final bool compact;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final bool isDark = theme.brightness == Brightness.dark;
    final Color borderColor = isDark ? const Color(0xFF52525B) : const Color(0xFF292524);
    final Color dividerColor = isDark ? const Color(0xFF3F3F46) : const Color(0xFFD6D3D1);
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
    final double boxSize = compact ? 15 : 26;
    final double boxGap = compact ? 3 : 8;
    final double padH = compact ? 6 : 12;
    final double padV = compact ? 6 : 10;

    return InkWell(
      borderRadius: BorderRadius.circular(10),
      onLongPress: onLongPressNote,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 180),
        padding: EdgeInsets.symmetric(horizontal: padH, vertical: padV),
        decoration: BoxDecoration(
          color: isDayComplete
              ? theme.colorScheme.primary.withValues(alpha: isDark ? 0.14 : 0.06)
              : cardBg,
          borderRadius: BorderRadius.circular(10),
          border: Border.all(
            color: isDayComplete ? theme.colorScheme.primary : borderColor,
            width: isDayComplete ? 1.8 : 1.15,
          ),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              padding: EdgeInsets.only(bottom: compact ? 3 : 5),
              margin: EdgeInsets.only(bottom: compact ? 3 : 6),
              decoration: BoxDecoration(
                border: Border(
                  bottom: BorderSide(
                    color: isDayComplete
                        ? theme.colorScheme.primary.withValues(alpha: 0.45)
                        : dividerColor,
                    width: 1.0,
                  ),
                ),
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Flexible(
                    child: Text(
                      compact ? 'G.$dayNumber' : 'Gün $dayNumber',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        fontSize: compact ? 10.5 : 14,
                        fontWeight: FontWeight.w800,
                        letterSpacing: -0.2,
                        color: isDayComplete ? theme.colorScheme.primary : null,
                      ),
                    ),
                  ),
                  Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      if (!compact && noteText != null && noteText!.isNotEmpty)
                        Padding(
                          padding: const EdgeInsets.only(right: 5),
                          child: Icon(
                            Icons.sticky_note_2_outlined,
                            size: 14,
                            color: theme.colorScheme.primary,
                          ),
                        ),
                      if (isDayComplete)
                        Icon(
                          Icons.check_circle,
                          size: compact ? 11 : 15,
                          color: theme.colorScheme.primary,
                        )
                      else
                        Text(
                          '$filledSlots/$totalSlots',
                          style: TextStyle(
                            fontSize: compact ? 9 : 11.5,
                            fontWeight: FontWeight.w700,
                            color: isDark ? Colors.white60 : const Color(0xFF78716C),
                          ),
                        ),
                    ],
                  ),
                ],
              ),
            ),
            ...prayers.map((prayer) {
              return Padding(
                padding: EdgeInsets.symmetric(vertical: compact ? 1.8 : 3.2),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Flexible(
                      child: Text(
                        compact ? prayer.label.substring(0, 3) : '${prayer.label}:',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          fontSize: compact ? 9.5 : 13.5,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                    Row(
                      mainAxisSize: MainAxisSize.min,
                      children: List.generate(requiredSlots.clamp(1, 5), (slotIdx) {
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
                            child: AnimatedContainer(
                              duration: const Duration(milliseconds: 140),
                              width: boxSize,
                              height: boxSize,
                              margin: EdgeInsets.only(left: slotIdx == 0 ? 0 : boxGap),
                              decoration: BoxDecoration(
                                color: boxColor,
                                borderRadius: BorderRadius.circular(compact ? 2.5 : 4),
                                border: Border.all(
                                  color: isFilled ? Color(mark.colorHex) : borderColor,
                                  width: compact ? 1.3 : 1.7,
                                ),
                              ),
                              child: isFilled && !compact
                                  ? const Icon(
                                      Icons.check,
                                      size: 14,
                                      color: Colors.white,
                                    )
                                  : null,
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

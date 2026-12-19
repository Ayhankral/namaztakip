import 'package:flutter/material.dart';
import '../models/kaza_models.dart';

class AppTheme {
  const AppTheme._();

  static const Color roseAccent = Color(0xFF881337);
  static const Color roseCanvas = Color(0xFFFAF5F4);
  static const Color roseSurface = Color(0xFFFFFCFB);
  static const Color roseBorder = Color(0xFFE7D8D6);

  static const Color forestAccent = Color(0xFF14532D);
  static const Color paperCanvas = Color(0xFFF2EFE9);
  static const Color paperSurface = Color(0xFFFBF9F5);

  static const List<({String label, int hex})> penColors = [
    (label: 'Gül Kurusu', hex: 0xFF881337),
    (label: 'Zümrüt', hex: 0xFF14532D),
    (label: 'Lacivert', hex: 0xFF1E3A8A),
    (label: 'Mürdüm', hex: 0xFF581C87),
    (label: 'Kehribar', hex: 0xFF92400E),
    (label: 'Mürekkep', hex: 0xFF18181B),
  ];

  static ThemeData build(AppThemeChoice choice) {
    final bool isDark = choice == AppThemeChoice.dark;
    final bool isPaper = choice == AppThemeChoice.paper;
    final bool isRose = choice == AppThemeChoice.rose;

    final Color scaffoldBg = isDark
        ? const Color(0xFF111214)
        : isRose
            ? roseCanvas
            : isPaper
                ? paperCanvas
                : const Color(0xFFF6F6F5);

    final Color surface = isDark
        ? const Color(0xFF1A1C1F)
        : isRose
            ? roseSurface
            : isPaper
                ? paperSurface
                : Colors.white;

    final Color primary = isDark
        ? const Color(0xFFFDA4AF)
        : isRose
            ? roseAccent
            : forestAccent;

    final Color ink = isDark ? const Color(0xFFF4F4F5) : const Color(0xFF1C1917);
    final Color cardBorder = isDark
        ? const Color(0xFF3F3F46)
        : isRose
            ? roseBorder
            : const Color(0xFFD6D3D1);

    return ThemeData(
      useMaterial3: true,
      fontFamily: 'PlusJakartaSans',
      brightness: isDark ? Brightness.dark : Brightness.light,
      scaffoldBackgroundColor: scaffoldBg,
      colorScheme: ColorScheme(
        brightness: isDark ? Brightness.dark : Brightness.light,
        primary: primary,
        onPrimary: isDark ? const Color(0xFF3B0718) : Colors.white,
        secondary: isDark ? const Color(0xFFD4D4D8) : const Color(0xFF44403C),
        onSecondary: isDark ? const Color(0xFF18181B) : Colors.white,
        error: const Color(0xFFB91C1C),
        onError: Colors.white,
        surface: surface,
        onSurface: ink,
      ),
      cardTheme: CardTheme(
        color: surface,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(12),
          side: BorderSide(color: cardBorder, width: 1.0),
        ),
      ),
      appBarTheme: AppBarTheme(
        backgroundColor: scaffoldBg,
        foregroundColor: ink,
        elevation: 0,
        scrolledUnderElevation: 0,
      ),
      progressIndicatorTheme: ProgressIndicatorThemeData(
        color: primary,
        linearTrackColor: isDark ? const Color(0xFF27272A) : cardBorder.withValues(alpha: 0.65),
        linearMinHeight: 8,
      ),
      navigationBarTheme: NavigationBarThemeData(
        backgroundColor: surface,
        indicatorColor: primary.withValues(alpha: isDark ? 0.22 : 0.12),
        elevation: 0,
      ),
    );
  }
}

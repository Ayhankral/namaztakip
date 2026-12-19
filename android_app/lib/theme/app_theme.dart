import 'package:flutter/material.dart';
import '../models/kaza_models.dart';

class AppTheme {
  const AppTheme._();

  static const Color forestAccent = Color(0xFF14532D);
  static const Color paperCanvas = Color(0xFFF2EFE9);
  static const Color paperSurface = Color(0xFFFBF9F5);

  static ThemeData build(AppThemeChoice choice) {
    final bool isDark = choice == AppThemeChoice.dark;
    final bool isPaper = choice == AppThemeChoice.paper;

    final Color scaffoldBg = isDark
        ? const Color(0xFF111214)
        : isPaper
            ? paperCanvas
            : const Color(0xFFF5F5F4);

    final Color surface = isDark
        ? const Color(0xFF1A1C1F)
        : isPaper
            ? paperSurface
            : Colors.white;

    final Color ink = isDark ? const Color(0xFFF4F4F5) : const Color(0xFF111111);
    final Color border = isDark ? const Color(0xFF3F3F46) : const Color(0xFF111111);

    return ThemeData(
      useMaterial3: true,
      fontFamily: 'PlusJakartaSans',
      brightness: isDark ? Brightness.dark : Brightness.light,
      scaffoldBackgroundColor: scaffoldBg,
      colorScheme: ColorScheme(
        brightness: isDark ? Brightness.dark : Brightness.light,
        primary: isDark ? const Color(0xFF4ADE80) : forestAccent,
        onPrimary: isDark ? const Color(0xFF052E16) : Colors.white,
        secondary: isDark ? const Color(0xFFD4D4D8) : const Color(0xFF292524),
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
          borderRadius: BorderRadius.circular(4),
          side: BorderSide(color: border, width: 1.4),
        ),
      ),
      appBarTheme: AppBarTheme(
        backgroundColor: scaffoldBg,
        foregroundColor: ink,
        elevation: 0,
        scrolledUnderElevation: 0,
      ),
    );
  }
}

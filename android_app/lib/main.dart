import 'package:flutter/material.dart';
import 'package:intl/date_symbol_data_local.dart';
import 'package:provider/provider.dart';
import 'screens/decoy_screen.dart';
import 'screens/home_screen.dart';
import 'screens/lock_screen.dart';
import 'screens/settings_screen.dart';
import 'screens/stats_screen.dart';
import 'state/kaza_controller.dart';
import 'theme/app_theme.dart';
import 'widgets/gift_welcome_sheet.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await initializeDateFormatting('tr_TR', null);

  final controller = KazaController();
  await controller.initialize();

  runApp(
    ChangeNotifierProvider<KazaController>.value(
      value: controller,
      child: const KazaTakipApp(),
    ),
  );
}

class KazaTakipApp extends StatelessWidget {
  const KazaTakipApp({super.key});

  @override
  Widget build(BuildContext context) {
    return Consumer<KazaController>(
      builder: (context, controller, _) {
        final settings = controller.settings;
        return MaterialApp(
          title: settings.hideIdentityInPrivacy && controller.isLocked
              ? 'Günlük Notlar'
              : settings.customAppTitle,
          debugShowCheckedModeBanner: false,
          theme: AppTheme.build(
            settings.theme,
            customAccentHex: settings.customAccentHex,
          ),
          builder: (context, child) {
            final mq = MediaQuery.of(context);
            final scale = settings.largeTextMode ? 1.16 : 1.0;
            return MediaQuery(
              data: mq.copyWith(textScaler: TextScaler.linear(scale)),
              child: child ?? const SizedBox.shrink(),
            );
          },
          home: controller.isLoading
              ? const Scaffold(
                  body: Center(child: CircularProgressIndicator()),
                )
              : controller.isLocked
                  ? (controller.isDecoyActive
                      ? DecoyScreen(onRevealRealLock: controller.exitDecoyToLockScreen)
                      : LockScreen(controller: controller))
                  : _RootShell(controller: controller),
        );
      },
    );
  }
}

class _RootShell extends StatefulWidget {
  const _RootShell({required this.controller});

  final KazaController controller;

  @override
  State<_RootShell> createState() => _RootShellState();
}

class _RootShellState extends State<_RootShell> {
  int _selectedIndex = 0;
  bool _welcomeDialogOpen = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _maybeShowWelcome();
  }

  @override
  void didUpdateWidget(covariant _RootShell oldWidget) {
    super.didUpdateWidget(oldWidget);
    _maybeShowWelcome();
  }

  void _maybeShowWelcome() {
    if (widget.controller.shouldShowWelcomeCard && !_welcomeDialogOpen) {
      _welcomeDialogOpen = true;
      WidgetsBinding.instance.addPostFrameCallback((_) async {
        if (!mounted) return;
        await showDialog<void>(
          context: context,
          barrierDismissible: true,
          builder: (ctx) => GiftWelcomeSheet(
            settings: widget.controller.settings,
            onStart: () => Navigator.of(ctx).pop(),
          ),
        );
        widget.controller.dismissWelcomeCard();
        _welcomeDialogOpen = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final pages = [
      HomeScreen(controller: widget.controller),
      StatsScreen(controller: widget.controller),
      SettingsScreen(controller: widget.controller),
    ];

    return Scaffold(
      body: IndexedStack(index: _selectedIndex, children: pages),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _selectedIndex,
        onDestinationSelected: (idx) => setState(() => _selectedIndex = idx),
        destinations: const [
          NavigationDestination(
            icon: Icon(Icons.grid_view_outlined),
            selectedIcon: Icon(Icons.grid_view),
            label: 'Çizelge',
          ),
          NavigationDestination(
            icon: Icon(Icons.bar_chart_outlined),
            selectedIcon: Icon(Icons.bar_chart),
            label: 'İstatistik',
          ),
          NavigationDestination(
            icon: Icon(Icons.settings_outlined),
            selectedIcon: Icon(Icons.settings),
            label: 'Ayarlar',
          ),
        ],
      ),
    );
  }
}

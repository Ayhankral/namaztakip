import { useEffect, useMemo, useState } from 'react';
import { EyeOff, Printer, SlidersHorizontal, Smartphone, X } from 'lucide-react';
import type {
  ChartConfig,
  FillMap,
  HistoryChange,
  HistoryRecord,
  KazaTemplateSpec,
  PrayerKey,
} from './types/chart';
import {
  DEFAULT_CONFIG,
  PRAYER_NAMES_PLAIN,
  buildPages,
  computeLayoutMetrics,
  getActivePrayers,
  getBoxKey,
} from './utils/chartLayout';
import {
  computeDebtSummary,
  findNextIncompleteDay,
  getRequiredSlotsForDay,
  isBackupOverdue,
  parseBackup,
  serializeBackup,
} from './utils/debtCalculator';
import {
  buildBackupCsv,
  decryptBackupIfEncrypted,
  encryptBackupJson,
  mergeBackupDiff,
} from './utils/backupCrypto';
import { triggerDownload } from './utils/chartExporters';
import { ControlSidebar } from './components/ControlSidebar';
import { SampleStageView } from './components/SampleStageView';
import { ChartStageView } from './components/ChartStageView';
import { DecoyNotesView } from './components/DecoyNotesView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';

const CONFIG_STORAGE_KEY_V3 = 'kaza_cizelgesi_config_v3';
const CONFIG_STORAGE_KEY_V2 = 'kaza_cizelgesi_config_v2';
const FILLS_STORAGE_KEY = 'kaza_cizelgesi_fills_v1';
const TIMESTAMPS_STORAGE_KEY = 'kaza_cizelgesi_timestamps_v1';
const NOTES_STORAGE_KEY = 'kaza_cizelgesi_notes_v1';
const FREEZES_STORAGE_KEY = 'kaza_cizelgesi_freezes_v1';
const HISTORY_STORAGE_KEY = 'kaza_cizelgesi_history_v1';
const STAGE_STORAGE_KEY = 'kaza_cizelgesi_stage_v1';

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

/** Zero-data-loss migration from v2 config into v3 while preserving all fills/notes/history. */
function loadConfig(): ChartConfig {
  const savedV3 = loadJson<Partial<ChartConfig> | null>(CONFIG_STORAGE_KEY_V3, null);
  if (savedV3) {
    return { ...DEFAULT_CONFIG, ...savedV3 };
  }
  const savedV2 = loadJson<Partial<ChartConfig>>(CONFIG_STORAGE_KEY_V2, {});
  const migratedOwner =
    savedV2.ownerName && savedV2.ownerName.trim().length > 0 ? savedV2.ownerName : 'Nazdar';
  return {
    ...DEFAULT_CONFIG,
    ...savedV2,
    ownerName: migratedOwner,
  };
}

function loadInitialStage(): 'sample' | 'chart' {
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') return 'chart';
    const saved = window.localStorage.getItem(STAGE_STORAGE_KEY);
    return saved === 'chart' ? 'chart' : 'sample';
  } catch {
    return 'sample';
  }
}

export default function App() {
  const [config, setConfig] = useState<ChartConfig>(loadConfig);
  const [fills, setFills] = useState<FillMap>(() => loadJson<FillMap>(FILLS_STORAGE_KEY, {}));
  const [markTimestamps, setMarkTimestamps] = useState<Record<string, number>>(() =>
    loadJson<Record<string, number>>(TIMESTAMPS_STORAGE_KEY, {}),
  );
  const [notes, setNotes] = useState<Record<number, string>>(() =>
    loadJson<Record<number, string>>(NOTES_STORAGE_KEY, {}),
  );
  const [streakFreezes, setStreakFreezes] = useState<string[]>(() =>
    loadJson<string[]>(FREEZES_STORAGE_KEY, []),
  );
  const [history, setHistory] = useState<HistoryRecord[]>(() =>
    loadJson<HistoryRecord[]>(HISTORY_STORAGE_KEY, []),
  );
  const [stage, setStage] = useState<'sample' | 'chart'>(loadInitialStage);
  const [mobileSettingsOpen, setMobileSettingsOpen] = useState(false);
  const [celebrationMessage, setCelebrationMessage] = useState<string | null>(null);
  const [decoyActive, setDecoyActive] = useState(false);

  const isDarkTheme = config.themeMode === 'dark' || config.themeMode === 'midnight';

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', isDarkTheme);
    root.style.fontSize = config.largeText ? '17.5px' : '';
  }, [isDarkTheme, config.largeText]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CONFIG_STORAGE_KEY_V3, JSON.stringify(config));
    } catch {
      return;
    }
  }, [config]);

  useEffect(() => {
    try {
      window.localStorage.setItem(FILLS_STORAGE_KEY, JSON.stringify(fills));
    } catch {
      return;
    }
  }, [fills]);

  useEffect(() => {
    try {
      window.localStorage.setItem(TIMESTAMPS_STORAGE_KEY, JSON.stringify(markTimestamps));
    } catch {
      return;
    }
  }, [markTimestamps]);

  useEffect(() => {
    try {
      window.localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(notes));
    } catch {
      return;
    }
  }, [notes]);

  useEffect(() => {
    try {
      window.localStorage.setItem(FREEZES_STORAGE_KEY, JSON.stringify(streakFreezes));
    } catch {
      return;
    }
  }, [streakFreezes]);

  useEffect(() => {
    try {
      window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history.slice(0, 120)));
    } catch {
      return;
    }
  }, [history]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STAGE_STORAGE_KEY, stage);
    } catch {
      return;
    }
  }, [stage]);

  const metrics = useMemo(() => computeLayoutMetrics(config), [config]);
  const pages = useMemo(() => buildPages(config), [config]);
  const filledCount = useMemo(() => Object.keys(fills).length, [fills]);

  const summary = useMemo(
    () =>
      computeDebtSummary({
        totalDebtDays: config.totalDebtDays,
        dailyTarget: config.dailyTarget,
        includeVitir: config.includeVitir,
        fills,
        markTimestamps,
        streakFreezes,
        streakFreezeAllowance: config.streakFreezeAllowance,
        weeklyGoalMinPrayers: config.weeklyGoalMinPrayers,
      }),
    [
      config.totalDebtDays,
      config.dailyTarget,
      config.includeVitir,
      config.streakFreezeAllowance,
      config.weeklyGoalMinPrayers,
      fills,
      markTimestamps,
      streakFreezes,
    ],
  );

  const nextIncompleteDay = useMemo(
    () =>
      findNextIncompleteDay({
        totalDebtDays: config.totalDebtDays,
        dailyTarget: config.dailyTarget,
        includeVitir: config.includeVitir,
        fills,
      }),
    [config.totalDebtDays, config.dailyTarget, config.includeVitir, fills],
  );

  const backupOverdue = useMemo(
    () => isBackupOverdue(config.backupReminderDays, config.lastBackupEpochMs),
    [config.backupReminderDays, config.lastBackupEpochMs],
  );

  if (decoyActive) {
    return <DecoyNotesView onExitDecoy={() => setDecoyActive(false)} />;
  }

  const handleUpdateConfig = (patch: Partial<ChartConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  };

  const handleApplyTemplate = (tpl: KazaTemplateSpec) => {
    setConfig((prev) => {
      if (prev.debtLocked && tpl.id !== 'custom_locked') return prev;
      return {
        ...prev,
        totalDebtDays: tpl.totalDebtDays,
        dailyTarget: tpl.dailyTarget,
        totalDays: Math.min(200, tpl.printTotalDays),
        debtLocked: tpl.locksDebt,
      };
    });
  };

  const handleToggleStreakFreeze = (dateKey: string): boolean => {
    if (streakFreezes.includes(dateKey)) {
      setStreakFreezes((prev) => prev.filter((k) => k !== dateKey));
      return false;
    }
    if (summary.remainingFreezesCount <= 0) {
      return false;
    }
    setStreakFreezes((prev) => [...prev, dateKey].sort());
    return true;
  };

  const applyChanges = (summaryText: string, changes: HistoryChange[]) => {
    if (changes.length === 0) return;

    setFills((prev) => {
      const next = { ...prev };
      for (const c of changes) {
        if (c.nextColor) next[c.key] = c.nextColor;
        else delete next[c.key];
      }
      return next;
    });

    setMarkTimestamps((prev) => {
      const next = { ...prev };
      for (const c of changes) {
        if (c.nextTimestamp !== null) next[c.key] = c.nextTimestamp;
        else delete next[c.key];
      }
      return next;
    });

    setHistory((prev) => [
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        summary: summaryText,
        timestamp: Date.now(),
        changes,
      },
      ...prev.slice(0, 119),
    ]);
  };

  const handleToggleBox = (day: number, prayer: PrayerKey, boxIndex: number) => {
    const key = getBoxKey(day, prayer, boxIndex);
    const prevColor = fills[key] ?? null;
    const prevTs = markTimestamps[key] ?? null;
    const now = Date.now();

    if (prevColor) {
      applyChanges(`Gün ${day} · ${PRAYER_NAMES_PLAIN[prayer]} ${boxIndex + 1}. kutu temizlendi`, [
        { key, previousColor: prevColor, nextColor: null, previousTimestamp: prevTs, nextTimestamp: null },
      ]);
    } else {
      applyChanges(`Gün ${day} · ${PRAYER_NAMES_PLAIN[prayer]} ${boxIndex + 1}. kutu boyandı`, [
        {
          key,
          previousColor: null,
          nextColor: config.activePenColor,
          previousTimestamp: null,
          nextTimestamp: now,
        },
      ]);
    }
  };

  const handleCompleteNextDay = () => {
    const day = nextIncompleteDay;
    const prayers = getActivePrayers(config.includeVitir);
    const slots = getRequiredSlotsForDay(day, config.totalDebtDays, config.dailyTarget);
    const now = Date.now();
    const changes: HistoryChange[] = [];

    for (const prayer of prayers) {
      for (let s = 0; s < slots; s += 1) {
        const key = getBoxKey(day, prayer, s);
        if (!fills[key]) {
          changes.push({
            key,
            previousColor: null,
            nextColor: config.activePenColor,
            previousTimestamp: null,
            nextTimestamp: now,
          });
        }
      }
    }

    if (changes.length > 0) {
      const prevCompleted = summary.completedTrackingDays;
      const newCompleted = prevCompleted + 1;
      applyChanges(`Gün ${day} · ${changes.length} vakit toplu tamamlandı`, changes);
      const hitMilestone = summary.milestones.find((m) => !m.reached && newCompleted >= m.targetDays);
      if (hitMilestone) {
        setCelebrationMessage(`Tebrikler ${config.ownerName || 'Nazdar'}! ${hitMilestone.label} durağına ulaştın. Allah kabul etsin.`);
      } else {
        setCelebrationMessage(`Harika gidiyorsun! Gün ${day} tamamlandı. Her adım çok değerli.`);
      }
    }
  };

  const handleUndo = () => {
    const latest = history[0];
    if (!latest) return;

    setFills((prev) => {
      const next = { ...prev };
      for (const c of latest.changes) {
        if (c.previousColor) next[c.key] = c.previousColor;
        else delete next[c.key];
      }
      return next;
    });

    setMarkTimestamps((prev) => {
      const next = { ...prev };
      for (const c of latest.changes) {
        if (c.previousTimestamp !== null) next[c.key] = c.previousTimestamp;
        else delete next[c.key];
      }
      return next;
    });

    setHistory((prev) => prev.slice(1));
  };

  const handleSaveNote = (dayNumber: number, text: string) => {
    setNotes((prev) => {
      const next = { ...prev };
      if (text.trim().length === 0) delete next[dayNumber];
      else next[dayNumber] = text;
      return next;
    });
  };

  const handleExportBackup = (passphrase?: string) => {
    const plainJson = serializeBackup({
      schemaVersion: 3,
      exportedAt: new Date().toISOString(),
      config,
      fills,
      markTimestamps,
      notes,
      history,
      streakFreezes,
    });
    const output =
      passphrase && passphrase.trim().length >= 4
        ? encryptBackupJson(plainJson, passphrase)
        : plainJson;
    const suffix = passphrase && passphrase.trim().length >= 4 ? 'sifreli-' : '';
    triggerDownload(
      output,
      `kaza-namazi-${suffix}yedek-${new Date().toISOString().slice(0, 10)}.json`,
      'application/json;charset=utf-8',
    );
    handleUpdateConfig({ lastBackupEpochMs: Date.now() });
  };

  const handleExportCsv = () => {
    const csv = buildBackupCsv({ fills, markTimestamps, notes });
    triggerDownload(
      csv,
      `kaza-namazi-${new Date().toISOString().slice(0, 10)}.csv`,
      'text/csv;charset=utf-8',
    );
  };

  const handleImportBackup = (rawJson: string, mergeMode: boolean, passphrase?: string): string => {
    const plain = decryptBackupIfEncrypted(rawJson, passphrase);
    const doc = parseBackup(plain);
    if (mergeMode) {
      const merged = mergeBackupDiff(
        { fills, markTimestamps, notes, streakFreezes },
        doc,
      );
      setFills(merged.mergedFills);
      setMarkTimestamps(merged.mergedTimestamps);
      setNotes(merged.mergedNotes);
      setStreakFreezes(merged.mergedFreezes);
      return `Birleştirildi: +${merged.addedMarks} yeni, ${merged.updatedMarks} güncel, ${merged.mergedNoteCount} not, ${merged.addedFreezes} dondurma.`;
    }
    setConfig({ ...DEFAULT_CONFIG, ...doc.config });
    setFills(doc.fills);
    setMarkTimestamps(doc.markTimestamps);
    setNotes(doc.notes);
    setHistory(doc.history);
    setStreakFreezes(doc.streakFreezes ?? []);
    return 'Yedek tamamen geri yüklendi.';
  };

  const handleClearFills = () => {
    setFills({});
    setMarkTimestamps({});
    setHistory([]);
  };

  const handleResetConfig = () => {
    setConfig(DEFAULT_CONFIG);
  };

  const handleApproveSample = () => {
    setStage('chart');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePrint = () => {
    if (stage === 'sample') {
      setStage('chart');
      window.setTimeout(() => {
        window.print();
      }, 150);
    } else {
      window.print();
    }
  };

  const isRose = config.themeMode === 'rose' || config.themeMode === 'midnight';
  const accentHex =
    config.customAccentHex ??
    (config.themeMode === 'midnight'
      ? '#F0ABBF'
      : isRose
        ? '#881337'
        : '#14532D');

  const canvasClass =
    config.themeMode === 'midnight'
      ? 'bg-[#0E1117] text-zinc-100'
      : config.themeMode === 'dark'
        ? 'bg-zinc-950 text-zinc-100'
        : config.themeMode === 'emerald'
          ? 'bg-[#F3F7F4] text-stone-900'
          : config.themeMode === 'light'
            ? 'bg-stone-50 text-stone-900'
            : config.themeMode === 'rose'
              ? 'bg-[#FAF5F4] text-stone-900'
              : 'bg-[#f2efe9] text-stone-900';

  const headerBgClass =
    config.themeMode === 'midnight'
      ? 'bg-[#0E1117]/95 border-[#2B3445]'
      : config.themeMode === 'dark'
        ? 'bg-zinc-950/95 border-zinc-800'
        : config.themeMode === 'emerald'
          ? 'bg-[#F3F7F4]/95 border-[#CDE0D2]'
          : config.themeMode === 'light'
            ? 'bg-stone-50/95 border-stone-200'
            : config.themeMode === 'rose'
              ? 'bg-[#FAF5F4]/95 border-[#E7D8D6]'
              : 'bg-[#f2efe9]/95 border-stone-300/80';

  return (
    <div className={`min-h-screen flex flex-col transition-colors duration-150 ${canvasClass}`}>
      <header className={`no-print sticky top-0 z-30 backdrop-blur-sm border-b ${headerBgClass}`}>
        <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-2 sm:gap-4 lg:gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setStage('sample');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="font-serif text-base sm:text-xl font-bold tracking-tight whitespace-nowrap truncate min-w-0"
          >
            {config.customAppTitle || 'Nazdar · Kaza Takip'}
          </a>

          <nav aria-label="Çizelge aşamaları" className="hidden md:flex items-center gap-6 text-sm font-medium shrink-0">
            <button
              type="button"
              onClick={() => setStage('sample')}
              className={`whitespace-nowrap shrink-0 cursor-pointer pb-0.5 transition-colors ${
                stage === 'sample' ? 'font-semibold border-b-2' : 'opacity-70 hover:opacity-100'
              }`}
              style={stage === 'sample' ? { borderColor: accentHex } : undefined}
            >
              Örnek Taslak
            </button>
            <button
              type="button"
              onClick={() => setStage('chart')}
              className={`whitespace-nowrap shrink-0 cursor-pointer pb-0.5 transition-colors tabular-nums ${
                stage === 'chart' ? 'font-semibold border-b-2' : 'opacity-70 hover:opacity-100'
              }`}
              style={stage === 'chart' ? { borderColor: accentHex } : undefined}
            >
              {config.totalDays} Günlük Çizelge
            </button>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setDecoyActive(true)}
              title="Gizli ekran (Günlük Notlar görünümü)"
              aria-label="Gizli ekran modunu aç"
              className="inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-2 text-xs font-semibold text-stone-800 dark:text-zinc-100 bg-white dark:bg-zinc-900 border border-stone-300 dark:border-zinc-700 hover:bg-stone-100 dark:hover:bg-zinc-800 rounded-md cursor-pointer"
            >
              <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden lg:inline">Gizli Ekran</span>
            </button>
            <PWAInstallButton />
            <a
              href="/downloads/kaza-namazi-takip-android.zip"
              download="kaza-namazi-takip-android.zip"
              title="Android APK Flutter kaynak paketini indir (.zip)"
              className="inline-flex items-center gap-1.5 px-2 sm:px-3 py-2 text-xs font-semibold text-stone-800 dark:text-zinc-100 bg-white dark:bg-zinc-900 border border-stone-300 dark:border-zinc-700 hover:bg-stone-100 dark:hover:bg-zinc-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Android v3 (.zip)</span>
            </a>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2 text-xs font-semibold text-white rounded-md transition-opacity hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
              style={{ backgroundColor: config.themeMode === 'midnight' ? '#881337' : accentHex }}
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="sm:hidden">Yazdır</span>
              <span className="hidden sm:inline">Yazdır / PDF</span>
            </button>
          </div>
        </div>
      </header>

      <div className="no-print lg:hidden max-w-[1440px] w-full mx-auto px-4 pt-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 bg-stone-200/80 dark:bg-zinc-800 p-1 rounded-md">
          <button
            type="button"
            onClick={() => setStage('sample')}
            className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap ${
              stage === 'sample'
                ? 'bg-white dark:bg-zinc-700 text-stone-900 dark:text-white shadow-sm'
                : 'text-stone-600 dark:text-zinc-400'
            }`}
          >
            Örnek Taslak
          </button>
          <button
            type="button"
            onClick={() => setStage('chart')}
            className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap tabular-nums ${
              stage === 'chart'
                ? 'bg-white dark:bg-zinc-700 text-stone-900 dark:text-white shadow-sm'
                : 'text-stone-600 dark:text-zinc-400'
            }`}
          >
            {config.totalDays} Gün
          </button>
        </div>

        <button
          type="button"
          onClick={() => setMobileSettingsOpen(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-stone-800 dark:text-zinc-200 bg-white dark:bg-zinc-800 border border-stone-300 dark:border-zinc-600 rounded-md whitespace-nowrap"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Ayarlar</span>
        </button>
      </div>

      <main
        id="top"
        className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 flex flex-col lg:flex-row gap-8 items-start"
      >
        <div className="flex-1 min-w-0 w-full">
          {stage === 'sample' ? (
            <SampleStageView
              config={config}
              metrics={metrics}
              fills={fills}
              onToggleBox={handleToggleBox}
              onApprove={handleApproveSample}
            />
          ) : (
            <ChartStageView
              config={config}
              metrics={metrics}
              pages={pages}
              fills={fills}
              markTimestamps={markTimestamps}
              streakFreezes={streakFreezes}
              summary={summary}
              history={history}
              notes={notes}
              nextIncompleteDay={nextIncompleteDay}
              celebrationMessage={celebrationMessage}
              backupOverdue={backupOverdue}
              onDismissCelebration={() => setCelebrationMessage(null)}
              onUpdateConfig={handleUpdateConfig}
              onApplyTemplate={handleApplyTemplate}
              onToggleStreakFreeze={handleToggleStreakFreeze}
              onToggleBox={handleToggleBox}
              onCompleteNextDay={handleCompleteNextDay}
              onUndo={handleUndo}
              onSaveNote={handleSaveNote}
              onExportBackup={handleExportBackup}
              onExportCsv={handleExportCsv}
              onImportBackup={handleImportBackup}
              onBackToSample={() => setStage('sample')}
              onPrint={handlePrint}
            />
          )}
        </div>

        <div className="hidden lg:block sticky top-[76px]">
          <ControlSidebar
            config={config}
            metrics={metrics}
            filledCount={filledCount}
            onChange={handleUpdateConfig}
            onClearFills={handleClearFills}
            onResetConfig={handleResetConfig}
            stage={stage}
          />
        </div>
      </main>

      {mobileSettingsOpen && (
        <div
          className="no-print fixed inset-0 z-50 lg:hidden flex justify-end bg-stone-900/40 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label="Çizelge ayarları"
        >
          <div className="w-full max-w-[340px] bg-[#FBF9F5] dark:bg-zinc-900 h-full overflow-y-auto shadow-2xl p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between pb-2 border-b border-stone-200 dark:border-zinc-700">
              <span className="text-sm font-bold text-stone-900 dark:text-zinc-100">Çizelge Ayarları</span>
              <button
                type="button"
                onClick={() => setMobileSettingsOpen(false)}
                aria-label="Ayarları kapat"
                className="p-1.5 rounded-md text-stone-600 hover:text-stone-900 hover:bg-stone-200"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <ControlSidebar
              config={config}
              metrics={metrics}
              filledCount={filledCount}
              onChange={handleUpdateConfig}
              onClearFills={handleClearFills}
              onResetConfig={handleResetConfig}
              stage={stage}
            />
          </div>
        </div>
      )}

      <footer className="no-print border-t border-stone-300/70 dark:border-zinc-800 py-5 mt-8">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs opacity-70">
          <span>
            Dikey A4 (210 × 297 mm) ·{' '}
            <a
              href="/downloads/kaza-namazi-takip-android.zip"
              download="kaza-namazi-takip-android.zip"
              className="underline underline-offset-2 font-semibold"
            >
              Android APK kaynak paketi (.zip) — Nazdar Edisyonu v3
            </a>
          </span>
          <span className="tabular-nums">Sayfa ölçeğini yazdırma penceresinde %100 (Gerçek Boyut) seçiniz</span>
        </div>
      </footer>
      <OfflineIndicator />
    </div>
  );
}

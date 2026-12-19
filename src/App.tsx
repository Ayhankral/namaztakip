import { useEffect, useMemo, useState } from 'react';
import { Printer, SlidersHorizontal, Smartphone, X } from 'lucide-react';
import type { ChartConfig, FillMap, HistoryChange, HistoryRecord, PrayerKey } from './types/chart';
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
  parseBackup,
  serializeBackup,
} from './utils/debtCalculator';
import { triggerDownload } from './utils/chartExporters';
import { ControlSidebar } from './components/ControlSidebar';
import { SampleStageView } from './components/SampleStageView';
import { ChartStageView } from './components/ChartStageView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';

const CONFIG_STORAGE_KEY = 'kaza_cizelgesi_config_v2';
const FILLS_STORAGE_KEY = 'kaza_cizelgesi_fills_v1';
const TIMESTAMPS_STORAGE_KEY = 'kaza_cizelgesi_timestamps_v1';
const NOTES_STORAGE_KEY = 'kaza_cizelgesi_notes_v1';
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

function loadConfig(): ChartConfig {
  const saved = loadJson<Partial<ChartConfig>>(CONFIG_STORAGE_KEY, {});
  return { ...DEFAULT_CONFIG, ...saved };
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
  const [history, setHistory] = useState<HistoryRecord[]>(() =>
    loadJson<HistoryRecord[]>(HISTORY_STORAGE_KEY, []),
  );
  const [stage, setStage] = useState<'sample' | 'chart'>(loadInitialStage);
  const [mobileSettingsOpen, setMobileSettingsOpen] = useState(false);
  const [celebrationMessage, setCelebrationMessage] = useState<string | null>(null);

  // Sync Tailwind v4 class-based dark mode and accessibility text size
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', config.themeMode === 'dark');
    root.style.fontSize = config.largeText ? '17.5px' : '';
  }, [config.themeMode, config.largeText]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(config));
    } catch {
      // Ignore quota errors
    }
  }, [config]);

  useEffect(() => {
    try {
      window.localStorage.setItem(FILLS_STORAGE_KEY, JSON.stringify(fills));
    } catch {
      // Ignore quota errors
    }
  }, [fills]);

  useEffect(() => {
    try {
      window.localStorage.setItem(TIMESTAMPS_STORAGE_KEY, JSON.stringify(markTimestamps));
    } catch {
      // Ignore quota errors
    }
  }, [markTimestamps]);

  useEffect(() => {
    try {
      window.localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(notes));
    } catch {
      // Ignore quota errors
    }
  }, [notes]);

  useEffect(() => {
    try {
      window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history.slice(0, 120)));
    } catch {
      // Ignore quota errors
    }
  }, [history]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STAGE_STORAGE_KEY, stage);
    } catch {
      // Ignore quota errors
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
      }),
    [config.totalDebtDays, config.dailyTarget, config.includeVitir, fills, markTimestamps],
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

  const handleUpdateConfig = (patch: Partial<ChartConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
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
        setCelebrationMessage(`Tebrikler! ${hitMilestone.label} durağına ulaştın. Allah kabul etsin.`);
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

  const handleExportBackup = () => {
    const json = serializeBackup({
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      config,
      fills,
      markTimestamps,
      notes,
      history,
    });
    triggerDownload(
      json,
      `kaza-namazi-yedek-${new Date().toISOString().slice(0, 10)}.json`,
      'application/json;charset=utf-8',
    );
  };

  const handleImportBackup = (rawJson: string) => {
    const doc = parseBackup(rawJson);
    setConfig({ ...DEFAULT_CONFIG, ...doc.config });
    setFills(doc.fills);
    setMarkTimestamps(doc.markTimestamps);
    setNotes(doc.notes);
    setHistory(doc.history);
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

  const isRose = config.themeMode === 'rose';

  const canvasClass =
    config.themeMode === 'dark'
      ? 'bg-zinc-950 text-zinc-100'
      : config.themeMode === 'light'
        ? 'bg-stone-50 text-stone-900'
        : isRose
          ? 'bg-[#FAF5F4] text-stone-900'
          : 'bg-[#f2efe9] text-stone-900';

  const headerBgClass =
    config.themeMode === 'dark'
      ? 'bg-zinc-950/95 border-zinc-800'
      : config.themeMode === 'light'
        ? 'bg-stone-50/95 border-stone-200'
        : isRose
          ? 'bg-[#FAF5F4]/95 border-[#E7D8D6]'
          : 'bg-[#f2efe9]/95 border-stone-300/80';

  const navBorderClass = isRose
    ? 'border-[#881337] dark:border-rose-400'
    : 'border-[#14532D] dark:border-emerald-400';

  const primaryPrintBtnClass = isRose
    ? 'bg-[#881337] hover:bg-[#70102D] focus-visible:outline-[#881337]'
    : 'bg-[#14532D] hover:bg-[#114424] focus-visible:outline-[#14532D]';

  const footerLinkHover = isRose
    ? 'hover:text-[#881337] dark:hover:text-rose-300'
    : 'hover:text-[#14532D] dark:hover:text-emerald-400';

  return (
    <div className={`min-h-screen flex flex-col transition-colors duration-150 ${canvasClass}`}>
      {/* Clean 3-Zone Top Bar */}
      <header className={`no-print sticky top-0 z-30 backdrop-blur-sm border-b ${headerBgClass}`}>
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4 lg:gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setStage('sample');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="font-serif text-lg sm:text-xl font-bold tracking-tight text-stone-900 dark:text-zinc-100 whitespace-nowrap shrink-0"
          >
            Kaza Çizelgesi
          </a>

          <nav aria-label="Çizelge aşamaları" className="hidden md:flex items-center gap-6 text-sm font-medium">
            <button
              type="button"
              onClick={() => setStage('sample')}
              className={`whitespace-nowrap shrink-0 cursor-pointer pb-0.5 transition-colors ${
                stage === 'sample'
                  ? `text-stone-900 dark:text-white font-semibold border-b-2 ${navBorderClass}`
                  : 'text-stone-600 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-white'
              }`}
            >
              Örnek Taslak
            </button>
            <button
              type="button"
              onClick={() => setStage('chart')}
              className={`whitespace-nowrap shrink-0 cursor-pointer pb-0.5 transition-colors tabular-nums ${
                stage === 'chart'
                  ? `text-stone-900 dark:text-white font-semibold border-b-2 ${navBorderClass}`
                  : 'text-stone-600 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-white'
              }`}
            >
              {config.totalDays} Günlük Çizelge
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton />
            <a
              href="/downloads/kaza-namazi-takip-android.zip"
              download="kaza-namazi-takip-android.zip"
              title="Android APK Flutter kaynak paketini indir (.zip)"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-stone-800 dark:text-zinc-100 bg-white dark:bg-zinc-900 border border-stone-300 dark:border-zinc-700 hover:bg-stone-100 dark:hover:bg-zinc-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Android Paketi (.zip)</span>
            </a>
            <button
              type="button"
              onClick={handlePrint}
              className={`inline-flex items-center gap-2 px-3 sm:px-4 py-2 text-xs font-semibold text-white rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 ${primaryPrintBtnClass}`}
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Yazdır / PDF</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Stage Switch & Settings Trigger */}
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

      {/* Main Workspace */}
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
              summary={summary}
              history={history}
              notes={notes}
              nextIncompleteDay={nextIncompleteDay}
              celebrationMessage={celebrationMessage}
              onDismissCelebration={() => setCelebrationMessage(null)}
              onUpdateConfig={handleUpdateConfig}
              onToggleBox={handleToggleBox}
              onCompleteNextDay={handleCompleteNextDay}
              onUndo={handleUndo}
              onSaveNote={handleSaveNote}
              onExportBackup={handleExportBackup}
              onImportBackup={handleImportBackup}
              onBackToSample={() => setStage('sample')}
              onPrint={handlePrint}
            />
          )}
        </div>

        {/* Desktop Sidebar */}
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

      {/* Mobile Settings Sheet */}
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

      {/* Quiet Footer */}
      <footer className="no-print border-t border-stone-300/70 dark:border-zinc-800 py-5 mt-8">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-stone-500 dark:text-zinc-400">
          <span>
            Dikey A4 (210 × 297 mm) ·{' '}
            <a
              href="/downloads/kaza-namazi-takip-android.zip"
              download="kaza-namazi-takip-android.zip"
              className={`underline decoration-stone-400 dark:decoration-zinc-600 underline-offset-2 font-semibold text-stone-700 dark:text-zinc-200 ${footerLinkHover}`}
            >
              Android APK kaynak paketi (.zip) — Hediye Edisyonu v2
            </a>
          </span>
          <span className="tabular-nums">Sayfa ölçeğini yazdırma penceresinde %100 (Gerçek Boyut) seçiniz</span>
        </div>
      </footer>
      <OfflineIndicator />
    </div>
  );
}

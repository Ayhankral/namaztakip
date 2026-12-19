import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, Layers, Square } from 'lucide-react';
import type {
  ChartConfig,
  FillMap,
  HistoryRecord,
  KazaTemplateSpec,
  LayoutMetrics,
  PagePlan,
  PrayerKey,
} from '../types/chart';
import { buildPages, countProgressInRange } from '../utils/chartLayout';
import { getIncompleteDayNumbers, type DebtMetricsSummary } from '../utils/debtCalculator';
import { A4PageSheet } from './A4PageSheet';
import { DebtTrackerPanel } from './DebtTrackerPanel';
import { ExportBar } from './ExportBar';

interface ChartStageViewProps {
  config: ChartConfig;
  metrics: LayoutMetrics;
  pages: PagePlan[];
  fills: FillMap;
  markTimestamps: Record<string, number>;
  streakFreezes: string[];
  summary: DebtMetricsSummary;
  history: HistoryRecord[];
  notes: Record<number, string>;
  nextIncompleteDay: number;
  celebrationMessage: string | null;
  backupOverdue: boolean;
  onDismissCelebration: () => void;
  onUpdateConfig: (patch: Partial<ChartConfig>) => void;
  onApplyTemplate: (tpl: KazaTemplateSpec) => void;
  onToggleStreakFreeze: (dateKey: string) => boolean;
  onToggleBox: (day: number, prayer: PrayerKey, boxIndex: number) => void;
  onCompleteNextDay: () => void;
  onUndo: () => void;
  onSaveNote: (dayNumber: number, text: string) => void;
  onExportBackup: (passphrase?: string) => void;
  onExportCsv: () => void;
  onImportBackup: (rawJson: string, mergeMode: boolean, passphrase?: string) => string;
  onBackToSample: () => void;
  onPrint: () => void;
}

const ALL_MODE_BATCH_SIZE = 12;

function useIsMobileViewport(): boolean {
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false,
  );

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)');
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  return isMobile;
}

export function ChartStageView({
  config,
  metrics,
  pages: basePages,
  fills,
  markTimestamps,
  streakFreezes,
  summary,
  history,
  notes,
  nextIncompleteDay,
  celebrationMessage,
  backupOverdue,
  onDismissCelebration,
  onUpdateConfig,
  onApplyTemplate,
  onToggleStreakFreeze,
  onToggleBox,
  onCompleteNextDay,
  onUndo,
  onSaveNote,
  onExportBackup,
  onExportCsv,
  onImportBackup,
  onBackToSample,
  onPrint,
}: ChartStageViewProps) {
  const [viewMode, setViewMode] = useState<'single' | 'all'>('single');
  const [activePageIndex, setActivePageIndex] = useState(0);
  const [allBatchIndex, setAllBatchIndex] = useState(0);
  const [zoom, setZoom] = useState(0.84);
  const isMobile = useIsMobileViewport();

  const pages = useMemo(() => {
    if (!config.onlyIncompletePrint) return basePages;
    const incompleteDays = getIncompleteDayNumbers({
      startDay: config.startDay,
      totalDays: config.totalDays,
      totalDebtDays: config.totalDebtDays,
      dailyTarget: config.dailyTarget,
      includeVitir: config.includeVitir,
      fills,
    });
    if (incompleteDays.length === 0) return basePages;
    return buildPages(config, incompleteDays);
  }, [config, basePages, fills]);

  const isDarkTheme = config.themeMode === 'dark' || config.themeMode === 'midnight';
  const isRose = config.themeMode === 'rose' || config.themeMode === 'midnight';
  const accentHex =
    config.customAccentHex ??
    (config.themeMode === 'midnight'
      ? '#F0ABBF'
      : isRose
        ? '#881337'
        : '#14532D');

  const accentText =
    config.themeMode === 'emerald'
      ? 'text-[#14532D] dark:text-emerald-300'
      : config.themeMode === 'midnight'
        ? 'text-[#F0ABBF]'
        : isRose
          ? 'text-[#881337] dark:text-rose-300'
          : 'text-[#14532D] dark:text-emerald-400';

  const toolbarSurface =
    config.themeMode === 'midnight'
      ? 'bg-[#161B24] border-[#2B3445] text-zinc-100'
      : config.themeMode === 'emerald'
        ? 'bg-[#FCFEFC] border-[#CDE0D2]'
        : config.themeMode === 'rose'
          ? 'bg-[#FFFCFB] border-[#E7D8D6]'
          : isDarkTheme
            ? 'bg-zinc-900 border-zinc-700'
            : 'bg-[#FBF9F5] border-stone-200/90';

  const safeIndex = Math.min(activePageIndex, Math.max(0, pages.length - 1));
  const currentPage = pages[safeIndex];
  const progress = useMemo(() => countProgressInRange(config, fills), [config, fills]);

  const totalBatches = Math.max(1, Math.ceil(pages.length / ALL_MODE_BATCH_SIZE));
  const safeBatchIndex = Math.min(allBatchIndex, totalBatches - 1);
  const batchStart = safeBatchIndex * ALL_MODE_BATCH_SIZE;
  const batchEnd = Math.min(pages.length, batchStart + ALL_MODE_BATCH_SIZE);

  const endDay = config.startDay + config.totalDays - 1;

  const handleJumpToDay = (targetDay: number) => {
    const pageIdx = pages.findIndex((p) => targetDay >= p.startDay && targetDay <= p.endDay);
    if (pageIdx >= 0) {
      setViewMode('single');
      setActivePageIndex(pageIdx);
      return;
    }
    const clampedTotal = Math.min(5000, Math.max(200, config.totalDays));
    onUpdateConfig({ startDay: targetDay, totalDays: clampedTotal, onlyIncompletePrint: false });
    setActivePageIndex(0);
    setAllBatchIndex(0);
  };

  return (
    <div className="flex flex-col gap-6 w-full min-w-0">
      {/* Stage Heading & Exports */}
      <div className="no-print flex flex-col gap-4 border-b border-stone-300/80 dark:border-zinc-700 pb-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-xs font-medium opacity-75">
            <button
              type="button"
              onClick={onBackToSample}
              className="inline-flex items-center gap-1 font-semibold hover:opacity-100 transition-opacity cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Örnek Taslağa Dön</span>
            </button>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">Gün {config.startDay}–{endDay}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {pages.length} Dikey A4 Sayfa
              {config.onlyIncompletePrint ? ' (Sadece Eksikler)' : ''}
            </span>
          </div>

          {progress.filledBoxes > 0 && (
            <div className={`text-xs font-semibold tabular-nums ${accentText}`}>
              Sayfa Aralığı İlerleme: {progress.filledBoxes}/{progress.totalBoxes} kutu ({progress.percent}%)
            </div>
          )}
        </div>

        <div className="flex flex-col gap-4">
          <div>
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight leading-tight m-0">
              {config.totalDays} Günlük Çizelge
            </h1>
            <p className="text-sm opacity-75 mt-1.5 m-0 tabular-nums">
              Her sayfada 3 eşit sütun · Taşma yok (en az {Math.min(metrics.spareHeightPage1Mm, metrics.spareHeightContMm).toFixed(1).replace('.', ',')} mm alt güvenlik payı) · {metrics.spec.boxSizeMm.toFixed(1).replace('.', ',')} mm kare kutucuklar.
            </p>
          </div>

          <ExportBar config={config} fills={fills} onPrint={onPrint} />
        </div>
      </div>

      {/* Main Nazdar v3 Panel */}
      <DebtTrackerPanel
        config={config}
        fills={fills}
        markTimestamps={markTimestamps}
        streakFreezes={streakFreezes}
        summary={summary}
        history={history}
        notes={notes}
        nextIncompleteDay={nextIncompleteDay}
        celebrationMessage={celebrationMessage}
        backupOverdue={backupOverdue}
        onDismissCelebration={onDismissCelebration}
        onUpdateConfig={onUpdateConfig}
        onApplyTemplate={onApplyTemplate}
        onToggleStreakFreeze={onToggleStreakFreeze}
        onCompleteNextDay={onCompleteNextDay}
        onUndo={onUndo}
        onSaveNote={onSaveNote}
        onJumpToDay={handleJumpToDay}
        onExportBackup={onExportBackup}
        onExportCsv={onExportCsv}
        onImportBackup={onImportBackup}
      />

      {/* Viewer Toolbar */}
      <div className={`no-print flex flex-wrap items-center justify-between gap-3 border rounded-xl px-4 py-2.5 ${toolbarSurface}`}>
        <div className="flex items-center gap-1 bg-stone-200/70 dark:bg-zinc-800 p-1 rounded-md">
          <button
            type="button"
            onClick={() => setViewMode('single')}
            aria-pressed={viewMode === 'single'}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
              viewMode === 'single'
                ? 'bg-white dark:bg-zinc-700 text-stone-900 dark:text-white shadow-sm'
                : 'text-stone-600 dark:text-zinc-400'
            }`}
          >
            <Square className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Tek Sayfa</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('all')}
            aria-pressed={viewMode === 'all'}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
              viewMode === 'all'
                ? 'bg-white dark:bg-zinc-700 text-stone-900 dark:text-white shadow-sm'
                : 'text-stone-600 dark:text-zinc-400'
            }`}
          >
            <Layers className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Tüm Sayfalar ({pages.length})</span>
          </button>
        </div>

        <label className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
          <input
            type="checkbox"
            checked={config.onlyIncompletePrint}
            onChange={(e) => {
              onUpdateConfig({ onlyIncompletePrint: e.target.checked });
              setActivePageIndex(0);
              setAllBatchIndex(0);
            }}
          />
          <span>Sadece Eksik Günler</span>
        </label>

        {viewMode === 'single' && currentPage && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActivePageIndex((i) => Math.max(0, i - 1))}
              disabled={safeIndex === 0}
              aria-label="Önceki sayfa"
              className="p-1.5 rounded border border-stone-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 text-stone-700 dark:text-zinc-200 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>

            <select
              aria-label="Sayfa seç"
              value={safeIndex}
              onChange={(e) => setActivePageIndex(Number(e.target.value))}
              className="px-2.5 py-1.5 text-xs font-semibold text-stone-900 dark:text-zinc-100 bg-white dark:bg-zinc-800 border border-stone-300 dark:border-zinc-600 rounded tabular-nums cursor-pointer"
            >
              {pages.map((p, idx) => (
                <option key={p.pageNumber} value={idx}>
                  Sayfa {p.pageNumber}/{p.totalPages} (Gün {p.startDay}–{p.endDay})
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setActivePageIndex((i) => Math.min(pages.length - 1, i + 1))}
              disabled={safeIndex >= pages.length - 1}
              aria-label="Sonraki sayfa"
              className="p-1.5 rounded border border-stone-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 text-stone-700 dark:text-zinc-200 disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {viewMode === 'all' && totalBatches > 1 && (
          <div className="flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => setAllBatchIndex((b) => Math.max(0, b - 1))}
              disabled={safeBatchIndex === 0}
              aria-label="Önceki sayfa grubu"
              className="p-1.5 rounded border border-stone-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>
            <span className="font-semibold tabular-nums whitespace-nowrap">
              Sayfa {batchStart + 1}–{batchEnd} / {pages.length}
            </span>
            <button
              type="button"
              onClick={() => setAllBatchIndex((b) => Math.min(totalBatches - 1, b + 1))}
              disabled={safeBatchIndex >= totalBatches - 1}
              aria-label="Sonraki sayfa grubu"
              className="p-1.5 rounded border border-stone-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}

        <label className="hidden sm:flex items-center gap-2 text-xs font-medium opacity-75">
          <span>Yakınlaştır</span>
          <input
            type="range"
            min={0.5}
            max={1.1}
            step={0.02}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            aria-label="Önizleme yakınlaştırma oranı"
            className="w-24 cursor-pointer"
            style={{ accentColor: accentHex }}
          />
          <span className="tabular-nums w-9 text-right font-semibold">
            %{Math.round(zoom * 100)}
          </span>
        </label>
      </div>

      {/* Printable stack */}
      <div className="print-root overflow-x-auto pb-8">
        <div className="print-sheets-stack flex flex-col items-center gap-8">
          {pages.map((page, idx) => {
            const visibleOnScreen =
              viewMode === 'single'
                ? idx === safeIndex
                : idx >= batchStart && idx < batchEnd;
            const effectiveScale = isMobile
              ? 0.44
              : viewMode === 'all'
                ? Math.min(zoom, 0.78)
                : zoom;

            return (
              <div
                key={page.pageNumber}
                className={visibleOnScreen ? 'block' : 'hidden print:block'}
              >
                {viewMode === 'all' && visibleOnScreen && (
                  <div className="no-print mb-2 flex items-center justify-between text-xs opacity-70 px-1 tabular-nums">
                    <span className="font-bold">Sayfa {page.pageNumber} / {page.totalPages}</span>
                    <span>Gün {page.startDay} – Gün {page.endDay}</span>
                  </div>
                )}

                <A4PageSheet
                  page={page}
                  config={config}
                  metrics={metrics}
                  fills={fills}
                  onToggleBox={onToggleBox}
                  screenScale={effectiveScale}
                />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

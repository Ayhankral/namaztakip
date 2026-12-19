import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, Layers, Square } from 'lucide-react';
import type { ChartConfig, FillMap, HistoryRecord, LayoutMetrics, PagePlan, PrayerKey } from '../types/chart';
import { countProgressInRange } from '../utils/chartLayout';
import type { DebtMetricsSummary } from '../utils/debtCalculator';
import { A4PageSheet } from './A4PageSheet';
import { DebtTrackerPanel } from './DebtTrackerPanel';
import { ExportBar } from './ExportBar';

interface ChartStageViewProps {
  config: ChartConfig;
  metrics: LayoutMetrics;
  pages: PagePlan[];
  fills: FillMap;
  summary: DebtMetricsSummary;
  history: HistoryRecord[];
  notes: Record<number, string>;
  nextIncompleteDay: number;
  onUpdateConfig: (patch: Partial<ChartConfig>) => void;
  onToggleBox: (day: number, prayer: PrayerKey, boxIndex: number) => void;
  onCompleteNextDay: () => void;
  onUndo: () => void;
  onSaveNote: (dayNumber: number, text: string) => void;
  onExportBackup: () => void;
  onImportBackup: (rawJson: string) => void;
  onBackToSample: () => void;
  onPrint: () => void;
}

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
  pages,
  fills,
  summary,
  history,
  notes,
  nextIncompleteDay,
  onUpdateConfig,
  onToggleBox,
  onCompleteNextDay,
  onUndo,
  onSaveNote,
  onExportBackup,
  onImportBackup,
  onBackToSample,
  onPrint,
}: ChartStageViewProps) {
  const [viewMode, setViewMode] = useState<'single' | 'all'>('single');
  const [activePageIndex, setActivePageIndex] = useState(0);
  const [zoom, setZoom] = useState(0.84);
  const isMobile = useIsMobileViewport();

  const safeIndex = Math.min(activePageIndex, Math.max(0, pages.length - 1));
  const currentPage = pages[safeIndex];
  const progress = useMemo(() => countProgressInRange(config, fills), [config, fills]);

  const endDay = config.startDay + config.totalDays - 1;

  const handleJumpToDay = (targetDay: number) => {
    const pageIdx = pages.findIndex((p) => targetDay >= p.startDay && targetDay <= p.endDay);
    if (pageIdx >= 0) {
      setViewMode('single');
      setActivePageIndex(pageIdx);
      return;
    }
    const clampedTotal = Math.max(config.totalDays, targetDay - config.startDay + 1);
    onUpdateConfig({ startDay: targetDay, totalDays: Math.min(1000, Math.max(200, Math.min(clampedTotal, 200))) });
    setActivePageIndex(0);
  };

  return (
    <div className="flex flex-col gap-6 w-full min-w-0">
      {/* Stage Heading & Exports */}
      <div className="no-print flex flex-col gap-4 border-b border-stone-300/80 dark:border-zinc-700 pb-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-xs font-medium text-stone-500 dark:text-zinc-400">
            <button
              type="button"
              onClick={onBackToSample}
              className="inline-flex items-center gap-1 font-semibold text-stone-700 dark:text-zinc-200 hover:text-stone-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Örnek Taslağa Dön</span>
            </button>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">Gün {config.startDay}–{endDay}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{pages.length} Dikey A4 Sayfa</span>
          </div>

          {progress.filledBoxes > 0 && (
            <div className="text-xs font-semibold text-[#14532D] dark:text-emerald-400 tabular-nums">
              Sayfa Aralığı İlerleme: {progress.filledBoxes}/{progress.totalBoxes} kutu ({progress.percent}%)
            </div>
          )}
        </div>

        <div className="flex flex-col gap-4">
          <div>
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-stone-900 dark:text-zinc-100 tracking-tight leading-tight m-0">
              {config.totalDays} Günlük Çizelge
            </h1>
            <p className="text-sm text-stone-600 dark:text-zinc-400 mt-1.5 m-0 tabular-nums">
              Her sayfada 3 eşit sütun · Taşma yok (en az {Math.min(metrics.spareHeightPage1Mm, metrics.spareHeightContMm).toFixed(1).replace('.', ',')} mm alt güvenlik payı) · {metrics.spec.boxSizeMm.toFixed(1).replace('.', ',')} mm kare kutucuklar.
            </p>
          </div>

          <ExportBar config={config} fills={fills} onPrint={onPrint} />
        </div>
      </div>

      {/* Debt Calculator, Milestones, Undo, Notes & Backup */}
      <DebtTrackerPanel
        config={config}
        summary={summary}
        history={history}
        notes={notes}
        nextIncompleteDay={nextIncompleteDay}
        onUpdateConfig={onUpdateConfig}
        onCompleteNextDay={onCompleteNextDay}
        onUndo={onUndo}
        onSaveNote={onSaveNote}
        onJumpToDay={handleJumpToDay}
        onExportBackup={onExportBackup}
        onImportBackup={onImportBackup}
      />

      {/* Viewer Toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 bg-[#FBF9F5] dark:bg-zinc-900 border border-stone-200/90 dark:border-zinc-700 rounded-lg px-4 py-2.5">
        {/* View Mode Switch */}
        <div className="flex items-center gap-1 bg-stone-200/70 dark:bg-zinc-800 p-1 rounded-md">
          <button
            type="button"
            onClick={() => setViewMode('single')}
            aria-pressed={viewMode === 'single'}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
              viewMode === 'single'
                ? 'bg-white dark:bg-zinc-700 text-stone-900 dark:text-white shadow-sm'
                : 'text-stone-600 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-white'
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
                : 'text-stone-600 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-white'
            }`}
          >
            <Layers className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Tüm Sayfalar ({pages.length})</span>
          </button>
        </div>

        {/* Page Jump */}
        {viewMode === 'single' && currentPage && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActivePageIndex((i) => Math.max(0, i - 1))}
              disabled={safeIndex === 0}
              aria-label="Önceki sayfa"
              className="p-1.5 rounded border border-stone-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 text-stone-700 dark:text-zinc-200 hover:bg-stone-50 dark:hover:bg-zinc-700 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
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
              className="p-1.5 rounded border border-stone-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 text-stone-700 dark:text-zinc-200 hover:bg-stone-50 dark:hover:bg-zinc-700 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Zoom control (desktop) */}
        <label className="hidden sm:flex items-center gap-2 text-xs font-medium text-stone-600 dark:text-zinc-400">
          <span>Yakınlaştır</span>
          <input
            type="range"
            min={0.5}
            max={1.1}
            step={0.02}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            aria-label="Önizleme yakınlaştırma oranı"
            className="w-24 accent-[#14532D] cursor-pointer"
          />
          <span className="tabular-nums w-9 text-right font-semibold text-stone-800 dark:text-zinc-200">
            %{Math.round(zoom * 100)}
          </span>
        </label>
      </div>

      {/*
        Printable stack:
        - Single A4PageSheet DOM node per page (no duplicate mobile/desktop DOM!).
        - In 'single' mode, inactive pages remain hidden on screen (`hidden print:block`)
          so Print / Save as PDF always outputs every page 1..N cleanly.
      */}
      <div className="print-root overflow-x-auto pb-8">
        <div className="print-sheets-stack flex flex-col items-center gap-8">
          {pages.map((page, idx) => {
            const visibleOnScreen = viewMode === 'all' || idx === safeIndex;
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
                {viewMode === 'all' && (
                  <div className="no-print mb-2 flex items-center justify-between text-xs text-stone-500 px-1 tabular-nums">
                    <span className="font-bold text-stone-800">Sayfa {page.pageNumber} / {page.totalPages}</span>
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

import type { ChartConfig, FillMap, LayoutMetrics, PagePlan, PrayerKey } from '../types/chart';
import {
  COLUMN_GAP_MM,
  CONT_PAGE_HEADER_MM,
  FIRST_PAGE_HEADER_MM,
  FOOTER_HEIGHT_MM,
  PAGE_MARGIN_MM,
} from '../utils/chartLayout';
import { DayCard } from './DayCard';

interface A4PageSheetProps {
  page: PagePlan;
  config: ChartConfig;
  metrics: LayoutMetrics;
  fills: FillMap;
  onToggleBox?: (day: number, prayer: PrayerKey, boxIndex: number) => void;
  /** When true, highlights empty slots on the 1-day sample preview with faint dashed 3-column guides */
  sampleMode?: boolean;
  /** Screen-only display scaling (never affects print layout) */
  screenScale?: number;
}

export function A4PageSheet({
  page,
  config,
  metrics,
  fills,
  onToggleBox,
  sampleMode = false,
  screenScale = 1,
}: A4PageSheetProps) {
  const titleText = config.title.trim() || 'Kaza Namazı Takip Çizelgesi';
  const headerHeight = page.isFirstPage ? FIRST_PAGE_HEADER_MM : CONT_PAGE_HEADER_MM;
  const rangeLabel = sampleMode
    ? '1 Günlük Örnek Yerleşim'
    : `Gün ${page.startDay} – Gün ${page.endDay}`;
  const ownerDisplay = config.ownerName.trim() || '___________________________';

  const scaledWidthPx = screenScale !== 1 ? `calc(210mm * ${screenScale})` : '210mm';
  const scaledHeightPx = screenScale !== 1 ? `calc(297mm * ${screenScale})` : '297mm';

  return (
    <div
      className="a4-sheet-wrapper mx-auto shrink-0"
      style={{
        width: scaledWidthPx,
        height: scaledHeightPx,
      }}
      data-page-number={page.pageNumber}
    >
      <section
        className="a4-sheet"
        aria-label={
          sampleMode
            ? 'Dikey A4 1 günlük örnek sayfa önizlemesi'
            : `Sayfa ${page.pageNumber} / ${page.totalPages} — Gün ${page.startDay} ile ${page.endDay}`
        }
        style={{
          padding: `${PAGE_MARGIN_MM}mm`,
          transform: screenScale !== 1 ? `scale(${screenScale})` : undefined,
          transformOrigin: 'top left',
        }}
      >
        {/* Header */}
        <header
          className="flex flex-col justify-between shrink-0 box-border"
          style={{
            height: `${headerHeight}mm`,
            borderBottom: '0.45mm solid #111111',
            paddingBottom: page.isFirstPage ? '2mm' : '1.4mm',
          }}
        >
          <div className="flex items-baseline justify-between gap-4">
            {page.isFirstPage ? (
              <h2
                className="font-extrabold text-[#111111] tracking-tight m-0 leading-none whitespace-nowrap"
                style={{ fontSize: '14pt' }}
              >
                {titleText}
              </h2>
            ) : (
              <h3
                className="font-extrabold text-[#111111] tracking-tight m-0 leading-none whitespace-nowrap"
                style={{ fontSize: '10pt' }}
              >
                {titleText}
              </h3>
            )}
            <span
              className="font-bold text-[#111111] tabular-nums whitespace-nowrap leading-none"
              style={{ fontSize: '8pt' }}
            >
              {sampleMode
                ? 'Dikey A4 · 3 Eşit Sütun'
                : `${rangeLabel} · Sayfa ${page.pageNumber}/${page.totalPages}`}
            </span>
          </div>

          {page.isFirstPage && (
            <div
              className="flex items-center justify-between text-[#27272a] leading-none"
              style={{ fontSize: '8pt' }}
            >
              {config.showOwnerLine ? (
                <div className="flex items-center gap-6">
                  <span>
                    <strong className="text-[#111111]">Ad Soyad:</strong> {ownerDisplay}
                  </span>
                  <span>
                    <strong className="text-[#111111]">Başlangıç Tarihi:</strong> ____ / ____ / ______
                  </span>
                </div>
              ) : (
                <span>
                  <strong className="text-[#111111]">Toplam:</strong> {config.totalDays} Gün
                  {' · '}
                  <strong className="text-[#111111]">Aralık:</strong> Gün {config.startDay}–
                  {config.startDay + config.totalDays - 1}
                </span>
              )}
              <span className="font-semibold text-[#52525b]">3 Sütun · Dikey A4</span>
            </div>
          )}
        </header>

        {/* 3 Equal Columns Grid */}
        <div
          className="grid flex-1 overflow-hidden"
          style={{
            gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
            columnGap: `${COLUMN_GAP_MM}mm`,
            paddingTop: '2.2mm',
            alignItems: 'start',
          }}
        >
          {page.columns.map((columnDays, colIndex) => (
            <div
              key={colIndex}
              className="flex flex-col min-w-0"
              style={{ rowGap: `${metrics.spec.cardGapMm}mm` }}
            >
              {columnDays.map((day, rowIndex) => {
                if (day !== null) {
                  return (
                    <DayCard
                      key={day}
                      day={day}
                      config={config}
                      metrics={metrics}
                      fills={fills}
                      onToggleBox={onToggleBox}
                    />
                  );
                }

                if (sampleMode && config.showColumnGuidesOnSample) {
                  const slotNumber =
                    config.flowOrder === 'column'
                      ? colIndex * page.daysPerColumn + rowIndex + 1
                      : rowIndex * 3 + colIndex + 1;

                  return (
                    <div
                      key={`guide-${colIndex}-${rowIndex}`}
                      aria-hidden="true"
                      className="flex flex-col items-center justify-center text-stone-400 box-border"
                      style={{
                        height: `${metrics.cardHeightMm}mm`,
                        border: '0.25mm dashed #d6d3d1',
                        fontSize: '7.5pt',
                      }}
                    >
                      <span className="font-bold tabular-nums">
                        {slotNumber === 1 ? 'Gün 1' : `Sütun ${colIndex + 1} · Gün ${slotNumber}`}
                      </span>
                      <span style={{ fontSize: '6.2pt' }} className="mt-0.5 text-stone-400">
                        Onay sonrası doldurulur
                      </span>
                    </div>
                  );
                }

                return (
                  <div
                    key={`empty-${colIndex}-${rowIndex}`}
                    aria-hidden="true"
                    style={{ height: `${metrics.cardHeightMm}mm` }}
                  />
                );
              })}
            </div>
          ))}
        </div>

        {/* Footer */}
        <footer
          className="flex items-end justify-between shrink-0 box-border text-[#27272a]"
          style={{
            height: `${FOOTER_HEIGHT_MM}mm`,
            borderTop: '0.32mm solid #111111',
            paddingTop: '1.5mm',
            fontSize: '7pt',
          }}
        >
          <span className="font-semibold">
            Her kutucuk bir vakit kaza namazını temsil eder · Kalem veya boya ile işaretleyebilirsiniz
          </span>
          <span className="font-bold tabular-nums whitespace-nowrap">
            {sampleMode
              ? `Örnek Yerleşim · ${metrics.daysPerPage1} gün / sayfa`
              : `Sayfa ${page.pageNumber} / ${page.totalPages}`}
          </span>
        </footer>
      </section>
    </div>
  );
}

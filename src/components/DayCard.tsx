import type { ChartConfig, FillMap, LayoutMetrics, PrayerKey } from '../types/chart';
import {
  BOXES_PER_PRAYER,
  PRAYER_LABELS,
  PRAYER_NAMES_PLAIN,
  formatDayLabel,
  getBoxKey,
} from '../utils/chartLayout';

interface DayCardProps {
  day: number;
  config: ChartConfig;
  metrics: LayoutMetrics;
  fills: FillMap;
  onToggleBox?: (day: number, prayer: PrayerKey, boxIndex: number) => void;
  /** Scale multiplier for enlarged inspection on the 1-day sample screen */
  visualScale?: number;
  /** When true, applies print-specific behavior to filled boxes */
  respectPrintSetting?: boolean;
  className?: string;
}

export function DayCard({
  day,
  config,
  metrics,
  fills,
  onToggleBox,
  visualScale = 1,
  respectPrintSetting = true,
  className = '',
}: DayCardProps) {
  const { spec, boxBorderMm, boxRadiusMm, prayers } = metrics;
  const titleText = formatDayLabel(day, config.dayLabelFormat);

  const cardWidthStyle =
    visualScale !== 1
      ? `${(metrics.columnWidthMm * visualScale).toFixed(2)}mm`
      : '100%';
  const cardHeightStyle = `${(metrics.cardHeightMm * visualScale).toFixed(2)}mm`;
  const padY = `${(spec.cardPaddingYMm * visualScale).toFixed(2)}mm`;
  const padX = `${(spec.cardPaddingXMm * visualScale).toFixed(2)}mm`;
  const headerHeight = `${(spec.dayHeaderHeightMm * visualScale).toFixed(2)}mm`;
  const rowHeight = `${(spec.rowHeightMm * visualScale).toFixed(2)}mm`;
  const boxSize = `${(spec.boxSizeMm * visualScale).toFixed(2)}mm`;
  const boxGap = `${(spec.boxGapMm * visualScale).toFixed(2)}mm`;
  const borderWidth = `${(boxBorderMm * visualScale).toFixed(2)}mm`;
  const borderRadius = `${(boxRadiusMm * visualScale).toFixed(2)}mm`;
  const titleFontSize = `${(spec.dayTitlePt * visualScale).toFixed(2)}pt`;
  const labelFontSize = `${(spec.prayerLabelPt * visualScale).toFixed(2)}pt`;
  const cardBorderWidth = `${(0.32 * visualScale).toFixed(2)}mm`;

  return (
    <article
      data-testid={`day-card-${day}`}
      className={`bg-white flex flex-col justify-between box-border select-none ${className}`}
      style={{
        width: cardWidthStyle,
        height: cardHeightStyle,
        padding: `${padY} ${padX}`,
        border: config.showCardBorder
          ? `${cardBorderWidth} solid #111111`
          : `${cardBorderWidth} solid #d4d4d8`,
        breakInside: 'avoid',
        pageBreakInside: 'avoid',
      }}
    >
      <div
        className="font-extrabold text-[#111111] flex items-center justify-between tabular-nums leading-none box-border"
        style={{
          height: headerHeight,
          fontSize: titleFontSize,
          borderBottom: `${(0.38 * visualScale).toFixed(2)}mm solid #111111`,
          paddingBottom: `${(0.6 * visualScale).toFixed(2)}mm`,
        }}
      >
        <span className="whitespace-nowrap">{titleText}</span>
      </div>

      <div className="flex flex-col flex-1 justify-between">
        {prayers.map((prayer) => (
          <div
            key={prayer}
            className="flex items-center justify-between"
            style={{ height: rowHeight, gap: `${(1.8 * visualScale).toFixed(2)}mm` }}
          >
            <span
              className="font-bold text-[#111111] whitespace-nowrap leading-none"
              style={{ fontSize: labelFontSize }}
            >
              {PRAYER_LABELS[prayer]}
            </span>

            <span
              className="inline-flex items-center shrink-0"
              style={{ gap: boxGap }}
              role="group"
              aria-label={`${titleText} ${PRAYER_NAMES_PLAIN[prayer]} kutucukları`}
            >
              {Array.from({ length: BOXES_PER_PRAYER }).map((_, boxIndex) => {
                const key = getBoxKey(day, prayer, boxIndex);
                const fillColor = fills[key];
                const isFilled = Boolean(fillColor);
                const hideOnPrint = respectPrintSetting && !config.printFilledBoxes;

                return (
                  <button
                    key={boxIndex}
                    type="button"
                    onClick={() => onToggleBox?.(day, prayer, boxIndex)}
                    aria-label={`${titleText} ${PRAYER_NAMES_PLAIN[prayer]} ${boxIndex + 1}. kutu`}
                    aria-pressed={isFilled}
                    title={
                      isFilled
                        ? `${titleText} ${PRAYER_NAMES_PLAIN[prayer]} ${boxIndex + 1}. kutu — temizlemek için tıkla`
                        : `${titleText} ${PRAYER_NAMES_PLAIN[prayer]} ${boxIndex + 1}. kutu — boyamak için tıkla`
                    }
                    className={`box-border p-0 m-0 shrink-0 cursor-pointer transition-transform duration-100 active:scale-90 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#14532D] hover:bg-stone-100 ${
                      hideOnPrint ? 'print:!bg-white' : ''
                    }`}
                    style={{
                      width: boxSize,
                      height: boxSize,
                      border: `${borderWidth} solid #111111`,
                      borderRadius,
                      backgroundColor: isFilled ? fillColor : '#ffffff',
                    }}
                  />
                );
              })}
            </span>
          </div>
        ))}
      </div>
    </article>
  );
}

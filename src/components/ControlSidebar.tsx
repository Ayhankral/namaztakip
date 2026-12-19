import { Lock, RotateCcw } from 'lucide-react';
import type {
  BorderWeightId,
  BoxShapeId,
  ChartConfig,
  DayLabelFormat,
  DensityPresetId,
  FlowOrder,
  LayoutMetrics,
} from '../types/chart';
import {
  DENSITY_PRESETS,
  PEN_COLORS,
  clampStartDay,
  clampTotalDays,
} from '../utils/chartLayout';

interface ControlSidebarProps {
  config: ChartConfig;
  metrics: LayoutMetrics;
  filledCount: number;
  onChange: (patch: Partial<ChartConfig>) => void;
  onClearFills: () => void;
  onResetConfig: () => void;
  stage: 'sample' | 'chart';
}

export function ControlSidebar({
  config,
  metrics,
  filledCount,
  onChange,
  onClearFills,
  onResetConfig,
  stage,
}: ControlSidebarProps) {
  const isDarkTheme = config.themeMode === 'dark' || config.themeMode === 'midnight';
  const isRose = config.themeMode === 'rose' || config.themeMode === 'midnight';
  const accentHex =
    config.customAccentHex ??
    (config.themeMode === 'midnight'
      ? '#F0ABBF'
      : isRose
        ? '#881337'
        : '#14532D');
  const accentButtonBg =
    config.customAccentHex ??
    (config.themeMode === 'midnight'
      ? '#9F1239'
      : accentHex);

  const sidebarSurface =
    config.themeMode === 'midnight'
      ? 'bg-[#161B24] border-[#2B3445] text-zinc-100'
      : config.themeMode === 'emerald'
        ? 'bg-[#FCFEFC] border-[#CDE0D2] text-stone-900'
        : config.themeMode === 'rose'
          ? 'bg-[#FFFCFB] border-[#E7D8D6] text-stone-900'
          : isDarkTheme
            ? 'bg-zinc-900 border-zinc-700 text-zinc-100'
            : 'bg-[#FBF9F5] border-stone-200/90 text-stone-900';

  const densityOrder: DensityPresetId[] = ['economy', 'compact', 'standard', 'large'];

  const borderOptions: { id: BorderWeightId; label: string }[] = [
    { id: 'normal', label: 'İnce' },
    { id: 'bold', label: 'Kalın' },
    { id: 'heavy', label: 'Ekstra' },
  ];

  const shapeOptions: { id: BoxShapeId; label: string }[] = [
    { id: 'square', label: 'Tam Kare' },
    { id: 'soft', label: 'Yumuşak' },
  ];

  const labelOptions: { id: DayLabelFormat; label: string }[] = [
    { id: 'gun-n', label: 'Gün 1' },
    { id: 'n-gun', label: '1. Gün' },
    { id: 'n-gun-eq', label: '1. gün =' },
  ];

  const flowOptions: { id: FlowOrder; label: string }[] = [
    { id: 'column', label: 'Sütun Bazlı' },
    { id: 'row', label: 'Satır Bazlı' },
  ];

  const dayPresets = [200, 628, 667, 2000];

  return (
    <aside
      aria-label="Çizelge ayarları"
      className={`no-print w-full lg:w-[300px] shrink-0 border rounded-xl p-5 flex flex-col gap-5 h-fit ${sidebarSurface}`}
    >
      <div className="flex items-center justify-between border-b border-stone-200 dark:border-zinc-700 pb-3">
        <h2 className="text-sm font-bold tracking-tight">Yerleşim ve Kutu Ayarları</h2>
        <button
          type="button"
          onClick={onResetConfig}
          title="Varsayılan ayarlara dön"
          aria-label="Varsayılan ayarlara dön"
          className="inline-flex items-center gap-1 text-xs font-medium opacity-70 hover:opacity-100 transition-opacity cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Sıfırla</span>
        </button>
      </div>

      {/* Box Size / Density */}
      <div className="flex flex-col gap-2">
        <span className="text-xs font-semibold opacity-80">Kutu Boyutu ve Yoğunluk</span>
        <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Kutu boyutu seçenekleri">
          {densityOrder.map((id) => {
            const preset = DENSITY_PRESETS[id];
            const active = config.density === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onChange({ density: id })}
                aria-pressed={active}
                className={`text-left px-3 py-2 rounded-md border text-xs transition-colors cursor-pointer ${
                  active
                    ? 'text-white border-transparent'
                    : 'bg-white dark:bg-zinc-800 text-stone-800 dark:text-zinc-200 border-stone-200 dark:border-zinc-700'
                }`}
                style={active ? { backgroundColor: accentButtonBg } : undefined}
              >
                <div className="font-bold leading-tight">{preset.label}</div>
                <div className="text-[11px] tabular-nums mt-0.5 leading-tight opacity-85">
                  {preset.boxSizeMm.toFixed(1).replace('.', ',')} mm kutu
                </div>
              </button>
            );
          })}
        </div>
        <p className="text-[11px] opacity-70 tabular-nums leading-snug">
          Sayfa başına {metrics.daysPerPage1} gün (ilk sayfa) · Toplam{' '}
          <strong>{metrics.totalPages} dikey A4 sayfa</strong>
        </p>
      </div>

      <div className="border-t border-stone-200 dark:border-zinc-700 pt-4 flex flex-col gap-3">
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold opacity-80">Kutu Çizgi Kalınlığı</span>
          <div className="grid grid-cols-3 gap-1 bg-stone-200/70 dark:bg-zinc-800 p-1 rounded-md">
            {borderOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChange({ borderWeight: opt.id })}
                className={`py-1.5 text-xs font-semibold rounded cursor-pointer ${
                  config.borderWeight === opt.id
                    ? 'bg-white dark:bg-zinc-700 text-stone-900 dark:text-white shadow-sm'
                    : 'text-stone-600 dark:text-zinc-400'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold opacity-80">Kutu Şekli</span>
          <div className="grid grid-cols-2 gap-1 bg-stone-200/70 dark:bg-zinc-800 p-1 rounded-md">
            {shapeOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChange({ boxShape: opt.id })}
                className={`py-1.5 text-xs font-semibold rounded cursor-pointer ${
                  config.boxShape === opt.id
                    ? 'bg-white dark:bg-zinc-700 text-stone-900 dark:text-white shadow-sm'
                    : 'text-stone-600 dark:text-zinc-400'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold opacity-80">Gün Başlığı Biçimi</span>
          <div className="grid grid-cols-3 gap-1 bg-stone-200/70 dark:bg-zinc-800 p-1 rounded-md">
            {labelOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChange({ dayLabelFormat: opt.id })}
                className={`py-1.5 text-xs font-semibold rounded cursor-pointer ${
                  config.dayLabelFormat === opt.id
                    ? 'bg-white dark:bg-zinc-700 text-stone-900 dark:text-white shadow-sm'
                    : 'text-stone-600 dark:text-zinc-400'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold opacity-80">Günlerin Sıralanışı</span>
          <div className="grid grid-cols-2 gap-1 bg-stone-200/70 dark:bg-zinc-800 p-1 rounded-md">
            {flowOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChange({ flowOrder: opt.id })}
                className={`py-1.5 text-xs font-semibold rounded cursor-pointer ${
                  config.flowOrder === opt.id
                    ? 'bg-white dark:bg-zinc-700 text-stone-900 dark:text-white shadow-sm'
                    : 'text-stone-600 dark:text-zinc-400'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Day Range */}
      <div className="border-t border-stone-200 dark:border-zinc-700 pt-4 flex flex-col gap-2.5">
        <span className="text-xs font-semibold opacity-80">Gün Aralığı &amp; Şablon</span>
        <div className="grid grid-cols-2 gap-1 bg-stone-200/70 dark:bg-zinc-800 p-1 rounded-md">
          {dayPresets.map((count) => (
            <button
              key={count}
              type="button"
              onClick={() => onChange({ totalDays: count })}
              className={`py-1.5 text-xs font-semibold rounded tabular-nums cursor-pointer ${
                config.totalDays === count
                  ? 'bg-white dark:bg-zinc-700 text-stone-900 dark:text-white shadow-sm'
                  : 'text-stone-600 dark:text-zinc-400'
              }`}
            >
              {count} Gün
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <label className="flex flex-col gap-1">
            <span className="text-[11px] opacity-75">Başlangıç Günü</span>
            <input
              type="number"
              min={1}
              max={99999}
              value={config.startDay}
              onChange={(e) => onChange({ startDay: clampStartDay(Number(e.target.value)) })}
              className="w-full px-2.5 py-1.5 text-xs font-semibold tabular-nums text-stone-900 dark:text-zinc-100 bg-white dark:bg-zinc-800 border border-stone-300 dark:border-zinc-600 rounded-md"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[11px] opacity-75">Yazdırılan Gün</span>
            <input
              type="number"
              min={1}
              max={5000}
              value={config.totalDays}
              onChange={(e) => onChange({ totalDays: clampTotalDays(Number(e.target.value)) })}
              className="w-full px-2.5 py-1.5 text-xs font-semibold tabular-nums text-stone-900 dark:text-zinc-100 bg-white dark:bg-zinc-800 border border-stone-300 dark:border-zinc-600 rounded-md"
            />
          </label>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <label className="flex flex-col gap-1">
            <span className="text-[11px] opacity-75 inline-flex items-center gap-1">
              <span>Toplam Borç</span>
              {config.debtLocked && <Lock className="w-3 h-3" aria-hidden="true" />}
            </span>
            <input
              type="number"
              min={1}
              max={99999}
              disabled={config.debtLocked}
              value={config.totalDebtDays}
              onChange={(e) =>
                onChange({ totalDebtDays: Math.max(1, Math.round(Number(e.target.value) || 1)) })
              }
              className="w-full px-2.5 py-1.5 text-xs font-semibold tabular-nums text-stone-900 dark:text-zinc-100 bg-white dark:bg-zinc-800 border border-stone-300 dark:border-zinc-600 rounded-md disabled:opacity-50"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[11px] opacity-75">Günlük Set</span>
            <input
              type="number"
              min={1}
              max={10}
              disabled={config.debtLocked}
              value={config.dailyTarget}
              onChange={(e) =>
                onChange({
                  dailyTarget: Math.max(1, Math.min(10, Math.round(Number(e.target.value) || 1))),
                })
              }
              className="w-full px-2.5 py-1.5 text-xs font-semibold tabular-nums text-stone-900 dark:text-zinc-100 bg-white dark:bg-zinc-800 border border-stone-300 dark:border-zinc-600 rounded-md disabled:opacity-50"
            />
          </label>
        </div>
      </div>

      {/* Options */}
      <div className="border-t border-stone-200 dark:border-zinc-700 pt-4 flex flex-col gap-2.5">
        <span className="text-xs font-semibold opacity-80">Ek Seçenekler &amp; Gizlilik</span>

        <label className="flex items-center justify-between gap-2 text-xs cursor-pointer">
          <span>Vitir vaktini de ekle (6 satır)</span>
          <input
            type="checkbox"
            checked={config.includeVitir}
            onChange={(e) => onChange({ includeVitir: e.target.checked })}
            className="w-4 h-4 cursor-pointer"
          />
        </label>

        <label className="flex items-center justify-between gap-2 text-xs cursor-pointer">
          <span>Sadece eksik günleri yazdır</span>
          <input
            type="checkbox"
            checked={config.onlyIncompletePrint}
            onChange={(e) => onChange({ onlyIncompletePrint: e.target.checked })}
            className="w-4 h-4 cursor-pointer"
          />
        </label>

        <label className="flex items-center justify-between gap-2 text-xs cursor-pointer">
          <span>Hediye kartını göster</span>
          <input
            type="checkbox"
            checked={config.showGiftBanner}
            onChange={(e) => onChange({ showGiftBanner: e.target.checked })}
            className="w-4 h-4 cursor-pointer"
          />
        </label>

        <label className="flex items-center justify-between gap-2 text-xs cursor-pointer">
          <span>Günün notu ve duaları göster</span>
          <input
            type="checkbox"
            checked={config.showDailyQuote}
            onChange={(e) => onChange({ showDailyQuote: e.target.checked })}
            className="w-4 h-4 cursor-pointer"
          />
        </label>

        <label className="flex items-center justify-between gap-2 text-xs cursor-pointer">
          <span>Borç gününü kilitle</span>
          <input
            type="checkbox"
            checked={config.debtLocked}
            onChange={(e) => onChange({ debtLocked: e.target.checked })}
            className="w-4 h-4 cursor-pointer"
          />
        </label>

        {stage === 'sample' && (
          <label className="flex items-center justify-between gap-2 text-xs cursor-pointer">
            <span>A4 üzerinde 3 sütun kılavuzu</span>
            <input
              type="checkbox"
              checked={config.showColumnGuidesOnSample}
              onChange={(e) => onChange({ showColumnGuidesOnSample: e.target.checked })}
              className="w-4 h-4 cursor-pointer"
            />
          </label>
        )}
      </div>

      {/* Pen Coloring Preview */}
      <div className="border-t border-stone-200 dark:border-zinc-700 pt-4 flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold opacity-80">Boyama Kalemi</span>
          {filledCount > 0 && (
            <button
              type="button"
              onClick={onClearFills}
              className="text-[11px] font-semibold opacity-70 hover:opacity-100 underline underline-offset-2 cursor-pointer"
            >
              Temizle ({filledCount})
            </button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Kalem renkleri">
          {PEN_COLORS.map((pen) => {
            const active = config.activePenColor === pen.hex;
            return (
              <button
                key={pen.id}
                type="button"
                onClick={() => onChange({ activePenColor: pen.hex })}
                title={pen.label}
                aria-label={pen.label}
                aria-pressed={active}
                className={`w-7 h-7 rounded-full cursor-pointer transition-transform ${
                  active ? 'ring-2 ring-offset-2 ring-stone-900 dark:ring-white scale-105' : 'hover:scale-105'
                }`}
                style={{ backgroundColor: pen.hex }}
              />
            );
          })}
        </div>
        <label className="flex items-center justify-between gap-2 text-xs cursor-pointer mt-1">
          <span>Boyalı kutuları da yazdır</span>
          <input
            type="checkbox"
            checked={config.printFilledBoxes}
            onChange={(e) => onChange({ printFilledBoxes: e.target.checked })}
            className="w-4 h-4 cursor-pointer"
          />
        </label>
      </div>
    </aside>
  );
}

import { RotateCcw } from 'lucide-react';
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
  const isRose = config.themeMode === 'rose';
  const accentBtnActive = isRose
    ? 'bg-[#881337] text-white border-[#881337]'
    : 'bg-[#14532D] text-white border-[#14532D]';
  const accentSubText = isRose ? 'text-rose-100' : 'text-emerald-100';
  const accentInputFocus = isRose
    ? 'focus-visible:outline-[#881337]'
    : 'focus-visible:outline-[#14532D]';
  const accentCheckbox = isRose ? 'accent-[#881337]' : 'accent-[#14532D]';
  const sidebarSurface = isRose
    ? 'bg-[#FFFCFB] dark:bg-zinc-900 border-[#E7D8D6] dark:border-zinc-700'
    : 'bg-[#FBF9F5] dark:bg-zinc-900 border-stone-200/90 dark:border-zinc-700';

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

  const dayPresets = [200, 667, 1000, 2000];

  return (
    <aside
      aria-label="Çizelge ayarları"
      className={`no-print w-full lg:w-[300px] shrink-0 border rounded-xl p-5 flex flex-col gap-5 h-fit text-stone-900 dark:text-zinc-100 ${sidebarSurface}`}
    >
      <div className="flex items-center justify-between border-b border-stone-200 dark:border-zinc-700 pb-3">
        <h2 className="text-sm font-bold text-stone-900 dark:text-zinc-100 tracking-tight">Yerleşim ve Kutu Ayarları</h2>
        <button
          type="button"
          onClick={onResetConfig}
          title="Varsayılan ayarlara dön"
          aria-label="Varsayılan ayarlara dön"
          className="inline-flex items-center gap-1 text-xs font-medium text-stone-500 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-white transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Sıfırla</span>
        </button>
      </div>

      {/* Box Size / Density */}
      <div className="flex flex-col gap-2">
        <span className="text-xs font-semibold text-stone-700 dark:text-zinc-300">Kutu Boyutu ve Yoğunluk</span>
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
                    ? accentBtnActive
                    : 'bg-white dark:bg-zinc-800 text-stone-800 dark:text-zinc-200 border-stone-200 dark:border-zinc-700 hover:border-stone-400'
                }`}
              >
                <div className="font-bold leading-tight">{preset.label}</div>
                <div
                  className={`text-[11px] tabular-nums mt-0.5 leading-tight ${
                    active ? accentSubText : 'text-stone-500 dark:text-zinc-400'
                  }`}
                >
                  {preset.boxSizeMm.toFixed(1).replace('.', ',')} mm kutu
                </div>
              </button>
            );
          })}
        </div>
        <p className="text-[11px] text-stone-500 dark:text-zinc-400 tabular-nums leading-snug">
          Sayfa başına {metrics.daysPerPage1} gün (ilk sayfa) · Toplam{' '}
          <strong className="text-stone-800 dark:text-zinc-100">{metrics.totalPages} dikey A4 sayfa</strong>
        </p>
      </div>

      <div className="border-t border-stone-200 dark:border-zinc-700 pt-4 flex flex-col gap-3">
        {/* Border Weight */}
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-stone-700 dark:text-zinc-300">Kutu Çizgi Kalınlığı</span>
          <div className="grid grid-cols-3 gap-1 bg-stone-200/70 dark:bg-zinc-800 p-1 rounded-md">
            {borderOptions.map((opt) => {
              const active = config.borderWeight === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChange({ borderWeight: opt.id })}
                  aria-pressed={active}
                  className={`py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-white dark:bg-zinc-700 text-stone-900 dark:text-white shadow-sm'
                      : 'text-stone-600 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Box Shape */}
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-stone-700 dark:text-zinc-300">Kutu Şekli</span>
          <div className="grid grid-cols-2 gap-1 bg-stone-200/70 dark:bg-zinc-800 p-1 rounded-md">
            {shapeOptions.map((opt) => {
              const active = config.boxShape === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChange({ boxShape: opt.id })}
                  aria-pressed={active}
                  className={`py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-white dark:bg-zinc-700 text-stone-900 dark:text-white shadow-sm'
                      : 'text-stone-600 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Day Label Format */}
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-stone-700 dark:text-zinc-300">Gün Başlığı Biçimi</span>
          <div className="grid grid-cols-3 gap-1 bg-stone-200/70 dark:bg-zinc-800 p-1 rounded-md">
            {labelOptions.map((opt) => {
              const active = config.dayLabelFormat === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChange({ dayLabelFormat: opt.id })}
                  aria-pressed={active}
                  className={`py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-white dark:bg-zinc-700 text-stone-900 dark:text-white shadow-sm'
                      : 'text-stone-600 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Flow Order */}
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-stone-700 dark:text-zinc-300">Günlerin Sıralanışı</span>
          <div className="grid grid-cols-2 gap-1 bg-stone-200/70 dark:bg-zinc-800 p-1 rounded-md">
            {flowOptions.map((opt) => {
              const active = config.flowOrder === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChange({ flowOrder: opt.id })}
                  aria-pressed={active}
                  className={`py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-white dark:bg-zinc-700 text-stone-900 dark:text-white shadow-sm'
                      : 'text-stone-600 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Day Range */}
      <div className="border-t border-stone-200 dark:border-zinc-700 pt-4 flex flex-col gap-2.5">
        <span className="text-xs font-semibold text-stone-700 dark:text-zinc-300">Gün Aralığı</span>
        <div className="grid grid-cols-2 gap-1 bg-stone-200/70 dark:bg-zinc-800 p-1 rounded-md">
          {dayPresets.map((count) => {
            const active = config.totalDays === count;
            return (
              <button
                key={count}
                type="button"
                onClick={() => onChange({ totalDays: count })}
                aria-pressed={active}
                className={`py-1.5 text-xs font-semibold rounded tabular-nums transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-white dark:bg-zinc-700 text-stone-900 dark:text-white shadow-sm'
                    : 'text-stone-600 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-white'
                }`}
              >
                {count} Gün
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-medium text-stone-600 dark:text-zinc-400">Başlangıç Günü</span>
            <input
              type="number"
              min={1}
              max={9999}
              value={config.startDay}
              onChange={(e) => onChange({ startDay: clampStartDay(Number(e.target.value)) })}
              className={`w-full px-2.5 py-1.5 text-xs font-semibold tabular-nums text-stone-900 dark:text-zinc-100 bg-white dark:bg-zinc-800 border border-stone-300 dark:border-zinc-600 rounded-md focus-visible:outline-2 ${accentInputFocus}`}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-medium text-stone-600 dark:text-zinc-400">Toplam Gün (Yazdırılan)</span>
            <input
              type="number"
              min={1}
              max={2000}
              value={config.totalDays}
              onChange={(e) => onChange({ totalDays: clampTotalDays(Number(e.target.value)) })}
              className={`w-full px-2.5 py-1.5 text-xs font-semibold tabular-nums text-stone-900 dark:text-zinc-100 bg-white dark:bg-zinc-800 border border-stone-300 dark:border-zinc-600 rounded-md focus-visible:outline-2 ${accentInputFocus}`}
            />
          </label>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-medium text-stone-600 dark:text-zinc-400">Toplam Borç (Gün)</span>
            <input
              type="number"
              min={1}
              max={99999}
              value={config.totalDebtDays}
              onChange={(e) =>
                onChange({ totalDebtDays: Math.max(1, Math.round(Number(e.target.value) || 1)) })
              }
              className={`w-full px-2.5 py-1.5 text-xs font-semibold tabular-nums text-stone-900 dark:text-zinc-100 bg-white dark:bg-zinc-800 border border-stone-300 dark:border-zinc-600 rounded-md focus-visible:outline-2 ${accentInputFocus}`}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-medium text-stone-600 dark:text-zinc-400">Günlük Kaza Hedefi</span>
            <input
              type="number"
              min={1}
              max={10}
              value={config.dailyTarget}
              onChange={(e) =>
                onChange({
                  dailyTarget: Math.max(1, Math.min(10, Math.round(Number(e.target.value) || 1))),
                })
              }
              className={`w-full px-2.5 py-1.5 text-xs font-semibold tabular-nums text-stone-900 dark:text-zinc-100 bg-white dark:bg-zinc-800 border border-stone-300 dark:border-zinc-600 rounded-md focus-visible:outline-2 ${accentInputFocus}`}
            />
          </label>
        </div>

        <label className="flex flex-col gap-1">
          <span className="text-[11px] font-medium text-stone-600 dark:text-zinc-400">Ad Soyad (isteğe bağlı)</span>
          <input
            type="text"
            placeholder="Boş bırakırsanız elle yazabilirsiniz"
            value={config.ownerName}
            onChange={(e) => onChange({ ownerName: e.target.value })}
            className={`w-full px-2.5 py-1.5 text-xs text-stone-900 dark:text-zinc-100 bg-white dark:bg-zinc-800 border border-stone-300 dark:border-zinc-600 rounded-md placeholder:text-stone-400 dark:placeholder:text-zinc-500 focus-visible:outline-2 ${accentInputFocus}`}
          />
        </label>
      </div>

      {/* Options */}
      <div className="border-t border-stone-200 dark:border-zinc-700 pt-4 flex flex-col gap-2.5">
        <span className="text-xs font-semibold text-stone-700 dark:text-zinc-300">Ek Seçenekler</span>

        <label className="flex items-center justify-between gap-2 text-xs text-stone-700 dark:text-zinc-300 cursor-pointer">
          <span>Vitir vaktini de ekle (6 satır)</span>
          <input
            type="checkbox"
            checked={config.includeVitir}
            onChange={(e) => onChange({ includeVitir: e.target.checked })}
            className={`w-4 h-4 cursor-pointer ${accentCheckbox}`}
          />
        </label>

        <label className="flex items-center justify-between gap-2 text-xs text-stone-700 dark:text-zinc-300 cursor-pointer">
          <span>Başlıkta Ad / Tarih satırı</span>
          <input
            type="checkbox"
            checked={config.showOwnerLine}
            onChange={(e) => onChange({ showOwnerLine: e.target.checked })}
            className={`w-4 h-4 cursor-pointer ${accentCheckbox}`}
          />
        </label>

        <label className="flex items-center justify-between gap-2 text-xs text-stone-700 dark:text-zinc-300 cursor-pointer">
          <span>Belirgin gün çerçevesi</span>
          <input
            type="checkbox"
            checked={config.showCardBorder}
            onChange={(e) => onChange({ showCardBorder: e.target.checked })}
            className={`w-4 h-4 cursor-pointer ${accentCheckbox}`}
          />
        </label>

        <label className="flex items-center justify-between gap-2 text-xs text-stone-700 dark:text-zinc-300 cursor-pointer">
          <span>Günün notu ve duaları göster</span>
          <input
            type="checkbox"
            checked={config.showDailyQuote}
            onChange={(e) => onChange({ showDailyQuote: e.target.checked })}
            className={`w-4 h-4 cursor-pointer ${accentCheckbox}`}
          />
        </label>

        {stage === 'sample' && (
          <label className="flex items-center justify-between gap-2 text-xs text-stone-700 dark:text-zinc-300 cursor-pointer">
            <span>A4 üzerinde 3 sütun kılavuzu</span>
            <input
              type="checkbox"
              checked={config.showColumnGuidesOnSample}
              onChange={(e) => onChange({ showColumnGuidesOnSample: e.target.checked })}
              className={`w-4 h-4 cursor-pointer ${accentCheckbox}`}
            />
          </label>
        )}
      </div>

      {/* Pen Coloring Preview */}
      <div className="border-t border-stone-200 dark:border-zinc-700 pt-4 flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-stone-700 dark:text-zinc-300">Boyama Test Kalemi</span>
          {filledCount > 0 && (
            <button
              type="button"
              onClick={onClearFills}
              className="text-[11px] font-semibold text-stone-500 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-white underline underline-offset-2 cursor-pointer"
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
        <label className="flex items-center justify-between gap-2 text-xs text-stone-700 dark:text-zinc-300 cursor-pointer mt-1">
          <span>Boyalı kutuları da yazdır</span>
          <input
            type="checkbox"
            checked={config.printFilledBoxes}
            onChange={(e) => onChange({ printFilledBoxes: e.target.checked })}
            className={`w-4 h-4 cursor-pointer ${accentCheckbox}`}
          />
        </label>
        <p className="text-[11px] text-stone-500 dark:text-zinc-400 leading-snug">
          Kapalıyken tüm çıktılar içi tamamen boş ve kalemle boyamaya hazır gelir.
        </p>
      </div>
    </aside>
  );
}

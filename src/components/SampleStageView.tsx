import { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import type { ChartConfig, FillMap, LayoutMetrics, PagePlan, PrayerKey } from '../types/chart';
import { A4PageSheet } from './A4PageSheet';
import { DayCard } from './DayCard';

interface SampleStageViewProps {
  config: ChartConfig;
  metrics: LayoutMetrics;
  fills: FillMap;
  onToggleBox: (day: number, prayer: PrayerKey, boxIndex: number) => void;
  onApprove: () => void;
}

function useSampleSheetScale(): number {
  const getScale = () => {
    if (typeof window === 'undefined') return 0.82;
    if (window.innerWidth < 640) return 0.44;
    if (window.innerWidth < 1280) return 0.68;
    return 0.82;
  };

  const [scale, setScale] = useState<number>(getScale);

  useEffect(() => {
    const onResize = () => setScale(getScale());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return scale;
}

export function SampleStageView({
  config,
  metrics,
  fills,
  onToggleBox,
  onApprove,
}: SampleStageViewProps) {
  const sheetScale = useSampleSheetScale();
  const isRose = config.themeMode === 'rose';
  const accentBtn = isRose
    ? 'bg-[#881337] hover:bg-[#70102D] focus-visible:outline-[#881337]'
    : 'bg-[#14532D] hover:bg-[#114424] focus-visible:outline-[#14532D]';
  const cardSurface = isRose
    ? 'bg-[#FFFCFB] dark:bg-zinc-900 border-[#E7D8D6] dark:border-zinc-700'
    : 'bg-[#FBF9F5] dark:bg-zinc-900 border-stone-200/90 dark:border-zinc-700';

  const samplePage: PagePlan = {
    pageNumber: 1,
    totalPages: metrics.totalPages,
    isFirstPage: true,
    daysPerColumn: metrics.daysPerColumnPage1,
    startDay: config.startDay,
    endDay: config.startDay,
    columns: [
      [config.startDay, ...Array.from({ length: Math.max(0, metrics.daysPerColumnPage1 - 1) }).map(() => null)],
      Array.from({ length: metrics.daysPerColumnPage1 }).map(() => null),
      Array.from({ length: metrics.daysPerColumnPage1 }).map(() => null),
    ],
  };

  return (
    <div className="flex flex-col gap-8 w-full min-w-0">
      {/* Stage Heading & Primary Approval CTA */}
      <div className="no-print flex flex-col gap-4 border-b border-stone-300/80 dark:border-zinc-700 pb-6">
        <div className="text-xs font-medium text-stone-500 dark:text-zinc-400">
          <span>Aşama 1 / 2</span>
          <span aria-hidden="true" className="mx-2">·</span>
          <span>Dikey A4</span>
          <span aria-hidden="true" className="mx-2">·</span>
          <span>3 Eşit Sütun</span>
          <span aria-hidden="true" className="mx-2">·</span>
          <span className="tabular-nums">{metrics.spec.boxSizeMm.toFixed(1).replace('.', ',')} mm Kare Kutucuk</span>
        </div>

        <div className="flex flex-col xl:flex-row xl:items-end xl:justify-between gap-5">
          <div className="max-w-2xl">
            <h1
              className="font-serif text-3xl sm:text-4xl font-semibold text-stone-900 dark:text-zinc-100 tracking-tight leading-tight m-0"
              style={{ textWrap: 'balance' }}
            >
              1 Günlük Örnek Taslak
            </h1>
            <p className="text-sm text-stone-600 dark:text-zinc-400 mt-2 leading-relaxed m-0">
              Aşağıdaki örnek bloğu ve dikey A4 üzerindeki yerleşimi inceleyin. Kutucuklara tıklayarak boyama testi yapabilir, yan taraftaki ayarlardan kutu boyutunu veya çizgi kalınlığını düzenleyebilirsiniz. Uygun olduğunda onaylayarak{' '}
              <strong className="text-stone-900 dark:text-zinc-100 tabular-nums">{config.totalDays} günlük</strong> çizelgeyi oluşturun.
            </p>
          </div>

          <button
            type="button"
            onClick={onApprove}
            className={`inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 ${accentBtn}`}
          >
            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
            <span>Onayla ve {config.totalDays} Günü Oluştur</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Enlarged 1-Day Card vs Reference Sketch */}
      <div className="no-print grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
        <div className={`md:col-span-8 border rounded-xl p-6 sm:p-8 flex flex-col items-center justify-between gap-5 ${cardSurface}`}>
          <div className="w-full flex items-baseline justify-between gap-4 border-b border-stone-200 dark:border-zinc-700 pb-3">
            <h2 className="text-sm font-bold text-stone-900 dark:text-zinc-100 m-0">Büyütülmüş 1 Günlük Kart Önizlemesi</h2>
            <span className="text-xs text-stone-500 dark:text-zinc-400 tabular-nums">
              Gerçek baskı boyutu: {metrics.columnWidthMm.toFixed(1).replace('.', ',')} × {metrics.cardHeightMm.toFixed(1).replace('.', ',')} mm
            </span>
          </div>

          <div className="flex-1 flex items-center justify-center py-4 w-full overflow-x-auto">
            <div className="shadow-[0_6px_24px_rgba(24,24,27,0.08)]">
              <DayCard
                day={config.startDay}
                config={config}
                metrics={metrics}
                fills={fills}
                onToggleBox={onToggleBox}
                visualScale={1.45}
                respectPrintSetting={false}
              />
            </div>
          </div>

          <div className="w-full text-xs text-stone-500 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-stone-200">
            <span>İpucu: Herhangi bir kare kutucuğa tıklayarak kalemle boyanmış görünümünü test edin.</span>
            <span className="font-semibold text-stone-700 tabular-nums">
              {metrics.prayers.length} vakit × 3 kutu = {metrics.prayers.length * 3} kutu/gün
            </span>
          </div>
        </div>

        {/* User's Reference Sketch Side-by-Side */}
        <div className={`md:col-span-4 border rounded-xl p-6 flex flex-col justify-between gap-4 ${cardSurface}`}>
          <div className="flex items-baseline justify-between border-b border-stone-200 dark:border-zinc-700 pb-3">
            <h2 className="text-sm font-bold text-stone-900 dark:text-zinc-100 m-0">Referans Taslağınız</h2>
            <span className="text-[11px] text-stone-500 dark:text-zinc-400">90° düzeltildi</span>
          </div>

          <div className="flex-1 flex items-center justify-center bg-[#9c9a93] rounded-md overflow-hidden min-h-[190px] relative border border-stone-300/70">
            <img
              src="/assets/aistudio/image_1cc925e1.png"
              alt="Kullanıcının paylaştığı kaza namazı taslak çizimi"
              referrerPolicy="no-referrer"
              className="w-[155px] h-[276px] max-w-none object-contain rotate-90 origin-center select-none"
            />
          </div>

          <p className="text-xs text-stone-600 dark:text-zinc-400 leading-relaxed m-0">
            Kalın başlık, kalın vakit etiketleri ve her vakit için 3 adet içi boş, rahat boyanabilir kare kutu düzeni birebir korundu.
          </p>
        </div>
      </div>

      {/* Exact A4 Placement Preview */}
      <div className="flex flex-col gap-4">
        <div className="no-print flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-stone-900 dark:text-zinc-100 m-0">
              Dikey A4 Sayfa Yerleşim Önizlemesi (3 Eşit Sütun)
            </h2>
            <p className="text-xs text-stone-600 dark:text-zinc-400 mt-1 m-0 tabular-nums">
              Bir sayfada {metrics.daysPerColumnPage1} satır × 3 sütun ={' '}
              <strong className="text-stone-900 dark:text-zinc-100">{metrics.daysPerPage1} gün</strong> (devam sayfalarında {metrics.daysPerPageCont} gün) ·{' '}
              {config.totalDays} gün toplam <strong className="text-stone-900 dark:text-zinc-100">{metrics.totalPages} sayfaya</strong> taşmadan sığar.
            </p>
          </div>
          <span className="text-xs text-stone-500 tabular-nums whitespace-nowrap">
            Alt güvenlik payı: {metrics.spareHeightPage1Mm.toFixed(1).replace('.', ',')} mm
          </span>
        </div>

        <div className="print-root overflow-x-auto pb-4 flex justify-center">
          <A4PageSheet
            page={samplePage}
            config={config}
            metrics={metrics}
            fills={fills}
            onToggleBox={onToggleBox}
            sampleMode
            screenScale={sheetScale}
          />
        </div>
      </div>
    </div>
  );
}

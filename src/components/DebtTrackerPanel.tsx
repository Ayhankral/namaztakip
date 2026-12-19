import { useRef, useState } from 'react';
import {
  CheckCheck,
  Download,
  Heart,
  History,
  NotebookPen,
  RefreshCw,
  Search,
  Sparkles,
  Undo2,
  Upload,
  X,
} from 'lucide-react';
import type {
  AppThemeMode,
  ChartConfig,
  HistoryRecord,
} from '../types/chart';
import type { DebtMetricsSummary } from '../utils/debtCalculator';
import { getDailyQuote } from '../utils/giftQuotes';

interface DebtTrackerPanelProps {
  config: ChartConfig;
  summary: DebtMetricsSummary;
  history: HistoryRecord[];
  notes: Record<number, string>;
  nextIncompleteDay: number;
  celebrationMessage: string | null;
  onDismissCelebration: () => void;
  onUpdateConfig: (patch: Partial<ChartConfig>) => void;
  onCompleteNextDay: () => void;
  onUndo: () => void;
  onSaveNote: (dayNumber: number, text: string) => void;
  onJumpToDay: (dayNumber: number) => void;
  onExportBackup: () => void;
  onImportBackup: (rawJson: string) => void;
}

export function DebtTrackerPanel({
  config,
  summary,
  history,
  notes,
  nextIncompleteDay,
  celebrationMessage,
  onDismissCelebration,
  onUpdateConfig,
  onCompleteNextDay,
  onUndo,
  onSaveNote,
  onJumpToDay,
  onExportBackup,
  onImportBackup,
}: DebtTrackerPanelProps) {
  const [jumpValue, setJumpValue] = useState('');
  const [drawerOpen, setDrawerOpen] = useState<'gift' | 'history' | 'notes' | null>(null);
  const [noteDay, setNoteDay] = useState(nextIncompleteDay);
  const [quoteOffset, setQuoteOffset] = useState(0);
  const [backupNotice, setBackupNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isRose = config.themeMode === 'rose';
  const accentText = isRose ? 'text-[#881337] dark:text-rose-300' : 'text-[#14532D] dark:text-emerald-400';
  const accentBg = isRose
    ? 'bg-[#881337] hover:bg-[#70102D] text-white'
    : 'bg-[#14532D] hover:bg-[#114424] text-white';
  const accentFill = isRose ? 'bg-[#881337] dark:bg-rose-400' : 'bg-[#14532D] dark:bg-emerald-500';
  const accentBorder = isRose ? 'border-[#881337]' : 'border-[#14532D]';
  const cardSurface = isRose
    ? 'bg-[#FFFCFB] dark:bg-zinc-900 border-[#E7D8D6] dark:border-zinc-700'
    : 'bg-[#FBF9F5] dark:bg-zinc-900 border-stone-200 dark:border-zinc-700';
  const subDivider = isRose ? 'border-[#E7D8D6] dark:border-zinc-700' : 'border-stone-200 dark:border-zinc-700';
  const softInset = isRose ? 'bg-[#FAF2F1] dark:bg-zinc-800/70 border-[#ECDAD7] dark:border-zinc-700' : 'bg-stone-100/80 dark:bg-zinc-800/70 border-stone-200 dark:border-zinc-700';

  const dailyQuote = getDailyQuote(new Date(), quoteOffset);
  const maxDayBar = Math.max(1, ...summary.last7Days.map((d) => d.count));

  const handleJumpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(jumpValue.trim());
    if (Number.isFinite(num) && num >= 1 && num <= summary.totalTrackingDays) {
      onJumpToDay(Math.round(num));
      setJumpValue('');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        onImportBackup(String(reader.result ?? ''));
        setBackupNotice('JSON yedeği geri yüklendi');
      } catch {
        setBackupNotice('Geçersiz yedek dosyası');
      }
      window.setTimeout(() => setBackupNotice(null), 3000);
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const formatDateTr = (iso: string) => {
    const [y, m, d] = iso.split('-');
    return `${d}.${m}.${y}`;
  };

  const themeOptions: { id: AppThemeMode; label: string }[] = [
    { id: 'rose', label: 'Gül Kurusu' },
    { id: 'paper', label: 'Kağıt' },
    { id: 'light', label: 'Açık' },
    { id: 'dark', label: 'Koyu' },
  ];

  const ownerDisplay = config.ownerName.trim() || 'Sana Özel';

  return (
    <section
      aria-label="Kaza borcu hesabı ve hızlı işlemler"
      className={`no-print border rounded-xl p-5 flex flex-col gap-5 ${cardSurface}`}
    >
      {/* Gift Dedication Header Strip */}
      <div className={`rounded-lg border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${softInset}`}>
        <div className="flex items-start gap-2.5 min-w-0">
          <Heart className={`w-4 h-4 shrink-0 mt-0.5 ${accentText}`} aria-hidden="true" />
          <div className="min-w-0">
            <div className="text-xs font-bold text-stone-900 dark:text-zinc-100 leading-snug">
              {ownerDisplay} için hazırlandı
              {config.senderName.trim() && (
                <span className="font-normal text-stone-600 dark:text-zinc-400">
                  {' '}· Sevgiyle, {config.senderName.trim()}
                </span>
              )}
            </div>
            {config.dedicationMessage.trim() && (
              <p className="text-xs text-stone-700 dark:text-zinc-300 mt-0.5 m-0 italic leading-relaxed">
                &ldquo;{config.dedicationMessage.trim()}&rdquo;
              </p>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={() => setDrawerOpen(drawerOpen === 'gift' ? null : 'gift')}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-stone-800 dark:text-zinc-100 bg-white dark:bg-zinc-900 border border-stone-300 dark:border-zinc-600 rounded-md hover:bg-stone-50 dark:hover:bg-zinc-800 cursor-pointer whitespace-nowrap shrink-0"
        >
          <span>Hediye Notu</span>
        </button>
      </div>

      {/* Inline Gift Editor */}
      {drawerOpen === 'gift' && (
        <div className={`border rounded-lg p-4 flex flex-col gap-3 ${softInset}`}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-stone-900 dark:text-zinc-100">Hediye &amp; İthaf Bilgileri</span>
            <button
              type="button"
              onClick={() => setDrawerOpen(null)}
              aria-label="Hediye notu düzenleyiciyi kapat"
              className="p-1 text-stone-500 hover:text-stone-900 dark:hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-stone-600 dark:text-zinc-400">Hediye Edilen Kişi</span>
              <input
                type="text"
                value={config.ownerName}
                onChange={(e) => onUpdateConfig({ ownerName: e.target.value })}
                placeholder="Örn. Ayşe"
                className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-zinc-900 text-stone-900 dark:text-zinc-100 border border-stone-300 dark:border-zinc-600 rounded-md"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-stone-600 dark:text-zinc-400">Gönderen Adı</span>
              <input
                type="text"
                value={config.senderName}
                onChange={(e) => onUpdateConfig({ senderName: e.target.value })}
                placeholder="Örn. Ayhan"
                className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-zinc-900 text-stone-900 dark:text-zinc-100 border border-stone-300 dark:border-zinc-600 rounded-md"
              />
            </label>
          </div>
          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-medium text-stone-600 dark:text-zinc-400">İthaf Mesajı (kapak sayfasında da görünür)</span>
            <textarea
              rows={2}
              value={config.dedicationMessage}
              onChange={(e) => onUpdateConfig({ dedicationMessage: e.target.value })}
              placeholder="Her adımında yanında olmak dileğiyle..."
              className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-zinc-900 text-stone-900 dark:text-zinc-100 border border-stone-300 dark:border-zinc-600 rounded-md"
            />
          </label>
        </div>
      )}

      {/* Daily Serene Quote */}
      {config.showDailyQuote && (
        <div className="flex items-start justify-between gap-3 px-1">
          <div className="min-w-0">
            <p className="font-serif text-sm text-stone-800 dark:text-zinc-200 m-0 leading-relaxed">
              &ldquo;{dailyQuote.text}&rdquo;
            </p>
            <span className={`text-[11px] font-semibold mt-0.5 inline-block ${accentText}`}>
              {dailyQuote.source}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setQuoteOffset((n) => n + 1)}
            title="Başka bir not göster"
            aria-label="Başka bir günün notu göster"
            className="p-1.5 rounded-md border border-stone-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-stone-600 dark:text-zinc-300 hover:text-stone-900 dark:hover:text-white cursor-pointer shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Top Math Summary */}
      <div className={`flex flex-col md:flex-row md:items-end justify-between gap-4 border-t border-b py-4 ${subDivider}`}>
        <div>
          <h2 className="text-sm font-bold text-stone-900 dark:text-zinc-100 m-0">
            Borç Hesabı ve Takip Paneli
          </h2>
          <p className="text-xs text-stone-600 dark:text-zinc-400 mt-1 m-0 tabular-nums">
            <strong className="text-stone-900 dark:text-zinc-100">{summary.totalDebtDays.toLocaleString('tr-TR')}</strong> gün borç ÷ günde{' '}
            <strong className="text-stone-900 dark:text-zinc-100">{summary.dailyTarget}</strong> kaza ={' '}
            <strong className={accentText}>
              {summary.fullTrackingDays} tam gün
              {summary.remainderDebtDays > 0 ? ` + ${summary.remainderDebtDays} gün küsurat` : ''}
            </strong>{' '}
            (toplam {summary.totalTrackingDays} takip günü · {summary.totalPrayerDebt.toLocaleString('tr-TR')} vakit)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 bg-stone-200/70 dark:bg-zinc-800 p-1 rounded-md">
            {themeOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onUpdateConfig({ themeMode: opt.id })}
                aria-pressed={config.themeMode === opt.id}
                className={`px-2.5 py-1 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                  config.themeMode === opt.id
                    ? 'bg-white dark:bg-zinc-700 text-stone-900 dark:text-white shadow-sm'
                    : 'text-stone-600 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onUpdateConfig({ largeText: !config.largeText })}
            aria-pressed={config.largeText}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
              config.largeText
                ? `${accentBg} ${accentBorder}`
                : 'bg-white dark:bg-zinc-800 text-stone-800 dark:text-zinc-200 border-stone-300 dark:border-zinc-600'
            }`}
          >
            Büyük Punto
          </button>
        </div>
      </div>

      {/* Warm Celebration Notice */}
      {celebrationMessage && (
        <div
          role="status"
          className={`flex items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-xs font-semibold ${softInset} ${accentText}`}
        >
          <span className="inline-flex items-center gap-2">
            <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{celebrationMessage}</span>
          </span>
          <button
            type="button"
            onClick={onDismissCelebration}
            aria-label="Kutlama mesajını kapat"
            className="p-0.5 text-stone-500 hover:text-stone-900 dark:hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* 4 Core KPI Numbers */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <div className="text-[11px] font-medium text-stone-500 dark:text-zinc-400">Kalan Gün / Vakit</div>
          <div className="text-lg font-extrabold text-stone-900 dark:text-zinc-100 tabular-nums mt-0.5">
            {summary.remainingTrackingDays.toLocaleString('tr-TR')} gün
          </div>
          <div className="text-[11px] text-stone-500 dark:text-zinc-400 tabular-nums">
            {summary.remainingPrayerCount.toLocaleString('tr-TR')} vakit kaldı
          </div>
        </div>

        <div>
          <div className="text-[11px] font-medium text-stone-500 dark:text-zinc-400">Tamamlanma</div>
          <div className={`text-lg font-extrabold tabular-nums mt-0.5 ${accentText}`}>
            %{summary.completionPercent.toFixed(1).replace('.', ',')}
          </div>
          <div className="text-[11px] text-stone-500 dark:text-zinc-400 tabular-nums">
            {summary.completedPrayerCount.toLocaleString('tr-TR')} / {summary.totalPrayerDebt.toLocaleString('tr-TR')} vakit
          </div>
        </div>

        <div>
          <div className="text-[11px] font-medium text-stone-500 dark:text-zinc-400">Seri ve Bugün</div>
          <div className="text-lg font-extrabold text-stone-900 dark:text-zinc-100 tabular-nums mt-0.5">
            {summary.currentStreakDays} gün seri
          </div>
          <div className="text-[11px] text-stone-500 dark:text-zinc-400 tabular-nums">
            Bugün {summary.todayPrayersCount} · Hafta {summary.weeklyVelocity} vakit
          </div>
        </div>

        <div>
          <div className="text-[11px] font-medium text-stone-500 dark:text-zinc-400">Tahmini Bitiş</div>
          <div className="text-lg font-extrabold text-stone-900 dark:text-zinc-100 tabular-nums mt-0.5">
            {formatDateTr(summary.estimatedFinishDateIso)}
          </div>
          <div className="text-[11px] text-stone-500 dark:text-zinc-400 tabular-nums">
            Günde {summary.dailyTarget} set hızla
          </div>
        </div>
      </div>

      {/* 7-Day Activity Strip + Prayer Breakdown */}
      <div className={`grid grid-cols-1 lg:grid-cols-12 gap-5 border-t pt-4 ${subDivider}`}>
        <div className="lg:col-span-5 flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-stone-900 dark:text-zinc-100">Son 7 Gün</span>
            <span className="text-[11px] text-stone-500 dark:text-zinc-400 tabular-nums">
              Toplam {summary.weeklyVelocity} vakit
            </span>
          </div>
          <div className="grid grid-cols-7 gap-2 items-end h-20 pt-2">
            {summary.last7Days.map((day) => {
              const heightPct = day.count === 0 ? 8 : Math.max(18, Math.round((day.count / maxDayBar) * 100));
              const active = day.count > 0;
              return (
                <div key={day.dateKey} className="flex flex-col items-center gap-1 h-full justify-end">
                  <span className="text-[10px] font-semibold tabular-nums text-stone-500 dark:text-zinc-400">
                    {day.count > 0 ? day.count : ''}
                  </span>
                  <div className="w-full max-w-[26px] flex-1 flex items-end justify-center">
                    <div
                      className={`w-full rounded-t transition-all duration-200 ${
                        active ? accentFill : 'bg-stone-200 dark:bg-zinc-800'
                      }`}
                      style={{ height: `${heightPct}%` }}
                      title={`${day.label}: ${day.count} vakit`}
                    />
                  </div>
                  <span
                    className={`text-[10px] font-medium whitespace-nowrap ${
                      day.label === 'Bugün' ? `font-bold ${accentText}` : 'text-stone-500 dark:text-zinc-400'
                    }`}
                  >
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-7 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-stone-900 dark:text-zinc-100">Vakit Bazlı İlerleme</span>
            <span className="text-[11px] text-stone-500 dark:text-zinc-400 tabular-nums">
              Her vakitten {summary.totalDebtDays.toLocaleString('tr-TR')} adet
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 pt-0.5">
            {summary.prayerBreakdown.map((item) => (
              <div key={item.prayer} className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-stone-800 dark:text-zinc-200">{item.label}</span>
                  <span className="tabular-nums text-stone-500 dark:text-zinc-400">
                    {item.completed} / {item.total}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-stone-200 dark:bg-zinc-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-200 ${accentFill}`}
                    style={{ width: `${Math.round(item.ratio * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Milestones */}
      <div className={`border-t pt-4 flex flex-col gap-2.5 ${subDivider}`}>
        <span className="text-xs font-bold text-stone-900 dark:text-zinc-100">Yolculuk Durakları</span>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {summary.milestones.map((m) => (
            <div key={m.targetDays} className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-xs gap-2">
                <span className="font-semibold text-stone-800 dark:text-zinc-200 truncate">{m.label}</span>
                <span className={`tabular-nums whitespace-nowrap ${m.reached ? accentText : 'text-stone-500 dark:text-zinc-400'}`}>
                  {m.reached ? 'Tamamlandı' : `${m.remainingDays} gün kaldı`}
                </span>
              </div>
              <div className="w-full h-2 bg-stone-200 dark:bg-zinc-800 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-200 ${accentFill}`}
                  style={{ width: `${Math.round(m.ratio * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Debt Inputs & Quick Actions */}
      <div className={`border-t pt-4 flex flex-wrap items-center justify-between gap-3 ${subDivider}`}>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onCompleteNextDay}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${accentBg}`}
          >
            <CheckCheck className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Gün {nextIncompleteDay} ({summary.dailyTarget}&apos;lü Seti) Tamamla</span>
          </button>

          <button
            type="button"
            onClick={onUndo}
            disabled={history.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-stone-800 dark:text-zinc-200 bg-white dark:bg-zinc-800 border border-stone-300 dark:border-zinc-600 rounded-md hover:bg-stone-50 dark:hover:bg-zinc-700 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
          >
            <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Geri Al</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setNoteDay(nextIncompleteDay);
              setDrawerOpen(drawerOpen === 'notes' ? null : 'notes');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-stone-800 dark:text-zinc-200 bg-white dark:bg-zinc-800 border border-stone-300 dark:border-zinc-600 rounded-md hover:bg-stone-50 dark:hover:bg-zinc-700 cursor-pointer whitespace-nowrap"
          >
            <NotebookPen className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Notlar</span>
          </button>

          <button
            type="button"
            onClick={() => setDrawerOpen(drawerOpen === 'history' ? null : 'history')}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-stone-800 dark:text-zinc-200 bg-white dark:bg-zinc-800 border border-stone-300 dark:border-zinc-600 rounded-md hover:bg-stone-50 dark:hover:bg-zinc-700 cursor-pointer whitespace-nowrap"
          >
            <History className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Geçmiş ({history.length})</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <form onSubmit={handleJumpSubmit} className="inline-flex items-center gap-1">
            <input
              type="number"
              min={1}
              max={summary.totalTrackingDays}
              value={jumpValue}
              onChange={(e) => setJumpValue(e.target.value)}
              placeholder={`Gün 1–${summary.totalTrackingDays}`}
              aria-label="Güne atla"
              className="w-28 px-2.5 py-1.5 text-xs tabular-nums bg-white dark:bg-zinc-800 text-stone-900 dark:text-zinc-100 border border-stone-300 dark:border-zinc-600 rounded-md"
            />
            <button
              type="submit"
              aria-label="Belirtilen güne git"
              className="p-1.5 rounded-md border border-stone-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 text-stone-700 dark:text-zinc-200 hover:bg-stone-50 dark:hover:bg-zinc-700 cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </form>

          <button
            type="button"
            onClick={() => {
              onExportBackup();
              setBackupNotice('JSON yedek indirildi');
              window.setTimeout(() => setBackupNotice(null), 2600);
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-stone-800 dark:text-zinc-200 bg-white dark:bg-zinc-800 border border-stone-300 dark:border-zinc-600 rounded-md hover:bg-stone-50 dark:hover:bg-zinc-700 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>JSON Yedek</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-stone-800 dark:text-zinc-200 bg-white dark:bg-zinc-800 border border-stone-300 dark:border-zinc-600 rounded-md hover:bg-stone-50 dark:hover:bg-zinc-700 cursor-pointer whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Geri Yükle</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>
      </div>

      {backupNotice && (
        <div role="status" className={`text-xs font-semibold ${accentText}`}>
          {backupNotice}
        </div>
      )}

      {/* Expandable Inline Drawer for Notes or History */}
      {drawerOpen === 'notes' && (
        <div className={`border-t pt-4 flex flex-col gap-3 ${subDivider}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-stone-900 dark:text-zinc-100">
              <span>Gün Notu</span>
              <input
                type="number"
                min={1}
                max={summary.totalTrackingDays}
                value={noteDay}
                onChange={(e) => setNoteDay(Math.max(1, Number(e.target.value) || 1))}
                aria-label="Not günü seç"
                className="w-20 px-2 py-1 text-xs tabular-nums bg-white dark:bg-zinc-800 border border-stone-300 dark:border-zinc-600 rounded"
              />
            </div>
            <button
              type="button"
              onClick={() => setDrawerOpen(null)}
              aria-label="Not panelini kapat"
              className="p-1 text-stone-500 hover:text-stone-900 dark:hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
          <textarea
            rows={2}
            value={notes[noteDay] ?? ''}
            onChange={(e) => onSaveNote(noteDay, e.target.value)}
            placeholder={`Gün ${noteDay} için not ekleyin...`}
            className="w-full px-3 py-2 text-xs bg-white dark:bg-zinc-800 text-stone-900 dark:text-zinc-100 border border-stone-300 dark:border-zinc-600 rounded-md"
          />
        </div>
      )}

      {drawerOpen === 'history' && (
        <div className={`border-t pt-4 flex flex-col gap-2 max-h-48 overflow-y-auto ${subDivider}`}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-stone-900 dark:text-zinc-100">Son İşlemler</span>
            <button
              type="button"
              onClick={() => setDrawerOpen(null)}
              aria-label="Geçmiş panelini kapat"
              className="p-1 text-stone-500 hover:text-stone-900 dark:hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
          {history.length === 0 ? (
            <p className="text-xs text-stone-500 dark:text-zinc-400 m-0">Henüz kayıtlı işlem yok.</p>
          ) : (
            <ul className="m-0 p-0 list-none flex flex-col gap-1.5">
              {history.slice(0, 20).map((item) => (
                <li
                  key={item.id}
                  className="text-xs text-stone-700 dark:text-zinc-300 flex items-center justify-between gap-2 border-b border-stone-200/70 dark:border-zinc-800 pb-1"
                >
                  <span>{item.summary}</span>
                  <span className="text-[11px] text-stone-400 tabular-nums whitespace-nowrap">
                    {new Date(item.timestamp).toLocaleTimeString('tr-TR', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}

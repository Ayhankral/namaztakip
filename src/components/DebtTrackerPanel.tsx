import { useMemo, useRef, useState } from 'react';
import {
  Calculator,
  CheckCheck,
  Download,
  Heart,
  History,
  Lock,
  Merge,
  NotebookPen,
  QrCode,
  RefreshCw,
  Search,
  Shield,
  Snowflake,
  Sparkles,
  Table,
  TrendingUp,
  Undo2,
  Unlock,
  Upload,
  X,
} from 'lucide-react';
import type {
  AppThemeMode,
  ChartConfig,
  FillMap,
  HistoryRecord,
  KazaTemplateSpec,
} from '../types/chart';
import { ACCENT_PRESETS, KAZA_TEMPLATES } from '../utils/chartLayout';
import {
  calculateSmartDebt,
  simulateExtraDailyPrayers,
  type DebtMetricsSummary,
} from '../utils/debtCalculator';
import {
  buildVerificationCard,
  isEncryptedBackupEnvelope,
} from '../utils/backupCrypto';
import { getDailyQuote } from '../utils/giftQuotes';

interface DebtTrackerPanelProps {
  config: ChartConfig;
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
  onCompleteNextDay: () => void;
  onUndo: () => void;
  onSaveNote: (dayNumber: number, text: string) => void;
  onJumpToDay: (dayNumber: number) => void;
  onExportBackup: (passphrase?: string) => void;
  onExportCsv: () => void;
  onImportBackup: (rawJson: string, mergeMode: boolean, passphrase?: string) => string;
}

export function DebtTrackerPanel({
  config,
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
  onCompleteNextDay,
  onUndo,
  onSaveNote,
  onJumpToDay,
  onExportBackup,
  onExportCsv,
  onImportBackup,
}: DebtTrackerPanelProps) {
  const [jumpValue, setJumpValue] = useState('');
  const [drawerOpen, setDrawerOpen] = useState<
    'gift' | 'templates' | 'calculator' | 'heatmap' | 'backup' | 'history' | 'notes' | null
  >(null);
  const [noteDay, setNoteDay] = useState(nextIncompleteDay);
  const [quoteOffset, setQuoteOffset] = useState(0);
  const [backupNotice, setBackupNotice] = useState<string | null>(null);
  const [backupPassphrase, setBackupPassphrase] = useState('');
  const [importMergeMode, setImportMergeMode] = useState(true);
  const [selectedHeatDate, setSelectedHeatDate] = useState<string | null>(null);
  const [showVerifyCard, setShowVerifyCard] = useState(false);

  // Smart Calculator state
  const [calcAge, setCalcAge] = useState(26);
  const [calcPuberty, setCalcPuberty] = useState(14);
  const [calcRegularYears, setCalcRegularYears] = useState(2);
  const [calcTravelDays, setCalcTravelDays] = useState(0);
  const [calcCustomDeduct, setCalcCustomDeduct] = useState(0);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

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

  const accentText =
    config.themeMode === 'emerald'
      ? 'text-[#14532D] dark:text-emerald-300'
      : config.themeMode === 'midnight'
        ? 'text-[#F0ABBF]'
        : isRose
          ? 'text-[#881337] dark:text-rose-300'
          : 'text-[#14532D] dark:text-emerald-400';

  const cardSurface =
    config.themeMode === 'midnight'
      ? 'bg-[#161B24] border-[#2B3445] text-zinc-100'
      : config.themeMode === 'emerald'
        ? 'bg-[#FCFEFC] border-[#CDE0D2] text-stone-900'
        : config.themeMode === 'rose'
          ? 'bg-[#FFFCFB] border-[#E7D8D6] text-stone-900'
          : isDarkTheme
            ? 'bg-zinc-900 border-zinc-700 text-zinc-100'
            : 'bg-[#FBF9F5] border-stone-200 text-stone-900';

  const subDivider =
    config.themeMode === 'midnight'
      ? 'border-[#2B3445]'
      : config.themeMode === 'emerald'
        ? 'border-[#CDE0D2]'
        : config.themeMode === 'rose'
          ? 'border-[#E7D8D6]'
          : isDarkTheme
            ? 'border-zinc-700'
            : 'border-stone-200';

  const softInset =
    config.themeMode === 'midnight'
      ? 'bg-[#1E2532] border-[#2B3445]'
      : config.themeMode === 'emerald'
        ? 'bg-[#EEF5F0] border-[#CDE0D2]'
        : config.themeMode === 'rose'
          ? 'bg-[#FAF2F1] border-[#ECDAD7]'
          : isDarkTheme
            ? 'bg-zinc-800/70 border-zinc-700'
            : 'bg-stone-100/80 border-stone-200';

  const dailyQuote = getDailyQuote(new Date(), quoteOffset);
  const maxDayBar = Math.max(1, ...summary.last7Days.map((d) => d.count));

  const simulations = useMemo(
    () =>
      simulateExtraDailyPrayers({
        remainingPrayers: summary.remainingPrayerCount,
        dailyTargetPrayers: summary.dailyTarget * summary.prayersPerDay,
      }),
    [summary.remainingPrayerCount, summary.dailyTarget, summary.prayersPerDay],
  );

  const calcResult = useMemo(
    () =>
      calculateSmartDebt({
        currentAge: calcAge,
        pubertyAge: calcPuberty,
        regularYears: calcRegularYears,
        travelDays: calcTravelDays,
        customDeductionDays: calcCustomDeduct,
        dailyTargetSlots: config.dailyTarget,
        includeVitir: config.includeVitir,
      }),
    [calcAge, calcPuberty, calcRegularYears, calcTravelDays, calcCustomDeduct, config.dailyTarget, config.includeVitir],
  );

  const verificationCard = useMemo(
    () =>
      buildVerificationCard({
        totalDebtDays: config.totalDebtDays,
        dailyTarget: config.dailyTarget,
        includeVitir: config.includeVitir,
        fills,
        markTimestamps,
        notes,
      }),
    [config.totalDebtDays, config.dailyTarget, config.includeVitir, fills, markTimestamps, notes],
  );

  const activeHeatCell =
    summary.heatmapCells.find((c) => c.dateKey === selectedHeatDate) ??
    summary.heatmapCells[summary.heatmapCells.length - 1];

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
        const raw = String(reader.result ?? '');
        if (isEncryptedBackupEnvelope(raw) && !backupPassphrase.trim()) {
          setBackupNotice('Bu dosya şifreli. Önce yukarıdaki şifre alanını doldurun.');
          return;
        }
        const message = onImportBackup(raw, importMergeMode, backupPassphrase);
        setBackupNotice(message);
      } catch (err) {
        setBackupNotice(err instanceof Error ? err.message : 'Geçersiz yedek dosyası');
      }
      window.setTimeout(() => setBackupNotice(null), 4500);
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
    { id: 'midnight', label: 'Zarif Gece' },
    { id: 'emerald', label: 'Zümrüt' },
    { id: 'paper', label: 'Kağıt A4' },
    { id: 'light', label: 'Açık' },
    { id: 'dark', label: 'Koyu' },
  ];

  const ownerDisplay = config.ownerName.trim() || 'Nazdar';
  const showGiftCard = config.showGiftBanner && !config.lockDedication;

  const paceBanner =
    summary.weeklyPaceStatus === 'ahead'
      ? {
          text: 'Harika tempo! Haftalık hedefin üzerindesin.',
          color: 'text-emerald-700 dark:text-emerald-300 border-emerald-300/70 bg-emerald-50/70 dark:bg-emerald-950/30',
        }
      : summary.weeklyPaceStatus === 'on_track'
        ? {
            text: 'Dengeli ilerleyiş · Haftalık hedefine ulaştın.',
            color: `${accentText} ${softInset}`,
          }
        : {
            text: `Nazik hatırlatma: Haftalık hedefe ${Math.max(0, Math.round(config.weeklyGoalMinPrayers - summary.weeklyVelocity))} vakit kaldı.`,
            color: 'text-amber-800 dark:text-amber-300 border-amber-300/70 bg-amber-50/70 dark:bg-amber-950/30',
          };

  // Organize 84 heatmap cells into 12 columns x 7 rows
  const heatColumns = useMemo(() => {
    const cols: (typeof summary.heatmapCells)[] = [];
    for (let i = 0; i < summary.heatmapCells.length; i += 7) {
      cols.push(summary.heatmapCells.slice(i, i + 7));
    }
    return cols;
  }, [summary.heatmapCells]);

  const maxHeat = Math.max(1, ...summary.heatmapCells.map((c) => c.count));

  return (
    <section
      aria-label="Kaza borcu hesabı ve hızlı işlemler"
      className={`no-print border rounded-xl p-5 flex flex-col gap-5 ${cardSurface}`}
    >
      {/* Backup Reminder Banner */}
      {backupOverdue && (
        <div className="rounded-lg border border-amber-400/60 bg-amber-50/80 dark:bg-amber-950/30 px-3.5 py-2 flex items-center justify-between gap-2 text-xs text-amber-900 dark:text-amber-200">
          <span className="inline-flex items-center gap-2 font-semibold">
            <Shield className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Yedekleme hatırlatması: Düzenli olarak şifreli JSON yedeğinizi almayı unutmayın.</span>
          </span>
          <button
            type="button"
            onClick={() => setDrawerOpen('backup')}
            className="text-xs font-bold underline underline-offset-2 whitespace-nowrap cursor-pointer"
          >
            Yedekle
          </button>
        </div>
      )}

      {/* Gift Dedication Header Strip */}
      {showGiftCard && (
        <div className={`rounded-lg border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${softInset}`}>
          <div className="flex items-start gap-2.5 min-w-0">
            <Heart className={`w-4 h-4 shrink-0 mt-0.5 ${accentText}`} aria-hidden="true" />
            <div className="min-w-0">
              <div className="text-xs font-bold leading-snug">
                {ownerDisplay} için hazırlandı
                {config.senderName.trim() && (
                  <span className="font-normal opacity-75">
                    {' '}· Sevgiyle, {config.senderName.trim()}
                  </span>
                )}
              </div>
              {config.dedicationMessage.trim() && (
                <p className="text-xs opacity-85 mt-0.5 m-0 italic leading-relaxed">
                  &ldquo;{config.dedicationMessage.trim()}&rdquo;
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(drawerOpen === 'gift' ? null : 'gift')}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-stone-800 dark:text-zinc-100 bg-white dark:bg-zinc-900 border border-stone-300 dark:border-zinc-600 rounded-md hover:bg-stone-50 dark:hover:bg-zinc-800 cursor-pointer whitespace-nowrap"
            >
              <span>Hediye &amp; Tema</span>
            </button>
          </div>
        </div>
      )}

      {/* Inline Gift + Title + Accent Editor */}
      {drawerOpen === 'gift' && (
        <div className={`border rounded-lg p-4 flex flex-col gap-3 ${softInset}`}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold">Hediye, Başlık ve Renk Seçimi</span>
            <button
              type="button"
              onClick={() => setDrawerOpen(null)}
              aria-label="Hediye düzenleyiciyi kapat"
              className="p-1 opacity-70 hover:opacity-100 cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium opacity-75">Uygulama Başlığı</span>
              <input
                type="text"
                value={config.customAppTitle}
                onChange={(e) => onUpdateConfig({ customAppTitle: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-zinc-900 text-stone-900 dark:text-zinc-100 border border-stone-300 dark:border-zinc-600 rounded-md"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium opacity-75">Hediye Edilen Kişi</span>
              <input
                type="text"
                disabled={config.lockDedication}
                value={config.ownerName}
                onChange={(e) => onUpdateConfig({ ownerName: e.target.value })}
                placeholder="Nazdar"
                className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-zinc-900 text-stone-900 dark:text-zinc-100 border border-stone-300 dark:border-zinc-600 rounded-md disabled:opacity-50"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium opacity-75">Gönderen Adı</span>
              <input
                type="text"
                disabled={config.lockDedication}
                value={config.senderName}
                onChange={(e) => onUpdateConfig({ senderName: e.target.value })}
                placeholder="Adınız"
                className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-zinc-900 text-stone-900 dark:text-zinc-100 border border-stone-300 dark:border-zinc-600 rounded-md disabled:opacity-50"
              />
            </label>
          </div>
          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-medium opacity-75">İthaf Mesajı</span>
            <textarea
              rows={2}
              disabled={config.lockDedication}
              value={config.dedicationMessage}
              onChange={(e) => onUpdateConfig({ dedicationMessage: e.target.value })}
              className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-zinc-900 text-stone-900 dark:text-zinc-100 border border-stone-300 dark:border-zinc-600 rounded-md disabled:opacity-50"
            />
          </label>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold opacity-75">Özel Vurgu:</span>
              <button
                type="button"
                onClick={() => onUpdateConfig({ customAccentHex: null })}
                className="px-2 py-1 text-[11px] font-semibold border border-stone-300 dark:border-zinc-600 rounded bg-white dark:bg-zinc-900 cursor-pointer"
              >
                Oto
              </button>
              {ACCENT_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  title={preset.label}
                  onClick={() => onUpdateConfig({ customAccentHex: preset.hex })}
                  className={`w-6 h-6 rounded-full cursor-pointer ${
                    config.customAccentHex === preset.hex ? 'ring-2 ring-offset-2 ring-stone-900 dark:ring-white' : ''
                  }`}
                  style={{ backgroundColor: preset.hex }}
                />
              ))}
            </div>
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={config.lockDedication}
                onChange={(e) => onUpdateConfig({ lockDedication: e.target.checked })}
              />
              <span>Mesajı kilitle/gizle</span>
            </label>
          </div>
        </div>
      )}

      {/* Daily Serene Quote */}
      {config.showDailyQuote && (
        <div className="flex items-start justify-between gap-3 px-1">
          <div className="min-w-0">
            <p className="font-serif text-sm m-0 leading-relaxed opacity-90">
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

      {/* Weekly Pace Coach Strip */}
      <div className={`rounded-lg border px-3.5 py-2 flex items-center justify-between gap-3 text-xs font-semibold ${paceBanner.color}`}>
        <span className="inline-flex items-center gap-2">
          <TrendingUp className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{paceBanner.text}</span>
        </span>
        <span className="tabular-nums whitespace-nowrap opacity-80">
          {summary.weeklyVelocity} / {config.weeklyGoalMinPrayers} haftalık
        </span>
      </div>

      {/* Top Math Summary + 6-Theme Bar */}
      <div className={`flex flex-col gap-3 border-t border-b py-4 ${subDivider}`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold m-0 inline-flex items-center gap-1.5">
              <span>Borç Hesabı ve Takip Paneli</span>
              {config.debtLocked && <Lock className="w-3.5 h-3.5 opacity-70" aria-label="Borç kilitli" />}
            </h2>
            <p className="text-xs opacity-75 mt-1 m-0 tabular-nums">
              <strong>{summary.totalDebtDays.toLocaleString('tr-TR')}</strong> gün borç ÷ günde{' '}
              <strong>{summary.dailyTarget}</strong> kaza ={' '}
              <strong className={accentText}>
                {summary.fullTrackingDays} tam gün
                {summary.remainderDebtDays > 0 ? ` + ${summary.remainderDebtDays} gün küsurat` : ''}
              </strong>{' '}
              (toplam {summary.totalTrackingDays} satır · {summary.totalPrayerDebt.toLocaleString('tr-TR')} vakit)
            </p>
          </div>
          <button
            type="button"
            onClick={() => onUpdateConfig({ largeText: !config.largeText })}
            aria-pressed={config.largeText}
            className="px-3 py-1.5 text-xs font-semibold rounded-md border border-stone-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 text-stone-800 dark:text-zinc-200 cursor-pointer self-start md:self-auto"
          >
            {config.largeText ? 'Normal Punto' : 'Büyük Punto'}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {themeOptions.map((opt) => {
            const active = config.themeMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onUpdateConfig({ themeMode: opt.id })}
                aria-pressed={active}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'text-white border-transparent'
                    : 'bg-white/70 dark:bg-zinc-800 text-stone-700 dark:text-zinc-300 border-stone-300/80 dark:border-zinc-700'
                }`}
                style={active ? { backgroundColor: accentButtonBg } : undefined}
              >
                {opt.label}
              </button>
            );
          })}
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
            className="p-0.5 opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* 4 Core KPI Numbers */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <div className="text-[11px] font-medium opacity-70">Kalan Gün / Vakit</div>
          <div className="text-lg font-extrabold tabular-nums mt-0.5">
            {summary.remainingTrackingDays.toLocaleString('tr-TR')} gün
          </div>
          <div className="text-[11px] opacity-65 tabular-nums">
            {summary.remainingPrayerCount.toLocaleString('tr-TR')} vakit kaldı
          </div>
        </div>
        <div>
          <div className="text-[11px] font-medium opacity-70">Tamamlanma</div>
          <div className={`text-lg font-extrabold tabular-nums mt-0.5 ${accentText}`}>
            %{summary.completionPercent.toFixed(1).replace('.', ',')}
          </div>
          <div className="text-[11px] opacity-65 tabular-nums">
            {summary.completedPrayerCount.toLocaleString('tr-TR')} / {summary.totalPrayerDebt.toLocaleString('tr-TR')} vakit
          </div>
        </div>
        <div>
          <div className="text-[11px] font-medium opacity-70">Seri ve Dondurma</div>
          <div className="text-lg font-extrabold tabular-nums mt-0.5">
            {summary.currentStreakDays} gün seri
          </div>
          <div className="text-[11px] opacity-65 tabular-nums">
            Bugün {summary.todayPrayersCount} · Dondurma hakkı: {summary.remainingFreezesCount}
          </div>
        </div>
        <div>
          <div className="text-[11px] font-medium opacity-70">Tahmini Bitiş</div>
          <div className="text-lg font-extrabold tabular-nums mt-0.5">
            {formatDateTr(summary.estimatedFinishDateIso)}
          </div>
          <div className="text-[11px] opacity-65 tabular-nums">
            Günde {summary.dailyTarget} set hızla
          </div>
        </div>
      </div>

      {/* 7-Day Activity Strip + Prayer Breakdown */}
      <div className={`grid grid-cols-1 lg:grid-cols-12 gap-5 border-t pt-4 ${subDivider}`}>
        <div className="lg:col-span-5 flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold">Son 7 Gün</span>
            <span className="text-[11px] opacity-65 tabular-nums">Toplam {summary.weeklyVelocity} vakit</span>
          </div>
          <div className="grid grid-cols-7 gap-2 items-end h-20 pt-2">
            {summary.last7Days.map((day) => {
              const heightPct = day.count === 0 ? 8 : Math.max(18, Math.round((day.count / maxDayBar) * 100));
              const active = day.count > 0;
              return (
                <div key={day.dateKey} className="flex flex-col items-center gap-1 h-full justify-end">
                  <span className="text-[10px] font-semibold tabular-nums opacity-65">
                    {day.count > 0 ? day.count : ''}
                  </span>
                  <div className="w-full max-w-[26px] flex-1 flex items-end justify-center">
                    <div
                      className={`w-full rounded-t transition-all duration-200 ${active ? '' : 'bg-stone-200 dark:bg-zinc-800'}`}
                      style={{
                        height: `${heightPct}%`,
                        backgroundColor: active ? accentHex : undefined,
                      }}
                    />
                  </div>
                  <span className={`text-[10px] font-medium whitespace-nowrap ${day.label === 'Bugün' ? `font-bold ${accentText}` : 'opacity-65'}`}>
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-7 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold">Vakit Bazlı İlerleme</span>
            <span className="text-[11px] opacity-65 tabular-nums">
              Her vakitten {summary.totalDebtDays.toLocaleString('tr-TR')} adet
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 pt-0.5">
            {summary.prayerBreakdown.map((item) => (
              <div key={item.prayer} className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold">{item.label}</span>
                  <span className="tabular-nums opacity-65">
                    {item.completed} / {item.total}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-stone-200 dark:bg-zinc-800 rounded-full overflow-hidden">
                  <div
                    className="h-full transition-all duration-200"
                    style={{ width: `${Math.round(item.ratio * 100)}%`, backgroundColor: accentHex }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Primary Action Toolbar */}
      <div className={`border-t pt-4 flex flex-wrap items-center justify-between gap-2.5 ${subDivider}`}>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onCompleteNextDay}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md text-white transition-opacity hover:opacity-90 cursor-pointer whitespace-nowrap"
            style={{ backgroundColor: accentButtonBg }}
          >
            <CheckCheck className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Gün {nextIncompleteDay} ({summary.dailyTarget}&apos;lü Seti) Tamamla</span>
          </button>

          <button
            type="button"
            onClick={onUndo}
            disabled={history.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-white dark:bg-zinc-800 text-stone-800 dark:text-zinc-200 border border-stone-300 dark:border-zinc-600 rounded-md disabled:opacity-40 cursor-pointer whitespace-nowrap"
          >
            <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Geri Al</span>
          </button>

          <button
            type="button"
            onClick={() => setDrawerOpen(drawerOpen === 'templates' ? null : 'templates')}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-white dark:bg-zinc-800 text-stone-800 dark:text-zinc-200 border border-stone-300 dark:border-zinc-600 rounded-md cursor-pointer whitespace-nowrap"
          >
            <span>Şablonlar</span>
          </button>

          <button
            type="button"
            onClick={() => setDrawerOpen(drawerOpen === 'calculator' ? null : 'calculator')}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-white dark:bg-zinc-800 text-stone-800 dark:text-zinc-200 border border-stone-300 dark:border-zinc-600 rounded-md cursor-pointer whitespace-nowrap"
          >
            <Calculator className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Hesaplayıcı &amp; Simülatör</span>
          </button>

          <button
            type="button"
            onClick={() => setDrawerOpen(drawerOpen === 'heatmap' ? null : 'heatmap')}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-white dark:bg-zinc-800 text-stone-800 dark:text-zinc-200 border border-stone-300 dark:border-zinc-600 rounded-md cursor-pointer whitespace-nowrap"
          >
            <Snowflake className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Isı Haritası</span>
          </button>

          <button
            type="button"
            onClick={() => setDrawerOpen(drawerOpen === 'backup' ? null : 'backup')}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-white dark:bg-zinc-800 text-stone-800 dark:text-zinc-200 border border-stone-300 dark:border-zinc-600 rounded-md cursor-pointer whitespace-nowrap"
          >
            <Shield className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Yedek &amp; Doğrula</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setNoteDay(nextIncompleteDay);
              setDrawerOpen(drawerOpen === 'notes' ? null : 'notes');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-white dark:bg-zinc-800 text-stone-800 dark:text-zinc-200 border border-stone-300 dark:border-zinc-600 rounded-md cursor-pointer whitespace-nowrap"
          >
            <NotebookPen className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Notlar</span>
          </button>

          <button
            type="button"
            onClick={() => setDrawerOpen(drawerOpen === 'history' ? null : 'history')}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-white dark:bg-zinc-800 text-stone-800 dark:text-zinc-200 border border-stone-300 dark:border-zinc-600 rounded-md cursor-pointer whitespace-nowrap"
          >
            <History className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Geçmiş ({history.length})</span>
          </button>
        </div>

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
            className="p-1.5 rounded-md border border-stone-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 cursor-pointer"
          >
            <Search className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </form>
      </div>

      {/* Templates Drawer */}
      {drawerOpen === 'templates' && (
        <div className={`border rounded-lg p-4 flex flex-col gap-3 ${softInset}`}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold">Hazır Şablonlar &amp; Borç Kilidi</span>
            <button
              type="button"
              onClick={() => onUpdateConfig({ debtLocked: !config.debtLocked })}
              className="inline-flex items-center gap-1 text-xs font-semibold cursor-pointer"
            >
              {config.debtLocked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
              <span>{config.debtLocked ? 'Kilidi Aç' : 'Borcu Kilitle'}</span>
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {KAZA_TEMPLATES.map((tpl) => {
              const selected =
                config.totalDebtDays === tpl.totalDebtDays &&
                config.dailyTarget === tpl.dailyTarget &&
                config.debtLocked === tpl.locksDebt;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  disabled={config.debtLocked && tpl.id !== 'custom_locked'}
                  onClick={() => {
                    onApplyTemplate(tpl);
                    setBackupNotice(`${tpl.label} uygulandı.`);
                    window.setTimeout(() => setBackupNotice(null), 2500);
                  }}
                  className={`text-left p-3 rounded-lg border transition-colors cursor-pointer disabled:opacity-50 ${
                    selected
                      ? 'bg-white dark:bg-zinc-900 border-stone-900 dark:border-white'
                      : 'bg-white/70 dark:bg-zinc-900/70 border-stone-300/70 dark:border-zinc-700'
                  }`}
                >
                  <div className="text-xs font-extrabold">{tpl.label}</div>
                  <div className="text-[11px] opacity-70 mt-0.5">{tpl.description}</div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Smart Kaza Calculator & +1/+2/+3/+5 Simulator Drawer */}
      {drawerOpen === 'calculator' && (
        <div className={`border rounded-lg p-4 flex flex-col gap-4 ${softInset}`}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold">Akıllı Kaza Hesaplayıcı &amp; Simülatör</span>
            <button type="button" onClick={() => setDrawerOpen(null)} className="p-1 opacity-70 hover:opacity-100 cursor-pointer">
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            <label className="flex flex-col gap-1">
              <span className="text-[11px] opacity-75">Yaş</span>
              <input type="number" value={calcAge} onChange={(e) => setCalcAge(Number(e.target.value) || 0)} className="px-2 py-1.5 text-xs bg-white dark:bg-zinc-900 border border-stone-300 dark:border-zinc-600 rounded" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[11px] opacity-75">Buluğ Yaşı</span>
              <input type="number" value={calcPuberty} onChange={(e) => setCalcPuberty(Number(e.target.value) || 0)} className="px-2 py-1.5 text-xs bg-white dark:bg-zinc-900 border border-stone-300 dark:border-zinc-600 rounded" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[11px] opacity-75">Düzenli Yıl</span>
              <input type="number" step="0.5" value={calcRegularYears} onChange={(e) => setCalcRegularYears(Number(e.target.value) || 0)} className="px-2 py-1.5 text-xs bg-white dark:bg-zinc-900 border border-stone-300 dark:border-zinc-600 rounded" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[11px] opacity-75">Yolculuk (gün)</span>
              <input type="number" value={calcTravelDays} onChange={(e) => setCalcTravelDays(Number(e.target.value) || 0)} className="px-2 py-1.5 text-xs bg-white dark:bg-zinc-900 border border-stone-300 dark:border-zinc-600 rounded" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[11px] opacity-75">Özel Düşüm</span>
              <input type="number" value={calcCustomDeduct} onChange={(e) => setCalcCustomDeduct(Number(e.target.value) || 0)} className="px-2 py-1.5 text-xs bg-white dark:bg-zinc-900 border border-stone-300 dark:border-zinc-600 rounded" />
            </label>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-700 rounded-lg p-3">
            <div className="text-xs">
              <strong className={accentText}>
                Net Tahmini Borç: {calcResult.netDebtDays.toLocaleString('tr-TR')} gün ({calcResult.totalPrayers.toLocaleString('tr-TR')} vakit)
              </strong>
              <div className="text-[11px] opacity-70 mt-0.5 tabular-nums">
                Brüt {calcResult.grossDays} gün − {calcResult.deductedDays} gün düşüm · {calcResult.trackingDays} takip satırı
              </div>
            </div>
            <button
              type="button"
              disabled={config.debtLocked || calcResult.netDebtDays < 1}
              onClick={() => {
                onUpdateConfig({ totalDebtDays: calcResult.netDebtDays });
                setBackupNotice(`Toplam borç ${calcResult.netDebtDays} gün olarak güncellendi.`);
                window.setTimeout(() => setBackupNotice(null), 3000);
              }}
              className="px-3 py-1.5 text-xs font-semibold text-white rounded-md cursor-pointer disabled:opacity-40 whitespace-nowrap"
              style={{ backgroundColor: accentButtonBg }}
            >
              {config.debtLocked ? 'Borç Kilitli' : 'Plana Uygula'}
            </button>
          </div>

          <div>
            <div className="text-xs font-bold mb-2">&ldquo;Günde +1 vakit eklersem ne kadar erken biter?&rdquo;</div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {simulations.map((sim) => (
                <div key={sim.extraPrayersPerDay} className="bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-700 rounded-lg p-2.5 text-xs">
                  <div className={`font-extrabold ${accentText}`}>+{sim.extraPrayersPerDay} vakit / gün</div>
                  <div className="font-bold mt-0.5 tabular-nums">{sim.daysSaved} gün erken</div>
                  <div className="text-[10.5px] opacity-65 tabular-nums">{formatDateTr(sim.estimatedDateIso)}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 12-Week Heatmap Calendar + Islamic Highlights + Streak Freeze */}
      {drawerOpen === 'heatmap' && (
        <div className={`border rounded-lg p-4 flex flex-col gap-3 ${softInset}`}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold">12 Haftalık Isı Haritası · Ramazan, Kandil &amp; Cuma</span>
            <span className="text-[11px] font-bold text-sky-700 dark:text-sky-300 tabular-nums">
              Seri Dondurma Hakkı: {summary.remainingFreezesCount}
            </span>
          </div>

          <div className="overflow-x-auto pb-1">
            <div className="inline-flex gap-1">
              {heatColumns.map((col, ci) => (
                <div key={ci} className="flex flex-col gap-1">
                  {col.map((cell) => {
                    const isSelected = activeHeatCell?.dateKey === cell.dateKey;
                    const ratio = cell.count / maxHeat;
                    const bg = cell.isFrozen
                      ? '#0284C7'
                      : cell.count <= 0
                        ? isDarkTheme
                          ? '#27272A'
                          : '#EAE5E3'
                        : accentHex;
                    const opacity = cell.isFrozen || cell.count <= 0 ? 1 : ratio >= 0.7 ? 1 : ratio >= 0.4 ? 0.7 : 0.42;
                    const specialBorder =
                      cell.specialKind === 'kandil' || cell.specialKind === 'bayram'
                        ? '2px solid #D97706'
                        : cell.specialKind === 'ramazan'
                          ? '2px solid #059669'
                          : cell.isFriday
                            ? `1.5px solid ${accentHex}`
                            : isDarkTheme
                              ? '1px solid #353F52'
                              : '1px solid #D9D2CF';

                    return (
                      <button
                        key={cell.dateKey}
                        type="button"
                        onClick={() => setSelectedHeatDate(cell.dateKey)}
                        title={`${cell.displayDate}: ${cell.count} vakit${cell.specialLabel ? ` · ${cell.specialLabel}` : ''}`}
                        className="w-5 h-5 rounded cursor-pointer transition-transform hover:scale-110"
                        style={{
                          backgroundColor: bg,
                          opacity,
                          border: isSelected
                            ? isDarkTheme
                              ? '2px solid #F4F4F5'
                              : '2px solid #18181B'
                            : specialBorder,
                        }}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[11px] opacity-75">
            <span><strong className="text-amber-600">□</strong> Kandil / Bayram</span>
            <span><strong className="text-emerald-600">□</strong> Ramazan</span>
            <span><strong className="text-sky-600">■</strong> Seri Dondurma ({streakFreezes.length})</span>
          </div>

          {activeHeatCell && (
            <div className="flex items-center justify-between gap-3 bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-700 rounded-lg p-3">
              <div className="text-xs">
                <strong className="tabular-nums">{activeHeatCell.displayDate}</strong>
                <div className="text-[11px] opacity-70">
                  {activeHeatCell.count} vakit
                  {activeHeatCell.specialLabel ? ` · ${activeHeatCell.specialLabel}` : ''}
                  {activeHeatCell.isFrozen ? ' · Seri donduruldu' : ''}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  const ok = onToggleStreakFreeze(activeHeatCell.dateKey);
                  setBackupNotice(
                    activeHeatCell.isFrozen
                      ? 'Seri dondurma kaldırıldı.'
                      : ok
                        ? 'Gün seri dondurma ile korundu.'
                        : 'Bu ayki seri dondurma hakkınız doldu.',
                  );
                  window.setTimeout(() => setBackupNotice(null), 2600);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border border-sky-400 text-sky-700 dark:text-sky-300 cursor-pointer"
              >
                <Snowflake className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{activeHeatCell.isFrozen ? 'Kaldır' : 'Dondur'}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Encrypted Backup, CSV, Diff Merge & Verification Card Drawer */}
      {drawerOpen === 'backup' && (
        <div className={`border rounded-lg p-4 flex flex-col gap-3 ${softInset}`}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold">Çevrimdışı Şifreli Yedek, Birleştirme &amp; Doğrulama</span>
            <button type="button" onClick={() => setDrawerOpen(null)} className="p-1 opacity-70 hover:opacity-100 cursor-pointer">
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="password"
              value={backupPassphrase}
              onChange={(e) => setBackupPassphrase(e.target.value)}
              placeholder="Şifreli yedek parolası (en az 4 karakter)"
              className="flex-1 px-3 py-1.5 text-xs bg-white dark:bg-zinc-900 border border-stone-300 dark:border-zinc-600 rounded-md"
            />
            <button
              type="button"
              onClick={() => {
                try {
                  onExportBackup(backupPassphrase);
                  setBackupNotice(
                    backupPassphrase.trim().length >= 4
                      ? 'Şifreli JSON yedek indirildi.'
                      : 'Düz JSON yedek indirildi.',
                  );
                } catch (err) {
                  setBackupNotice(err instanceof Error ? err.message : 'Yedek hatası');
                }
                window.setTimeout(() => setBackupNotice(null), 3200);
              }}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white rounded-md cursor-pointer whitespace-nowrap"
              style={{ backgroundColor: accentButtonBg }}
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{backupPassphrase.trim().length >= 4 ? 'Şifreli Yedek Al' : 'JSON Yedek Al'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onExportCsv();
                setBackupNotice('CSV dosyası indirildi.');
                window.setTimeout(() => setBackupNotice(null), 2600);
              }}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white dark:bg-zinc-900 border border-stone-300 dark:border-zinc-600 rounded-md cursor-pointer whitespace-nowrap"
            >
              <Table className="w-3.5 h-3.5" aria-hidden="true" />
              <span>CSV</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setImportMergeMode(true);
                  fileInputRef.current?.click();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white dark:bg-zinc-900 border border-stone-300 dark:border-zinc-600 rounded-md cursor-pointer"
              >
                <Merge className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Fark Birleştir (Diff Merge)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setImportMergeMode(false);
                  fileInputRef.current?.click();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white dark:bg-zinc-900 border border-stone-300 dark:border-zinc-600 rounded-md cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Tam Geri Yükle</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>

            <button
              type="button"
              onClick={() => setShowVerifyCard((v) => !v)}
              className={`inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer ${accentText}`}
            >
              <QrCode className="w-4 h-4" aria-hidden="true" />
              <span>Doğrulama Kartı ({verificationCard.shortCode})</span>
            </button>
          </div>

          {showVerifyCard && (
            <div className="bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-700 rounded-lg p-3.5 flex flex-col sm:flex-row items-center gap-4">
              <div className="bg-white p-2 rounded border border-stone-300 grid" style={{ gridTemplateColumns: `repeat(${verificationCard.matrix.length}, 8px)` }}>
                {verificationCard.matrix.flatMap((row, r) =>
                  row.map((on, c) => (
                    <span
                      key={`${r}-${c}`}
                      style={{
                        width: 8,
                        height: 8,
                        display: 'block',
                        backgroundColor: on ? '#18181B' : '#FFFFFF',
                      }}
                    />
                  )),
                )}
              </div>
              <div className="text-xs text-center sm:text-left">
                <div className={`text-sm font-black tracking-wider ${accentText}`}>
                  {verificationCard.shortCode}
                </div>
                <div className="font-semibold mt-0.5 tabular-nums">
                  {verificationCard.totalMarks} işaretli vakit · {verificationCard.totalNotes} gün notu
                </div>
                <div className="text-[11px] opacity-65 break-all mt-1">
                  SHA-256: {verificationCard.fingerprint.slice(0, 28)}…
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {backupNotice && (
        <div role="status" className={`text-xs font-semibold ${accentText}`}>
          {backupNotice}
        </div>
      )}

      {/* Notes Drawer */}
      {drawerOpen === 'notes' && (
        <div className={`border-t pt-4 flex flex-col gap-3 ${subDivider}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold">
              <span>Gün Notu</span>
              <input
                type="number"
                min={1}
                max={summary.totalTrackingDays}
                value={noteDay}
                onChange={(e) => setNoteDay(Math.max(1, Number(e.target.value) || 1))}
                className="w-20 px-2 py-1 text-xs tabular-nums bg-white dark:bg-zinc-800 border border-stone-300 dark:border-zinc-600 rounded"
              />
            </div>
            <button type="button" onClick={() => setDrawerOpen(null)} className="p-1 opacity-70 hover:opacity-100 cursor-pointer">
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

      {/* History Drawer */}
      {drawerOpen === 'history' && (
        <div className={`border-t pt-4 flex flex-col gap-2 max-h-48 overflow-y-auto ${subDivider}`}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold">Son İşlemler</span>
            <button type="button" onClick={() => setDrawerOpen(null)} className="p-1 opacity-70 hover:opacity-100 cursor-pointer">
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
          {history.length === 0 ? (
            <p className="text-xs opacity-65 m-0">Henüz kayıtlı işlem yok.</p>
          ) : (
            <ul className="m-0 p-0 list-none flex flex-col gap-1.5">
              {history.slice(0, 20).map((item) => (
                <li
                  key={item.id}
                  className="text-xs flex items-center justify-between gap-2 border-b border-stone-200/70 dark:border-zinc-800 pb-1"
                >
                  <span>{item.summary}</span>
                  <span className="text-[11px] opacity-55 tabular-nums whitespace-nowrap">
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

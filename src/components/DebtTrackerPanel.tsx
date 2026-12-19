import { useRef, useState } from 'react';
import {
  CheckCheck,
  Download,
  History,
  NotebookPen,
  Search,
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

interface DebtTrackerPanelProps {
  config: ChartConfig;
  summary: DebtMetricsSummary;
  history: HistoryRecord[];
  notes: Record<number, string>;
  nextIncompleteDay: number;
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
  onUpdateConfig,
  onCompleteNextDay,
  onUndo,
  onSaveNote,
  onJumpToDay,
  onExportBackup,
  onImportBackup,
}: DebtTrackerPanelProps) {
  const [jumpValue, setJumpValue] = useState('');
  const [drawerOpen, setDrawerOpen] = useState<'history' | 'notes' | null>(null);
  const [noteDay, setNoteDay] = useState(nextIncompleteDay);
  const [backupNotice, setBackupNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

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
    { id: 'paper', label: 'Kağıt' },
    { id: 'light', label: 'Açık' },
    { id: 'dark', label: 'Koyu' },
  ];

  return (
    <section
      aria-label="Kaza borcu hesabı ve hızlı işlemler"
      className="no-print bg-[#FBF9F5] dark:bg-zinc-900 border border-stone-200 dark:border-zinc-700 rounded-lg p-5 flex flex-col gap-5"
    >
      {/* Top Math Summary */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-stone-200 dark:border-zinc-700 pb-4">
        <div>
          <h2 className="text-sm font-bold text-stone-900 dark:text-zinc-100 m-0">
            Borç Hesabı ve Takip Paneli
          </h2>
          <p className="text-xs text-stone-600 dark:text-zinc-400 mt-1 m-0 tabular-nums">
            <strong className="text-stone-900 dark:text-zinc-100">{summary.totalDebtDays}</strong> gün borç ÷ günde{' '}
            <strong className="text-stone-900 dark:text-zinc-100">{summary.dailyTarget}</strong> kaza ={' '}
            <strong className="text-[#14532D] dark:text-emerald-400">
              {summary.fullTrackingDays} tam gün
              {summary.remainderDebtDays > 0 ? ` + ${summary.remainderDebtDays} gün küsurat` : ''}
            </strong>{' '}
            (toplam {summary.totalTrackingDays} takip günü)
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
                ? 'bg-[#14532D] text-white border-[#14532D]'
                : 'bg-white dark:bg-zinc-800 text-stone-800 dark:text-zinc-200 border-stone-300 dark:border-zinc-600'
            }`}
          >
            Büyük Punto
          </button>
        </div>
      </div>

      {/* 4 Core KPI Numbers */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <div className="text-[11px] font-medium text-stone-500 dark:text-zinc-400">Kalan Gün / Vakit</div>
          <div className="text-lg font-extrabold text-stone-900 dark:text-zinc-100 tabular-nums mt-0.5">
            {summary.remainingTrackingDays} gün
          </div>
          <div className="text-[11px] text-stone-500 dark:text-zinc-400 tabular-nums">
            {summary.remainingPrayerCount} vakit kaldı
          </div>
        </div>

        <div>
          <div className="text-[11px] font-medium text-stone-500 dark:text-zinc-400">Tamamlanma</div>
          <div className="text-lg font-extrabold text-[#14532D] dark:text-emerald-400 tabular-nums mt-0.5">
            %{summary.completionPercent.toFixed(1)}
          </div>
          <div className="text-[11px] text-stone-500 dark:text-zinc-400 tabular-nums">
            {summary.completedPrayerCount} / {summary.totalPrayerDebt} vakit
          </div>
        </div>

        <div>
          <div className="text-[11px] font-medium text-stone-500 dark:text-zinc-400">Seri ve Hız</div>
          <div className="text-lg font-extrabold text-stone-900 dark:text-zinc-100 tabular-nums mt-0.5">
            {summary.currentStreakDays} gün seri
          </div>
          <div className="text-[11px] text-stone-500 dark:text-zinc-400 tabular-nums">
            {summary.weeklyVelocity} vakit / hafta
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

      {/* Milestones */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {summary.milestones.map((m) => (
          <div key={m.targetDays} className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-stone-800 dark:text-zinc-200">{m.label}</span>
              <span className="tabular-nums text-stone-500 dark:text-zinc-400">
                {m.reached ? 'Tamamlandı' : `${m.remainingDays} gün kaldı`}
              </span>
            </div>
            <div className="w-full h-2 bg-stone-200 dark:bg-zinc-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#14532D] dark:bg-emerald-500 transition-all duration-200"
                style={{ width: `${Math.round(m.ratio * 100)}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Debt Inputs & Quick Actions */}
      <div className="border-t border-stone-200 dark:border-zinc-700 pt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onCompleteNextDay}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#14532D] hover:bg-[#114424] rounded-md transition-colors cursor-pointer whitespace-nowrap"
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
              className="p-1.5 rounded-md border border-stone-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 text-stone-700 dark:text-zinc-200 hover:bg-stone-50 cursor-pointer"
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
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-stone-800 dark:text-zinc-200 bg-white dark:bg-zinc-800 border border-stone-300 dark:border-zinc-600 rounded-md hover:bg-stone-50 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>JSON Yedek</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-stone-800 dark:text-zinc-200 bg-white dark:bg-zinc-800 border border-stone-300 dark:border-zinc-600 rounded-md hover:bg-stone-50 cursor-pointer whitespace-nowrap"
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
        <div role="status" className="text-xs font-semibold text-[#14532D] dark:text-emerald-400">
          {backupNotice}
        </div>
      )}

      {/* Expandable Inline Drawer for Notes or History */}
      {drawerOpen === 'notes' && (
        <div className="border-t border-stone-200 dark:border-zinc-700 pt-4 flex flex-col gap-3">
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
              className="p-1 text-stone-500 hover:text-stone-900 cursor-pointer"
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
        <div className="border-t border-stone-200 dark:border-zinc-700 pt-4 flex flex-col gap-2 max-h-48 overflow-y-auto">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-stone-900 dark:text-zinc-100">Son İşlemler</span>
            <button
              type="button"
              onClick={() => setDrawerOpen(null)}
              aria-label="Geçmiş panelini kapat"
              className="p-1 text-stone-500 hover:text-stone-900 cursor-pointer"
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

import { useState } from 'react';
import { Check, Download, FileSpreadsheet, FileText, Printer } from 'lucide-react';
import type { ChartConfig, FillMap } from '../types/chart';
import {
  generateCsv,
  generateStandaloneHtml,
  generateWordDocHtml,
  triggerDownload,
} from '../utils/chartExporters';
import { clampStartDay, clampTotalDays } from '../utils/chartLayout';

interface ExportBarProps {
  config: ChartConfig;
  fills: FillMap;
  onPrint: () => void;
}

export function ExportBar({ config, fills, onPrint }: ExportBarProps) {
  const [recentExport, setRecentExport] = useState<string | null>(null);

  const rangeSlug = `${clampStartDay(config.startDay)}-${
    clampStartDay(config.startDay) + clampTotalDays(config.totalDays) - 1
  }`;

  const flashNotice = (label: string) => {
    setRecentExport(label);
    window.setTimeout(() => {
      setRecentExport((prev) => (prev === label ? null : prev));
    }, 2600);
  };

  const handleDownloadHtml = () => {
    const html = generateStandaloneHtml(config, fills);
    triggerDownload(
      html,
      `kaza-namazi-cizelgesi-${rangeSlug}.html`,
      'text/html;charset=utf-8',
    );
    flashNotice('HTML dosyası indirildi');
  };

  const handleDownloadWord = () => {
    const doc = generateWordDocHtml(config, fills);
    triggerDownload(
      doc,
      `kaza-namazi-cizelgesi-${rangeSlug}.doc`,
      'application/msword;charset=utf-8',
    );
    flashNotice('Word (.doc) dosyası indirildi');
  };

  const handleDownloadCsv = () => {
    const csv = generateCsv(config, fills);
    triggerDownload(
      csv,
      `kaza-namazi-cizelgesi-${rangeSlug}.csv`,
      'text/csv;charset=utf-8',
    );
    flashNotice('Tablo (.csv) dosyası indirildi');
  };

  const isRose = config.themeMode === 'rose' || config.themeMode === 'midnight';
  const primaryBg =
    config.customAccentHex ??
    (isRose ? '#881337' : '#14532D');
  const noticeColor =
    config.themeMode === 'midnight'
      ? 'text-[#F0ABBF]'
      : isRose
        ? 'text-[#881337] dark:text-rose-300'
        : 'text-[#14532D] dark:text-emerald-400';

  return (
    <div className="flex flex-wrap items-center gap-2 no-print">
      <button
        type="button"
        onClick={onPrint}
        className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white rounded-md transition-opacity hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#881337]"
        style={{ backgroundColor: primaryBg }}
      >
        <Printer className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Yazdır / PDF Kaydet</span>
      </button>

      <button
        type="button"
        onClick={handleDownloadHtml}
        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-stone-800 dark:text-zinc-100 bg-white dark:bg-zinc-900 border border-stone-300 dark:border-zinc-700 hover:bg-stone-50 dark:hover:bg-zinc-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#881337]"
      >
        <Download className="w-3.5 h-3.5" aria-hidden="true" />
        <span>HTML İndir (Kapaklı)</span>
      </button>

      <button
        type="button"
        onClick={handleDownloadWord}
        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-stone-800 dark:text-zinc-100 bg-white dark:bg-zinc-900 border border-stone-300 dark:border-zinc-700 hover:bg-stone-50 dark:hover:bg-zinc-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#881337]"
      >
        <FileText className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Word (.doc)</span>
      </button>

      <button
        type="button"
        onClick={handleDownloadCsv}
        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-stone-800 dark:text-zinc-100 bg-white dark:bg-zinc-900 border border-stone-300 dark:border-zinc-700 hover:bg-stone-50 dark:hover:bg-zinc-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#881337]"
      >
        <FileSpreadsheet className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Tablo (.csv)</span>
      </button>

      {recentExport && (
        <span
          role="status"
          aria-live="polite"
          className={`inline-flex items-center gap-1.5 text-xs font-semibold pl-2 whitespace-nowrap ${noticeColor}`}
        >
          <Check className="w-3.5 h-3.5" aria-hidden="true" />
          {recentExport}
        </span>
      )}
    </div>
  );
}

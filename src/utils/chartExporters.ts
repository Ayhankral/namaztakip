import type { ChartConfig, FillMap, PagePlan } from '../types/chart';
import {
  A4_HEIGHT_MM,
  A4_WIDTH_MM,
  BOXES_PER_PRAYER,
  COLUMN_GAP_MM,
  CONT_PAGE_HEADER_MM,
  FIRST_PAGE_HEADER_MM,
  FOOTER_HEIGHT_MM,
  PAGE_MARGIN_MM,
  PRAYER_LABELS,
  PRAYER_NAMES_PLAIN,
  buildPages,
  clampStartDay,
  clampTotalDays,
  computeLayoutMetrics,
  formatDayLabel,
  getActivePrayers,
  getBoxKey,
} from './chartLayout';

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function renderHtmlDayCard(
  day: number,
  config: ChartConfig,
  fills: FillMap,
  compactMode: 'html' | 'word',
): string {
  const metrics = computeLayoutMetrics(config);
  const { spec, boxBorderMm, boxRadiusMm, prayers } = metrics;
  const label = escapeHtml(formatDayLabel(day, config.dayLabelFormat));
  const cardBorder = config.showCardBorder
    ? 'border: 0.3mm solid #111111;'
    : 'border: 0.25mm solid #d4d4d8;';

  if (compactMode === 'word') {
    const rowsHtml = prayers
      .map((prayer) => {
        const boxesHtml = Array.from({ length: BOXES_PER_PRAYER })
          .map((_, bIdx) => {
            const fill = config.printFilledBoxes ? fills[getBoxKey(day, prayer, bIdx)] : undefined;
            const bg = fill ? `background-color:${fill};` : 'background-color:#ffffff;';
            return `<td style="width:${spec.boxSizeMm}mm;height:${spec.boxSizeMm}mm;border:${boxBorderMm}mm solid #111111;padding:0;${bg}font-size:1pt;line-height:1pt;">&nbsp;</td>`;
          })
          .join(`<td style="width:${spec.boxGapMm}mm;border:none;padding:0;font-size:1pt;">&nbsp;</td>`);

        return `
          <tr style="height:${spec.rowHeightMm}mm;">
            <td style="border:none;padding:0 1.5mm 0 0;font-family:'Segoe UI',Arial,sans-serif;font-size:${spec.prayerLabelPt}pt;font-weight:700;color:#111111;vertical-align:middle;white-space:nowrap;">${escapeHtml(PRAYER_LABELS[prayer])}</td>
            <td style="border:none;padding:0;vertical-align:middle;text-align:right;">
              <table cellspacing="0" cellpadding="0" style="border-collapse:collapse;margin-left:auto;">
                <tr>${boxesHtml}</tr>
              </table>
            </td>
          </tr>`;
      })
      .join('');

    return `
      <table cellspacing="0" cellpadding="0" style="width:100%;border-collapse:collapse;${cardBorder}background:#ffffff;margin-bottom:${spec.cardGapMm}mm;">
        <tr>
          <td style="padding:${spec.cardPaddingYMm}mm ${spec.cardPaddingXMm}mm;">
            <table cellspacing="0" cellpadding="0" style="width:100%;border-collapse:collapse;">
              <tr style="height:${spec.dayHeaderHeightMm}mm;">
                <td colspan="2" style="border:none;border-bottom:0.35mm solid #111111;padding:0 0 0.8mm 0;font-family:'Segoe UI',Arial,sans-serif;font-size:${spec.dayTitlePt}pt;font-weight:800;color:#111111;vertical-align:middle;">${label}</td>
              </tr>
              ${rowsHtml}
            </table>
          </td>
        </tr>
      </table>`;
  }

  const rowsHtml = prayers
    .map((prayer) => {
      const boxesHtml = Array.from({ length: BOXES_PER_PRAYER })
        .map((_, bIdx) => {
          const fill = config.printFilledBoxes ? fills[getBoxKey(day, prayer, bIdx)] : undefined;
          const bgStyle = fill ? `background:${fill};` : 'background:#ffffff;';
          return `<span class="box" style="width:${spec.boxSizeMm}mm;height:${spec.boxSizeMm}mm;border:${boxBorderMm}mm solid #111111;border-radius:${boxRadiusMm}mm;${bgStyle}"></span>`;
        })
        .join('');

      return `
        <div class="prayer-row" style="height:${spec.rowHeightMm}mm;">
          <span class="prayer-label" style="font-size:${spec.prayerLabelPt}pt;">${escapeHtml(PRAYER_LABELS[prayer])}</span>
          <span class="box-group" style="gap:${spec.boxGapMm}mm;">${boxesHtml}</span>
        </div>`;
    })
    .join('');

  return `
    <div class="day-card" style="height:${metrics.cardHeightMm}mm;padding:${spec.cardPaddingYMm}mm ${spec.cardPaddingXMm}mm;${cardBorder}">
      <div class="day-title" style="height:${spec.dayHeaderHeightMm}mm;font-size:${spec.dayTitlePt}pt;">${label}</div>
      ${rowsHtml}
    </div>`;
}

function renderHtmlPageHeader(page: PagePlan, config: ChartConfig): string {
  const title = escapeHtml(config.title.trim() || 'Kaza Namazı Takip Çizelgesi');
  const rangeText = `Gün ${page.startDay} – Gün ${page.endDay}`;
  const owner = config.ownerName.trim()
    ? escapeHtml(config.ownerName.trim())
    : '_______________________';

  if (page.isFirstPage) {
    const ownerLine = config.showOwnerLine
      ? `<div class="owner-line"><strong>Ad Soyad:</strong> ${owner} &nbsp;&nbsp;&nbsp; <strong>Başlangıç:</strong> ____ / ____ / ______</div>`
      : `<div class="owner-line"><strong>Toplam:</strong> ${clampTotalDays(config.totalDays)} Gün &nbsp;·&nbsp; <strong>Aralık:</strong> ${rangeText}</div>`;

    return `
      <header class="page-header" style="height:${FIRST_PAGE_HEADER_MM}mm;">
        <div class="header-top">
          <h1>${title}</h1>
          <span class="page-meta">${rangeText} · Sayfa ${page.pageNumber}/${page.totalPages}</span>
        </div>
        ${ownerLine}
      </header>`;
  }

  return `
    <header class="page-header page-header-cont" style="height:${CONT_PAGE_HEADER_MM}mm;">
      <div class="header-top">
        <h2>${title}</h2>
        <span class="page-meta">${rangeText} · Sayfa ${page.pageNumber}/${page.totalPages}</span>
      </div>
    </header>`;
}

function renderDedicationCoverHtml(config: ChartConfig): string {
  const hasContent =
    config.dedicationMessage.trim().length > 0 ||
    config.ownerName.trim().length > 0 ||
    config.senderName.trim().length > 0;
  if (!hasContent) return '';

  const owner = config.ownerName.trim() ? escapeHtml(config.ownerName.trim()) : 'Sevgili Yol Arkadaşım';
  const message = escapeHtml(config.dedicationMessage.trim());
  const sender = config.senderName.trim() ? escapeHtml(config.senderName.trim()) : '';
  const totalDebt = Math.max(1, Math.round(config.totalDebtDays));
  const dailyTarget = Math.max(1, Math.round(config.dailyTarget));
  const fullDays = Math.floor(totalDebt / dailyTarget);
  const rem = totalDebt % dailyTarget;
  const totalTracking = fullDays + (rem > 0 ? 1 : 0);
  const prayersPerDay = config.includeVitir ? 6 : 5;
  const accent = config.themeMode === 'rose' ? '#881337' : '#14532D';

  return `
      <section class="a4-page dedication-cover" style="border: 0.4mm solid ${accent}; background: #FFFCFB; justify-content: center; align-items: center; text-align: center;">
        <div class="cover-inner" style="border: 0.25mm solid ${accent}40;">
          <div class="cover-eyebrow" style="color: ${accent};">Özel Hediye Edisyonu</div>
          <h1 class="cover-title" style="color: #1C1917;">${escapeHtml(config.title.trim() || 'Kaza Namazı Takip Çizelgesi')}</h1>
          <div class="cover-rule" style="background: ${accent};"></div>
          <div class="cover-to" style="color: ${accent};">${owner} için</div>
          ${message ? `<p class="cover-msg">&ldquo;${message}&rdquo;</p>` : ''}
          <div class="cover-stats">
            <div><strong>${totalDebt.toLocaleString('tr-TR')}</strong><span>Toplam Gün Borcu</span></div>
            <div><strong>${totalTracking.toLocaleString('tr-TR')}</strong><span>Takip Günü (${dailyTarget}/gün)</span></div>
            <div><strong>${(totalDebt * prayersPerDay).toLocaleString('tr-TR')}</strong><span>Toplam Vakit</span></div>
          </div>
          ${sender ? `<div class="cover-sender">Sevgiyle, <strong>${sender}</strong></div>` : ''}
        </div>
      </section>`;
}

export function generateStandaloneHtml(config: ChartConfig, fills: FillMap = {}): string {
  const metrics = computeLayoutMetrics(config);
  const pages = buildPages(config);
  const title = escapeHtml(config.title.trim() || 'Kaza Namazı Takip Çizelgesi');
  const coverHtml = renderDedicationCoverHtml(config);

  const pagesHtml = pages
    .map((page) => {
      const colsHtml = page.columns
        .map((colDays) => {
          const cardsHtml = colDays
            .map((day) => {
              if (day === null) {
                return `<div class="day-placeholder" style="height:${metrics.cardHeightMm}mm;"></div>`;
              }
              return renderHtmlDayCard(day, config, fills, 'html');
            })
            .join('');
          return `<div class="col" style="gap:${metrics.spec.cardGapMm}mm;">${cardsHtml}</div>`;
        })
        .join('');

      return `
      <section class="a4-page">
        ${renderHtmlPageHeader(page, config)}
        <main class="grid-3" style="gap:${COLUMN_GAP_MM}mm;">${colsHtml}</main>
        <footer class="page-footer" style="height:${FOOTER_HEIGHT_MM}mm;">
          <span>Her kutucuk bir vakit kaza namazını temsil eder · Boyayarak takip edebilirsiniz</span>
          <span>Sayfa ${page.pageNumber} / ${page.totalPages}</span>
        </footer>
      </section>`;
    })
    .join('\n');

  const allPagesHtml = coverHtml ? `${coverHtml}\n${pagesHtml}` : pagesHtml;

  return `<!doctype html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <title>${title}</title>
  <style>
    @page { size: A4 portrait; margin: 0; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 16px 0;
      background: #ece9e2;
      color: #111111;
      font-family: "Plus Jakarta Sans", "Segoe UI", Arial, sans-serif;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .a4-page {
      width: ${A4_WIDTH_MM}mm;
      height: ${A4_HEIGHT_MM}mm;
      padding: ${PAGE_MARGIN_MM}mm;
      margin: 0 auto 16px;
      background: #ffffff;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      page-break-after: always;
      break-after: page;
      box-shadow: 0 4px 18px rgba(0, 0, 0, 0.08);
    }
    .a4-page:last-child { page-break-after: auto; break-after: auto; }
    .page-header {
      border-bottom: 0.45mm solid #111111;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding-bottom: 2mm;
      flex-shrink: 0;
    }
    .page-header-cont { justify-content: center; padding-bottom: 1.5mm; }
    .header-top { display: flex; justify-content: space-between; align-items: baseline; gap: 4mm; }
    h1 { margin: 0; font-size: 14pt; font-weight: 800; letter-spacing: -0.02em; }
    h2 { margin: 0; font-size: 10pt; font-weight: 800; letter-spacing: -0.01em; }
    .page-meta { font-size: 8pt; font-weight: 700; font-variant-numeric: tabular-nums; white-space: nowrap; }
    .owner-line { font-size: 8pt; color: #27272a; }
    .grid-3 {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      flex: 1;
      padding-top: 2.2mm;
      align-items: start;
      overflow: hidden;
    }
    .col { display: flex; flex-direction: column; }
    .day-card {
      background: #ffffff;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .day-placeholder { visibility: hidden; }
    .day-title {
      font-weight: 800;
      display: flex;
      align-items: center;
      border-bottom: 0.35mm solid #111111;
      padding-bottom: 0.6mm;
      margin-bottom: 0.5mm;
      font-variant-numeric: tabular-nums;
    }
    .prayer-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 2mm;
    }
    .prayer-label { font-weight: 700; white-space: nowrap; }
    .box-group { display: inline-flex; align-items: center; flex-shrink: 0; }
    .box { display: inline-block; flex-shrink: 0; }
    .page-footer {
      border-top: 0.3mm solid #111111;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      padding-top: 1.5mm;
      font-size: 7pt;
      font-weight: 600;
      color: #27272a;
      flex-shrink: 0;
    }
    .dedication-cover { padding: 14mm; }
    .cover-inner {
      width: 100%;
      height: 100%;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      padding: 20mm 16mm;
      gap: 7mm;
    }
    .cover-eyebrow { font-size: 9.5pt; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; }
    .cover-title { font-size: 24pt; font-weight: 800; margin: 0; line-height: 1.2; }
    .cover-rule { width: 28mm; height: 0.7mm; border-radius: 1mm; }
    .cover-to { font-size: 16pt; font-weight: 700; }
    .cover-msg { font-size: 12pt; line-height: 1.65; color: #44403c; font-style: italic; max-width: 125mm; margin: 0; }
    .cover-stats { display: flex; gap: 10mm; margin-top: 6mm; padding-top: 6mm; border-top: 0.25mm solid #e7d8d6; }
    .cover-stats > div { display: flex; flex-direction: column; gap: 1mm; }
    .cover-stats strong { font-size: 15pt; font-weight: 800; font-variant-numeric: tabular-nums; color: #1c1917; }
    .cover-stats span { font-size: 8pt; color: #78716c; }
    .cover-sender { font-size: 11pt; color: #44403c; margin-top: 8mm; }
    @media print {
      body { background: #ffffff; padding: 0; }
      .a4-page { margin: 0; box-shadow: none; }
    }
  </style>
</head>
<body>
${allPagesHtml}
</body>
</html>`;
}

export function generateWordDocHtml(config: ChartConfig, fills: FillMap = {}): string {
  const pages = buildPages(config);
  const title = escapeHtml(config.title.trim() || 'Kaza Namazı Takip Çizelgesi');

  const pagesHtml = pages
    .map((page, pageIdx) => {
      const colCells = page.columns
        .map((colDays, colIdx) => {
          const cards = colDays
            .filter((day): day is number => day !== null)
            .map((day) => renderHtmlDayCard(day, config, fills, 'word'))
            .join('');
          const spacer =
            colIdx < 2
              ? `<td style="width:${COLUMN_GAP_MM}mm;border:none;padding:0;font-size:1pt;">&nbsp;</td>`
              : '';
          return `<td style="width:32%;vertical-align:top;border:none;padding:0;">${cards}</td>${spacer}`;
        })
        .join('');

      const pageBreak =
        pageIdx < pages.length - 1
          ? '<br clear="all" style="page-break-before:always;mso-special-character:line-break;" />'
          : '';

      return `
        <table cellspacing="0" cellpadding="0" style="width:100%;border-collapse:collapse;border-bottom:0.5mm solid #111111;margin-bottom:2.5mm;">
          <tr>
            <td style="border:none;padding:0 0 1.2mm 0;font-family:'Segoe UI',Arial,sans-serif;font-size:${page.isFirstPage ? '13pt' : '9.5pt'};font-weight:800;color:#111111;">${title}</td>
            <td style="border:none;padding:0 0 1.2mm 0;text-align:right;font-family:'Segoe UI',Arial,sans-serif;font-size:8pt;font-weight:700;color:#111111;">Gün ${page.startDay}–${page.endDay} · Sayfa ${page.pageNumber}/${page.totalPages}</td>
          </tr>
          ${
            page.isFirstPage && config.showOwnerLine
              ? `<tr><td colspan="2" style="border:none;padding:0 0 1.5mm 0;font-family:'Segoe UI',Arial,sans-serif;font-size:8pt;color:#222222;"><strong>Ad Soyad:</strong> ${escapeHtml(config.ownerName.trim() || '_______________________')} &nbsp;&nbsp; <strong>Başlangıç:</strong> ____ / ____ / ______</td></tr>`
              : ''
          }
        </table>
        <table cellspacing="0" cellpadding="0" style="width:100%;border-collapse:collapse;table-layout:fixed;">
          <tr>${colCells}</tr>
        </table>
        <table cellspacing="0" cellpadding="0" style="width:100%;border-collapse:collapse;border-top:0.3mm solid #111111;margin-top:1.5mm;">
          <tr>
            <td style="border:none;padding:1mm 0 0 0;font-family:'Segoe UI',Arial,sans-serif;font-size:7pt;font-weight:600;color:#333333;">Her kutucuk 1 vakit kaza namazını temsil eder</td>
            <td style="border:none;padding:1mm 0 0 0;text-align:right;font-family:'Segoe UI',Arial,sans-serif;font-size:7pt;font-weight:700;color:#333333;">Sayfa ${page.pageNumber} / ${page.totalPages}</td>
          </tr>
        </table>
        ${pageBreak}`;
    })
    .join('\n');

  return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="UTF-8" />
  <title>${title}</title>
  <style>
    @page Section1 {
      size: 210mm 297mm;
      margin: ${PAGE_MARGIN_MM}mm ${PAGE_MARGIN_MM}mm ${PAGE_MARGIN_MM}mm ${PAGE_MARGIN_MM}mm;
    }
    div.Section1 { page: Section1; }
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #111111; margin: 0; }
  </style>
</head>
<body>
  <div class="Section1">
    ${pagesHtml}
  </div>
</body>
</html>`;
}

export function generateCsv(config: ChartConfig, fills: FillMap = {}): string {
  const startDay = clampStartDay(config.startDay);
  const totalDays = clampTotalDays(config.totalDays);
  const prayers = getActivePrayers(config.includeVitir);

  const lines: string[] = ['Gün;Vakit;Kutu 1;Kutu 2;Kutu 3'];

  for (let d = startDay; d < startDay + totalDays; d += 1) {
    const dayLabel = formatDayLabel(d, config.dayLabelFormat);
    for (const prayer of prayers) {
      const cells = Array.from({ length: BOXES_PER_PRAYER }).map((_, bIdx) => {
        if (config.printFilledBoxes && fills[getBoxKey(d, prayer, bIdx)]) {
          return '■';
        }
        return '☐';
      });
      lines.push(`${dayLabel};${PRAYER_NAMES_PLAIN[prayer]};${cells.join(';')}`);
    }
  }

  return '\uFEFF' + lines.join('\r\n');
}

export function triggerDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

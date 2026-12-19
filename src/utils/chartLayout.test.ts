import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COLUMNS_PER_PAGE,
  DEFAULT_CONFIG,
  buildPages,
  computeLayoutMetrics,
  countProgressInRange,
  formatDayLabel,
  getBoxKey,
} from './chartLayout';
import { generateCsv, generateStandaloneHtml, generateWordDocHtml } from './chartExporters';
import type { DensityPresetId } from '../types/chart';

const PRESETS: DensityPresetId[] = ['economy', 'compact', 'standard', 'large'];

test('all density presets fit inside Portrait A4 printable height with positive safety margin', () => {
  for (const density of PRESETS) {
    for (const includeVitir of [false, true]) {
      const config = { ...DEFAULT_CONFIG, density, includeVitir };
      const m = computeLayoutMetrics(config);

      assert.ok(
        m.usedHeightPage1Mm <= m.availableHeightPage1Mm,
        `${density} (vitir=${includeVitir}) page 1 overflows: ${m.usedHeightPage1Mm} > ${m.availableHeightPage1Mm}`,
      );
      assert.ok(
        m.spareHeightPage1Mm >= 1.5,
        `${density} (vitir=${includeVitir}) page 1 safety margin too tight: ${m.spareHeightPage1Mm}mm`,
      );
      assert.ok(
        m.usedHeightContMm <= m.availableHeightContMm,
        `${density} (vitir=${includeVitir}) continuation page overflows: ${m.usedHeightContMm} > ${m.availableHeightContMm}`,
      );
      assert.ok(
        m.spareHeightContMm >= 1.5,
        `${density} (vitir=${includeVitir}) continuation safety margin too tight: ${m.spareHeightContMm}mm`,
      );

      // Horizontal fit inside one of 3 equal columns
      const innerWidthMm = m.columnWidthMm - m.spec.cardPaddingXMm * 2;
      const boxesTotalWidthMm = m.spec.boxSizeMm * 3 + m.spec.boxGapMm * 2;
      const labelSpaceMm = innerWidthMm - boxesTotalWidthMm;
      assert.ok(
        labelSpaceMm >= 22,
        `${density} horizontal label space too narrow: ${labelSpaceMm.toFixed(2)}mm`,
      );
    }
  }
});

test('200-day pagination contains every day exactly once across 3 equal columns', () => {
  for (const density of PRESETS) {
    for (const flowOrder of ['column', 'row'] as const) {
      const config = { ...DEFAULT_CONFIG, density, flowOrder, startDay: 1, totalDays: 200 };
      const pages = buildPages(config);
      const seen: number[] = [];

      for (const page of pages) {
        assert.equal(page.columns.length, COLUMNS_PER_PAGE);
        for (const col of page.columns) {
          assert.equal(col.length, page.daysPerColumn);
          for (const d of col) {
            if (d !== null) seen.push(d);
          }
        }
      }

      assert.equal(seen.length, 200);
      const sorted = [...seen].sort((a, b) => a - b);
      for (let i = 0; i < 200; i += 1) {
        assert.equal(sorted[i], i + 1);
      }
    }
  }
});

test('column order fills column 1 top-to-bottom before column 2', () => {
  const pages = buildPages({
    ...DEFAULT_CONFIG,
    density: 'standard',
    flowOrder: 'column',
    startDay: 1,
    totalDays: 200,
  });
  const firstPage = pages[0];
  const n = firstPage.daysPerColumn;
  assert.equal(firstPage.columns[0][0], 1);
  assert.equal(firstPage.columns[0][n - 1], n);
  assert.equal(firstPage.columns[1][0], n + 1);
  assert.equal(firstPage.columns[2][0], n * 2 + 1);
});

test('row order fills left-to-right across the 3 columns', () => {
  const pages = buildPages({
    ...DEFAULT_CONFIG,
    density: 'standard',
    flowOrder: 'row',
    startDay: 1,
    totalDays: 200,
  });
  const firstPage = pages[0];
  assert.equal(firstPage.columns[0][0], 1);
  assert.equal(firstPage.columns[1][0], 2);
  assert.equal(firstPage.columns[2][0], 3);
  assert.equal(firstPage.columns[0][1], 4);
});

test('custom startDay and totalDays range (e.g. 201..400) works cleanly', () => {
  const pages = buildPages({ ...DEFAULT_CONFIG, startDay: 201, totalDays: 200 });
  assert.equal(pages[0].startDay, 201);
  assert.equal(pages[pages.length - 1].endDay, 400);
});

test('day label formatting matches user options', () => {
  assert.equal(formatDayLabel(1, 'gun-n'), 'Gün 1');
  assert.equal(formatDayLabel(200, 'gun-n'), 'Gün 200');
  assert.equal(formatDayLabel(1, 'n-gun'), '1. Gün');
  assert.equal(formatDayLabel(1, 'n-gun-eq'), '1. gün =');
});

test('progress counter tracks filled boxes and completed days accurately', () => {
  const config = { ...DEFAULT_CONFIG, startDay: 1, totalDays: 2, includeVitir: false };
  const fills: Record<string, string> = {};
  for (const prayer of ['sabah', 'ogle', 'ikindi', 'aksam', 'yatsi'] as const) {
    for (let b = 0; b < 3; b += 1) {
      fills[getBoxKey(1, prayer, b)] = '#14532D';
    }
  }
  fills[getBoxKey(2, 'sabah', 0)] = '#14532D';

  const result = countProgressInRange(config, fills);
  assert.equal(result.totalBoxes, 30);
  assert.equal(result.filledBoxes, 16);
  assert.equal(result.completedDays, 1);
  assert.equal(result.percent, 53);
});

test('standalone HTML, Word DOC, and CSV exporters include all 200 days and Turkish prayers', () => {
  const config = { ...DEFAULT_CONFIG, startDay: 1, totalDays: 200 };
  const html = generateStandaloneHtml(config);
  assert.ok(html.includes('size: A4 portrait'));
  assert.ok(html.includes('Gün 1'));
  assert.ok(html.includes('Gün 200'));
  assert.ok(html.includes('Sabah:'));
  assert.ok(html.includes('Öğle:'));
  assert.ok(html.includes('İkindi:'));
  assert.ok(html.includes('Akşam:'));
  assert.ok(html.includes('Yatsı:'));

  const word = generateWordDocHtml(config);
  assert.ok(word.includes('urn:schemas-microsoft-com:office:word'));
  assert.ok(word.includes('size: 210mm 297mm'));
  assert.ok(word.includes('Gün 1'));
  assert.ok(word.includes('Gün 200'));

  const csv = generateCsv(config);
  assert.ok(csv.startsWith('\uFEFFGün;Vakit;Kutu 1;Kutu 2;Kutu 3'));
  const lines = csv.split('\r\n');
  assert.equal(lines.length, 1 + 200 * 5);
  assert.ok(lines[lines.length - 1].startsWith('Gün 200;Yatsı;'));
});

test('2000-day Gift Edition supports full 2000-day range and framed HTML dedication cover', () => {
  const config = {
    ...DEFAULT_CONFIG,
    ownerName: 'Sevgilim',
    senderName: 'Ayhan',
    dedicationMessage: 'Allah kabul etsin.',
    totalDays: 2000,
    totalDebtDays: 2000,
  };
  const pages = buildPages(config);
  assert.equal(pages[0].startDay, 1);
  assert.equal(pages[pages.length - 1].endDay, 2000);

  const html = generateStandaloneHtml({ ...config, totalDays: 30 });
  assert.ok(html.includes('dedication-cover'));
  assert.ok(html.includes('Sevgilim için'));
  assert.ok(html.includes('Ayhan'));
  assert.ok(html.includes('Allah kabul etsin.'));
});

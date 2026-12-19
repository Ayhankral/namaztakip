import 'dart:typed_data';
import 'package:flutter/services.dart' show rootBundle;
import 'package:pdf/pdf.dart';
import 'package:pdf/widgets.dart' as pw;
import '../models/kaza_models.dart';
import 'calculation_service.dart';

class PdfExportService {
  const PdfExportService._();

  static Future<Uint8List> buildPortraitA4Pdf({
    required DebtSettings settings,
    required Map<String, PrayerMark> marks,
    required int startDay,
    required int endDay,
    bool includeFilledMarks = false,
    bool includeDedicationCover = true,
  }) async {
    final regularData = await rootBundle.load('assets/fonts/PlusJakartaSans-Regular.ttf');
    final boldData = await rootBundle.load('assets/fonts/PlusJakartaSans-Bold.ttf');
    final extraBoldData = await rootBundle.load('assets/fonts/PlusJakartaSans-ExtraBold.ttf');

    final regularFont = pw.Font.ttf(regularData);
    final boldFont = pw.Font.ttf(boldData);
    final extraBoldFont = pw.Font.ttf(extraBoldData);

    final doc = pw.Document(
      title: 'Kaza Namazı Takip Çizelgesi ($startDay-$endDay)',
      author: settings.ownerName.isEmpty ? 'Kaza Namazı Takip' : settings.ownerName,
    );

    final prayers = PrayerType.activePrayers(includeVitir: settings.includeVitir);
    final safeStart = startDay < 1 ? 1 : startDay;
    final safeEnd = endDay < safeStart ? safeStart : endDay;
    final totalDays = safeEnd - safeStart + 1;

    const int columnsPerPage = 3;
    final int daysPerColumn = settings.includeVitir ? 5 : 6;
    final int daysPerPage = columnsPerPage * daysPerColumn;
    final int totalPages = (totalDays / daysPerPage).ceil();

    final summary = CalculationService.calculateSummary(
      settings: settings,
      marks: marks,
    );

    if (includeDedicationCover) {
      doc.addPage(
        pw.Page(
          pageFormat: PdfPageFormat.a4,
          margin: const pw.EdgeInsets.all(24 * PdfPageFormat.mm),
          theme: pw.ThemeData.withFont(base: regularFont, bold: boldFont),
          build: (_) => pw.Container(
            decoration: pw.BoxDecoration(
              border: pw.Border.all(color: PdfColor.fromInt(0xFF881337), width: 1.4),
            ),
            padding: const pw.EdgeInsets.all(28),
            child: pw.Column(
              mainAxisAlignment: pw.MainAxisAlignment.center,
              crossAxisAlignment: pw.CrossAxisAlignment.center,
              children: [
                pw.Text(
                  'Kaza Namazı Takip Defteri',
                  textAlign: pw.TextAlign.center,
                  style: pw.TextStyle(
                    font: extraBoldFont,
                    fontSize: 26,
                    color: PdfColor.fromInt(0xFF881337),
                  ),
                ),
                pw.SizedBox(height: 10),
                if (settings.ownerName.trim().isNotEmpty)
                  pw.Text(
                    '${settings.ownerName.trim()} İçin Özel Hazırlandı',
                    textAlign: pw.TextAlign.center,
                    style: pw.TextStyle(font: boldFont, fontSize: 15),
                  ),
                pw.SizedBox(height: 22),
                pw.Container(
                  width: 140,
                  height: 1.2,
                  color: PdfColor.fromInt(0xFFD6D3D1),
                ),
                pw.SizedBox(height: 22),
                pw.Text(
                  settings.dedicationMessage.trim().isEmpty
                      ? 'Her adımında yanında olmak dileğiyle. Allah kabul etsin.'
                      : settings.dedicationMessage.trim(),
                  textAlign: pw.TextAlign.center,
                  style: pw.TextStyle(font: regularFont, fontSize: 13, height: 1.6),
                ),
                if (settings.senderName.trim().isNotEmpty) ...[
                  pw.SizedBox(height: 16),
                  pw.Text(
                    '— ${settings.senderName.trim()}',
                    style: pw.TextStyle(
                      font: boldFont,
                      fontSize: 12,
                      color: PdfColor.fromInt(0xFF881337),
                    ),
                  ),
                ],
                pw.SizedBox(height: 36),
                pw.Text(
                  'Toplam Borç: ${summary.totalDebtDays} gün (${summary.totalPrayerDebt} vakit)',
                  style: pw.TextStyle(font: boldFont, fontSize: 11),
                ),
                pw.SizedBox(height: 4),
                pw.Text(
                  'Günde ${summary.dailyTarget} kaza · ${summary.fullTrackingDays} tam gün${summary.remainderDebtDays > 0 ? " + ${summary.remainderDebtDays} gün küsurat" : ""}',
                  style: pw.TextStyle(font: regularFont, fontSize: 10),
                ),
              ],
            ),
          ),
        ),
      );
    }

    for (int pageIndex = 0; pageIndex < totalPages; pageIndex += 1) {
      final pageStart = safeStart + pageIndex * daysPerPage;
      final pageEnd = (pageStart + daysPerPage - 1).clamp(safeStart, safeEnd);

      doc.addPage(
        pw.Page(
          pageFormat: PdfPageFormat.a4,
          margin: const pw.EdgeInsets.all(10 * PdfPageFormat.mm),
          theme: pw.ThemeData.withFont(
            base: regularFont,
            bold: boldFont,
          ),
          build: (context) {
            return pw.Column(
              crossAxisAlignment: pw.CrossAxisAlignment.stretch,
              children: [
                pw.Container(
                  padding: const pw.EdgeInsets.only(bottom: 4),
                  decoration: const pw.BoxDecoration(
                    border: pw.Border(
                      bottom: pw.BorderSide(color: PdfColors.black, width: 1.2),
                    ),
                  ),
                  child: pw.Row(
                    mainAxisAlignment: pw.MainAxisAlignment.spaceBetween,
                    crossAxisAlignment: pw.CrossAxisAlignment.end,
                    children: [
                      pw.Column(
                        crossAxisAlignment: pw.CrossAxisAlignment.start,
                        children: [
                          pw.Text(
                            'Kaza Namazı Takip Çizelgesi',
                            style: pw.TextStyle(
                              font: extraBoldFont,
                              fontSize: pageIndex == 0 ? 14 : 10,
                            ),
                          ),
                          if (pageIndex == 0)
                            pw.Padding(
                              padding: const pw.EdgeInsets.only(top: 2),
                              child: pw.Text(
                                'Toplam Borç: ${summary.totalDebtDays} gün · Günlük ${summary.dailyTarget} kaza = ${summary.fullTrackingDays} tam gün${summary.remainderDebtDays > 0 ? " + ${summary.remainderDebtDays} gün" : ""}',
                                style: pw.TextStyle(font: regularFont, fontSize: 7.5),
                              ),
                            ),
                        ],
                      ),
                      pw.Text(
                        'Gün $pageStart–$pageEnd · Sayfa ${pageIndex + 1}/$totalPages',
                        style: pw.TextStyle(font: boldFont, fontSize: 8),
                      ),
                    ],
                  ),
                ),
                pw.SizedBox(height: 6),
                pw.Expanded(
                  child: pw.Row(
                    crossAxisAlignment: pw.CrossAxisAlignment.start,
                    children: List.generate(columnsPerPage, (colIdx) {
                      return pw.Expanded(
                        child: pw.Padding(
                          padding: pw.EdgeInsets.only(
                            right: colIdx < 2 ? 4 * PdfPageFormat.mm : 0,
                          ),
                          child: pw.Column(
                            children: List.generate(daysPerColumn, (rowIdx) {
                              final dayNumber = pageStart + colIdx * daysPerColumn + rowIdx;
                              if (dayNumber > pageEnd) {
                                return pw.SizedBox.shrink();
                              }

                              final requiredSlots = CalculationService.slotsRequiredForDay(
                                dayNumber: dayNumber,
                                settings: settings,
                              );

                              return pw.Container(
                                margin: const pw.EdgeInsets.only(bottom: 6),
                                padding: const pw.EdgeInsets.symmetric(
                                  horizontal: 7,
                                  vertical: 5,
                                ),
                                decoration: pw.BoxDecoration(
                                  border: pw.Border.all(color: PdfColors.black, width: 0.9),
                                ),
                                child: pw.Column(
                                  crossAxisAlignment: pw.CrossAxisAlignment.stretch,
                                  children: [
                                    pw.Container(
                                      padding: const pw.EdgeInsets.only(bottom: 2),
                                      margin: const pw.EdgeInsets.only(bottom: 3),
                                      decoration: const pw.BoxDecoration(
                                        border: pw.Border(
                                          bottom: pw.BorderSide(
                                            color: PdfColors.black,
                                            width: 0.9,
                                          ),
                                        ),
                                      ),
                                      child: pw.Text(
                                        'Gün $dayNumber',
                                        style: pw.TextStyle(
                                          font: extraBoldFont,
                                          fontSize: 9.2,
                                        ),
                                      ),
                                    ),
                                    ...prayers.map((prayer) {
                                      return pw.Padding(
                                        padding: const pw.EdgeInsets.symmetric(vertical: 1.8),
                                        child: pw.Row(
                                          mainAxisAlignment: pw.MainAxisAlignment.spaceBetween,
                                          children: [
                                            pw.Text(
                                              '${prayer.label}:',
                                              style: pw.TextStyle(
                                                font: boldFont,
                                                fontSize: 8.6,
                                              ),
                                            ),
                                            pw.Row(
                                              children: List.generate(requiredSlots, (slotIdx) {
                                                final key = PrayerMark.composeKey(
                                                  dayNumber,
                                                  prayer,
                                                  slotIdx,
                                                );
                                                final mark = marks[key];
                                                final fillColor = includeFilledMarks && mark != null
                                                    ? PdfColor.fromInt(mark.colorHex)
                                                    : PdfColors.white;

                                                return pw.Container(
                                                  width: 4.8 * PdfPageFormat.mm,
                                                  height: 4.8 * PdfPageFormat.mm,
                                                  margin: pw.EdgeInsets.only(
                                                    left: slotIdx == 0 ? 0 : 2.1 * PdfPageFormat.mm,
                                                  ),
                                                  decoration: pw.BoxDecoration(
                                                    color: fillColor,
                                                    border: pw.Border.all(
                                                      color: PdfColors.black,
                                                      width: 1.2,
                                                    ),
                                                  ),
                                                );
                                              }),
                                            ),
                                          ],
                                        ),
                                      );
                                    }),
                                  ],
                                ),
                              );
                            }),
                          ),
                        ),
                      );
                    }),
                  ),
                ),
                pw.Container(
                  padding: const pw.EdgeInsets.only(top: 4),
                  decoration: const pw.BoxDecoration(
                    border: pw.Border(
                      top: pw.BorderSide(color: PdfColors.black, width: 0.8),
                    ),
                  ),
                  child: pw.Row(
                    mainAxisAlignment: pw.MainAxisAlignment.spaceBetween,
                    children: [
                      pw.Text(
                        'Her kutucuk 1 vakit kaza namazını temsil eder · Boyayarak takip edebilirsiniz',
                        style: pw.TextStyle(font: regularFont, fontSize: 6.8),
                      ),
                      pw.Text(
                        'Sayfa ${pageIndex + 1} / $totalPages',
                        style: pw.TextStyle(font: boldFont, fontSize: 7.2),
                      ),
                    ],
                  ),
                ),
              ],
            );
          },
        ),
      );
    }

    return doc.save();
  }
}

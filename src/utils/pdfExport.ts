import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  BscFormData,
  DelegasiCutiData,
  DocumentMeta,
  FindingPhoto,
  FindingRow,
  KunciFormData,
  KunciPageScope,
  MaintenanceMeta,
  MaintenanceRow,
  PharmacyFindingRow,
  PharmacyLetterMeta,
  RkkFormData,
  RkkOption,
  SupervisiAspectItem,
  SupervisiFormData,
  SupervisiMode,
  SuhuFormData,
} from '../types/form';
import { DelegasiRekapRecord } from '../data/leaveMasterData';
import { RKK_OPTION_DEFINITIONS, RKK_SECTIONS } from '../data/rkkQuestions';
import {
  getSupervisiBannerTitle,
  getSupervisiSections,
  getSupervisiUnitFieldLabel,
} from '../data/supervisiQuestions';
import {
  BSC_DAYS,
  BSC_PRESSURE_BANDS,
  BSC_SHIFT_META,
  BSC_SHIFTS,
  getBscPressureYPct,
  isBscPressureOutOfRange,
  loadBscKopLogos,
} from '../data/bscData';
import {
  createEmptyKunciDayRecord,
  getIndonesianWeekdayName,
  getKunciWeekChunks,
  getKunciWeekIndexForDay,
  KUNCI_HANDOVERS,
  KUNCI_SHIFT_SCHEDULE_LINE,
} from '../data/kunciData';
import {
  isHumidityOutOfRange,
  isTempOutOfRange,
  loadRsbaLogoDataUrl,
  parseNumericValue,
  SUHU_DAYS,
  SUHU_HUMIDITY_ROWS,
  SUHU_SHIFTS,
  SUHU_TEMP_ROWS,
} from '../data/suhuData';
import { formatIndonesianDate, getTodayIsoDate } from './dateFormat';

const KOP_IMAGE_SRC = '/assets/aistudio/KOP_BAYU_ASIH.PDF_7f8b2939.png';

function sanitizeFilenamePart(value: string): string {
  return value
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '')
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '');
}

export function buildPdfFilename(rows: FindingRow[], meta: DocumentMeta): string {
  const uniqueRooms = Array.from(
    new Set(
      rows
        .map((r) => r.roomName.trim())
        .filter((name) => name.length > 0)
    )
  );

  let roomPart = 'Ruangan';
  if (uniqueRooms.length === 1) {
    roomPart = sanitizeFilenamePart(uniqueRooms[0]) || 'Ruangan';
  } else if (uniqueRooms.length === 2) {
    roomPart = `${sanitizeFilenamePart(uniqueRooms[0])}-${sanitizeFilenamePart(uniqueRooms[1])}`;
  } else if (uniqueRooms.length > 2) {
    roomPart = `${sanitizeFilenamePart(uniqueRooms[0])}_dll`;
  }

  const firstDate =
    rows.find((r) => r.date)?.date || getTodayIsoDate();
  const formattedDate = formatIndonesianDate(firstDate, meta.dateFormat) || firstDate;
  const datePart = sanitizeFilenamePart(formattedDate.replace(/\//g, '-')) || firstDate;

  return `TEMUAN_${roomPart}_${datePart}.pdf`;
}

interface LoadedImage {
  dataUrl: string;
  width: number;
  height: number;
}

function loadImageAsDataUrl(src: string): Promise<LoadedImage | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || img.width;
        canvas.height = img.naturalHeight || img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0);
        resolve({
          dataUrl: canvas.toDataURL('image/png'),
          width: canvas.width,
          height: canvas.height,
        });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export async function exportFormToPdf(
  rows: FindingRow[],
  meta: DocumentMeta
): Promise<string> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = 210;
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2; // 182mm
  let cursorY = 12;

  // 1. Kop Surat Resmi RSUD Bayu Asih
  const kopImage = await loadImageAsDataUrl(KOP_IMAGE_SRC);
  if (kopImage && kopImage.width > 0 && kopImage.height > 0) {
    const kopHeight = (contentWidth * kopImage.height) / kopImage.width;
    doc.addImage(kopImage.dataUrl, 'PNG', marginX, cursorY, contentWidth, kopHeight);
    cursorY += kopHeight + 6;
  } else {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('PEMERINTAH KABUPATEN PURWAKARTA', pageWidth / 2, cursorY + 4, {
      align: 'center',
    });
    doc.setFontSize(14);
    doc.text('RSUD "BAYU ASIH"', pageWidth / 2, cursorY + 10, {
      align: 'center',
    });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(
      'Jalan Veteran Nomor 39, Purwakarta, Jawa Barat 41115 · Telepon (0264) 200100',
      pageWidth / 2,
      cursorY + 15,
      { align: 'center' }
    );
    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(0.6);
    doc.line(marginX, cursorY + 18, pageWidth - marginX, cursorY + 18);
    cursorY += 24;
  }

  // 2. Judul Dokumen
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  const titleText = (meta.title.trim() || 'DAFTAR TEMUAN SUBSTANDAR').toUpperCase();
  doc.text(titleText, pageWidth / 2, cursorY, { align: 'center' });
  cursorY += 5;

  if (meta.subtitle.trim()) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(51, 65, 85);
    doc.text(meta.subtitle.trim(), pageWidth / 2, cursorY, { align: 'center' });
    cursorY += 4.5;
  }

  if (meta.documentNumber.trim()) {
    doc.setFont('courier', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text(`Nomor: ${meta.documentNumber.trim()}`, pageWidth / 2, cursorY, {
      align: 'center',
    });
    cursorY += 4.5;
  }

  cursorY += 2;

  // 3. Siapkan Data Tabel
  interface TableRowMeta {
    isBlank: boolean;
    findingsText: string;
    photos: FindingPhoto[];
    signatureDataUrl: string;
    roomHeadName: string;
  }

  const rowMetaList: TableRowMeta[] = [];
  const tableBody: string[][] = [];

  rows.forEach((row, index) => {
    const photos = row.photos ?? [];
    const findingsTrimmed = row.findings.trim();
    const findingsText =
      findingsTrimmed || (photos.length > 0 ? '' : '-');

    rowMetaList.push({
      isBlank: false,
      findingsText,
      photos,
      signatureDataUrl: row.signatureDataUrl,
      roomHeadName: row.roomHeadName?.trim() || '',
    });

    tableBody.push([
      String(index + 1),
      formatIndonesianDate(row.date, meta.dateFormat) || '-',
      row.roomName.trim() || '-',
      findingsText,
      '',
    ]);
  });

  const extraCount = Math.max(0, meta.extraBlankRows);
  for (let i = 0; i < extraCount; i++) {
    rowMetaList.push({
      isBlank: true,
      findingsText: '',
      photos: [],
      signatureDataUrl: '',
      roomHeadName: 'Kepala Ruangan',
    });
    tableBody.push([String(rows.length + i + 1), '', '', '', '']);
  }

  if (tableBody.length === 0) {
    rowMetaList.push({
      isBlank: true,
      findingsText: '',
      photos: [],
      signatureDataUrl: '',
      roomHeadName: '',
    });
    tableBody.push(['1', '', '', '', '']);
  }

  autoTable(doc, {
    startY: cursorY,
    margin: { left: marginX, right: marginX, bottom: 14 },
    head: [['No.', 'Tanggal', 'Nama Ruangan', 'Temuan', 'Paraf']],
    body: tableBody,
    theme: 'grid',
    showHead: 'everyPage',
    styles: {
      font: 'helvetica',
      fontSize: 9,
      textColor: [15, 23, 42],
      lineColor: [15, 23, 42],
      lineWidth: 0.25,
      cellPadding: { top: 2.5, right: 2.5, bottom: 2.5, left: 2.5 },
      valign: 'top',
      overflow: 'linebreak',
    },
    headStyles: {
      fillColor: [241, 245, 249],
      textColor: [15, 23, 42],
      fontStyle: 'bold',
      fontSize: 9.5,
      halign: 'center',
      valign: 'middle',
      minCellHeight: 8.5,
    },
    columnStyles: {
      0: { cellWidth: 11, halign: 'center' },
      1: { cellWidth: 31, halign: 'center' },
      2: { cellWidth: 40, halign: 'left', fontStyle: 'bold' },
      3: { cellWidth: 67, halign: 'left' },
      4: { cellWidth: 33, halign: 'center', valign: 'bottom' },
    },
    didParseCell: (data) => {
      if (data.section === 'head') {
        if (data.column.index === 2 || data.column.index === 3) {
          data.cell.styles.halign = 'left';
        }
      }
      if (data.section === 'body') {
        const rowInfo = rowMetaList[data.row.index];
        let minHeight = 20;

        if (rowInfo?.roomHeadName) {
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(7.5);
          const lines = doc.splitTextToSize(rowInfo.roomHeadName, 29);
          minHeight = Math.max(minHeight, 15.5 + lines.length * 3.4);
        }

        if (rowInfo && rowInfo.photos.length > 0 && data.column.index === 3) {
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(9);
          const textLines: string[] = rowInfo.findingsText
            ? doc.splitTextToSize(rowInfo.findingsText, 61)
            : [];
          const textHeight = textLines.length > 0 ? textLines.length * 3.8 + 2.5 : 0;

          const slotHeight = 30;
          const photoRows = rowInfo.photos.length;
          const gap = 2;
          const photoBlockHeight =
            photoRows * slotHeight + Math.max(0, photoRows - 1) * gap;

          minHeight = Math.max(minHeight, 5 + textHeight + photoBlockHeight + 1.5);
        }

        data.cell.styles.minCellHeight = minHeight;
      }
    },
    didDrawCell: (data) => {
      if (data.section !== 'body') return;
      const rowInfo = rowMetaList[data.row.index];
      if (!rowInfo) return;

      // Kolom Temuan: gambar foto di bawah teks temuan
      if (data.column.index === 3 && rowInfo.photos.length > 0) {
        const cell = data.cell;
        const padX = 2.5;
        const padTop = 2.5;
        const innerW = cell.width - padX * 2;

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        const textLines: string[] = rowInfo.findingsText
          ? doc.splitTextToSize(rowInfo.findingsText, innerW - 1)
          : [];
        const textHeight = textLines.length > 0 ? textLines.length * 3.8 + 2.5 : 0;

        const startY = cell.y + padTop + textHeight;
        const gap = 2;
        const boxW = innerW;
        const boxH = 30;

        rowInfo.photos.forEach((photo, idx) => {
          const boxX = cell.x + padX;
          const boxY = startY + idx * (boxH + gap);

          // Border bingkai foto halus
          doc.setDrawColor(226, 232, 240);
          doc.setLineWidth(0.2);
          doc.rect(boxX, boxY, boxW, boxH);

          const ratio = photo.width && photo.height ? photo.width / photo.height : 1.33;
          let drawW = boxW - 1;
          let drawH = drawW / ratio;
          if (drawH > boxH - 1) {
            drawH = boxH - 1;
            drawW = drawH * ratio;
          }
          const imgX = boxX + (boxW - drawW) / 2;
          const imgY = boxY + (boxH - drawH) / 2;
          doc.addImage(photo.dataUrl, 'JPEG', imgX, imgY, drawW, drawH);
        });
        return;
      }

      if (data.column.index !== 4) return;

      const cell = data.cell;
      const padX = 2;
      const innerWidth = cell.width - padX * 2;

      // Hitung tinggi teks nama Kepala Ruangan di bagian bawah sel
      doc.setFont('helvetica', rowInfo.isBlank ? 'normal' : 'bold');
      doc.setFontSize(7.5);
      const nameLines: string[] = rowInfo.roomHeadName
        ? doc.splitTextToSize(rowInfo.roomHeadName, innerWidth)
        : [];
      const lineHeight = 3.4;
      const nameBlockHeight =
        nameLines.length > 0 ? nameLines.length * lineHeight + 2 : 5;

      const dividerY = cell.y + cell.height - nameBlockHeight - 1.5;

      // Gambar tanda tangan paraf di area atas sel
      if (rowInfo.signatureDataUrl) {
        const sigAreaTop = cell.y + 1.5;
        const sigAreaHeight = Math.max(8, dividerY - sigAreaTop - 1);
        const aspectRatio = 600 / 240; // rasio kanvas SignaturePad (2.5 : 1)
        let imgWidth = innerWidth;
        let imgHeight = imgWidth / aspectRatio;
        if (imgHeight > sigAreaHeight) {
          imgHeight = sigAreaHeight;
          imgWidth = imgHeight * aspectRatio;
        }
        const imgX = cell.x + (cell.width - imgWidth) / 2;
        const imgY = sigAreaTop + (sigAreaHeight - imgHeight) / 2;
        doc.addImage(rowInfo.signatureDataUrl, 'PNG', imgX, imgY, imgWidth, imgHeight);
      }

      // Garis tipis pemisah antara paraf dan nama Kepala Ruangan
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.2);
      doc.line(cell.x + padX, dividerY, cell.x + cell.width - padX, dividerY);

      // Tulis nama Kepala Ruangan di bawah garis
      if (nameLines.length > 0) {
        if (rowInfo.isBlank) {
          doc.setTextColor(148, 163, 184);
        } else {
          doc.setTextColor(15, 23, 42);
        }
        let textY = dividerY + 3.4;
        for (const line of nameLines) {
          doc.text(line, cell.x + cell.width / 2, textY, { align: 'center' });
          textY += lineHeight;
        }
      }
    },
  });

  // 4. Blok Pengesahan Opsional
  if (meta.showSignOff) {
    const finalY =
      (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable
        ?.finalY ?? cursorY + 30;
    let signY = finalY + 12;
    if (signY + 38 > 283) {
      doc.addPage();
      signY = 18;
    }

    const centerX = pageWidth - marginX - 32;
    const todayFormatted = formatIndonesianDate(getTodayIsoDate(), 'dd MMMM yyyy');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text(
      `${meta.signOffLocation || 'Purwakarta'}, ${todayFormatted}`,
      centerX,
      signY,
      { align: 'center' }
    );
    doc.setFont('helvetica', 'bold');
    doc.text(meta.signOffRole || 'Petugas Pemeriksa,', centerX, signY + 5, {
      align: 'center',
    });

    const nameY = signY + 25;
    const signerName =
      meta.signOffName.trim() || '................................................';
    doc.text(signerName, centerX, nameY, { align: 'center' });

    const nameWidth = doc.getTextWidth(signerName);
    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(0.25);
    doc.line(centerX - nameWidth / 2, nameY + 1, centerX + nameWidth / 2, nameY + 1);

    if (meta.signOffNip.trim()) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(51, 65, 85);
      doc.text(`NIP. ${meta.signOffNip.trim()}`, centerX, nameY + 5.5, {
        align: 'center',
      });
    }
  }

  const filename = buildPdfFilename(rows, meta);
  doc.save(filename);
  return filename;
}

export function buildPharmacyPdfFilename(
  rows: PharmacyFindingRow[],
  meta: PharmacyLetterMeta
): string {
  const primaryUnit = rows[0]?.pharmacyUnit?.trim();
  const unitPart = primaryUnit
    ? sanitizeFilenamePart(primaryUnit) || 'Depo_Farmasi'
    : 'Depo_Farmasi';

  const firstDate = rows[0]?.date || meta.letterDate || getTodayIsoDate();
  const formattedDate =
    formatIndonesianDate(firstDate, meta.dateFormat) || firstDate;
  const datePart =
    sanitizeFilenamePart(formattedDate.replace(/\//g, '-')) || firstDate;

  return `TEMUAN_${unitPart}_${datePart}.pdf`;
}

export async function exportPharmacyFormToPdf(
  rows: PharmacyFindingRow[],
  meta: PharmacyLetterMeta
): Promise<string> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = 210;
  const pageHeight = 297;
  const marginX = 14;
  const bottomLimit = pageHeight - 15;
  const contentWidth = pageWidth - marginX * 2; // 182mm
  let cursorY = 12;

  const ensureSpace = (neededHeight: number) => {
    if (cursorY + neededHeight > bottomLimit) {
      doc.addPage();
      cursorY = 16;
    }
  };

  // 1. Kop Surat Resmi RSUD Bayu Asih
  const kopImage = await loadImageAsDataUrl(KOP_IMAGE_SRC);
  if (kopImage && kopImage.width > 0 && kopImage.height > 0) {
    const kopHeight = (contentWidth * kopImage.height) / kopImage.width;
    doc.addImage(kopImage.dataUrl, 'PNG', marginX, cursorY, contentWidth, kopHeight);
    cursorY += kopHeight + 6;
  } else {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('PEMERINTAH KABUPATEN PURWAKARTA', pageWidth / 2, cursorY + 4, {
      align: 'center',
    });
    doc.setFontSize(14);
    doc.text('RSUD "BAYU ASIH"', pageWidth / 2, cursorY + 10, {
      align: 'center',
    });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(
      'Jalan Veteran Nomor 39, Purwakarta, Jawa Barat 41115 · Telepon (0264) 200100',
      pageWidth / 2,
      cursorY + 15,
      { align: 'center' }
    );
    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(0.6);
    doc.line(marginX, cursorY + 18, pageWidth - marginX, cursorY + 18);
    cursorY += 24;
  }

  // 2. Judul Dokumen
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  const titleText = (
    meta.title.trim() || 'DAFTAR TEMUAN SUBSTANDAR PELAYANAN FARMASI'
  ).toUpperCase();
  doc.text(titleText, pageWidth / 2, cursorY, { align: 'center' });
  cursorY += 8;

  // 3. Daftar Isian Ke Bawah Rapi (Bukan Tabel)
  const labelWidth = 48;
  const colonX = marginX + labelWidth;
  const valueX = colonX + 4;
  const valueWidth = contentWidth - labelWidth - 4; // ~130mm
  const lineH = 4.3;

  const drawFieldRow = (
    label: string,
    value: string,
    boldValue = false,
    photos: FindingPhoto[] = []
  ) => {
    doc.setFont('helvetica', boldValue ? 'bold' : 'normal');
    doc.setFontSize(9.5);
    const displayValue = value.trim() || (photos.length > 0 ? '' : '-');
    const lines: string[] = displayValue
      ? doc.splitTextToSize(displayValue, valueWidth)
      : [];
    const textHeight = lines.length > 0 ? lines.length * lineH : 0;

    // Hitung kebutuhan tinggi minimal untuk label & baris awal teks
    const initialNeeded = Math.max(lineH, Math.min(textHeight, lineH * 3)) + 3;
    ensureSpace(initialNeeded);

    // Gambar label & titik dua
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(30, 41, 59);
    doc.text(label, marginX, cursorY);
    doc.setFont('helvetica', 'normal');
    doc.text(':', colonX, cursorY);

    // Gambar teks jawaban baris per baris agar aman lintas halaman
    doc.setFont('helvetica', boldValue ? 'bold' : 'normal');
    doc.setTextColor(15, 23, 42);
    if (lines.length > 0) {
      let lineY = cursorY;
      for (const line of lines) {
        if (lineY + lineH > bottomLimit) {
          doc.addPage();
          lineY = 16;
        }
        doc.text(line, valueX, lineY);
        lineY += lineH;
      }
      cursorY = lineY;
    } else if (photos.length === 0) {
      cursorY += lineH;
    }

    // Gambar foto di bawah teks temuan jika ada (selalu disusun vertikal agar ukuran konsisten)
    if (photos.length > 0) {
      cursorY += lines.length > 0 ? 1.5 : 0;
      const gap = 3;
      const boxW = Math.min(84, valueWidth);
      const boxH = 44;

      for (const photo of photos) {
        ensureSpace(boxH + 3);
        const boxX = valueX;
        const boxY = cursorY;

        doc.setDrawColor(226, 232, 240);
        doc.setLineWidth(0.25);
        doc.rect(boxX, boxY, boxW, boxH);

        const ratio =
          photo.width && photo.height ? photo.width / photo.height : 1.33;
        let drawW = boxW - 2;
        let drawH = drawW / ratio;
        if (drawH > boxH - 2) {
          drawH = boxH - 2;
          drawW = drawH * ratio;
        }
        const imgX = boxX + (boxW - drawW) / 2;
        const imgY = boxY + (boxH - drawH) / 2;
        doc.addImage(photo.dataUrl, 'JPEG', imgX, imgY, drawW, drawH);

        cursorY += boxH + gap;
      }
      cursorY -= gap;
    }

    // Garis pemisah tipis antar field
    cursorY += 1.5;
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.2);
    doc.line(marginX, cursorY, pageWidth - marginX, cursorY);
    cursorY += 4.2;
  };

  if (rows.length === 0) {
    drawFieldRow('Tanggal', '-');
    drawFieldRow('Depo Farmasi / Unit Farmasi', '-');
    drawFieldRow('Temuan', '-');
    drawFieldRow('Rencana Tindak Lanjut', '-');
    drawFieldRow('Estimasi Waktu', '-');
    drawFieldRow('Sanksi', '-');
    drawFieldRow('Keterangan', '-');
  } else {
    rows.forEach((row, index) => {
      if (index > 0) {
        cursorY += 2;
        ensureSpace(24);
        doc.setDrawColor(148, 163, 184);
        doc.setLineWidth(0.4);
        doc.line(marginX, cursorY, pageWidth - marginX, cursorY);
        cursorY += 5.5;
      }

      if (rows.length > 1) {
        ensureSpace(12);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.setTextColor(15, 23, 42);
        doc.text(`Temuan #${index + 1}`, marginX, cursorY);
        cursorY += 5.5;
      }

      if (index === 0) {
        drawFieldRow(
          'Tanggal',
          formatIndonesianDate(row.date, meta.dateFormat) || '-'
        );
        drawFieldRow('Depo Farmasi / Unit Farmasi', row.pharmacyUnit, true);
      }
      drawFieldRow('Temuan', row.findings, false, row.photos ?? []);
      drawFieldRow('Rencana Tindak Lanjut', row.followUpPlan);
      drawFieldRow('Estimasi Waktu', row.estimatedTime);
      drawFieldRow('Sanksi', row.sanction);
      drawFieldRow('Keterangan', row.notes);
    });
  }

  // 4. Tanda Tangan Apoteker Penanggung Jawab (Kanan Bawah, tanpa SIPA)
  cursorY += 6;
  ensureSpace(40);

  const locationName = meta.location.trim() || 'Purwakarta';
  const signDateFormatted = formatIndonesianDate(
    meta.letterDate || getTodayIsoDate(),
    'dd MMMM yyyy'
  );
  const centerX = pageWidth - marginX - 32;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`${locationName}, ${signDateFormatted}`, centerX, cursorY, {
    align: 'center',
  });
  doc.text(
    meta.pharmacistTitle.trim() || 'Apoteker Penanggung Jawab,',
    centerX,
    cursorY + 5,
    { align: 'center' }
  );

  if (meta.pharmacistSignatureDataUrl) {
    const sigW = 38;
    const sigH = sigW / (600 / 240);
    doc.addImage(
      meta.pharmacistSignatureDataUrl,
      'PNG',
      centerX - sigW / 2,
      cursorY + 7.5,
      sigW,
      sigH
    );
  }

  const nameY = cursorY + 26;
  const pharmacistName =
    meta.pharmacistName.trim() ||
    '................................................';
  doc.setFont('helvetica', 'bold');
  doc.text(pharmacistName, centerX, nameY, { align: 'center' });

  const nameWidth = doc.getTextWidth(pharmacistName);
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.25);
  doc.line(centerX - nameWidth / 2, nameY + 1, centerX + nameWidth / 2, nameY + 1);

  const filename = buildPharmacyPdfFilename(rows, meta);
  doc.save(filename);
  return filename;
}

export function buildMaintenancePdfFilename(
  rows: MaintenanceRow[],
  meta: MaintenanceMeta
): string {
  const primaryUnit = rows[0]?.pharmacyUnit?.trim();
  const unitPart = primaryUnit
    ? sanitizeFilenamePart(primaryUnit) || 'Depo_Farmasi'
    : 'Depo_Farmasi';

  const firstDate = rows[0]?.date || getTodayIsoDate();
  const formattedDate =
    formatIndonesianDate(firstDate, meta.dateFormat) || firstDate;
  const datePart =
    sanitizeFilenamePart(formattedDate.replace(/\//g, '-')) || firstDate;

  return `MAINTENANCE_${unitPart}_${datePart}.pdf`;
}

export async function exportMaintenanceFormToPdf(
  rows: MaintenanceRow[],
  meta: MaintenanceMeta
): Promise<string> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = 210;
  const pageHeight = 297;
  const marginX = 14;
  const bottomLimit = pageHeight - 15;
  const contentWidth = pageWidth - marginX * 2; // 182mm
  let cursorY = 12;

  const ensureSpace = (neededHeight: number) => {
    if (cursorY + neededHeight > bottomLimit) {
      doc.addPage();
      cursorY = 16;
    }
  };

  // 1. Kop Surat Resmi RSUD Bayu Asih
  const kopImage = await loadImageAsDataUrl(KOP_IMAGE_SRC);
  if (kopImage && kopImage.width > 0 && kopImage.height > 0) {
    const kopHeight = (contentWidth * kopImage.height) / kopImage.width;
    doc.addImage(kopImage.dataUrl, 'PNG', marginX, cursorY, contentWidth, kopHeight);
    cursorY += kopHeight + 6;
  } else {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('PEMERINTAH KABUPATEN PURWAKARTA', pageWidth / 2, cursorY + 4, {
      align: 'center',
    });
    doc.setFontSize(14);
    doc.text('RSUD "BAYU ASIH"', pageWidth / 2, cursorY + 10, {
      align: 'center',
    });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(
      'Jalan Veteran Nomor 39, Purwakarta, Jawa Barat 41115 · Telepon (0264) 200100',
      pageWidth / 2,
      cursorY + 15,
      { align: 'center' }
    );
    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(0.6);
    doc.line(marginX, cursorY + 18, pageWidth - marginX, cursorY + 18);
    cursorY += 24;
  }

  // 2. Judul Dokumen
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  const titleText = (
    meta.title.trim() || 'LAPORAN MAINTENANCE DEPO / UNIT FARMASI'
  ).toUpperCase();
  doc.text(titleText, pageWidth / 2, cursorY, { align: 'center' });
  cursorY += 8;

  // 3. Field Helper
  const labelWidth = 48;
  const colonX = marginX + labelWidth;
  const valueX = colonX + 4;
  const valueWidth = contentWidth - labelWidth - 4;
  const lineH = 4.3;

  const drawFieldRow = (
    label: string,
    value: string,
    boldValue = false,
    photos: FindingPhoto[] = []
  ) => {
    doc.setFont('helvetica', boldValue ? 'bold' : 'normal');
    doc.setFontSize(9.5);
    const displayValue = value.trim() || (photos.length > 0 ? '' : '-');
    const lines: string[] = displayValue
      ? doc.splitTextToSize(displayValue, valueWidth)
      : [];
    const textHeight = lines.length > 0 ? lines.length * lineH : 0;

    const initialNeeded = Math.max(lineH, Math.min(textHeight, lineH * 3)) + 3;
    ensureSpace(initialNeeded);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(30, 41, 59);
    doc.text(label, marginX, cursorY);
    doc.setFont('helvetica', 'normal');
    doc.text(':', colonX, cursorY);

    doc.setFont('helvetica', boldValue ? 'bold' : 'normal');
    doc.setTextColor(15, 23, 42);
    if (lines.length > 0) {
      let lineY = cursorY;
      for (const line of lines) {
        if (lineY + lineH > bottomLimit) {
          doc.addPage();
          lineY = 16;
        }
        doc.text(line, valueX, lineY);
        lineY += lineH;
      }
      cursorY = lineY;
    } else if (photos.length === 0) {
      cursorY += lineH;
    }

    // Maksimal 2 foto disusun vertikal di bawah Laporan Maintenance
    const limitedPhotos = photos.slice(0, 2);
    if (limitedPhotos.length > 0) {
      cursorY += lines.length > 0 ? 1.5 : 0;
      const gap = 3;
      const boxW = Math.min(88, valueWidth);
      const boxH = 46;

      for (const photo of limitedPhotos) {
        ensureSpace(boxH + 3);
        const boxX = valueX;
        const boxY = cursorY;

        doc.setDrawColor(226, 232, 240);
        doc.setLineWidth(0.25);
        doc.rect(boxX, boxY, boxW, boxH);

        const ratio =
          photo.width && photo.height ? photo.width / photo.height : 1.33;
        let drawW = boxW - 2;
        let drawH = drawW / ratio;
        if (drawH > boxH - 2) {
          drawH = boxH - 2;
          drawW = drawH * ratio;
        }
        const imgX = boxX + (boxW - drawW) / 2;
        const imgY = boxY + (boxH - drawH) / 2;
        doc.addImage(photo.dataUrl, 'JPEG', imgX, imgY, drawW, drawH);

        cursorY += boxH + gap;
      }
      cursorY -= gap;
    }

    cursorY += 1.5;
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.2);
    doc.line(marginX, cursorY, pageWidth - marginX, cursorY);
    cursorY += 4.2;
  };

  const listToRender: MaintenanceRow[] =
    rows.length > 0
      ? rows
      : [
          {
            id: 'empty',
            date: '',
            pharmacyUnit: '',
            maintenanceReport: '',
            photos: [],
          },
        ];

  listToRender.forEach((row, index) => {
    if (index > 0) {
      cursorY += 4;
      ensureSpace(24);
      doc.setDrawColor(148, 163, 184);
      doc.setLineWidth(0.4);
      doc.line(marginX, cursorY, pageWidth - marginX, cursorY);
      cursorY += 6;
    }

    if (listToRender.length > 1) {
      ensureSpace(12);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      doc.text(`Laporan #${index + 1}`, marginX, cursorY);
      cursorY += 5.5;
    }

    drawFieldRow(
      'Tanggal',
      row.date ? formatIndonesianDate(row.date, meta.dateFormat) || row.date : '-'
    );
    drawFieldRow('Nama Depo / Unit Farmasi', row.pharmacyUnit, true);
    drawFieldRow(
      'Laporan Maintenance',
      row.maintenanceReport,
      false,
      (row.photos ?? []).slice(0, 2)
    );
    if ((row.catatan ?? '').trim()) {
      drawFieldRow('Catatan', row.catatan ?? '');
    }
  });

  // Paraf & Nama Tunggal untuk seluruh halaman laporan
  cursorY += 6;
  ensureSpace(34);
  const centerX = pageWidth - marginX - 30;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(30, 41, 59);
  doc.text('Paraf,', centerX, cursorY, { align: 'center' });

  if (meta.signatureDataUrl) {
    const sigW = 36;
    const sigH = sigW / (600 / 240);
    doc.addImage(
      meta.signatureDataUrl,
      'PNG',
      centerX - sigW / 2,
      cursorY + 2.5,
      sigW,
      sigH
    );
  }

  const lineY = cursorY + 19.5;
  doc.setDrawColor(100, 116, 139);
  doc.setLineWidth(0.25);
  doc.line(centerX - 28, lineY, centerX + 28, lineY);

  const picName =
    meta.picName.trim() || '..........................................';
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(picName, centerX, lineY + 4.5, { align: 'center' });

  const filename = buildMaintenancePdfFilename(rows, meta);
  doc.save(filename);
  return filename;
}

export function buildRkkPdfFilename(data: RkkFormData): string {
  const roleCode = data.role === 'ASISTEN APOTEKER' ? 'TVK' : 'Apt';
  const namaPart = sanitizeFilenamePart(data.nama);
  return namaPart ? `RKK_${roleCode}_${namaPart}.pdf` : `RKK_${roleCode}.pdf`;
}

export async function exportRkkFormToPdf(data: RkkFormData): Promise<string> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = 210;
  const pageHeight = 297;
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2; // 182mm
  let cursorY = 12;

  // 1. Kop Surat Resmi RSUD Bayu Asih
  const kopImage = await loadImageAsDataUrl(KOP_IMAGE_SRC);
  if (kopImage && kopImage.width > 0 && kopImage.height > 0) {
    const kopHeight = (contentWidth * kopImage.height) / kopImage.width;
    doc.addImage(kopImage.dataUrl, 'PNG', marginX, cursorY, contentWidth, kopHeight);
    cursorY += kopHeight + 6;
  } else {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('PEMERINTAH KABUPATEN PURWAKARTA', pageWidth / 2, cursorY + 4, {
      align: 'center',
    });
    doc.setFontSize(14);
    doc.text('RSUD "BAYU ASIH"', pageWidth / 2, cursorY + 10, {
      align: 'center',
    });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(
      'Jalan Veteran Nomor 39, Purwakarta, Jawa Barat 41115 · Telepon (0264) 200100',
      pageWidth / 2,
      cursorY + 15,
      { align: 'center' }
    );
    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(0.6);
    doc.line(marginX, cursorY + 18, pageWidth - marginX, cursorY + 18);
    cursorY += 24;
  }

  // 2. Judul & Pilihan Profesi (Sebelum Nama)
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.text('Rincian Kewenangan Klinis (RKK)', pageWidth / 2, cursorY, {
    align: 'center',
  });
  cursorY += 5.5;
  doc.text(data.role, pageWidth / 2, cursorY, { align: 'center' });
  cursorY += 7.5;

  // 3. Identitas Pegawai
  const dots = '.....................................................................................';
  const identityFields = [
    { label: 'Nama', value: data.nama.trim() || dots },
    { label: 'No. STR', value: data.noStr.trim() || dots },
    {
      label: 'Tempat/Tanggal Lahir',
      value: data.tempatTanggalLahir.trim() || dots,
    },
    { label: 'Pendidikan', value: data.pendidikan.trim() || dots },
    { label: 'Unit Kerja', value: data.unitKerja.trim() || dots },
  ];

  const colonX = marginX + 46;
  const valueX = colonX + 4;
  const maxValW = pageWidth - marginX - valueX;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  for (const field of identityFields) {
    doc.text(field.label, marginX, cursorY);
    doc.text(':', colonX, cursorY);
    const lines: string[] = doc.splitTextToSize(field.value, maxValW);
    lines.forEach((line, idx) => {
      doc.text(line, valueX, cursorY + idx * 4.4);
    });
    cursorY += Math.max(1, lines.length) * 4.4 + 1.2;
  }

  cursorY += 4;

  // 4. Kalimat Pengantar & Lampiran Keputusan Direktur
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(
    'Dengan kompetensi/kewenangan klinis sebagai berikut :',
    marginX,
    cursorY
  );
  cursorY += 6.5;

  doc.text('RINCIAN KEWENANGAN KLINIS', pageWidth / 2, cursorY, {
    align: 'center',
  });
  cursorY += 5.5;

  const lampiranX = marginX + contentWidth * 0.46;
  const lampiranMaxW = pageWidth - marginX - lampiranX;
  const lampiranLines = [
    'LAMPIRAN',
    'KEPUTUSAN DIREKTUR RUMAH SAKIT UMUM',
    'DAERAH BAYU ASIH',
    `NOMOR ${data.skNumber.trim() || '................'}`,
    'TENTANG',
    'SURAT PENUGASAN KLINIS DAN RINCIAN',
    `KEWENANGAN KLINIS ATAS NAMA ${data.nama.trim() || '................'}`,
  ];

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  for (const line of lampiranLines) {
    const wrapped: string[] = doc.splitTextToSize(line, lampiranMaxW);
    for (const wLine of wrapped) {
      doc.text(wLine, lampiranX, cursorY);
      cursorY += 4.2;
    }
  }

  cursorY += 3.5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('RINCIAN KEWENANGAN KLINIS', pageWidth / 2, cursorY, {
    align: 'center',
  });
  cursorY += 4;

  // 5. Tabel Rincian Kewenangan Klinis (M, DS, TA, TK)
  const answerByRowIndex: Array<RkkOption | undefined> = [];
  const tableBody: unknown[][] = [];

  for (const section of RKK_SECTIONS) {
    answerByRowIndex.push(undefined);
    tableBody.push([
      {
        content: section.title,
        colSpan: 6,
        styles: { fontStyle: 'bold', halign: 'left' },
      },
    ]);

    for (const item of section.items) {
      answerByRowIndex.push(data.answers[item.id]);
      tableBody.push([item.no, item.label, '', '', '', '']);
    }
  }

  const colMap: Record<RkkOption, number> = {
    M: 2,
    DS: 3,
    TA: 4,
    TK: 5,
  };

  autoTable(doc, {
    startY: cursorY,
    margin: { left: marginX, right: marginX, bottom: 14 },
    head: [
      [
        {
          content: 'No',
          rowSpan: 2,
          styles: { halign: 'center', valign: 'middle' },
        },
        {
          content: 'Kewenangan Klinis',
          rowSpan: 2,
          styles: { halign: 'center', valign: 'middle' },
        },
        { content: 'Disetujui', colSpan: 2, styles: { halign: 'center' } },
        { content: 'Ditolak', colSpan: 2, styles: { halign: 'center' } },
      ],
      ['M', 'DS', 'TA', 'TK'],
    ],
    body: tableBody as never[],
    theme: 'grid',
    showHead: 'everyPage',
    styles: {
      font: 'helvetica',
      fontSize: 9.5,
      textColor: [15, 23, 42],
      lineColor: [15, 23, 42],
      lineWidth: 0.25,
      cellPadding: { top: 2, right: 2.5, bottom: 2, left: 2.5 },
      valign: 'middle',
      overflow: 'linebreak',
    },
    headStyles: {
      fillColor: [255, 255, 255],
      textColor: [15, 23, 42],
      fontStyle: 'bold',
      fontSize: 9.5,
      halign: 'center',
      valign: 'middle',
      lineColor: [15, 23, 42],
      lineWidth: 0.25,
    },
    columnStyles: {
      0: { cellWidth: 12, halign: 'center' },
      1: { cellWidth: 118, halign: 'left' },
      2: { cellWidth: 13, halign: 'center' },
      3: { cellWidth: 13, halign: 'center' },
      4: { cellWidth: 13, halign: 'center' },
      5: { cellWidth: 13, halign: 'center' },
    },
    didDrawCell: (cellData) => {
      if (cellData.section !== 'body') return;
      const chosen = answerByRowIndex[cellData.row.index];
      if (!chosen) return;
      if (cellData.column.index !== colMap[chosen]) return;

      // Gambar simbol ceklis vektor agar tajam di semua PDF viewer
      const cx = cellData.cell.x + cellData.cell.width / 2;
      const cy = cellData.cell.y + cellData.cell.height / 2 + 0.3;
      doc.setDrawColor(15, 23, 42);
      doc.setLineWidth(0.55);
      doc.line(cx - 1.5, cy - 0.1, cx - 0.4, cy + 1.1);
      doc.line(cx - 0.4, cy + 1.1, cx + 1.8, cy - 1.4);
    },
  });

  // 6. Keterangan & Paraf Hierarki + Direktur RSUD Bayu Asih
  let finalY =
    (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable
      ?.finalY ?? cursorY + 30;
  finalY += 8;

  if (finalY + 72 > pageHeight - 14) {
    doc.addPage();
    finalY = 18;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text('KETERANGAN :', marginX, finalY);
  finalY += 5.5;

  doc.setFont('helvetica', 'normal');
  for (const def of RKK_OPTION_DEFINITIONS) {
    doc.text(def.code, marginX, finalY);
    doc.text(':', marginX + 12, finalY);
    doc.text(def.label, marginX + 16, finalY);
    finalY += 5.2;
  }

  finalY += 8;

  // Paraf Hierarki (Kiri)
  const hierWidthLeft = 48;
  const hierWidthRight = 18;
  const hierRowH = 8.5;
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.25);

  doc.rect(marginX, finalY, hierWidthLeft + hierWidthRight, hierRowH);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(
    'PARAF HIERARKI',
    marginX + (hierWidthLeft + hierWidthRight) / 2,
    finalY + 5.5,
    { align: 'center' }
  );

  const hierRows = ['Kabid. Penunjang', 'Wakil Direktur Pelayanan'];
  hierRows.forEach((label, idx) => {
    const ry = finalY + hierRowH + idx * hierRowH;
    doc.rect(marginX, ry, hierWidthLeft, hierRowH);
    doc.rect(marginX + hierWidthLeft, ry, hierWidthRight, hierRowH);
    doc.text(label, marginX + 2.5, ry + 5.5);
  });

  // Direktur RSUD Bayu Asih (Kanan)
  const dirCenterX = pageWidth - marginX - 36;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text('DIREKTUR RSUD BAYU ASIH,', dirCenterX, finalY + 3, {
    align: 'center',
  });
  doc.text(
    (data.directorName.trim() || 'TRI MUHAMMAD').toUpperCase(),
    dirCenterX,
    finalY + 26,
    { align: 'center' }
  );

  const filename = buildRkkPdfFilename(data);
  doc.save(filename);
  return filename;
}

export function buildDelegasiPdfFilename(data: DelegasiCutiData): string {
  const pemberi = sanitizeFilenamePart(data.pemberiNama);
  const formatted = data.terhitungTanggal
    ? formatIndonesianDate(data.terhitungTanggal, 'dd/MM/yyyy').replace(
        /\//g,
        '-'
      )
    : '';
  const start = formatted ? sanitizeFilenamePart(formatted) : '';
  if (pemberi && start) {
    return `SURAT_DELEGASI_CUTI_${pemberi}_${start}.pdf`;
  }
  if (pemberi) {
    return `SURAT_DELEGASI_CUTI_${pemberi}.pdf`;
  }
  return 'SURAT_PENDELEGASIAN_TUGAS.pdf';
}

function renderSingleDelegasiCopyPdf(
  doc: jsPDF,
  data: DelegasiCutiData,
  kopImage: { dataUrl: string; width: number; height: number } | null,
  startX: number,
  formWidth: number,
  compact: boolean
) {
  let cursorY = compact ? 8 : 11;

  // 1. Kop Surat Resmi RSUD Bayu Asih
  if (kopImage && kopImage.width > 0 && kopImage.height > 0) {
    const kopHeight = (formWidth * kopImage.height) / kopImage.width;
    doc.addImage(kopImage.dataUrl, 'PNG', startX, cursorY, formWidth, kopHeight);
    cursorY += kopHeight + (compact ? 4 : 6);
  } else {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(compact ? 8.5 : 11);
    doc.text(
      'PEMERINTAH KABUPATEN PURWAKARTA',
      startX + formWidth / 2,
      cursorY + 3,
      { align: 'center' }
    );
    doc.setFontSize(compact ? 11 : 14);
    doc.text('RSUD "BAYU ASIH"', startX + formWidth / 2, cursorY + (compact ? 7.5 : 10), {
      align: 'center',
    });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(compact ? 7 : 9);
    doc.text(
      'Jalan Veteran Nomor 39, Purwakarta Kode Pos 41115 · Telepon (0264) 200100',
      startX + formWidth / 2,
      cursorY + (compact ? 11.5 : 15),
      { align: 'center' }
    );
    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(0.5);
    doc.line(
      startX,
      cursorY + (compact ? 13.5 : 18),
      startX + formWidth,
      cursorY + (compact ? 13.5 : 18)
    );
    cursorY += compact ? 18 : 24;
  }

  // 2. Judul Surat
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(compact ? 9.5 : 11.5);
  const titleText = 'SURAT PENDELEGASIAN TUGAS';
  doc.text(titleText, startX + formWidth / 2, cursorY, { align: 'center' });
  const titleW = doc.getTextWidth(titleText);
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.32);
  doc.line(
    startX + formWidth / 2 - titleW / 2,
    cursorY + 0.9,
    startX + formWidth / 2 + titleW / 2,
    cursorY + 0.9
  );
  cursorY += compact ? 7.5 : 11;

  // 3. Pembuka & Identitas Pemberi Delegasi
  const fontSize = compact ? 8 : 10;
  const lineStep = compact ? 4.4 : 5.6;
  const rowGap = compact ? 0.9 : 1.5;
  const colonX = startX + (compact ? 25 : 34);
  const valueX = colonX + (compact ? 3 : 4);
  const valueEndX = startX + formWidth;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(fontSize);
  doc.text('Yang bertanda tangan dibawah ini :', startX, cursorY);
  cursorY += compact ? 5.2 : 7.5;

  const drawUnderlinedIdentityBlock = (
    items: { label: string; value: string; bold?: boolean }[],
    lineEndX: number = valueEndX
  ) => {
    const maxW = lineEndX - valueX;
    for (const item of items) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(fontSize);
      doc.text(item.label, startX, cursorY);
      doc.text(':', colonX, cursorY);

      const trimmed = item.value.trim();
      if (trimmed) {
        doc.setFont('helvetica', item.bold ? 'bold' : 'normal');
        if (item.bold) {
          let nameFontSize = compact ? 11.5 : 13;
          doc.setFontSize(nameFontSize);
          while (nameFontSize > 7.5 && doc.getTextWidth(trimmed) > maxW) {
            nameFontSize -= 0.4;
            doc.setFontSize(nameFontSize);
          }
          doc.text(trimmed, valueX, cursorY);
          doc.setDrawColor(15, 23, 42);
          doc.setLineWidth(0.22);
          doc.line(valueX, cursorY + 0.9, lineEndX, cursorY + 0.9);
          cursorY += (compact ? 4.5 : 5.6) + rowGap;
        } else {
          const lines: string[] = doc.splitTextToSize(trimmed, maxW);
          lines.forEach((line, idx) => {
            const lineY = cursorY + idx * (compact ? 4.0 : 5.2);
            doc.text(line, valueX, lineY);
            doc.setDrawColor(15, 23, 42);
            doc.setLineWidth(0.22);
            doc.line(valueX, lineY + 0.9, lineEndX, lineY + 0.9);
          });
          cursorY += Math.max(1, lines.length) * (compact ? 4.0 : 5.2) + rowGap;
        }
      } else {
        doc.setDrawColor(15, 23, 42);
        doc.setLineWidth(0.22);
        doc.line(valueX, cursorY + 0.9, lineEndX, cursorY + 0.9);
        cursorY += lineStep + rowGap * 0.6;
      }
    }
  };

  drawUnderlinedIdentityBlock([
    { label: 'Nama', value: data.pemberiNama, bold: true },
    { label: 'Depo / Unit', value: data.pemberiDepoUnit },
    { label: 'Unit Kerja', value: data.pemberiUnitKerja },
    { label: 'Jabatan', value: data.pemberiJabatan },
    { label: 'Shift Kerja', value: data.pemberiShiftKerja },
  ]);

  cursorY += compact ? 2.5 : 4.5;

  // 4. Penerima Delegasi
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(fontSize);
  doc.text(
    'Dengan ini saya mendelegasikan tugas beserta kewenangan kepada :',
    startX,
    cursorY
  );
  cursorY += compact ? 5.2 : 7.5;

  drawUnderlinedIdentityBlock([
    { label: 'Nama', value: data.penerimaNama, bold: true },
    { label: 'Depo / Unit', value: data.penerimaDepoUnit },
    { label: 'Unit Kerja', value: data.penerimaUnitKerja },
    { label: 'Jabatan', value: data.penerimaJabatan },
    { label: 'Shift Kerja', value: data.penerimaShiftKerja },
  ]);

  // 5. Garis pemisah horizontal
  cursorY += compact ? 2.5 : 4.5;
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.28);
  doc.line(startX, cursorY, startX + formWidth, cursorY);
  cursorY += compact ? 5 : 7.5;

  // 6. Terhitung tanggal & Sampai tanggal
  const startDate = data.terhitungTanggal
    ? formatIndonesianDate(data.terhitungTanggal, 'dd MMMM yyyy')
    : '';
  const endDate = data.sampaiTanggal
    ? formatIndonesianDate(data.sampaiTanggal, 'dd MMMM yyyy')
    : '';

  const dateLineEndX = Math.min(valueEndX, valueX + (compact ? 42 : 64));
  drawUnderlinedIdentityBlock(
    [
      { label: 'Terhitung tanggal', value: startDate },
      { label: 'Sampai tanggal', value: endDate },
    ],
    dateLineEndX
  );

  // 7. Kalimat Penutup
  cursorY += compact ? 2.2 : 4.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(fontSize);
  doc.text(
    'Demikian surat pendelegasian tugas ini saya buat dengan sebenar-benarnya .',
    startX + (compact ? 6 : 10),
    cursorY
  );

  // 8. Blok Tanda Tangan Atas: Purwakarta, Penerima Delegasi & Yang Mendelegasikan Tugas
  cursorY += compact ? 4.8 : 8;
  const leftCenterX = startX + formWidth * 0.235;
  const rightCenterX = startX + formWidth * 0.765;
  const sigBoxWidth = compact ? 58 : 66;

  const lokasi = data.lokasiSurat.trim() || 'Purwakarta';
  const letterDate = data.tanggalSurat
    ? formatIndonesianDate(data.tanggalSurat, 'dd MMMM yyyy')
    : '';

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(fontSize);
  const locText = `${lokasi}, `;
  const locStartX = rightCenterX - sigBoxWidth / 2;
  doc.text(locText, locStartX, cursorY);
  const locW = doc.getTextWidth(locText);
  if (letterDate) {
    doc.text(letterDate, locStartX + locW, cursorY);
  }
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.22);
  doc.line(
    locStartX + locW,
    cursorY + 0.9,
    rightCenterX + sigBoxWidth / 2,
    cursorY + 0.9
  );

  cursorY += compact ? 5.2 : 7;
  const maxRoleW = compact ? 61 : 80;
  const drawFittedRoleHeading = (label: string, cx: number) => {
    doc.setFont('helvetica', 'bold');
    let headingSize = 10;
    doc.setFontSize(headingSize);
    while (headingSize > 8 && doc.getTextWidth(label) > maxRoleW) {
      headingSize -= 0.4;
      doc.setFontSize(headingSize);
    }
    doc.text(label, cx, cursorY, { align: 'center' });
  };
  drawFittedRoleHeading('Penerima Delegasi', leftCenterX);
  drawFittedRoleHeading('Yang Mendelegasikan Tugas', rightCenterX);

  if (data.penerimaSignatureDataUrl) {
    const sigW = compact ? 24 : 34;
    const sigH = sigW / (600 / 240);
    doc.addImage(
      data.penerimaSignatureDataUrl,
      'PNG',
      leftCenterX - sigW / 2,
      cursorY + 1.5,
      sigW,
      sigH
    );
  }
  if (data.pemberiSignatureDataUrl) {
    const sigW = compact ? 24 : 34;
    const sigH = sigW / (600 / 240);
    doc.addImage(
      data.pemberiSignatureDataUrl,
      'PNG',
      rightCenterX - sigW / 2,
      cursorY + 1.5,
      sigW,
      sigH
    );
  }

  const sigNameY = cursorY + (compact ? 14 : 21);

  const drawBracketSignature = (
    cx: number,
    y: number,
    name: string,
    nip: string,
    nipPrefix: string,
    targetNameSize: number = fontSize
  ) => {
    const leftEdge = cx - sigBoxWidth / 2;
    const rightEdge = cx + sigBoxWidth / 2;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(targetNameSize > 11 ? 11.5 : fontSize);
    doc.text('(', leftEdge, y);
    doc.text(')', rightEdge, y);
    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(0.22);
    doc.line(leftEdge + 1.5, y + 0.8, rightEdge - 1.2, y + 0.8);

    if (name.trim()) {
      doc.setFont('helvetica', 'bold');
      let fittedSize = targetNameSize;
      const maxNameWidth = sigBoxWidth - 4;
      doc.setFontSize(fittedSize);
      while (
        fittedSize > 6.5 &&
        doc.getTextWidth(name.trim()) > maxNameWidth
      ) {
        fittedSize -= 0.3;
        doc.setFontSize(fittedSize);
      }
      doc.text(name.trim(), cx, y - 0.2, { align: 'center' });
    }

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(compact ? 7.5 : 9.5);
    doc.text(nipPrefix, leftEdge, y + (compact ? 4 : 5.5));
    const prefixW = doc.getTextWidth(nipPrefix) + 1;
    if (nip.trim()) {
      doc.text(nip.trim(), leftEdge + prefixW, y + (compact ? 4 : 5.5));
    }
    doc.line(
      leftEdge + prefixW,
      y + (compact ? 4.7 : 6.4),
      rightEdge,
      y + (compact ? 4.7 : 6.4)
    );
  };

  drawBracketSignature(
    leftCenterX,
    sigNameY,
    data.penerimaNama,
    data.penerimaNip,
    'NIP :',
    14
  );
  drawBracketSignature(
    rightCenterX,
    sigNameY,
    data.pemberiNama,
    data.pemberiNip,
    'NIP:',
    14
  );

  // 9. Bagian Bawah: CUTI / SISA CUTI + Tabel Paraf Hirarki (Kiri) & Mengetahui (Kanan)
  const bottomTopY = sigNameY + (compact ? 9.5 : 14);

  // Kanan Bawah: Mengetahui
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(fontSize);
  doc.text('Mengetahui', rightCenterX, bottomTopY, { align: 'center' });
  doc.text('Kepala Instalasi Farmasi', rightCenterX, bottomTopY + (compact ? 6.5 : 9), {
    align: 'center',
  });
  doc.text(
    'RSUD Bayu Asih Kabupaten Purwakarta',
    rightCenterX,
    bottomTopY + (compact ? 10.3 : 14),
    { align: 'center' }
  );

  drawBracketSignature(
    rightCenterX,
    bottomTopY + (compact ? 25.5 : 35),
    data.mengetahuiNama,
    data.mengetahuiNip,
    'NIP :',
    11
  );

  // Kiri Bawah 1: Kotak CUTI & SISA CUTI
  const cutiBoxY = bottomTopY + (compact ? 1 : 2);
  const cutiC1 = compact ? 18 : 24;
  const cutiC2 = compact ? 4 : 5.5;
  const cutiC3 = compact ? 15 : 22;
  const cutiC4 = compact ? 11 : 15;
  const cutiRowH = compact ? 5.2 : 7;

  const cutiRows = [
    {
      label: data.leaveType === 'CAP' ? 'CAP' : 'CUTI',
      value: data.cutiHari.trim(),
    },
    { label: 'SISA CUTI', value: data.sisaCutiHari.trim() },
  ];

  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.22);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(compact ? 7.5 : 9.5);

  cutiRows.forEach((cr, idx) => {
    const ry = cutiBoxY + idx * cutiRowH;
    doc.rect(startX, ry, cutiC1, cutiRowH);
    doc.rect(startX + cutiC1, ry, cutiC2, cutiRowH);
    doc.rect(startX + cutiC1 + cutiC2, ry, cutiC3, cutiRowH);
    doc.rect(startX + cutiC1 + cutiC2 + cutiC3, ry, cutiC4, cutiRowH);

    const textY = ry + cutiRowH * 0.68;
    doc.text(cr.label, startX + 1.5, textY);
    doc.text(':', startX + cutiC1 + cutiC2 / 2, textY, { align: 'center' });
    if (cr.value) {
      doc.text(cr.value, startX + cutiC1 + cutiC2 + cutiC3 / 2, textY, {
        align: 'center',
      });
    } else {
      doc.text('...........', startX + cutiC1 + cutiC2 + cutiC3 / 2, textY + 0.5, {
        align: 'center',
      });
    }
    doc.text(
      'HARI',
      startX + cutiC1 + cutiC2 + cutiC3 + cutiC4 / 2,
      textY,
      { align: 'center' }
    );
  });

  // Kiri Bawah 2: Tabel Paraf Hirarki
  const parafTableY = cutiBoxY + cutiRowH * 2 + (compact ? 2.5 : 4);
  const parafW1 = compact ? 38 : 50;
  const parafW2 = compact ? 23 : 30;
  const parafHeaderH = compact ? 4.6 : 7;
  const parafRowH = compact ? 8.8 : 12;

  doc.rect(startX, parafTableY, parafW1 + parafW2, parafHeaderH);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(compact ? 7.5 : 9.5);
  doc.text(
    'Paraf Hirarki',
    startX + (parafW1 + parafW2) / 2,
    parafTableY + parafHeaderH * 0.7,
    { align: 'center' }
  );

  const renderParafRow = (
    rowY: number,
    roleLabel: string,
    personName: string,
    parafDataUrl: string
  ) => {
    doc.rect(startX, rowY, parafW1, parafRowH);
    doc.rect(startX + parafW1, rowY, parafW2, parafRowH);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(compact ? 7.1 : 9.5);

    const hasName = Boolean(personName.trim());
    doc.text(
      roleLabel,
      startX + 1.5,
      rowY + (hasName ? (compact ? 3.5 : 4.5) : compact ? 4.6 : 5.5)
    );
    if (hasName) {
      let fittedNameSize = compact ? 6.2 : 8.0;
      const maxSubW = parafW1 - 2.6;
      doc.setFontSize(fittedNameSize);
      while (
        fittedNameSize > 4.4 &&
        doc.getTextWidth(personName.trim()) > maxSubW
      ) {
        fittedNameSize -= 0.25;
        doc.setFontSize(fittedNameSize);
      }
      doc.text(personName.trim(), startX + 1.5, rowY + (compact ? 7.0 : 9.2));
    }

    doc.setFontSize(compact ? 7.1 : 9.5);
    doc.text(':', startX + parafW1 + 1.2, rowY + (compact ? 4.6 : 5.5));

    if (parafDataUrl) {
      const pW = compact ? 17.5 : 22;
      const pH = pW / (600 / 240);
      doc.addImage(
        parafDataUrl,
        'PNG',
        startX + parafW1 + 3.5,
        rowY + Math.max(0.6, (parafRowH - pH) / 2),
        pW,
        pH
      );
    }
  };

  const row1Y = parafTableY + parafHeaderH;
  renderParafRow(
    row1Y,
    'Apoteker Penanggung Jawab',
    data.apjNama || '',
    data.parafApjDataUrl || ''
  );

  const row2Y = row1Y + parafRowH;
  renderParafRow(
    row2Y,
    'Koordinator',
    data.koordinatorNama || '',
    data.parafKoordinatorDataUrl || ''
  );

  // Footer pojok kanan bawah ("CUTI" bila CUTI, "Cuti Alasan Penting" bila CAP)
  const footerText =
    data.leaveType === 'CAP' ? 'Cuti Alasan Penting' : 'CUTI';
  const pageHeight = doc.internal.pageSize.getHeight();
  const footerY = Math.min(
    pageHeight - 5,
    Math.max(row2Y + parafRowH + 4.5, pageHeight - 7)
  );
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(compact ? 8.5 : 10);
  doc.setTextColor(15, 23, 42);
  doc.text(footerText, startX + formWidth, footerY, { align: 'right' });
}

export async function exportDelegasiFormToPdf(
  data: DelegasiCutiData
): Promise<string> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a5',
  });

  const kopImage = await loadImageAsDataUrl(KOP_IMAGE_SRC);
  renderSingleDelegasiCopyPdf(doc, data, kopImage, 9, 130, true);

  const filename = buildDelegasiPdfFilename(data);
  doc.save(filename);
  return filename;
}

export async function exportDelegasiRekapToPdf(
  records: DelegasiRekapRecord[]
): Promise<string> {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = 297;
  const marginX = 14;
  let cursorY = 12;

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(
    'REKAPITULASI PENDELEGASIAN TUGAS & CUTI PEGAWAI',
    pageWidth / 2,
    cursorY,
    { align: 'center' }
  );
  cursorY += 5.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(
    'INSTALASI FARMASI · RSUD "BAYU ASIH" KABUPATEN PURWAKARTA',
    pageWidth / 2,
    cursorY,
    { align: 'center' }
  );
  cursorY += 7;

  const body = records.map((rec, index) => {
    const startFmt = rec.terhitungTanggal
      ? formatIndonesianDate(rec.terhitungTanggal, 'dd/MM/yyyy')
      : '-';
    const endFmt = rec.sampaiTanggal
      ? formatIndonesianDate(rec.sampaiTanggal, 'dd/MM/yyyy')
      : '-';
    const leaveKind = rec.leaveType === 'CAP' ? 'CAP' : 'CUTI';
    return [
      String(index + 1),
      leaveKind,
      rec.pemberiNama || '-',
      rec.pemberiDepoUnit || '-',
      rec.pemberiShiftKerja || '-',
      rec.penerimaNama || '-',
      `${startFmt} s.d. ${endFmt}`,
      rec.cutiHari ? `${rec.cutiHari} Hr` : '-',
      rec.sisaCutiHari ? `${rec.sisaCutiHari} Hr` : '-',
    ];
  });

  autoTable(doc, {
    startY: cursorY,
    margin: { left: marginX, right: marginX },
    head: [
      [
        'No',
        'Jenis',
        'Yang Mendelegasikan',
        'Depo / Unit',
        'Shift',
        'Penerima Delegasi',
        'Tanggal',
        'Lama',
        'Sisa Cuti',
      ],
    ],
    body,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 8.5,
      textColor: [15, 23, 42],
      lineColor: [148, 163, 184],
      lineWidth: 0.2,
      cellPadding: 2.2,
    },
    headStyles: {
      fillColor: [4, 120, 87],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 10 },
      1: { halign: 'center', cellWidth: 18 },
      4: { halign: 'center', cellWidth: 18 },
      6: { halign: 'center', cellWidth: 42 },
      7: { halign: 'center', cellWidth: 16 },
      8: { halign: 'center', cellWidth: 20 },
    },
    didParseCell: (hookData) => {
      if (hookData.section !== 'body') return;
      const rec = records[hookData.row.index];
      const isCap = rec?.leaveType === 'CAP';
      hookData.cell.styles.fillColor = isCap
        ? [245, 240, 255]
        : [236, 253, 245];
      if (hookData.column.index === 1) {
        hookData.cell.styles.fontStyle = 'bold';
        hookData.cell.styles.textColor = isCap
          ? [107, 33, 168]
          : [6, 95, 70];
      }
    },
  });

  const filename = `REKAP_DELEGASI_CUTI_${getTodayIsoDate()}.pdf`;
  doc.save(filename);
  return filename;
}

export function buildSupervisiPdfFilename(
  data: SupervisiFormData,
  mode: SupervisiMode = 'ruangan'
): string {
  const prefix =
    mode === 'depo' ? 'SUPERVISI_DEPO_FARMASI' : 'SUPERVISI_APOTEKER';
  const unitPart =
    sanitizeFilenamePart(data.namaUnit || (mode === 'depo' ? 'Depo' : 'Ruangan')) ||
    (mode === 'depo' ? 'Depo' : 'Ruangan');
  const dateRaw = data.tanggalSupervisi || getTodayIsoDate();
  const formatted = formatIndonesianDate(dateRaw, 'dd MMMM yyyy') || dateRaw;
  const datePart =
    sanitizeFilenamePart(formatted.replace(/\//g, '-')) || dateRaw;
  return `${prefix}_${unitPart}_${datePart}.pdf`;
}

export async function exportSupervisiFormToPdf(
  data: SupervisiFormData,
  mode: SupervisiMode = 'ruangan'
): Promise<string> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = 210;
  const marginX = mode === 'depo' ? 11 : 12;
  const contentWidth = pageWidth - marginX * 2;
  const isDepo = mode === 'depo';
  const accentFill: [number, number, number] = isDepo
    ? [217, 232, 245]
    : [226, 221, 245];
  let cursorY = isDepo ? 7 : 10;

  // 1. Kop Surat Resmi RSUD Bayu Asih
  const kopImage = await loadImageAsDataUrl(KOP_IMAGE_SRC);
  if (kopImage && kopImage.width > 0 && kopImage.height > 0) {
    const kopHeight = (contentWidth * kopImage.height) / kopImage.width;
    doc.addImage(kopImage.dataUrl, 'PNG', marginX, cursorY, contentWidth, kopHeight);
    cursorY += kopHeight + (isDepo ? 1.8 : 3);
  } else {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('PEMERINTAH KABUPATEN PURWAKARTA', pageWidth / 2, cursorY + 4, {
      align: 'center',
    });
    doc.setFontSize(14);
    doc.text('RSUD "BAYU ASIH"', pageWidth / 2, cursorY + 10, {
      align: 'center',
    });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(
      'Jalan Veteran Nomor 39, Purwakarta, Jawa Barat 41115 · Telepon (0264) 200100',
      pageWidth / 2,
      cursorY + 15,
      { align: 'center' }
    );
    cursorY += 20;
  }

  // Garis tipis + Banner
  const bannerTitle = getSupervisiBannerTitle(mode);
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.35);
  doc.line(marginX, cursorY, pageWidth - marginX, cursorY);
  cursorY += isDepo ? 0.9 : 1.2;

  const bannerH = isDepo ? 5.2 : 6.5;
  doc.setFillColor(accentFill[0], accentFill[1], accentFill[2]);
  doc.setLineWidth(0.25);
  doc.rect(marginX, cursorY, contentWidth, bannerH, 'FD');
  doc.setFont('helvetica', 'bolditalic');
  doc.setFontSize(isDepo ? 9.5 : 10.5);
  doc.setTextColor(15, 23, 42);
  doc.text(bannerTitle, pageWidth / 2, cursorY + (isDepo ? 3.7 : 4.4), {
    align: 'center',
  });
  cursorY += bannerH + (isDepo ? 1.6 : 2.5);

  // 2. Tabel Identitas Supervisi
  const formattedDate = data.tanggalSupervisi
    ? (
        formatIndonesianDate(data.tanggalSupervisi, 'dd MMMM yyyy') ||
        data.tanggalSupervisi
      ).toUpperCase()
    : '';

  autoTable(doc, {
    startY: cursorY,
    margin: { left: marginX, right: marginX },
    body: [
      [getSupervisiUnitFieldLabel(mode), ':', data.namaUnit.trim() || ''],
      [
        isDepo ? 'PETUGAS YANG MEN-SUPERVISI' : 'PETUGAS YANG MENSUPERVISI',
        ':',
        data.petugasMensupervisi.trim() || '',
      ],
      ['PETUGAS YANG DI-SUPERVISI', ':', data.petugasDisupervisi.trim() || ''],
      ['TANGGAL SUPERVISI', ':', formattedDate],
    ],
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: isDepo ? 7.8 : 8.8,
      textColor: [15, 23, 42],
      lineColor: [15, 23, 42],
      lineWidth: 0.25,
      cellPadding: isDepo
        ? { top: 0.85, right: 1.6, bottom: 0.85, left: 1.6 }
        : { top: 1.4, right: 2, bottom: 1.4, left: 2 },
      valign: 'middle',
    },
    columnStyles: {
      0: { cellWidth: isDepo ? 68 : 63 },
      1: { cellWidth: 5.5, halign: 'center' },
      2: { cellWidth: contentWidth - (isDepo ? 73.5 : 68.5) },
    },
  });

  cursorY =
    ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable
      ?.finalY ?? cursorY + 20) + (isDepo ? 1.8 : 3);

  // 3. Tabel Aspek & Hasil Penilaian
  type SupervisiTableRowMeta =
    | { kind: 'section'; title: string }
    | { kind: 'item'; item: SupervisiAspectItem };

  const rowMetaList: SupervisiTableRowMeta[] = [];
  const tableBody: unknown[][] = [];

  for (const section of getSupervisiSections(mode)) {
    rowMetaList.push({ kind: 'section', title: section.title });
    tableBody.push([
      {
        content: section.title,
        colSpan: 3,
        styles: {
          fillColor: accentFill,
          fontStyle: 'italic',
          fontSize: isDepo ? 7.4 : 8.8,
          halign: 'left',
          cellPadding: isDepo
            ? { top: 0.75, right: 2, bottom: 0.75, left: 2.5 }
            : { top: 1.3, right: 2, bottom: 1.3, left: 3 },
        },
      },
    ]);

    const sectionItems = data.items.filter(
      (item) => item.section === section.id
    );
    for (const item of sectionItems) {
      rowMetaList.push({ kind: 'item', item });
      tableBody.push([String(item.no), item.aspek, '']);
    }
  }

  const colNoW = isDepo ? 8.5 : 10;
  const colHasilW = isDepo ? 46 : 48;
  const colAspekW = contentWidth - colNoW - colHasilW;
  const hasilFontSize = isDepo ? 7.1 : 8.5;
  const hasilLineH = isDepo ? 3.05 : 3.7;
  const noteFontSize = isDepo ? 6.2 : 7;
  const noteLineH = isDepo ? 2.6 : 3.0;

  const computeHasilMetrics = (item: SupervisiAspectItem) => {
    const hasilText = item.hasil.trim();
    const noteText = item.catatan.trim();
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(hasilFontSize);
    const hasilLines = hasilText
      ? (doc.splitTextToSize(hasilText, colHasilW - 3.5) as string[])
      : [];
    doc.setFontSize(noteFontSize);
    const noteLines = noteText
      ? (doc.splitTextToSize(noteText, colHasilW - 3.5) as string[])
      : [];
    const textBlockH =
      hasilLines.length * hasilLineH +
      noteLines.length * noteLineH +
      (hasilLines.length > 0 && noteLines.length > 0 ? 0.7 : 0);
    const headerBandH = Math.max(
      isDepo ? 4.0 : 5.8,
      textBlockH + (isDepo ? 1.6 : 2.6)
    );
    return { hasilLines, noteLines, textBlockH, headerBandH };
  };

  autoTable(doc, {
    startY: cursorY,
    margin: { left: marginX, right: marginX, bottom: isDepo ? 10 : 14 },
    head: [['NO', 'ASPEK PENILAIAN', 'HASIL PENILAIAN']],
    body: tableBody as string[][],
    theme: 'grid',
    showHead: 'everyPage',
    styles: {
      font: 'helvetica',
      fontSize: isDepo ? 7.1 : 8.5,
      textColor: [15, 23, 42],
      lineColor: [15, 23, 42],
      lineWidth: 0.25,
      cellPadding: isDepo
        ? { top: 0.8, right: 1.5, bottom: 0.8, left: 1.5 }
        : { top: 1.6, right: 2, bottom: 1.6, left: 2 },
      valign: 'middle',
      overflow: 'linebreak',
    },
    headStyles: {
      fillColor: [255, 255, 255],
      textColor: [15, 23, 42],
      fontStyle: 'normal',
      fontSize: isDepo ? 8.3 : 9.5,
      halign: 'center',
      valign: 'middle',
      minCellHeight: isDepo ? 5.2 : 7,
      lineColor: [15, 23, 42],
      lineWidth: 0.25,
    },
    columnStyles: {
      0: { cellWidth: colNoW, halign: 'center', fontStyle: 'italic' },
      1: {
        cellWidth: colAspekW,
        halign: 'left',
        fontStyle: 'italic',
        fontSize: isDepo ? 8.2 : 9.8,
      },
      2: { cellWidth: colHasilW, halign: 'center', valign: 'top' },
    },
    didParseCell: (hookData) => {
      if (hookData.section !== 'body') return;
      const meta = rowMetaList[hookData.row.index];
      if (!meta || meta.kind !== 'item') return;
      const item = meta.item;

      if (hookData.column.index === 2) {
        const photos = item.photos ?? [];
        const { headerBandH } = computeHasilMetrics(item);
        if (photos.length > 0) {
          const slotH = 38;
          const gap = 2;
          const photosH =
            photos.length * slotH + Math.max(0, photos.length - 1) * gap;
          hookData.cell.styles.minCellHeight = headerBandH + photosH + 3;
        } else {
          hookData.cell.styles.minCellHeight = Math.max(
            isDepo ? 4.2 : 6.2,
            headerBandH
          );
        }
      }
    },
    didDrawCell: (hookData) => {
      if (hookData.section !== 'body' || hookData.column.index !== 2) return;
      const meta = rowMetaList[hookData.row.index];
      if (!meta || meta.kind !== 'item') return;
      const item = meta.item;
      const cell = hookData.cell;
      const photos = item.photos ?? [];
      const { hasilLines, noteLines, textBlockH, headerBandH } =
        computeHasilMetrics(item);

      const startY =
        photos.length > 0
          ? cell.y + (isDepo ? 0.9 : 1.3)
          : cell.y + Math.max((cell.height - textBlockH) / 2, isDepo ? 0.7 : 1.1);

      let lineCursorY = startY + hasilLineH * 0.76;
      if (hasilLines.length > 0) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(hasilFontSize);
        doc.setTextColor(15, 23, 42);
        hasilLines.forEach((line) => {
          doc.text(line, cell.x + cell.width / 2, lineCursorY, {
            align: 'center',
          });
          lineCursorY += hasilLineH;
        });
      }

      if (noteLines.length > 0) {
        if (hasilLines.length > 0) {
          lineCursorY += 0.4;
        }
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(noteFontSize);
        doc.setTextColor(71, 85, 105);
        noteLines.forEach((line) => {
          doc.text(line, cell.x + cell.width / 2, lineCursorY, {
            align: 'center',
          });
          lineCursorY += noteLineH;
        });
      }

      if (photos.length > 0) {
        const dividerY = cell.y + headerBandH;
        doc.setDrawColor(15, 23, 42);
        doc.setLineWidth(0.25);
        doc.line(cell.x, dividerY, cell.x + cell.width, dividerY);

        const padX = 2;
        const boxW = cell.width - padX * 2;
        const slotH = 38;
        const gap = 2;

        photos.forEach((photo, idx) => {
          const boxX = cell.x + padX;
          const boxY = dividerY + 1.5 + idx * (slotH + gap);
          const ratio =
            photo.width && photo.height ? photo.width / photo.height : 1.33;
          let drawW = boxW;
          let drawH = drawW / ratio;
          if (drawH > slotH) {
            drawH = slotH;
            drawW = drawH * ratio;
          }
          const imgX = boxX + (boxW - drawW) / 2;
          const imgY = boxY + (slotH - drawH) / 2;
          const imgFmt = photo.dataUrl.startsWith('data:image/png')
            ? 'PNG'
            : 'JPEG';
          doc.addImage(photo.dataUrl, imgFmt, imgX, imgY, drawW, drawH);
        });
      }
    },
  });

  // 4. Blok Tanda Tangan Petugas
  const finalY =
    (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable
      ?.finalY ?? cursorY + 40;
  let signY = finalY + (isDepo ? 5 : 8);
  if (signY + (isDepo ? 24 : 32) > 289) {
    doc.addPage();
    signY = 18;
  }

  const leftCenterX = marginX + contentWidth * 0.25;
  const rightCenterX = marginX + contentWidth * 0.75;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(isDepo ? 8.5 : 9.5);
  doc.setTextColor(15, 23, 42);
  doc.text('Petugas Yang Disupervisi', leftCenterX, signY, { align: 'center' });
  doc.text('Petugas Yang Mensupervisi', rightCenterX, signY, {
    align: 'center',
  });

  const drawSignBlock = (
    centerX: number,
    name: string,
    signatureDataUrl: string
  ) => {
    if (signatureDataUrl) {
      const sigW = isDepo ? 28 : 34;
      const sigH = sigW / (600 / 240);
      doc.addImage(
        signatureDataUrl,
        'PNG',
        centerX - sigW / 2,
        signY + 2.5,
        sigW,
        sigH
      );
    }

    const lineY = signY + (isDepo ? 17 : 21);
    const halfLineW = 24;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(isDepo ? 8.5 : 9.5);
    doc.text('(', centerX - halfLineW - 2, lineY);
    doc.text(')', centerX + halfLineW + 1, lineY);
    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(0.25);
    doc.line(centerX - halfLineW, lineY + 0.6, centerX + halfLineW, lineY + 0.6);

    if (name.trim()) {
      doc.text(name.trim(), centerX, lineY, { align: 'center' });
    }
  };

  drawSignBlock(
    leftCenterX,
    data.petugasDisupervisi,
    data.disupervisiSignatureDataUrl
  );
  drawSignBlock(
    rightCenterX,
    data.petugasMensupervisi,
    data.mensupervisiSignatureDataUrl
  );

  const filename = buildSupervisiPdfFilename(data, mode);
  doc.save(filename);
  return filename;
}

export function buildSuhuPdfFilename(data: SuhuFormData): string {
  const unitPart = sanitizeFilenamePart(data.namaRuangan);
  const bulanPart = sanitizeFilenamePart(data.bulan);
  const tahunPart = sanitizeFilenamePart(data.tahun);
  const period = [bulanPart, tahunPart].filter(Boolean).join('_');
  const parts = ['PEMANTAUAN_SUHU', unitPart, period].filter(Boolean);
  return `${parts.join('_')}.pdf`;
}

export async function exportSuhuFormToPdf(data: SuhuFormData): Promise<string> {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = 297;
  const marginX = 7.5;
  const contentWidth = pageWidth - marginX * 2; // 282mm

  // 1. Header: Logo RSBA + RSUD " BAYU ASIH " + Judul
  const logo = await loadRsbaLogoDataUrl();
  const topY = 5.5;
  let textStartX = marginX + 14;
  if (logo && logo.width > 0 && logo.height > 0) {
    const logoH = 11.5;
    const logoW = (logoH * logo.width) / logo.height;
    doc.addImage(logo.dataUrl, 'PNG', marginX + 1, topY, logoW, logoH);
    textStartX = marginX + logoW + 3;
  }

  const rsbaCenterX = textStartX + 34;
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.text('RSUD " BAYU ASIH "', rsbaCenterX, topY + 3.2, { align: 'center' });
  doc.setFontSize(6.5);
  doc.text(
    'Jl. Veteran No.39 Telp. (0264) 200100-202215 Fax. 202215',
    rsbaCenterX,
    topY + 6.6,
    { align: 'center' }
  );
  doc.setFontSize(7);
  doc.text('PURWAKARTA 41115', rsbaCenterX, topY + 10.0, { align: 'center' });

  const titleCenterX = marginX + contentWidth * 0.62;
  if (data.namaRuangan.trim()) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(51, 65, 85);
    doc.text(
      `UNIT / RUANGAN : ${data.namaRuangan.trim().toUpperCase()}`,
      pageWidth - marginX,
      topY + 4.2,
      { align: 'right' }
    );
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(
    'CHECK LIST TEMPERATUR RUANGAN DAN KELEMBABAN',
    titleCenterX,
    topY + 10.5,
    { align: 'center' }
  );

  // 2. Grid 94 Kolom
  const gridStartY = 19;
  const labelW = 12.5;
  const dataW = contentWidth - labelW;
  const colW = dataW / 93;
  const dayW = colW * 3;

  const tanggalH = 4.0;
  const psmH = 3.5;
  const subHeadH = 3.7;
  const tempRowH = 3.2; // 23 * 3.2 = 73.6mm
  const humRowH = 3.2; // 15 * 3.2 = 48.0mm
  const iniRowH = 5.2;
  const parafRowH = 5.2;

  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.18);

  // Header Tanggal & 1..31 + P S M
  doc.setFillColor(255, 255, 255);
  doc.rect(marginX, gridStartY, labelW, tanggalH + psmH);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.5);
  doc.setTextColor(15, 23, 42);
  doc.text('Tanggal', marginX + labelW / 2, gridStartY + (tanggalH + psmH) / 2 + 1, {
    align: 'center',
  });

  SUHU_DAYS.forEach((day, dayIdx) => {
    const dx = marginX + labelW + dayIdx * dayW;
    doc.rect(dx, gridStartY, dayW, tanggalH);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.2);
    doc.text(String(day), dx + dayW / 2, gridStartY + 2.8, { align: 'center' });

    SUHU_SHIFTS.forEach((shift, shiftIdx) => {
      const sx = dx + shiftIdx * colW;
      doc.rect(sx, gridStartY + tanggalH, colW, psmH);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(5.2);
      doc.text(shift, sx + colW / 2, gridStartY + tanggalH + 2.5, {
        align: 'center',
      });
    });
  });

  // Sub-header °C | TEMPERATUR RUANGAN
  let curY = gridStartY + tanggalH + psmH;
  doc.rect(marginX, curY, labelW, subHeadH);
  doc.rect(marginX + labelW, curY, dataW, subHeadH);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.8);
  doc.text('°C', marginX + labelW / 2, curY + 2.7, { align: 'center' });
  doc.text('TEMPERATUR RUANGAN', marginX + labelW + 1.5, curY + 2.7);
  curY += subHeadH;

  // Baris Temperatur 36..14
  const tempGridTopY = curY;
  SUHU_TEMP_ROWS.forEach((temp, rIdx) => {
    const ry = tempGridTopY + rIdx * tempRowH;
    const gray = isTempOutOfRange(temp);
    if (gray) {
      doc.setFillColor(191, 191, 191);
      doc.rect(marginX, ry, contentWidth, tempRowH, 'FD');
    } else {
      doc.rect(marginX, ry, labelW, tempRowH);
    }

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.2);
    doc.setTextColor(15, 23, 42);
    doc.text(String(temp), marginX + labelW / 2, ry + 2.35, {
      align: 'center',
    });

    for (let c = 0; c < 93; c++) {
      doc.rect(marginX + labelW + c * colW, ry, colW, tempRowH);
    }
  });
  curY = tempGridTopY + SUHU_TEMP_ROWS.length * tempRowH;

  // Sub-header % | KELEMBABAN RUANGAN
  doc.rect(marginX, curY, labelW, subHeadH);
  doc.rect(marginX + labelW, curY, dataW, subHeadH);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.8);
  doc.text('%', marginX + labelW / 2, curY + 2.7, { align: 'center' });
  doc.text('KELEMBABAN RUANGAN', marginX + labelW + 1.5, curY + 2.7);
  curY += subHeadH;

  // Baris Kelembaban 90..20
  const humGridTopY = curY;
  SUHU_HUMIDITY_ROWS.forEach((hum, rIdx) => {
    const ry = humGridTopY + rIdx * humRowH;
    const gray = isHumidityOutOfRange(hum);
    if (gray) {
      doc.setFillColor(191, 191, 191);
      doc.rect(marginX, ry, contentWidth, humRowH, 'FD');
    } else {
      doc.rect(marginX, ry, labelW, humRowH);
    }

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.2);
    doc.setTextColor(15, 23, 42);
    doc.text(String(hum), marginX + labelW / 2, ry + 2.35, {
      align: 'center',
    });

    for (let c = 0; c < 93; c++) {
      doc.rect(marginX + labelW + c * colW, ry, colW, humRowH);
    }
  });
  curY = humGridTopY + SUHU_HUMIDITY_ROWS.length * humRowH;

  // Baris Inisial & Paraf
  const iniTopY = curY;
  const parafTopY = iniTopY + iniRowH;
  doc.rect(marginX, iniTopY, labelW, iniRowH);
  doc.rect(marginX, parafTopY, labelW, parafRowH);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.4);
  doc.setTextColor(15, 23, 42);
  doc.text('Inisial', marginX + labelW / 2, iniTopY + 3.4, { align: 'center' });
  doc.text('Paraf', marginX + labelW / 2, parafTopY + 3.4, { align: 'center' });

  const tempPoints: { cx: number; cy: number; outOfRange: boolean }[] = [];
  const humPoints: { cx: number; cy: number; outOfRange: boolean }[] = [];

  SUHU_DAYS.forEach((day, dayIdx) => {
    const rec = data.entries[String(day)];
    SUHU_SHIFTS.forEach((shift, shiftIdx) => {
      const colIdx = dayIdx * 3 + shiftIdx;
      const sx = marginX + labelW + colIdx * colW;
      const cx = sx + colW / 2;

      doc.rect(sx, iniTopY, colW, iniRowH);
      doc.rect(sx, parafTopY, colW, parafRowH);

      const entry = rec?.[shift];
      if (!entry) return;

      if (entry.inisial.trim()) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(4.4);
        doc.setTextColor(15, 23, 42);
        doc.text(entry.inisial.trim().slice(0, 4), cx, iniTopY + 3.4, {
          align: 'center',
        });
      }

      if (entry.paraf.trim()) {
        const parafTxt = entry.paraf.trim();
        if (parafTxt === '✓' || parafTxt === '✔') {
          doc.setDrawColor(15, 23, 42);
          doc.setLineWidth(0.28);
          const py = parafTopY + iniRowH / 2 + 0.3;
          doc.line(cx - 0.7, py, cx - 0.2, py + 0.65);
          doc.line(cx - 0.2, py + 0.65, cx + 0.85, py - 0.75);
          doc.setLineWidth(0.18);
        } else {
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(4.4);
          doc.setTextColor(15, 23, 42);
          doc.text(parafTxt.slice(0, 4), cx, parafTopY + 3.4, {
            align: 'center',
          });
        }
      }

      const parsedTemp = parseNumericValue(entry.temp);
      if (parsedTemp !== null) {
        const clamped = Math.min(36, Math.max(14, parsedTemp));
        const rowFloat = 36 - clamped;
        const cy = tempGridTopY + (rowFloat + 0.5) * tempRowH;
        tempPoints.push({ cx, cy, outOfRange: isTempOutOfRange(parsedTemp) });
      }

      const parsedHum = parseNumericValue(entry.humidity);
      if (parsedHum !== null) {
        const clamped = Math.min(90, Math.max(20, parsedHum));
        const rowFloat = (90 - clamped) / 5;
        const cy = humGridTopY + (rowFloat + 0.5) * humRowH;
        humPoints.push({
          cx,
          cy,
          outOfRange: isHumidityOutOfRange(parsedHum),
        });
      }
    });
  });

  // Garis penghubung opsional
  if (data.connectDots) {
    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(0.42);
    for (let i = 1; i < tempPoints.length; i++) {
      doc.line(
        tempPoints[i - 1].cx,
        tempPoints[i - 1].cy,
        tempPoints[i].cx,
        tempPoints[i].cy
      );
    }
    for (let i = 1; i < humPoints.length; i++) {
      doc.line(
        humPoints[i - 1].cx,
        humPoints[i - 1].cy,
        humPoints[i].cx,
        humPoints[i].cy
      );
    }
  }

  // Penanda Titik ●
  for (const pt of [...tempPoints, ...humPoints]) {
    if (pt.outOfRange) {
      doc.setFillColor(185, 28, 28);
    } else {
      doc.setFillColor(15, 23, 42);
    }
    doc.circle(pt.cx, pt.cy, 0.95, 'F');
  }

  // 3. Footer: BULAN, TAHUN, PENANGGUNG JAWAB, CATATAN
  const footerY = parafTopY + parafRowH + 4.5;
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.22);
  doc.setTextColor(15, 23, 42);

  // Kiri: Bulan & Tahun
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  doc.text('BULAN', marginX, footerY);
  doc.text(':', marginX + 14, footerY);
  doc.line(marginX + 17, footerY + 0.8, marginX + 62, footerY + 0.8);
  if (data.bulan.trim()) {
    doc.text(data.bulan.trim().toUpperCase(), marginX + 18, footerY);
  }

  doc.text('TAHUN', marginX, footerY + 5);
  doc.text(':', marginX + 14, footerY + 5);
  doc.line(marginX + 17, footerY + 5.8, marginX + 62, footerY + 5.8);
  if (data.tahun.trim()) {
    doc.text(data.tahun.trim(), marginX + 18, footerY + 5);
  }

  // Penanggung Jawab
  const pjCenterX = marginX + 31;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  doc.text('PENANGGUNG JAWAB', pjCenterX, footerY + 12, { align: 'center' });

  if (data.penanggungJawabSignatureDataUrl) {
    const sigW = 24;
    const sigH = sigW / (600 / 240);
    doc.addImage(
      data.penanggungJawabSignatureDataUrl,
      'PNG',
      pjCenterX - sigW / 2,
      footerY + 13.5,
      sigW,
      sigH
    );
  }

  const pjNameY = footerY + 26.5;
  const pjName = data.penanggungJawab.trim();
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.text('(', pjCenterX - 24, pjNameY);
  doc.text(')', pjCenterX + 24, pjNameY);
  doc.line(pjCenterX - 22, pjNameY + 0.7, pjCenterX + 22, pjNameY + 0.7);
  if (pjName) {
    doc.setFont('helvetica', 'bold');
    doc.text(pjName, pjCenterX, pjNameY, { align: 'center' });
  }

  // Kanan: CATATAN + 4 garis horizontal
  const catLabelX = marginX + 76;
  const catColonX = catLabelX + 19;
  const catLineStartX = catColonX + 4;
  const catLineEndX = pageWidth - marginX;
  const maxCatTextW = catLineEndX - catLineStartX - 2;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  doc.text('CATATAN', catLabelX, footerY);
  doc.text(':', catColonX, footerY);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.6);
  const noteLines: string[] = [];
  for (const para of (data.catatan || '').split(/\r?\n/)) {
    const trimmed = para.trim();
    if (!trimmed) {
      noteLines.push('');
    } else {
      const wrapped = doc.splitTextToSize(trimmed, maxCatTextW) as string[];
      noteLines.push(...wrapped);
    }
  }
  for (let i = 0; i < 4; i++) {
    const ly = footerY + i * 5.2;
    doc.line(catLineStartX, ly + 0.8, catLineEndX, ly + 0.8);
    if (noteLines[i]?.trim()) {
      doc.text(noteLines[i].trim(), catLineStartX + 1, ly);
    }
  }

  const filename = buildSuhuPdfFilename(data);
  doc.save(filename);
  return filename;
}

export function buildBscPdfFilename(data: BscFormData): string {
  const parts = ['Pemantauan_Tekanan_BSC'];
  const ruangPart = sanitizeFilenamePart(data.ruang);
  const bulanPart = sanitizeFilenamePart(data.bulan);
  const tahunPart = sanitizeFilenamePart(data.tahun);
  if (ruangPart) parts.push(ruangPart);
  if (bulanPart) parts.push(bulanPart);
  if (tahunPart) parts.push(tahunPart);
  return `${parts.join('_')}.pdf`;
}

export async function exportBscFormToPdf(data: BscFormData): Promise<string> {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = 297;
  const marginX = 7;
  const contentWidth = pageWidth - marginX * 2; // 283mm

  // 1. Kop Surat (kiri) & Judul (kanan)
  const kopLogos = await loadBscKopLogos();
  if (kopLogos) {
    const shieldH = 12.2;
    const shieldW = (shieldH * kopLogos.shieldWidth) / kopLogos.shieldHeight;
    doc.addImage(kopLogos.shieldDataUrl, 'PNG', marginX, 4.5, shieldW, shieldH);

    const rsbaH = 11.5;
    const rsbaW = (rsbaH * kopLogos.rsbaWidth) / kopLogos.rsbaHeight;
    doc.addImage(kopLogos.rsbaDataUrl, 'PNG', marginX + 86, 4.8, rsbaW, rsbaH);
  }

  const kopTextCenterX = marginX + 49;
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.text('PEMERINTAH KABUPATEN PURWAKARTA', kopTextCenterX, 7, {
    align: 'center',
  });
  doc.setFontSize(8.5);
  doc.text('RSUD " BAYU ASIH "', kopTextCenterX, 10.2, {
    align: 'center',
  });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.6);
  doc.text('Telepon : (0264) 200100', kopTextCenterX, 13, {
    align: 'center',
  });
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.text('PURWAKARTA 41115', kopTextCenterX, 15.8, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.3);
  doc.text(
    'Laman www.rsba.or.id, Pos-el rsud.bayuasih@gmail.com',
    kopTextCenterX,
    18.4,
    { align: 'center' }
  );

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('PEMANTAUAN TEKANAN UDARA BSC', pageWidth - marginX, 9.5, {
    align: 'right',
  });

  // 2. Baris Identitas: RUANG, BULAN, TAHUN
  const metaY = 23.2;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.22);

  doc.text('RUANG', marginX, metaY);
  doc.text(':', marginX + 12, metaY);
  doc.line(marginX + 15, metaY + 0.7, marginX + 60, metaY + 0.7);
  if (data.ruang.trim()) {
    doc.text(data.ruang.trim().toUpperCase(), marginX + 16, metaY);
  }

  const bulanX = pageWidth - marginX - 75;
  doc.text('BULAN', bulanX, metaY);
  doc.text(':', bulanX + 12, metaY);
  doc.line(bulanX + 15, metaY + 0.7, bulanX + 43, metaY + 0.7);
  if (data.bulan.trim()) {
    doc.text(data.bulan.trim().toUpperCase(), bulanX + 29, metaY, {
      align: 'center',
    });
  }

  const tahunX = pageWidth - marginX - 28;
  doc.text('TAHUN', tahunX, metaY);
  doc.text(':', tahunX + 11, metaY);
  doc.line(tahunX + 14, metaY + 0.7, pageWidth - marginX, metaY + 0.7);
  if (data.tahun.trim()) {
    doc.text(data.tahun.trim(), (tahunX + 14 + pageWidth - marginX) / 2, metaY, {
      align: 'center',
    });
  }

  // 3. Grid Utama
  const tableStartY = 25.5;
  const labelColW = 11.5;
  const gridW = contentWidth - labelColW;
  const shiftsPerDay = BSC_SHIFTS.length;
  const totalCols = BSC_DAYS.length * shiftsPerDay;
  const dayColW = gridW / 31;
  const shiftColW = dayColW / shiftsPerDay;

  const dayHeaderH = 4.2;
  const psmHeaderH = 3.8;
  const subHeaderH = 4.6;
  const subRowH = 3.2; // 22 sub-rows * 3.2mm = 70.4mm
  const bandH = subRowH * 2; // 6.4mm per band
  const spacerH = 3.0;
  const inisialH = 5.4;
  const parafH = 5.4;

  // Header Tanggal & 1..31 / P
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.2);
  doc.rect(marginX, tableStartY, labelColW, dayHeaderH + psmHeaderH);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.text('Tanggal', marginX + labelColW / 2, tableStartY + 5, {
    align: 'center',
  });

  BSC_DAYS.forEach((day, dIdx) => {
    const dx = marginX + labelColW + dIdx * dayColW;
    doc.rect(dx, tableStartY, dayColW, dayHeaderH);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.text(String(day), dx + dayColW / 2, tableStartY + 3, {
      align: 'center',
    });

    BSC_SHIFTS.forEach((shift, sIdx) => {
      const sx = dx + sIdx * shiftColW;
      doc.rect(sx, tableStartY + dayHeaderH, shiftColW, psmHeaderH);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.6);
      doc.text(shift, sx + shiftColW / 2, tableStartY + dayHeaderH + 2.7, {
        align: 'center',
      });
    });
  });

  // Sub-header: [blank] | Tekanan (Pa)
  const subHeaderY = tableStartY + dayHeaderH + psmHeaderH;
  doc.rect(marginX, subHeaderY, labelColW, subHeaderH);
  doc.rect(marginX + labelColW, subHeaderY, gridW, subHeaderH);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  doc.text('Tekanan (Pa)', marginX + labelColW + 1.5, subHeaderY + 3.3);

  // 11 Bands x 2 sub-rows
  const gridTopY = subHeaderY + subHeaderH;
  BSC_PRESSURE_BANDS.forEach((band, bIdx) => {
    const by = gridTopY + bIdx * bandH;
    // Label cell (white background, spanning 2 sub-rows)
    doc.setFillColor(255, 255, 255);
    doc.rect(marginX, by, labelColW, bandH, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(15, 23, 42);
    doc.text(band.label, marginX + labelColW / 2, by + bandH / 2 + 1, {
      align: 'center',
    });

    for (let subIdx = 0; subIdx < 2; subIdx++) {
      const ry = by + subIdx * subRowH;
      if (band.outOfRange) {
        doc.setFillColor(191, 191, 191);
        doc.rect(marginX + labelColW, ry, gridW, subRowH, 'F');
      }
      for (let col = 0; col < totalCols; col++) {
        const cx = marginX + labelColW + col * shiftColW;
        doc.rect(cx, ry, shiftColW, subRowH);
      }
    }
  });

  // Titik & garis grafik Tekanan
  const totalGridH = BSC_PRESSURE_BANDS.length * bandH;
  const pts: { cx: number; cy: number; out: boolean }[] = [];
  BSC_DAYS.forEach((day, dIdx) => {
    const rec = data.entries[String(day)];
    if (!rec) return;
    BSC_SHIFTS.forEach((shift, sIdx) => {
      const val = parseNumericValue(rec[shift]?.pressure ?? '');
      if (val === null) return;
      const col = dIdx * shiftsPerDay + sIdx;
      const cx = marginX + labelColW + (col + 0.5) * shiftColW;
      const yPct = getBscPressureYPct(val);
      const cy = gridTopY + (yPct / 100) * totalGridH;
      pts.push({ cx, cy, out: isBscPressureOutOfRange(val) });
    });
  });

  if (data.connectDots && pts.length > 1) {
    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(0.42);
    for (let i = 1; i < pts.length; i++) {
      doc.line(pts[i - 1].cx, pts[i - 1].cy, pts[i].cx, pts[i].cy);
    }
  }
  for (const pt of pts) {
    if (pt.out) {
      doc.setFillColor(190, 18, 60);
    } else {
      doc.setFillColor(15, 23, 42);
    }
    doc.circle(pt.cx, pt.cy, 1.1, 'F');
  }

  // Blank spacer row
  const spacerY = gridTopY + totalGridH;
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.2);
  doc.rect(marginX, spacerY, contentWidth, spacerH);

  // Inisial & Paraf rows
  const iniTopY = spacerY + spacerH;
  const parafTopY = iniTopY + inisialH;
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.rect(marginX, iniTopY, labelColW, inisialH);
  doc.text('Inisial', marginX + labelColW / 2, iniTopY + 3.6, {
    align: 'center',
  });
  doc.rect(marginX, parafTopY, labelColW, parafH);
  doc.text('Paraf', marginX + labelColW / 2, parafTopY + 3.6, {
    align: 'center',
  });

  BSC_DAYS.forEach((day, dIdx) => {
    const rec = data.entries[String(day)];
    BSC_SHIFTS.forEach((shift, sIdx) => {
      const col = dIdx * shiftsPerDay + sIdx;
      const cx = marginX + labelColW + col * shiftColW;
      doc.rect(cx, iniTopY, shiftColW, inisialH);
      doc.rect(cx, parafTopY, shiftColW, parafH);

      const entry = rec?.[shift];
      if (entry?.inisial?.trim()) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(6.5);
        doc.text(entry.inisial.trim(), cx + shiftColW / 2, iniTopY + 3.6, {
          align: 'center',
        });
      }
      if (entry?.paraf?.trim()) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7);
        doc.text(
          entry.paraf.trim() === '✓' ? 'v' : entry.paraf.trim(),
          cx + shiftColW / 2,
          parafTopY + 3.7,
          { align: 'center' }
        );
      }
    });
  });

  // 4. Footer: Keterangan Box (kiri), CATATAN (tengah), Penanggung Jawab (kanan)
  const footerY = parafTopY + parafH + 5;
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.28);

  // Keterangan box
  const ketW = 55;
  const ketH = Math.max(15, 8.5 + BSC_SHIFTS.length * 4.5);
  doc.rect(marginX, footerY, ketW, ketH);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  doc.text('Keterangan :', marginX + 2.5, footerY + 4.8);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.6);
  BSC_SHIFTS.forEach((shiftKey, idx) => {
    const meta = BSC_SHIFT_META[shiftKey];
    const lineY = footerY + 9.6 + idx * 4.4;
    doc.setFont('helvetica', 'bold');
    doc.text(shiftKey, marginX + 2.5, lineY);
    doc.setFont('helvetica', 'normal');
    doc.text(
      `: ${meta.keteranganLabel} ( ${meta.timeRange} )`,
      marginX + 6.5,
      lineY
    );
  });

  // CATATAN 4 lines
  const catLabelX = marginX + ketW + 14;
  const catColonX = catLabelX + 16;
  const catLineStartX = catColonX + 3.5;
  const catLineEndX = pageWidth - marginX - 66;
  const maxCatTextW = catLineEndX - catLineStartX - 2;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  doc.text('CATATAN', catLabelX, footerY + 3.5);
  doc.text(':', catColonX, footerY + 3.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.6);
  const noteLines: string[] = [];
  for (const para of (data.catatan || '').split(/\r?\n/)) {
    const trimmed = para.trim();
    if (!trimmed) {
      noteLines.push('');
    } else {
      const wrapped = doc.splitTextToSize(trimmed, maxCatTextW) as string[];
      noteLines.push(...wrapped);
    }
  }
  doc.setLineWidth(0.22);
  for (let i = 0; i < 4; i++) {
    const ly = footerY + 3.5 + i * 5.2;
    doc.line(catLineStartX, ly + 0.8, catLineEndX, ly + 0.8);
    if (noteLines[i]?.trim()) {
      doc.text(noteLines[i].trim(), catLineStartX + 1, ly);
    }
  }

  // Kanan: Purwakarta + Penanggung Jawab
  const pjCenterX = pageWidth - marginX - 30;
  const tglText = data.tanggalSurat.trim();
  const yrText = data.tahun.trim();
  const signDateLine =
    tglText && yrText
      ? `Purwakarta, ${tglText} ${yrText}`
      : tglText
        ? `Purwakarta, ${tglText} 20......`
        : yrText
          ? `Purwakarta, ............................. ${yrText}`
          : 'Purwakarta, ............................. 20......';

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.text(signDateLine, pjCenterX, footerY + 3.5, { align: 'center' });
  doc.setFont('helvetica', 'bold');
  doc.text('PENANGGUNG JAWAB', pjCenterX, footerY + 7.8, { align: 'center' });

  if (data.penanggungJawabSignatureDataUrl) {
    const sigW = 24;
    const sigH = sigW / (600 / 240);
    doc.addImage(
      data.penanggungJawabSignatureDataUrl,
      'PNG',
      pjCenterX - sigW / 2,
      footerY + 9.2,
      sigW,
      sigH
    );
  }

  const pjNameY = footerY + 21.5;
  const pjName = data.penanggungJawab.trim();
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.text('(', pjCenterX - 24, pjNameY);
  doc.text(')', pjCenterX + 24, pjNameY);
  doc.line(pjCenterX - 22, pjNameY + 0.7, pjCenterX + 22, pjNameY + 0.7);
  if (pjName) {
    doc.setFont('helvetica', 'bold');
    doc.text(pjName, pjCenterX, pjNameY, { align: 'center' });
  }

  const filename = buildBscPdfFilename(data);
  doc.save(filename);
  return filename;
}

export function buildKunciPdfFilename(data: KunciFormData): string {
  const parts = ['Serah_Terima_Kunci_Narkotika'];
  const depoPart = sanitizeFilenamePart(data.depoFarmasi);
  const bulanPart = sanitizeFilenamePart(data.bulan);
  const tahunPart = sanitizeFilenamePart(data.tahun);
  if (depoPart) parts.push(depoPart);
  if (bulanPart) parts.push(bulanPart);
  if (tahunPart) parts.push(tahunPart);
  return `${parts.join('_')}.pdf`;
}

export async function exportKunciFormToPdf(
  data: KunciFormData,
  selectedDay: number,
  pageScope: KunciPageScope
): Promise<string> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = 210;
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2; // 182mm
  const kopImage = await loadImageAsDataUrl(KOP_IMAGE_SRC);

  const weekChunks = getKunciWeekChunks(data.tahun, data.bulan);
  const targetChunks =
    pageScope === 'month'
      ? weekChunks
      : (() => {
          const idx = getKunciWeekIndexForDay(
            data.tahun,
            data.bulan,
            selectedDay
          );
          return weekChunks[idx] ? [weekChunks[idx]] : weekChunks.slice(0, 1);
        })();

  const bulanLabel = [data.bulan.trim(), data.tahun.trim()]
    .filter(Boolean)
    .join(' ')
    .toUpperCase();

  targetChunks.forEach((chunk, chunkIdx) => {
    if (chunkIdx > 0) {
      doc.addPage('a4', 'portrait');
    }

    let y = 10;
    if (kopImage) {
      const kopHeight = (contentWidth * kopImage.height) / kopImage.width;
      doc.addImage(
        kopImage.dataUrl,
        'PNG',
        marginX,
        y,
        contentWidth,
        kopHeight
      );
      y += kopHeight + 4.5;
    } else {
      y += 18;
    }

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text(
      'FORMULIR SERAH TERIMA KUNCI LEMARI NARKOTIKA DAN PSIKOTROPIKA',
      pageWidth / 2,
      y,
      { align: 'center' }
    );
    y += 6;

    // DEPO FARMASI & BULAN
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(0.25);

    doc.text('DEPO FARMASI', marginX, y);
    doc.text(':', marginX + 29, y);
    doc.line(marginX + 32, y + 0.8, marginX + 98, y + 0.8);
    if (data.depoFarmasi.trim()) {
      doc.setFont('helvetica', 'normal');
      doc.text(data.depoFarmasi.trim(), marginX + 33, y);
    }
    y += 5.2;

    doc.setFont('helvetica', 'bold');
    doc.text('BULAN', marginX, y);
    doc.text(':', marginX + 29, y);
    doc.line(marginX + 32, y + 0.8, marginX + 98, y + 0.8);
    if (bulanLabel) {
      doc.setFont('helvetica', 'normal');
      doc.text(bulanLabel, marginX + 33, y);
    }
    y += 5.5;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text(KUNCI_SHIFT_SCHEDULE_LINE, marginX, y);
    y += 2.2;

    // Build table rows & signature map
    const sigMap = new Map<
      string,
      { penyerahSig: string; penerimaSig: string }
    >();
    const bodyRows: any[][] = [];

    let rowCounter = 0;
    for (const day of chunk.days) {
      const rec = data.entries[String(day)] ?? createEmptyKunciDayRecord();
      const weekday = getIndonesianWeekdayName(data.tahun, data.bulan, day);
      const dayLabel = weekday ? `${day}\n\n${weekday}` : String(day);

      KUNCI_HANDOVERS.forEach((meta, sIdx) => {
        const entry = rec[meta.key];
        sigMap.set(String(rowCounter), {
          penyerahSig: entry.penyerahSignatureDataUrl || '',
          penerimaSig: entry.penerimaSignatureDataUrl || '',
        });

        const row: any[] = [];
        if (sIdx === 0) {
          row.push({
            content: dayLabel,
            rowSpan: 3,
            styles: {
              halign: 'center',
              valign: 'middle',
              fontStyle: 'bold',
              fontSize: 9,
            },
          });
        }
        row.push(
          {
            content: meta.menyerahkanLabel,
            styles: { halign: 'left', valign: 'middle', fontStyle: 'bold' },
          },
          {
            content: entry.penyerahNama.trim(),
            styles: { halign: 'left', valign: 'middle' },
          },
          {
            content: meta.menerimaLabel,
            styles: { halign: 'left', valign: 'middle', fontStyle: 'bold' },
          },
          {
            content: entry.penerimaNama.trim(),
            styles: { halign: 'left', valign: 'middle' },
          },
          {
            content: entry.keterangan.trim(),
            styles: { halign: 'left', valign: 'middle', fontSize: 8 },
          }
        );
        bodyRows.push(row);
        rowCounter += 1;
      });
    }

    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX, bottom: 10 },
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 8.8,
        textColor: [15, 23, 42],
        lineColor: [15, 23, 42],
        lineWidth: 0.25,
        cellPadding: { top: 1.8, right: 1.8, bottom: 1.8, left: 1.8 },
        minCellHeight: 8.2,
      },
      headStyles: {
        fillColor: [255, 255, 255],
        textColor: [15, 23, 42],
        fontStyle: 'bold',
        halign: 'center',
        valign: 'middle',
        lineColor: [15, 23, 42],
        lineWidth: 0.25,
      },
      head: [
        [
          { content: 'Tanggal', rowSpan: 2 },
          { content: 'Yang Menyerahkan', colSpan: 2 },
          { content: 'Yang Menerima', colSpan: 2 },
          { content: 'Keterangan', rowSpan: 2 },
        ],
        [
          { content: 'Shift' },
          { content: 'Nama/Ttd' },
          { content: 'Shift' },
          { content: 'Nama/Ttd' },
        ],
      ],
      body: bodyRows,
      columnStyles: {
        0: { cellWidth: contentWidth * 0.15 },
        1: { cellWidth: contentWidth * 0.10 },
        2: { cellWidth: contentWidth * 0.22 },
        3: { cellWidth: contentWidth * 0.10 },
        4: { cellWidth: contentWidth * 0.22 },
        5: { cellWidth: contentWidth * 0.21 },
      },
      didDrawCell: (hookData) => {
        if (hookData.section !== 'body') return;
        const sigs = sigMap.get(String(hookData.row.index));
        if (!sigs) return;
        if (hookData.column.index === 2 && sigs.penyerahSig) {
          const maxW = 14;
          const maxH = Math.max(4, hookData.cell.height - 2);
          const imgW = Math.min(maxW, maxH * 2.2);
          const imgH = imgW / 2.2;
          doc.addImage(
            sigs.penyerahSig,
            'PNG',
            hookData.cell.x + hookData.cell.width - imgW - 1.5,
            hookData.cell.y + (hookData.cell.height - imgH) / 2,
            imgW,
            imgH
          );
        }
        if (hookData.column.index === 4 && sigs.penerimaSig) {
          const maxW = 14;
          const maxH = Math.max(4, hookData.cell.height - 2);
          const imgW = Math.min(maxW, maxH * 2.2);
          const imgH = imgW / 2.2;
          doc.addImage(
            sigs.penerimaSig,
            'PNG',
            hookData.cell.x + hookData.cell.width - imgW - 1.5,
            hookData.cell.y + (hookData.cell.height - imgH) / 2,
            imgW,
            imgH
          );
        }
      },
    });
  });

  const filename = buildKunciPdfFilename(data);
  doc.save(filename);
  return filename;
}






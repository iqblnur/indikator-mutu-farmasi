import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  ImageRun,
  Packer,
  PageOrientation,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
} from 'docx';
import {
  BscFormData,
  DelegasiCutiData,
  KunciFormData,
  KunciPageScope,
  MaintenanceMeta,
  MaintenanceRow,
  RkkFormData,
  RkkOption,
  SupervisiFormData,
  SupervisiMode,
  SuhuFormData,
} from '../types/form';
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
  wrapSuhuCatatanLines,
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

export function buildMaintenanceWordFilename(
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

  return `MAINTENANCE_${unitPart}_${datePart}.docx`;
}

interface LoadedImageBytes {
  bytes: Uint8Array;
  width: number;
  height: number;
  type: 'png' | 'jpg';
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1] || '';
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function loadAssetPngBytes(src: string): Promise<LoadedImageBytes | null> {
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
        const pngUrl = canvas.toDataURL('image/png');
        resolve({
          bytes: dataUrlToUint8Array(pngUrl),
          width: canvas.width,
          height: canvas.height,
          type: 'png',
        });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function createSubtleBottomBorder() {
  return {
    top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    bottom: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
  };
}

function createFieldRow(
  label: string,
  valueParagraphs: Paragraph[]
): TableRow {
  const borders = createSubtleBottomBorder();
  return new TableRow({
    children: [
      new TableCell({
        width: { size: 30, type: WidthType.PERCENTAGE },
        borders,
        margins: { top: 80, bottom: 80, left: 40, right: 60 },
        children: [
          new Paragraph({
            children: [
              new TextRun({
                text: label,
                bold: true,
                size: 21,
                font: 'Calibri',
                color: '1E293B',
              }),
            ],
          }),
        ],
      }),
      new TableCell({
        width: { size: 3, type: WidthType.PERCENTAGE },
        borders,
        margins: { top: 80, bottom: 80, left: 20, right: 20 },
        children: [
          new Paragraph({
            children: [
              new TextRun({
                text: ':',
                size: 21,
                font: 'Calibri',
                color: '334155',
              }),
            ],
          }),
        ],
      }),
      new TableCell({
        width: { size: 67, type: WidthType.PERCENTAGE },
        borders,
        margins: { top: 80, bottom: 80, left: 60, right: 40 },
        children: valueParagraphs,
      }),
    ],
  });
}

function buildMultilineParagraphs(
  text: string,
  bold = false
): Paragraph[] {
  const trimmed = text.trim();
  if (!trimmed) {
    return [
      new Paragraph({
        children: [
          new TextRun({
            text: '-',
            bold,
            size: 21,
            font: 'Calibri',
            color: '0F172A',
          }),
        ],
      }),
    ];
  }

  return trimmed.split(/\r?\n/).map(
    (line) =>
      new Paragraph({
        spacing: { after: 40 },
        children: [
          new TextRun({
            text: line || ' ',
            bold,
            size: 21,
            font: 'Calibri',
            color: '0F172A',
          }),
        ],
      })
  );
}

export async function exportMaintenanceFormToWord(
  rows: MaintenanceRow[],
  meta: MaintenanceMeta
): Promise<string> {
  const children: (Paragraph | Table)[] = [];

  // 1. Kop Surat RSUD "Bayu Asih"
  const kopImage = await loadAssetPngBytes(KOP_IMAGE_SRC);
  if (kopImage && kopImage.width > 0 && kopImage.height > 0) {
    const targetWidth = 650;
    const targetHeight = Math.round(
      (targetWidth * kopImage.height) / kopImage.width
    );
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 180 },
        children: [
          new ImageRun({
            data: kopImage.bytes,
            transformation: {
              width: targetWidth,
              height: targetHeight,
            },
            type: 'png',
          }),
        ],
      })
    );
  } else {
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [
          new TextRun({
            text: 'PEMERINTAH KABUPATEN PURWAKARTA',
            bold: true,
            size: 22,
            font: 'Calibri',
          }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [
          new TextRun({
            text: 'RSUD "BAYU ASIH"',
            bold: true,
            size: 28,
            font: 'Calibri',
          }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 200 },
        children: [
          new TextRun({
            text: 'Jalan Veteran Nomor 39, Purwakarta, Jawa Barat 41115 · Telepon (0264) 200100',
            size: 18,
            font: 'Calibri',
          }),
        ],
      })
    );
  }

  // 2. Judul Dokumen
  const titleText = (
    meta.title.trim() || 'LAPORAN MAINTENANCE DEPO / UNIT FARMASI'
  ).toUpperCase();
  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 60, after: 240 },
      children: [
        new TextRun({
          text: titleText,
          bold: true,
          size: 25,
          font: 'Calibri',
          color: '0F172A',
        }),
      ],
    })
  );

  // 3. Isi Laporan Maintenance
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
      children.push(
        new Paragraph({
          spacing: { before: 240, after: 120 },
          border: {
            top: { style: BorderStyle.SINGLE, size: 6, color: '94A3B8' },
          },
          children: [],
        })
      );
    }

    if (listToRender.length > 1) {
      children.push(
        new Paragraph({
          spacing: { after: 100 },
          children: [
            new TextRun({
              text: `Laporan #${index + 1}`,
              bold: true,
              size: 22,
              font: 'Calibri',
              color: '0F172A',
            }),
          ],
        })
      );
    }

    const formattedDate = row.date
      ? formatIndonesianDate(row.date, meta.dateFormat) || row.date
      : '-';

    const reportCellParagraphs: Paragraph[] = [];
    if (row.maintenanceReport.trim() || (row.photos ?? []).length === 0) {
      reportCellParagraphs.push(...buildMultilineParagraphs(row.maintenanceReport));
    }

    // Tambahkan hingga 2 foto secara vertikal di bawah teks Laporan Maintenance
    const photos = (row.photos ?? []).slice(0, 2);
    photos.forEach((photo) => {
      const ratio =
        photo.width && photo.height ? photo.width / photo.height : 1.33;
      let drawW = 300;
      let drawH = Math.round(drawW / ratio);
      if (drawH > 190) {
        drawH = 190;
        drawW = Math.round(drawH * ratio);
      }

      const imgType: 'png' | 'jpg' = photo.dataUrl.startsWith('data:image/png')
        ? 'png'
        : 'jpg';

      reportCellParagraphs.push(
        new Paragraph({
          spacing: { before: 100, after: 80 },
          children: [
            new ImageRun({
              data: dataUrlToUint8Array(photo.dataUrl),
              transformation: {
                width: drawW,
                height: drawH,
              },
              type: imgType,
            }),
          ],
        })
      );
    });

    const maintRows = [
      createFieldRow('Tanggal', buildMultilineParagraphs(formattedDate)),
      createFieldRow(
        'Nama Depo / Unit Farmasi',
        buildMultilineParagraphs(row.pharmacyUnit, true)
      ),
      createFieldRow('Laporan Maintenance', reportCellParagraphs),
    ];

    if ((row.catatan ?? '').trim()) {
      maintRows.push(
        createFieldRow('Catatan', buildMultilineParagraphs(row.catatan ?? ''))
      );
    }

    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: maintRows,
      })
    );
  });

  // 4. Blok Paraf & Nama Tunggal di kanan bawah
  const signatureParagraphs: Paragraph[] = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 240, after: 60 },
      children: [
        new TextRun({
          text: 'Paraf,',
          bold: true,
          size: 21,
          font: 'Calibri',
          color: '1E293B',
        }),
      ],
    }),
  ];

  if (meta.signatureDataUrl) {
    signatureParagraphs.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 60 },
        children: [
          new ImageRun({
            data: dataUrlToUint8Array(meta.signatureDataUrl),
            transformation: {
              width: 145,
              height: 58,
            },
            type: 'png',
          }),
        ],
      })
    );
  } else {
    signatureParagraphs.push(
      new Paragraph({
        spacing: { before: 320, after: 120 },
        children: [],
      })
    );
  }

  const displayPicName =
    meta.picName.trim() || '..........................................';
  signatureParagraphs.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      border: {
        top: { style: BorderStyle.SINGLE, size: 4, color: '64748B' },
      },
      spacing: { before: 40 },
      children: [
        new TextRun({
          text: displayPicName,
          bold: true,
          size: 21,
          font: 'Calibri',
          color: '0F172A',
        }),
      ],
    })
  );

  const noBorder = {
    top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  };

  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          children: [
            new TableCell({
              width: { size: 62, type: WidthType.PERCENTAGE },
              borders: noBorder,
              children: [new Paragraph({ children: [] })],
            }),
            new TableCell({
              width: { size: 38, type: WidthType.PERCENTAGE },
              borders: noBorder,
              children: signatureParagraphs,
            }),
          ],
        }),
      ],
    })
  );

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: {
              width: 11906, // A4 width in twips (210mm)
              height: 16838, // A4 height in twips (297mm)
            },
            margin: {
              top: 720, // ~12.7mm
              right: 794, // ~14mm
              bottom: 794, // ~14mm
              left: 794, // ~14mm
            },
          },
        },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const filename = buildMaintenanceWordFilename(rows, meta);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);

  return filename;
}

export function buildRkkWordFilename(data: RkkFormData): string {
  const roleCode = data.role === 'ASISTEN APOTEKER' ? 'TVK' : 'Apt';
  const namaPart = sanitizeFilenamePart(data.nama);
  return namaPart ? `RKK_${roleCode}_${namaPart}.docx` : `RKK_${roleCode}.docx`;
}

export async function exportRkkFormToWord(data: RkkFormData): Promise<string> {
  const children: (Paragraph | Table)[] = [];

  // 1. Kop Surat RSUD "Bayu Asih"
  const kopImage = await loadAssetPngBytes(KOP_IMAGE_SRC);
  if (kopImage && kopImage.width > 0 && kopImage.height > 0) {
    const targetWidth = 650;
    const targetHeight = Math.round(
      (targetWidth * kopImage.height) / kopImage.width
    );
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 140 },
        children: [
          new ImageRun({
            data: kopImage.bytes,
            transformation: {
              width: targetWidth,
              height: targetHeight,
            },
            type: 'png',
          }),
        ],
      })
    );
  } else {
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [
          new TextRun({
            text: 'PEMERINTAH KABUPATEN PURWAKARTA',
            bold: true,
            size: 22,
            font: 'Calibri',
          }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [
          new TextRun({
            text: 'RSUD "BAYU ASIH"',
            bold: true,
            size: 28,
            font: 'Calibri',
          }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 160 },
        children: [
          new TextRun({
            text: 'Jalan Veteran Nomor 39, Purwakarta, Jawa Barat 41115 · Telepon (0264) 200100',
            size: 18,
            font: 'Calibri',
          }),
        ],
      })
    );
  }

  // 2. Judul & Pilihan Profesi (Sebelum Nama)
  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 60 },
      children: [
        new TextRun({
          text: 'Rincian Kewenangan Klinis (RKK)',
          bold: true,
          size: 23,
          font: 'Calibri',
          color: '0F172A',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 180 },
      children: [
        new TextRun({
          text: data.role,
          bold: true,
          size: 22,
          font: 'Calibri',
          color: '0F172A',
        }),
      ],
    })
  );

  // 3. Identitas Pegawai (Kosong secara default menggunakan titik-titik)
  const noBorder = {
    top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  };
  const emptyDots =
    '………………………………………………………………………………………………';

  const identityFields = [
    { label: 'Nama', value: data.nama.trim() || emptyDots },
    { label: 'No. STR', value: data.noStr.trim() || emptyDots },
    {
      label: 'Tempat/Tanggal Lahir',
      value: data.tempatTanggalLahir.trim() || emptyDots,
    },
    { label: 'Pendidikan', value: data.pendidikan.trim() || emptyDots },
    { label: 'Unit Kerja', value: data.unitKerja.trim() || emptyDots },
  ];

  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: identityFields.map(
        (field) =>
          new TableRow({
            children: [
              new TableCell({
                width: { size: 28, type: WidthType.PERCENTAGE },
                borders: noBorder,
                margins: { top: 40, bottom: 40, left: 0, right: 40 },
                children: [
                  new Paragraph({
                    children: [
                      new TextRun({
                        text: field.label,
                        size: 21,
                        font: 'Calibri',
                      }),
                    ],
                  }),
                ],
              }),
              new TableCell({
                width: { size: 3, type: WidthType.PERCENTAGE },
                borders: noBorder,
                margins: { top: 40, bottom: 40, left: 10, right: 10 },
                children: [
                  new Paragraph({
                    children: [
                      new TextRun({
                        text: ':',
                        size: 21,
                        font: 'Calibri',
                      }),
                    ],
                  }),
                ],
              }),
              new TableCell({
                width: { size: 69, type: WidthType.PERCENTAGE },
                borders: noBorder,
                margins: { top: 40, bottom: 40, left: 20, right: 0 },
                children: [
                  new Paragraph({
                    children: [
                      new TextRun({
                        text: field.value,
                        size: 21,
                        font: 'Calibri',
                      }),
                    ],
                  }),
                ],
              }),
            ],
          })
      ),
    })
  );

  // 4. Pengantar & Lampiran SK
  children.push(
    new Paragraph({
      spacing: { before: 180, after: 120 },
      children: [
        new TextRun({
          text: 'Dengan kompetensi/kewenangan klinis sebagai berikut :',
          bold: true,
          size: 21,
          font: 'Calibri',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 100 },
      children: [
        new TextRun({
          text: 'RINCIAN KEWENANGAN KLINIS',
          bold: true,
          size: 21,
          font: 'Calibri',
        }),
      ],
    })
  );

  const lampiranLines = [
    'LAMPIRAN',
    'KEPUTUSAN DIREKTUR RUMAH SAKIT UMUM',
    'DAERAH BAYU ASIH',
    `NOMOR ${data.skNumber.trim() || '……………..'}`,
    'TENTANG',
    'SURAT PENUGASAN KLINIS DAN RINCIAN',
    `KEWENANGAN KLINIS ATAS NAMA ${data.nama.trim() || '………………'}`,
  ];

  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          children: [
            new TableCell({
              width: { size: 48, type: WidthType.PERCENTAGE },
              borders: noBorder,
              children: [new Paragraph({ children: [] })],
            }),
            new TableCell({
              width: { size: 52, type: WidthType.PERCENTAGE },
              borders: noBorder,
              children: lampiranLines.map(
                (line) =>
                  new Paragraph({
                    spacing: { after: 20 },
                    children: [
                      new TextRun({
                        text: line,
                        size: 19,
                        font: 'Calibri',
                      }),
                    ],
                  })
              ),
            }),
          ],
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 140, after: 120 },
      children: [
        new TextRun({
          text: 'RINCIAN KEWENANGAN KLINIS',
          bold: true,
          size: 21,
          font: 'Calibri',
        }),
      ],
    })
  );

  // 5. Tabel Rincian Kewenangan Klinis (M, DS, TA, TK)
  const cellBorders = {
    top: { style: BorderStyle.SINGLE, size: 6, color: '0F172A' },
    bottom: { style: BorderStyle.SINGLE, size: 6, color: '0F172A' },
    left: { style: BorderStyle.SINGLE, size: 6, color: '0F172A' },
    right: { style: BorderStyle.SINGLE, size: 6, color: '0F172A' },
  };

  const rkkTableRows: TableRow[] = [
    new TableRow({
      tableHeader: true,
      children: [
        new TableCell({
          rowSpan: 2,
          width: { size: 7, type: WidthType.PERCENTAGE },
          borders: cellBorders,
          verticalAlign: VerticalAlign.CENTER,
          margins: { top: 60, bottom: 60, left: 40, right: 40 },
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [
                new TextRun({ text: 'No', bold: true, size: 20, font: 'Calibri' }),
              ],
            }),
          ],
        }),
        new TableCell({
          rowSpan: 2,
          width: { size: 65, type: WidthType.PERCENTAGE },
          borders: cellBorders,
          verticalAlign: VerticalAlign.CENTER,
          margins: { top: 60, bottom: 60, left: 80, right: 80 },
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [
                new TextRun({
                  text: 'Kewenangan Klinis',
                  bold: true,
                  size: 20,
                  font: 'Calibri',
                }),
              ],
            }),
          ],
        }),
        new TableCell({
          columnSpan: 2,
          width: { size: 14, type: WidthType.PERCENTAGE },
          borders: cellBorders,
          verticalAlign: VerticalAlign.CENTER,
          margins: { top: 50, bottom: 50, left: 40, right: 40 },
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [
                new TextRun({
                  text: 'Disetujui',
                  bold: true,
                  size: 20,
                  font: 'Calibri',
                }),
              ],
            }),
          ],
        }),
        new TableCell({
          columnSpan: 2,
          width: { size: 14, type: WidthType.PERCENTAGE },
          borders: cellBorders,
          verticalAlign: VerticalAlign.CENTER,
          margins: { top: 50, bottom: 50, left: 40, right: 40 },
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [
                new TextRun({
                  text: 'Ditolak',
                  bold: true,
                  size: 20,
                  font: 'Calibri',
                }),
              ],
            }),
          ],
        }),
      ],
    }),
    new TableRow({
      tableHeader: true,
      children: (['M', 'DS', 'TA', 'TK'] as RkkOption[]).map(
        (code) =>
          new TableCell({
            width: { size: 7, type: WidthType.PERCENTAGE },
            borders: cellBorders,
            verticalAlign: VerticalAlign.CENTER,
            margins: { top: 50, bottom: 50, left: 30, right: 30 },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: code,
                    bold: true,
                    size: 20,
                    font: 'Calibri',
                  }),
                ],
              }),
            ],
          })
      ),
    }),
  ];

  const optionCols: RkkOption[] = ['M', 'DS', 'TA', 'TK'];

  for (const section of RKK_SECTIONS) {
    rkkTableRows.push(
      new TableRow({
        children: [
          new TableCell({
            columnSpan: 6,
            borders: cellBorders,
            margins: { top: 60, bottom: 60, left: 80, right: 80 },
            children: [
              new Paragraph({
                children: [
                  new TextRun({
                    text: section.title,
                    bold: true,
                    size: 20,
                    font: 'Calibri',
                  }),
                ],
              }),
            ],
          }),
        ],
      })
    );

    for (const item of section.items) {
      const selected = data.answers[item.id];
      rkkTableRows.push(
        new TableRow({
          children: [
            new TableCell({
              borders: cellBorders,
              verticalAlign: VerticalAlign.CENTER,
              margins: { top: 55, bottom: 55, left: 40, right: 40 },
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: item.no,
                      size: 20,
                      font: 'Calibri',
                    }),
                  ],
                }),
              ],
            }),
            new TableCell({
              borders: cellBorders,
              verticalAlign: VerticalAlign.CENTER,
              margins: { top: 55, bottom: 55, left: 80, right: 80 },
              children: [
                new Paragraph({
                  children: [
                    new TextRun({
                      text: item.label,
                      size: 20,
                      font: 'Calibri',
                    }),
                  ],
                }),
              ],
            }),
            ...optionCols.map(
              (opt) =>
                new TableCell({
                  borders: cellBorders,
                  verticalAlign: VerticalAlign.CENTER,
                  margins: { top: 55, bottom: 55, left: 20, right: 20 },
                  children: [
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      children: [
                        new TextRun({
                          text: selected === opt ? '✓' : '',
                          bold: true,
                          size: 22,
                          font: 'Calibri',
                        }),
                      ],
                    }),
                  ],
                })
            ),
          ],
        })
      );
    }
  }

  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: rkkTableRows,
    })
  );

  // 6. Keterangan
  children.push(
    new Paragraph({
      spacing: { before: 200, after: 80 },
      children: [
        new TextRun({
          text: 'KETERANGAN :',
          bold: true,
          size: 20,
          font: 'Calibri',
        }),
      ],
    })
  );

  for (const def of RKK_OPTION_DEFINITIONS) {
    children.push(
      new Paragraph({
        spacing: { after: 40 },
        children: [
          new TextRun({
            text: `${def.code.padEnd(4, ' ')} : ${def.label}`,
            size: 20,
            font: 'Calibri',
          }),
        ],
      })
    );
  }

  // 7. Paraf Hierarki (Kiri) & Direktur RSUD Bayu Asih (Kanan)
  const hierarkiTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            columnSpan: 2,
            borders: cellBorders,
            margins: { top: 50, bottom: 50, left: 60, right: 60 },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: 'PARAF HIERARKI',
                    size: 19,
                    font: 'Calibri',
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
      ...['Kabid. Penunjang', 'Wakil Direktur Pelayanan'].map(
        (roleLabel) =>
          new TableRow({
            children: [
              new TableCell({
                width: { size: 74, type: WidthType.PERCENTAGE },
                borders: cellBorders,
                margins: { top: 80, bottom: 80, left: 80, right: 60 },
                children: [
                  new Paragraph({
                    children: [
                      new TextRun({
                        text: roleLabel,
                        size: 19,
                        font: 'Calibri',
                      }),
                    ],
                  }),
                ],
              }),
              new TableCell({
                width: { size: 26, type: WidthType.PERCENTAGE },
                borders: cellBorders,
                children: [new Paragraph({ children: [] })],
              }),
            ],
          })
      ),
    ],
  });

  children.push(
    new Paragraph({ spacing: { before: 180 }, children: [] }),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          children: [
            new TableCell({
              width: { size: 42, type: WidthType.PERCENTAGE },
              borders: noBorder,
              children: [hierarkiTable],
            }),
            new TableCell({
              width: { size: 18, type: WidthType.PERCENTAGE },
              borders: noBorder,
              children: [new Paragraph({ children: [] })],
            }),
            new TableCell({
              width: { size: 40, type: WidthType.PERCENTAGE },
              borders: noBorder,
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: 'DIREKTUR RSUD BAYU ASIH,',
                      size: 20,
                      font: 'Calibri',
                    }),
                  ],
                }),
                new Paragraph({
                  spacing: { before: 650 },
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: (
                        data.directorName.trim() || 'TRI MUHAMMAD'
                      ).toUpperCase(),
                      size: 20,
                      font: 'Calibri',
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),
      ],
    })
  );

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: {
              width: 11906,
              height: 16838,
            },
            margin: {
              top: 720,
              right: 794,
              bottom: 794,
              left: 794,
            },
          },
        },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const filename = buildRkkWordFilename(data);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);

  return filename;
}

export function buildDelegasiWordFilename(data: DelegasiCutiData): string {
  const pemberi = sanitizeFilenamePart(data.pemberiNama);
  const start = data.terhitungTanggal
    ? sanitizeFilenamePart(data.terhitungTanggal)
    : '';
  if (pemberi && start) {
    return `SURAT_DELEGASI_CUTI_${pemberi}_${start}.docx`;
  }
  if (pemberi) {
    return `SURAT_DELEGASI_CUTI_${pemberi}.docx`;
  }
  return 'SURAT_PENDELEGASIAN_TUGAS.docx';
}

function buildDelegasiFormBlocks(
  data: DelegasiCutiData,
  kopImage: { bytes: Uint8Array; width: number; height: number } | null,
  compact: boolean
): (Paragraph | Table)[] {
  const blocks: (Paragraph | Table)[] = [];
  const noBorder = {
    top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  };
  const bottomRuleBorder = {
    top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    bottom: { style: BorderStyle.SINGLE, size: 6, color: '0F172A' },
  };
  const solidBoxBorder = {
    top: { style: BorderStyle.SINGLE, size: 6, color: '0F172A' },
    bottom: { style: BorderStyle.SINGLE, size: 6, color: '0F172A' },
    left: { style: BorderStyle.SINGLE, size: 6, color: '0F172A' },
    right: { style: BorderStyle.SINGLE, size: 6, color: '0F172A' },
  };

  const textSize = compact ? 16 : 21;
  const smallSize = compact ? 15 : 20;
  const titleSize = compact ? 19 : 23;

  // 1. Kop Surat RSUD "Bayu Asih"
  if (kopImage && kopImage.width > 0 && kopImage.height > 0) {
    const targetWidth = compact ? 460 : 650;
    const targetHeight = Math.round(
      (targetWidth * kopImage.height) / kopImage.width
    );
    blocks.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: compact ? 80 : 140 },
        children: [
          new ImageRun({
            data: kopImage.bytes,
            transformation: {
              width: targetWidth,
              height: targetHeight,
            },
            type: 'png',
          }),
        ],
      })
    );
  } else {
    blocks.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [
          new TextRun({
            text: 'PEMERINTAH KABUPATEN PURWAKARTA',
            bold: true,
            size: compact ? 18 : 22,
            font: 'Calibri',
          }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [
          new TextRun({
            text: 'RSUD "BAYU ASIH"',
            bold: true,
            size: compact ? 22 : 28,
            font: 'Calibri',
          }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: compact ? 90 : 160 },
        children: [
          new TextRun({
            text: 'Jalan Veteran Nomor 39, Purwakarta Kode Pos 41115 · Telepon (0264) 200100',
            size: compact ? 14 : 18,
            font: 'Calibri',
          }),
        ],
      })
    );
  }

  // 2. Judul Surat
  blocks.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: compact ? 120 : 220 },
      children: [
        new TextRun({
          text: 'SURAT PENDELEGASIAN TUGAS',
          bold: true,
          underline: {},
          size: titleSize,
          font: 'Calibri',
          color: '0F172A',
        }),
      ],
    })
  );

  // 3. Pembuka & Identitas Pemberi Delegasi
  blocks.push(
    new Paragraph({
      spacing: { after: compact ? 70 : 120 },
      children: [
        new TextRun({
          text: 'Yang bertanda tangan dibawah ini :',
          size: textSize,
          font: 'Calibri',
        }),
      ],
    })
  );

  const buildUnderlinedIdentityTable = (
    rowsData: { label: string; value: string; bold?: boolean }[],
    valueCellPct: number = 73
  ) =>
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: rowsData.map(
        (item) =>
          new TableRow({
            children: [
              new TableCell({
                width: { size: 23, type: WidthType.PERCENTAGE },
                borders: noBorder,
                margins: {
                  top: compact ? 18 : 35,
                  bottom: compact ? 14 : 25,
                  left: 0,
                  right: 30,
                },
                children: [
                  new Paragraph({
                    children: [
                      new TextRun({
                        text: item.label,
                        size: textSize,
                        font: 'Calibri',
                      }),
                    ],
                  }),
                ],
              }),
              new TableCell({
                width: { size: 4, type: WidthType.PERCENTAGE },
                borders: noBorder,
                margins: {
                  top: compact ? 18 : 35,
                  bottom: compact ? 14 : 25,
                  left: 5,
                  right: 5,
                },
                children: [
                  new Paragraph({
                    children: [
                      new TextRun({
                        text: ':',
                        size: textSize,
                        font: 'Calibri',
                      }),
                    ],
                  }),
                ],
              }),
              new TableCell({
                width: { size: valueCellPct, type: WidthType.PERCENTAGE },
                borders: bottomRuleBorder,
                margins: {
                  top: compact ? 18 : 35,
                  bottom: compact ? 14 : 25,
                  left: 15,
                  right: 0,
                },
                children: [
                  new Paragraph({
                    children: [
                      new TextRun({
                        text: item.value.trim() || ' ',
                        bold: Boolean(item.bold && item.value.trim()),
                        size: item.bold ? 24 : textSize,
                        font: 'Calibri',
                      }),
                    ],
                  }),
                ],
              }),
              ...(valueCellPct < 73
                ? [
                    new TableCell({
                      width: {
                        size: 73 - valueCellPct,
                        type: WidthType.PERCENTAGE,
                      },
                      borders: noBorder,
                      children: [new Paragraph({ children: [] })],
                    }),
                  ]
                : []),
            ],
          })
      ),
    });

  blocks.push(
    buildUnderlinedIdentityTable([
      { label: 'Nama', value: data.pemberiNama, bold: true },
      { label: 'Depo / Unit', value: data.pemberiDepoUnit },
      { label: 'Unit Kerja', value: data.pemberiUnitKerja },
      { label: 'Jabatan', value: data.pemberiJabatan },
      { label: 'Shift Kerja', value: data.pemberiShiftKerja },
    ])
  );

  // 4. Penerima Delegasi
  blocks.push(
    new Paragraph({
      spacing: { before: compact ? 90 : 160, after: compact ? 70 : 120 },
      children: [
        new TextRun({
          text: 'Dengan ini saya mendelegasikan tugas beserta kewenangan kepada :',
          size: textSize,
          font: 'Calibri',
        }),
      ],
    })
  );

  blocks.push(
    buildUnderlinedIdentityTable([
      { label: 'Nama', value: data.penerimaNama, bold: true },
      { label: 'Depo / Unit', value: data.penerimaDepoUnit },
      { label: 'Unit Kerja', value: data.penerimaUnitKerja },
      { label: 'Jabatan', value: data.penerimaJabatan },
      { label: 'Shift Kerja', value: data.penerimaShiftKerja },
    ])
  );

  // 5. Garis pemisah horizontal
  blocks.push(
    new Paragraph({
      spacing: { before: compact ? 100 : 180, after: compact ? 80 : 140 },
      border: {
        bottom: { style: BorderStyle.SINGLE, size: 6, color: '0F172A' },
      },
      children: [],
    })
  );

  // 6. Terhitung tanggal & Sampai tanggal
  const startDate = data.terhitungTanggal
    ? formatIndonesianDate(data.terhitungTanggal, 'dd MMMM yyyy')
    : '';
  const endDate = data.sampaiTanggal
    ? formatIndonesianDate(data.sampaiTanggal, 'dd MMMM yyyy')
    : '';

  blocks.push(
    buildUnderlinedIdentityTable(
      [
        { label: 'Terhitung tanggal', value: startDate },
        { label: 'Sampai tanggal', value: endDate },
      ],
      38
    )
  );

  // 7. Kalimat Penutup
  blocks.push(
    new Paragraph({
      indent: { firstLine: compact ? 360 : 520 },
      spacing: { before: compact ? 90 : 160, after: compact ? 90 : 160 },
      children: [
        new TextRun({
          text: 'Demikian surat pendelegasian tugas ini saya buat dengan sebenar-benarnya .',
          size: textSize,
          font: 'Calibri',
        }),
      ],
    })
  );

  // 8. Blok Tanda Tangan Atas
  const lokasi = data.lokasiSurat.trim() || 'Purwakarta';
  const letterDate = data.tanggalSurat
    ? formatIndonesianDate(data.tanggalSurat, 'dd MMMM yyyy')
    : '';

  const buildBracketSignatureParagraphs = (
    name: string,
    nip: string,
    nipPrefix: string,
    largeSingleLine: boolean = false,
    targetHalfPt?: number
  ): Paragraph[] => {
    const blankLine = compact
      ? '___________________________'
      : '____________________________________';
    const blankNip = compact
      ? '_____________________'
      : '______________________________';
    const nameDisplay = name.trim() ? `( ${name.trim()} )` : `( ${blankLine} )`;
    const nipDisplay = nip.trim()
      ? `${nipPrefix} ${nip.trim()}`
      : `${nipPrefix} ${blankNip}`;

    const nameLen = name.trim().length;
    const fittedNameSize = targetHalfPt
      ? nameLen > 34
        ? Math.min(18, targetHalfPt)
        : nameLen > 28
          ? Math.min(20, targetHalfPt)
          : targetHalfPt
      : largeSingleLine
        ? nameLen > 34
          ? 18
          : nameLen > 26
            ? 20
            : nameLen > 19
              ? 24
              : 28
        : compact
          ? nameLen > 34
            ? 12
            : nameLen > 25
              ? 13
              : smallSize
          : smallSize;

    return [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [
          new TextRun({
            text: nameDisplay,
            bold: Boolean(name.trim()),
            underline: name.trim() ? {} : undefined,
            size: fittedNameSize,
            font: 'Calibri',
          }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 25 },
        children: [
          new TextRun({
            text: nipDisplay,
            size: smallSize,
            font: 'Calibri',
          }),
        ],
      }),
    ];
  };

  const buildTopSignatureCell = (
    dateLine: string | null,
    roleTitle: string,
    signatureDataUrl: string,
    name: string,
    nip: string,
    nipPrefix: string
  ): Paragraph[] => {
    const paras: Paragraph[] = [];
    if (dateLine !== null) {
      paras.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: compact ? 35 : 60 },
          children: [
            new TextRun({
              text: dateLine,
              size: textSize,
              font: 'Calibri',
            }),
          ],
        })
      );
    } else {
      paras.push(
        new Paragraph({
          spacing: { after: compact ? 35 : 60 },
          children: [new TextRun({ text: ' ', size: textSize, font: 'Calibri' })],
        })
      );
    }

    paras.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: compact ? 35 : 60 },
        children: [
          new TextRun({
            text: roleTitle,
            bold: true,
            size: 20,
            font: 'Calibri',
          }),
        ],
      })
    );

    if (signatureDataUrl) {
      paras.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 30 },
          children: [
            new ImageRun({
              data: dataUrlToUint8Array(signatureDataUrl),
              transformation: compact
                ? { width: 92, height: 37 }
                : { width: 130, height: 52 },
              type: 'png',
            }),
          ],
        })
      );
    } else {
      paras.push(
        new Paragraph({
          spacing: {
            before: compact ? 260 : 420,
            after: compact ? 60 : 100,
          },
          children: [],
        })
      );
    }

    paras.push(...buildBracketSignatureParagraphs(name, nip, nipPrefix, true));
    return paras;
  };

  const dateLineDisplay = letterDate
    ? `${lokasi}, ${letterDate}`
    : `${lokasi}, ${compact ? '_________________' : '________________________'}`;

  blocks.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          children: [
            new TableCell({
              width: { size: 48, type: WidthType.PERCENTAGE },
              borders: noBorder,
              children: buildTopSignatureCell(
                null,
                'Penerima Delegasi',
                data.penerimaSignatureDataUrl,
                data.penerimaNama,
                data.penerimaNip,
                'NIP :'
              ),
            }),
            new TableCell({
              width: { size: 4, type: WidthType.PERCENTAGE },
              borders: noBorder,
              children: [new Paragraph({ children: [] })],
            }),
            new TableCell({
              width: { size: 48, type: WidthType.PERCENTAGE },
              borders: noBorder,
              children: buildTopSignatureCell(
                dateLineDisplay,
                'Yang Mendelegasikan Tugas',
                data.pemberiSignatureDataUrl,
                data.pemberiNama,
                data.pemberiNip,
                'NIP:'
              ),
            }),
          ],
        }),
      ],
    })
  );

  // 9. Bagian Bawah: CUTI / SISA CUTI + Tabel Paraf Hirarki (Kiri) & Mengetahui (Kanan)
  const cutiBoxTable = new Table({
    width: { size: 88, type: WidthType.PERCENTAGE },
    rows: [
      {
        label: data.leaveType === 'CAP' ? 'CAP' : 'CUTI',
        value: data.cutiHari.trim(),
      },
      { label: 'SISA CUTI', value: data.sisaCutiHari.trim() },
    ].map(
      (item) =>
        new TableRow({
          children: [
            new TableCell({
              width: { size: 38, type: WidthType.PERCENTAGE },
              borders: solidBoxBorder,
              margins: {
                top: compact ? 35 : 60,
                bottom: compact ? 35 : 60,
                left: 60,
                right: 40,
              },
              children: [
                new Paragraph({
                  children: [
                    new TextRun({
                      text: item.label,
                      size: smallSize,
                      font: 'Calibri',
                    }),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: 8, type: WidthType.PERCENTAGE },
              borders: solidBoxBorder,
              margins: {
                top: compact ? 35 : 60,
                bottom: compact ? 35 : 60,
                left: 30,
                right: 30,
              },
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: ':',
                      size: smallSize,
                      font: 'Calibri',
                    }),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: 32, type: WidthType.PERCENTAGE },
              borders: solidBoxBorder,
              margins: {
                top: compact ? 35 : 60,
                bottom: compact ? 35 : 60,
                left: 40,
                right: 40,
              },
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: item.value || '...........',
                      size: smallSize,
                      font: 'Calibri',
                    }),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: 22, type: WidthType.PERCENTAGE },
              borders: solidBoxBorder,
              margins: {
                top: compact ? 35 : 60,
                bottom: compact ? 35 : 60,
                left: 40,
                right: 40,
              },
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: 'HARI',
                      size: smallSize,
                      font: 'Calibri',
                    }),
                  ],
                }),
              ],
            }),
          ],
        })
    ),
  });

  const buildParafHirarkiRow = (
    roleLabel: string,
    personName: string,
    parafDataUrl: string
  ) => {
    const leftParas: Paragraph[] = [
      new Paragraph({
        children: [
          new TextRun({
            text: roleLabel,
            size: smallSize,
            font: 'Calibri',
          }),
        ],
      }),
    ];
    if (personName.trim()) {
      const subSize =
        personName.trim().length > 26 ? (compact ? 11 : 14) : compact ? 13 : 16;
      leftParas.push(
        new Paragraph({
          spacing: { before: 15 },
          children: [
            new TextRun({
              text: personName.trim(),
              size: subSize,
              font: 'Calibri',
              color: '334155',
            }),
          ],
        })
      );
    }

    const rightChildren: (TextRun | ImageRun)[] = [
      new TextRun({
        text: ': ',
        size: smallSize,
        font: 'Calibri',
      }),
    ];
    if (parafDataUrl) {
      rightChildren.push(
        new ImageRun({
          data: dataUrlToUint8Array(parafDataUrl),
          transformation: { width: 54, height: 22 },
          type: 'png',
        })
      );
    }

    return new TableRow({
      children: [
        new TableCell({
          width: { size: 64, type: WidthType.PERCENTAGE },
          borders: solidBoxBorder,
          verticalAlign: VerticalAlign.CENTER,
          margins: {
            top: compact ? 45 : 80,
            bottom: compact ? 45 : 80,
            left: 60,
            right: 50,
          },
          children: leftParas,
        }),
        new TableCell({
          width: { size: 36, type: WidthType.PERCENTAGE },
          borders: solidBoxBorder,
          verticalAlign: VerticalAlign.CENTER,
          margins: {
            top: compact ? 35 : 65,
            bottom: compact ? 35 : 65,
            left: 45,
            right: 45,
          },
          children: [
            new Paragraph({
              children: rightChildren,
            }),
          ],
        }),
      ],
    });
  };

  const parafHirarkiTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            columnSpan: 2,
            borders: solidBoxBorder,
            margins: {
              top: compact ? 40 : 60,
              bottom: compact ? 40 : 60,
              left: 60,
              right: 60,
            },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: 'Paraf Hirarki',
                    bold: true,
                    size: smallSize,
                    font: 'Calibri',
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
      buildParafHirarkiRow(
        'Apoteker Penanggung Jawab',
        data.apjNama || '',
        data.parafApjDataUrl || ''
      ),
      buildParafHirarkiRow(
        'Koordinator',
        data.koordinatorNama || '',
        data.parafKoordinatorDataUrl || ''
      ),
    ],
  });

  const mengetahuiParagraphs: Paragraph[] = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: compact ? 80 : 140 },
      children: [
        new TextRun({
          text: 'Mengetahui',
          size: textSize,
          font: 'Calibri',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({
          text: 'Kepala Instalasi Farmasi',
          size: textSize,
          font: 'Calibri',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: compact ? 35 : 60 },
      children: [
        new TextRun({
          text: 'RSUD Bayu Asih Kabupaten Purwakarta',
          size: textSize,
          font: 'Calibri',
        }),
      ],
    }),
    new Paragraph({
      spacing: {
        before: compact ? 250 : 420,
        after: compact ? 60 : 100,
      },
      children: [],
    }),
    ...buildBracketSignatureParagraphs(
      data.mengetahuiNama,
      data.mengetahuiNip,
      'NIP :',
      false,
      22
    ),
  ];

  blocks.push(
    new Paragraph({
      spacing: { before: compact ? 110 : 200 },
      children: [],
    }),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          children: [
            new TableCell({
              width: { size: 47, type: WidthType.PERCENTAGE },
              borders: noBorder,
              verticalAlign: VerticalAlign.BOTTOM,
              children: [
                cutiBoxTable,
                new Paragraph({
                  spacing: { before: compact ? 60 : 110 },
                  children: [],
                }),
                parafHirarkiTable,
              ],
            }),
            new TableCell({
              width: { size: 5, type: WidthType.PERCENTAGE },
              borders: noBorder,
              children: [new Paragraph({ children: [] })],
            }),
            new TableCell({
              width: { size: 48, type: WidthType.PERCENTAGE },
              borders: noBorder,
              verticalAlign: VerticalAlign.TOP,
              children: mengetahuiParagraphs,
            }),
          ],
        }),
      ],
    })
  );

  return blocks;
}

export async function exportDelegasiFormToWord(
  data: DelegasiCutiData
): Promise<string> {
  const kopImage = await loadAssetPngBytes(KOP_IMAGE_SRC);
  const children: (Paragraph | Table)[] = buildDelegasiFormBlocks(
    data,
    kopImage,
    true
  );

  const footerLabel =
    data.leaveType === 'CAP' ? 'Cuti Alasan Penting' : 'CUTI';

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: {
              width: 8391,
              height: 11906,
              orientation: PageOrientation.PORTRAIT,
            },
            margin: {
              top: 380,
              right: 500,
              bottom: 380,
              left: 500,
              footer: 180,
            },
          },
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({
                    text: footerLabel,
                    bold: true,
                    size: 18,
                    font: 'Calibri',
                  }),
                ],
              }),
            ],
          }),
        },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const filename = buildDelegasiWordFilename(data);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);

  return filename;
}

export function buildSupervisiWordFilename(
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
  return `${prefix}_${unitPart}_${datePart}.docx`;
}

export async function exportSupervisiFormToWord(
  data: SupervisiFormData,
  mode: SupervisiMode = 'ruangan'
): Promise<string> {
  const children: (Paragraph | Table)[] = [];

  const solidCellBorder = {
    top: { style: BorderStyle.SINGLE, size: 6, color: '0F172A' },
    bottom: { style: BorderStyle.SINGLE, size: 6, color: '0F172A' },
    left: { style: BorderStyle.SINGLE, size: 6, color: '0F172A' },
    right: { style: BorderStyle.SINGLE, size: 6, color: '0F172A' },
  };
  const noBorder = {
    top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  };

  // 1. Kop Surat RSUD Bayu Asih
  const kopImage = await loadAssetPngBytes(KOP_IMAGE_SRC);
  if (kopImage && kopImage.width > 0 && kopImage.height > 0) {
    const targetWidth = 650;
    const targetHeight = Math.round(
      (targetWidth * kopImage.height) / kopImage.width
    );
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 100 },
        children: [
          new ImageRun({
            data: kopImage.bytes,
            transformation: { width: targetWidth, height: targetHeight },
            type: 'png',
          }),
        ],
      })
    );
  } else {
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [
          new TextRun({
            text: 'PEMERINTAH KABUPATEN PURWAKARTA',
            bold: true,
            size: 22,
            font: 'Calibri',
          }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [
          new TextRun({
            text: 'RSUD "BAYU ASIH"',
            bold: true,
            size: 28,
            font: 'Calibri',
          }),
        ],
      })
    );
  }

  // 2. Judul Banner
  const bannerTitle = getSupervisiBannerTitle(mode);
  const isDepo = mode === 'depo';
  const accentHex = isDepo ? 'D9E8F5' : 'E2DDF5';
  const rowTextSize = isDepo ? 16 : 19;
  const rowMargin = isDepo
    ? { top: 25, bottom: 25, left: 70, right: 70 }
    : { top: 45, bottom: 45, left: 80, right: 80 };

  children.push(
    new Paragraph({
      spacing: { after: isDepo ? 40 : 60 },
      border: {
        top: { style: BorderStyle.SINGLE, size: 6, color: '0F172A' },
      },
      children: [],
    }),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          children: [
            new TableCell({
              borders: solidCellBorder,
              shading: { fill: accentHex },
              margins: {
                top: isDepo ? 45 : 70,
                bottom: isDepo ? 45 : 70,
                left: 100,
                right: 100,
              },
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: bannerTitle,
                      italics: true,
                      bold: true,
                      size: isDepo ? 20 : 22,
                      font: 'Calibri',
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),
      ],
    })
  );

  // 3. Tabel Identitas Supervisi
  const formattedDate = data.tanggalSupervisi
    ? (
        formatIndonesianDate(data.tanggalSupervisi, 'dd MMMM yyyy') ||
        data.tanggalSupervisi
      ).toUpperCase()
    : '';

  const infoRows = [
    [getSupervisiUnitFieldLabel(mode), data.namaUnit.trim()],
    [
      isDepo ? 'PETUGAS YANG MEN-SUPERVISI' : 'PETUGAS YANG MENSUPERVISI',
      data.petugasMensupervisi.trim(),
    ],
    ['PETUGAS YANG DI-SUPERVISI', data.petugasDisupervisi.trim()],
    ['TANGGAL SUPERVISI', formattedDate],
  ];

  children.push(
    new Paragraph({ spacing: { before: isDepo ? 60 : 100 }, children: [] }),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: infoRows.map(
        ([label, value]) =>
          new TableRow({
            children: [
              new TableCell({
                width: { size: isDepo ? 40 : 34, type: WidthType.PERCENTAGE },
                borders: solidCellBorder,
                margins: rowMargin,
                children: [
                  new Paragraph({
                    children: [
                      new TextRun({
                        text: label,
                        size: isDepo ? 17 : 19,
                        font: 'Calibri',
                      }),
                    ],
                  }),
                ],
              }),
              new TableCell({
                width: { size: 3, type: WidthType.PERCENTAGE },
                borders: solidCellBorder,
                margins: isDepo
                  ? { top: 25, bottom: 25, left: 30, right: 30 }
                  : { top: 45, bottom: 45, left: 40, right: 40 },
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [
                      new TextRun({
                        text: ':',
                        size: isDepo ? 17 : 19,
                        font: 'Calibri',
                      }),
                    ],
                  }),
                ],
              }),
              new TableCell({
                width: { size: isDepo ? 57 : 63, type: WidthType.PERCENTAGE },
                borders: solidCellBorder,
                margins: rowMargin,
                children: [
                  new Paragraph({
                    children: [
                      new TextRun({
                        text: value || ' ',
                        size: isDepo ? 17 : 19,
                        font: 'Calibri',
                      }),
                    ],
                  }),
                ],
              }),
            ],
          })
      ),
    })
  );

  // 4. Tabel Aspek & Hasil Penilaian
  const tableRows: TableRow[] = [
    new TableRow({
      tableHeader: true,
      children: [
        new TableCell({
          width: { size: 6, type: WidthType.PERCENTAGE },
          borders: solidCellBorder,
          verticalAlign: VerticalAlign.CENTER,
          margins: { top: isDepo ? 40 : 65, bottom: isDepo ? 40 : 65, left: 40, right: 40 },
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [
                new TextRun({
                  text: 'NO',
                  size: isDepo ? 19 : 21,
                  font: 'Calibri',
                }),
              ],
            }),
          ],
        }),
        new TableCell({
          width: { size: 69, type: WidthType.PERCENTAGE },
          borders: solidCellBorder,
          verticalAlign: VerticalAlign.CENTER,
          margins: { top: isDepo ? 40 : 65, bottom: isDepo ? 40 : 65, left: 80, right: 80 },
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [
                new TextRun({
                  text: 'ASPEK PENILAIAN',
                  size: isDepo ? 19 : 22,
                  font: 'Calibri',
                }),
              ],
            }),
          ],
        }),
        new TableCell({
          width: { size: 25, type: WidthType.PERCENTAGE },
          borders: solidCellBorder,
          verticalAlign: VerticalAlign.CENTER,
          margins: { top: isDepo ? 40 : 65, bottom: isDepo ? 40 : 65, left: 80, right: 80 },
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [
                new TextRun({
                  text: 'HASIL PENILAIAN',
                  size: isDepo ? 19 : 22,
                  font: 'Calibri',
                }),
              ],
            }),
          ],
        }),
      ],
    }),
  ];

  for (const section of getSupervisiSections(mode)) {
    tableRows.push(
      new TableRow({
        children: [
          new TableCell({
            columnSpan: 3,
            borders: solidCellBorder,
            shading: { fill: accentHex },
            margins: isDepo
              ? { top: 25, bottom: 25, left: 80, right: 80 }
              : { top: 45, bottom: 45, left: 100, right: 80 },
            children: [
              new Paragraph({
                children: [
                  new TextRun({
                    text: section.title,
                    italics: true,
                    size: rowTextSize,
                    font: 'Calibri',
                  }),
                ],
              }),
            ],
          }),
        ],
      })
    );

    const sectionItems = data.items.filter(
      (item) => item.section === section.id
    );
    for (const item of sectionItems) {
      const hasilParagraphs: Paragraph[] = [
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [
            new TextRun({
              text: item.hasil || ' ',
              size: rowTextSize,
              font: 'Calibri',
            }),
          ],
        }),
      ];

      if (item.catatan.trim()) {
        hasilParagraphs.push(
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 20 },
            children: [
              new TextRun({
                text: item.catatan.trim(),
                size: isDepo ? 14 : 16,
                color: '475569',
                font: 'Calibri',
              }),
            ],
          })
        );
      }

      const photos = item.photos ?? [];
      photos.forEach((photo, idx) => {
        const ratio =
          photo.width && photo.height ? photo.width / photo.height : 1.33;
        let drawW = 160;
        let drawH = Math.round(drawW / ratio);
        if (drawH > 140) {
          drawH = 140;
          drawW = Math.round(drawH * ratio);
        }
        const imgType: 'png' | 'jpg' = photo.dataUrl.startsWith(
          'data:image/png'
        )
          ? 'png'
          : 'jpg';

        hasilParagraphs.push(
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: idx === 0 ? 70 : 50, after: 40 },
            border:
              idx === 0
                ? { top: { style: BorderStyle.SINGLE, size: 6, color: '0F172A' } }
                : undefined,
            children: [
              new ImageRun({
                data: dataUrlToUint8Array(photo.dataUrl),
                transformation: { width: drawW, height: drawH },
                type: imgType,
              }),
            ],
          })
        );
      });

      tableRows.push(
        new TableRow({
          cantSplit: true,
          children: [
            new TableCell({
              width: { size: 6, type: WidthType.PERCENTAGE },
              borders: solidCellBorder,
              verticalAlign: VerticalAlign.CENTER,
              margins: isDepo
                ? { top: 25, bottom: 25, left: 30, right: 30 }
                : { top: 45, bottom: 45, left: 40, right: 40 },
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: String(item.no),
                      italics: true,
                      size: rowTextSize,
                      font: 'Calibri',
                    }),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: 69, type: WidthType.PERCENTAGE },
              borders: solidCellBorder,
              verticalAlign: VerticalAlign.CENTER,
              margins: rowMargin,
              children: [
                new Paragraph({
                  children: [
                    new TextRun({
                      text: item.aspek,
                      italics: true,
                      size: isDepo ? 19 : 22,
                      font: 'Calibri',
                    }),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: 25, type: WidthType.PERCENTAGE },
              borders: solidCellBorder,
              verticalAlign: VerticalAlign.CENTER,
              margins: isDepo
                ? { top: 25, bottom: 25, left: 50, right: 50 }
                : { top: 45, bottom: 45, left: 60, right: 60 },
              children: hasilParagraphs,
            }),
          ],
        })
      );
    }
  }

  children.push(
    new Paragraph({ spacing: { before: 110 }, children: [] }),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: tableRows,
    })
  );

  // 5. Blok Tanda Tangan Petugas
  const buildSignCell = (
    roleLabel: string,
    name: string,
    signatureDataUrl: string
  ) => {
    const paras: Paragraph[] = [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 60 },
        children: [
          new TextRun({ text: roleLabel, size: 20, font: 'Calibri' }),
        ],
      }),
    ];

    if (signatureDataUrl) {
      paras.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 60 },
          children: [
            new ImageRun({
              data: dataUrlToUint8Array(signatureDataUrl),
              transformation: { width: 120, height: 48 },
              type: 'png',
            }),
          ],
        })
      );
    } else {
      paras.push(
        new Paragraph({
          spacing: { before: 360, after: 60 },
          children: [],
        })
      );
    }

    const displayName = name.trim() || '________________________';
    paras.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [
          new TextRun({
            text: `(  ${displayName}  )`,
            size: 20,
            font: 'Calibri',
          }),
        ],
      })
    );

    return new TableCell({
      width: { size: 50, type: WidthType.PERCENTAGE },
      borders: noBorder,
      children: paras,
    });
  };

  children.push(
    new Paragraph({ spacing: { before: 200 }, children: [] }),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          cantSplit: true,
          children: [
            buildSignCell(
              'Petugas Yang Disupervisi',
              data.petugasDisupervisi,
              data.disupervisiSignatureDataUrl
            ),
            buildSignCell(
              'Petugas Yang Mensupervisi',
              data.petugasMensupervisi,
              data.mensupervisiSignatureDataUrl
            ),
          ],
        }),
      ],
    })
  );

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: {
              width: 11906,
              height: 16838,
              orientation: PageOrientation.PORTRAIT,
            },
            margin: {
              top: 560,
              right: 680,
              bottom: 560,
              left: 680,
            },
          },
        },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const filename = buildSupervisiWordFilename(data, mode);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);

  return filename;
}

export function buildSuhuWordFilename(data: SuhuFormData): string {
  const unitPart = sanitizeFilenamePart(data.namaRuangan);
  const bulanPart = sanitizeFilenamePart(data.bulan);
  const tahunPart = sanitizeFilenamePart(data.tahun);
  const period = [bulanPart, tahunPart].filter(Boolean).join('_');
  const parts = ['PEMANTAUAN_SUHU', unitPart, period].filter(Boolean);
  return `${parts.join('_')}.docx`;
}

function loadRawImageElement(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function renderSuhuSheetToPngBytes(
  data: SuhuFormData
): Promise<{ bytes: Uint8Array; width: number; height: number }> {
  // High-DPI canvas matching A4 Landscape aspect (297 x 210 mm)
  const W = 2376;
  const H = 1680;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);

  const scale = 8; // 1 mm = 8 px
  const mm = (val: number) => val * scale;

  const pageWidthMm = 297;
  const marginXMm = 7.5;
  const contentWidthMm = pageWidthMm - marginXMm * 2; // 282mm

  // 1. Header
  const logo = await loadRsbaLogoDataUrl();
  const topYMm = 5.5;
  let textStartXMm = marginXMm + 14;
  if (logo && logo.width > 0 && logo.height > 0) {
    const logoImg = await loadRawImageElement(logo.dataUrl);
    if (logoImg) {
      const logoHMm = 11.5;
      const logoWMm = (logoHMm * logo.width) / logo.height;
      ctx.drawImage(
        logoImg,
        mm(marginXMm + 1),
        mm(topYMm),
        mm(logoWMm),
        mm(logoHMm)
      );
      textStartXMm = marginXMm + logoWMm + 3;
    }
  }

  const rsbaCenterX = mm(textStartXMm + 34);
  ctx.fillStyle = '#0f172a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `bold ${mm(2.9)}px Arial, sans-serif`;
  ctx.fillText('RSUD " BAYU ASIH "', rsbaCenterX, mm(topYMm + 3.4));
  ctx.font = `bold ${mm(2.25)}px Arial, sans-serif`;
  ctx.fillText(
    'Jl. Veteran No.39 Telp. (0264) 200100-202215 Fax. 202215',
    rsbaCenterX,
    mm(topYMm + 6.8)
  );
  ctx.font = `bold ${mm(2.45)}px Arial, sans-serif`;
  ctx.fillText('PURWAKARTA 41115', rsbaCenterX, mm(topYMm + 10.2));

  if (data.namaRuangan.trim()) {
    ctx.textAlign = 'right';
    ctx.fillStyle = '#334155';
    ctx.font = `bold ${mm(2.45)}px Arial, sans-serif`;
    ctx.fillText(
      `UNIT / RUANGAN : ${data.namaRuangan.trim().toUpperCase()}`,
      mm(pageWidthMm - marginXMm),
      mm(topYMm + 4.2)
    );
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#0f172a';
  ctx.font = `bold ${mm(3.35)}px Arial, sans-serif`;
  ctx.fillText(
    'CHECK LIST TEMPERATUR RUANGAN DAN KELEMBABAN',
    mm(marginXMm + contentWidthMm * 0.62),
    mm(topYMm + 10.6)
  );

  // 2. Grid 94 Kolom
  const gridStartYMm = 19;
  const labelWMm = 12.5;
  const dataWMm = contentWidthMm - labelWMm;
  const colWMm = dataWMm / 93;
  const dayWMm = colWMm * 3;

  const tanggalHMm = 4.0;
  const psmHMm = 3.5;
  const subHeadHMm = 3.7;
  const tempRowHMm = 3.2;
  const humRowHMm = 3.2;
  const iniRowHMm = 5.2;
  const parafRowHMm = 5.2;

  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.4;

  // Header Tanggal & 1..31 + P S M
  ctx.strokeRect(
    mm(marginXMm),
    mm(gridStartYMm),
    mm(labelWMm),
    mm(tanggalHMm + psmHMm)
  );
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#0f172a';
  ctx.font = `bold ${mm(2.25)}px Arial, sans-serif`;
  ctx.fillText(
    'Tanggal',
    mm(marginXMm + labelWMm / 2),
    mm(gridStartYMm + (tanggalHMm + psmHMm) / 2)
  );

  SUHU_DAYS.forEach((day, dayIdx) => {
    const dxMm = marginXMm + labelWMm + dayIdx * dayWMm;
    ctx.strokeRect(mm(dxMm), mm(gridStartYMm), mm(dayWMm), mm(tanggalHMm));
    ctx.font = `bold ${mm(2.15)}px Arial, sans-serif`;
    ctx.fillText(
      String(day),
      mm(dxMm + dayWMm / 2),
      mm(gridStartYMm + tanggalHMm / 2)
    );

    SUHU_SHIFTS.forEach((shift, shiftIdx) => {
      const sxMm = dxMm + shiftIdx * colWMm;
      ctx.strokeRect(
        mm(sxMm),
        mm(gridStartYMm + tanggalHMm),
        mm(colWMm),
        mm(psmHMm)
      );
      ctx.font = `bold ${mm(1.85)}px Arial, sans-serif`;
      ctx.fillText(
        shift,
        mm(sxMm + colWMm / 2),
        mm(gridStartYMm + tanggalHMm + psmHMm / 2)
      );
    });
  });

  // Sub-header °C | TEMPERATUR RUANGAN
  let curYMm = gridStartYMm + tanggalHMm + psmHMm;
  ctx.strokeRect(mm(marginXMm), mm(curYMm), mm(labelWMm), mm(subHeadHMm));
  ctx.strokeRect(
    mm(marginXMm + labelWMm),
    mm(curYMm),
    mm(dataWMm),
    mm(subHeadHMm)
  );
  ctx.font = `bold ${mm(2.3)}px Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('°C', mm(marginXMm + labelWMm / 2), mm(curYMm + subHeadHMm / 2));
  ctx.textAlign = 'left';
  ctx.fillText(
    'TEMPERATUR RUANGAN',
    mm(marginXMm + labelWMm + 1.5),
    mm(curYMm + subHeadHMm / 2)
  );
  curYMm += subHeadHMm;

  // Grid Temperatur 36..14
  const tempGridTopYMm = curYMm;
  SUHU_TEMP_ROWS.forEach((temp, rIdx) => {
    const ryMm = tempGridTopYMm + rIdx * tempRowHMm;
    if (isTempOutOfRange(temp)) {
      ctx.fillStyle = '#bfbfbf';
      ctx.fillRect(mm(marginXMm), mm(ryMm), mm(contentWidthMm), mm(tempRowHMm));
    }
    ctx.strokeRect(mm(marginXMm), mm(ryMm), mm(labelWMm), mm(tempRowHMm));
    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    ctx.font = `normal ${mm(2.15)}px Arial, sans-serif`;
    ctx.fillText(
      String(temp),
      mm(marginXMm + labelWMm / 2),
      mm(ryMm + tempRowHMm / 2)
    );

    for (let c = 0; c < 93; c++) {
      ctx.strokeRect(
        mm(marginXMm + labelWMm + c * colWMm),
        mm(ryMm),
        mm(colWMm),
        mm(tempRowHMm)
      );
    }
  });
  curYMm = tempGridTopYMm + SUHU_TEMP_ROWS.length * tempRowHMm;

  // Sub-header % | KELEMBABAN RUANGAN
  ctx.strokeRect(mm(marginXMm), mm(curYMm), mm(labelWMm), mm(subHeadHMm));
  ctx.strokeRect(
    mm(marginXMm + labelWMm),
    mm(curYMm),
    mm(dataWMm),
    mm(subHeadHMm)
  );
  ctx.fillStyle = '#0f172a';
  ctx.font = `bold ${mm(2.3)}px Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('%', mm(marginXMm + labelWMm / 2), mm(curYMm + subHeadHMm / 2));
  ctx.textAlign = 'left';
  ctx.fillText(
    'KELEMBABAN RUANGAN',
    mm(marginXMm + labelWMm + 1.5),
    mm(curYMm + subHeadHMm / 2)
  );
  curYMm += subHeadHMm;

  // Grid Kelembaban 90..20
  const humGridTopYMm = curYMm;
  SUHU_HUMIDITY_ROWS.forEach((hum, rIdx) => {
    const ryMm = humGridTopYMm + rIdx * humRowHMm;
    if (isHumidityOutOfRange(hum)) {
      ctx.fillStyle = '#bfbfbf';
      ctx.fillRect(mm(marginXMm), mm(ryMm), mm(contentWidthMm), mm(humRowHMm));
    }
    ctx.strokeRect(mm(marginXMm), mm(ryMm), mm(labelWMm), mm(humRowHMm));
    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    ctx.font = `normal ${mm(2.15)}px Arial, sans-serif`;
    ctx.fillText(
      String(hum),
      mm(marginXMm + labelWMm / 2),
      mm(ryMm + humRowHMm / 2)
    );

    for (let c = 0; c < 93; c++) {
      ctx.strokeRect(
        mm(marginXMm + labelWMm + c * colWMm),
        mm(ryMm),
        mm(colWMm),
        mm(humRowHMm)
      );
    }
  });
  curYMm = humGridTopYMm + SUHU_HUMIDITY_ROWS.length * humRowHMm;

  // Baris Inisial & Paraf
  const iniTopYMm = curYMm;
  const parafTopYMm = iniTopYMm + iniRowHMm;
  ctx.strokeRect(mm(marginXMm), mm(iniTopYMm), mm(labelWMm), mm(iniRowHMm));
  ctx.strokeRect(mm(marginXMm), mm(parafTopYMm), mm(labelWMm), mm(parafRowHMm));
  ctx.fillStyle = '#0f172a';
  ctx.textAlign = 'center';
  ctx.font = `bold ${mm(2.2)}px Arial, sans-serif`;
  ctx.fillText(
    'Inisial',
    mm(marginXMm + labelWMm / 2),
    mm(iniTopYMm + iniRowHMm / 2)
  );
  ctx.fillText(
    'Paraf',
    mm(marginXMm + labelWMm / 2),
    mm(parafTopYMm + parafRowHMm / 2)
  );

  const tempPoints: { cx: number; cy: number; outOfRange: boolean }[] = [];
  const humPoints: { cx: number; cy: number; outOfRange: boolean }[] = [];

  SUHU_DAYS.forEach((day, dayIdx) => {
    const rec = data.entries[String(day)];
    SUHU_SHIFTS.forEach((shift, shiftIdx) => {
      const colIdx = dayIdx * 3 + shiftIdx;
      const sxMm = marginXMm + labelWMm + colIdx * colWMm;
      const cx = mm(sxMm + colWMm / 2);

      ctx.strokeRect(mm(sxMm), mm(iniTopYMm), mm(colWMm), mm(iniRowHMm));
      ctx.strokeRect(mm(sxMm), mm(parafTopYMm), mm(colWMm), mm(parafRowHMm));

      const entry = rec?.[shift];
      if (!entry) return;

      if (entry.inisial.trim()) {
        ctx.fillStyle = '#0f172a';
        ctx.font = `bold ${mm(1.6)}px Arial, sans-serif`;
        ctx.fillText(
          entry.inisial.trim().slice(0, 4),
          cx,
          mm(iniTopYMm + iniRowHMm / 2)
        );
      }

      if (entry.paraf.trim()) {
        ctx.fillStyle = '#0f172a';
        ctx.font = `normal ${mm(1.9)}px Arial, sans-serif`;
        ctx.fillText(
          entry.paraf.trim().slice(0, 4),
          cx,
          mm(parafTopYMm + parafRowHMm / 2)
        );
      }

      const parsedTemp = parseNumericValue(entry.temp);
      if (parsedTemp !== null) {
        const clamped = Math.min(36, Math.max(14, parsedTemp));
        const rowFloat = 36 - clamped;
        const cy = mm(tempGridTopYMm + (rowFloat + 0.5) * tempRowHMm);
        tempPoints.push({ cx, cy, outOfRange: isTempOutOfRange(parsedTemp) });
      }

      const parsedHum = parseNumericValue(entry.humidity);
      if (parsedHum !== null) {
        const clamped = Math.min(90, Math.max(20, parsedHum));
        const rowFloat = (90 - clamped) / 5;
        const cy = mm(humGridTopYMm + (rowFloat + 0.5) * humRowHMm);
        humPoints.push({ cx, cy, outOfRange: isHumidityOutOfRange(parsedHum) });
      }
    });
  });

  // Garis penghubung opsional
  if (data.connectDots) {
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3.2;
    if (tempPoints.length > 1) {
      ctx.beginPath();
      ctx.moveTo(tempPoints[0].cx, tempPoints[0].cy);
      for (let i = 1; i < tempPoints.length; i++) {
        ctx.lineTo(tempPoints[i].cx, tempPoints[i].cy);
      }
      ctx.stroke();
    }
    if (humPoints.length > 1) {
      ctx.beginPath();
      ctx.moveTo(humPoints[0].cx, humPoints[0].cy);
      for (let i = 1; i < humPoints.length; i++) {
        ctx.lineTo(humPoints[i].cx, humPoints[i].cy);
      }
      ctx.stroke();
    }
  }

  // Penanda Titik ●
  for (const pt of [...tempPoints, ...humPoints]) {
    ctx.beginPath();
    ctx.arc(pt.cx, pt.cy, mm(0.95), 0, Math.PI * 2);
    ctx.fillStyle = pt.outOfRange ? '#b91c1c' : '#0f172a';
    ctx.fill();
  }

  // 3. Footer
  const footerYMm = parafTopYMm + parafRowHMm + 5;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.6;
  ctx.fillStyle = '#0f172a';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `bold ${mm(2.7)}px Arial, sans-serif`;

  ctx.fillText('BULAN', mm(marginXMm), mm(footerYMm));
  ctx.fillText(':', mm(marginXMm + 14), mm(footerYMm));
  ctx.beginPath();
  ctx.moveTo(mm(marginXMm + 17), mm(footerYMm + 0.8));
  ctx.lineTo(mm(marginXMm + 62), mm(footerYMm + 0.8));
  ctx.stroke();
  if (data.bulan.trim()) {
    ctx.fillText(
      data.bulan.trim().toUpperCase(),
      mm(marginXMm + 18),
      mm(footerYMm)
    );
  }

  ctx.fillText('TAHUN', mm(marginXMm), mm(footerYMm + 5));
  ctx.fillText(':', mm(marginXMm + 14), mm(footerYMm + 5));
  ctx.beginPath();
  ctx.moveTo(mm(marginXMm + 17), mm(footerYMm + 5.8));
  ctx.lineTo(mm(marginXMm + 62), mm(footerYMm + 5.8));
  ctx.stroke();
  if (data.tahun.trim()) {
    ctx.fillText(data.tahun.trim(), mm(marginXMm + 18), mm(footerYMm + 5));
  }

  const pjCenterX = mm(marginXMm + 31);
  ctx.textAlign = 'center';
  ctx.fillText('PENANGGUNG JAWAB', pjCenterX, mm(footerYMm + 12));

  if (data.penanggungJawabSignatureDataUrl) {
    const sigImg = await loadRawImageElement(
      data.penanggungJawabSignatureDataUrl
    );
    if (sigImg) {
      const sigWMm = 24;
      const sigHMm = sigWMm / (600 / 240);
      ctx.drawImage(
        sigImg,
        pjCenterX - mm(sigWMm / 2),
        mm(footerYMm + 13.5),
        mm(sigWMm),
        mm(sigHMm)
      );
    }
  }

  const pjNameYMm = footerYMm + 26.5;
  ctx.font = `normal ${mm(2.7)}px Arial, sans-serif`;
  ctx.fillText('(', pjCenterX - mm(24), mm(pjNameYMm));
  ctx.fillText(')', pjCenterX + mm(24), mm(pjNameYMm));
  ctx.beginPath();
  ctx.moveTo(pjCenterX - mm(22), mm(pjNameYMm + 0.8));
  ctx.lineTo(pjCenterX + mm(22), mm(pjNameYMm + 0.8));
  ctx.stroke();
  if (data.penanggungJawab.trim()) {
    ctx.font = `bold ${mm(2.7)}px Arial, sans-serif`;
    ctx.fillText(data.penanggungJawab.trim(), pjCenterX, mm(pjNameYMm));
  }

  // Kanan: CATATAN + 4 garis horizontal
  const catLabelXMm = marginXMm + 76;
  const catColonXMm = catLabelXMm + 19;
  const catLineStartXMm = catColonXMm + 4;
  const catLineEndXMm = pageWidthMm - marginXMm;
  const noteLines = wrapSuhuCatatanLines(data.catatan, 112, 4);

  ctx.textAlign = 'left';
  ctx.font = `bold ${mm(2.7)}px Arial, sans-serif`;
  ctx.fillText('CATATAN', mm(catLabelXMm), mm(footerYMm));
  ctx.fillText(':', mm(catColonXMm), mm(footerYMm));

  ctx.font = `normal ${mm(2.6)}px Arial, sans-serif`;
  for (let i = 0; i < 4; i++) {
    const lyMm = footerYMm + i * 5.2;
    ctx.beginPath();
    ctx.moveTo(mm(catLineStartXMm), mm(lyMm + 0.8));
    ctx.lineTo(mm(catLineEndXMm), mm(lyMm + 0.8));
    ctx.stroke();
    if (noteLines[i]?.trim()) {
      ctx.fillText(noteLines[i].trim(), mm(catLineStartXMm + 1), mm(lyMm));
    }
  }

  const pngUrl = canvas.toDataURL('image/png');
  return {
    bytes: dataUrlToUint8Array(pngUrl),
    width: W,
    height: H,
  };
}

export async function exportSuhuFormToWord(
  data: SuhuFormData
): Promise<string> {
  const sheetImage = await renderSuhuSheetToPngBytes(data);
  // A4 landscape printable image width ~ 1045px at 96dpi (~276mm)
  const targetWidth = 1040;
  const targetHeight = Math.round(
    (targetWidth * sheetImage.height) / sheetImage.width
  );

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: {
              width: 16838, // 297mm A4 Landscape width in twips
              height: 11906, // 210mm A4 Landscape height in twips
              orientation: PageOrientation.LANDSCAPE,
            },
            margin: {
              top: 280,
              right: 280,
              bottom: 240,
              left: 280,
            },
          },
        },
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new ImageRun({
                data: sheetImage.bytes,
                transformation: {
                  width: targetWidth,
                  height: targetHeight,
                },
                type: 'png',
              }),
            ],
          }),
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const filename = buildSuhuWordFilename(data);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);

  return filename;
}

export function buildBscWordFilename(data: BscFormData): string {
  const parts = ['Pemantauan_Tekanan_BSC'];
  const ruangPart = sanitizeFilenamePart(data.ruang);
  const bulanPart = sanitizeFilenamePart(data.bulan);
  const tahunPart = sanitizeFilenamePart(data.tahun);
  if (ruangPart) parts.push(ruangPart);
  if (bulanPart) parts.push(bulanPart);
  if (tahunPart) parts.push(tahunPart);
  return `${parts.join('_')}.docx`;
}

async function renderBscSheetToPngBytes(data: BscFormData): Promise<{
  bytes: Uint8Array;
  width: number;
  height: number;
}> {
  const scale = 8; // ~2376 x 1680 px
  const pageWidthMm = 297;
  const pageHeightMm = 210;
  const W = Math.round(pageWidthMm * scale);
  const H = Math.round(pageHeightMm * scale);
  const mm = (v: number) => v * scale;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context tidak tersedia.');
  }

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);

  const marginXMm = 7;
  const contentWMm = pageWidthMm - marginXMm * 2;

  // 1. Kop Surat & Judul
  const kopLogos = await loadBscKopLogos();
  if (kopLogos) {
    const shieldImg = await loadRawImageElement(kopLogos.shieldDataUrl);
    if (shieldImg) {
      const shieldHMm = 12.2;
      const shieldWMm =
        (shieldHMm * kopLogos.shieldWidth) / kopLogos.shieldHeight;
      ctx.drawImage(
        shieldImg,
        mm(marginXMm),
        mm(4.5),
        mm(shieldWMm),
        mm(shieldHMm)
      );
    }
    const rsbaImg = await loadRawImageElement(kopLogos.rsbaDataUrl);
    if (rsbaImg) {
      const rsbaHMm = 11.5;
      const rsbaWMm = (rsbaHMm * kopLogos.rsbaWidth) / kopLogos.rsbaHeight;
      ctx.drawImage(
        rsbaImg,
        mm(marginXMm + 86),
        mm(4.8),
        mm(rsbaWMm),
        mm(rsbaHMm)
      );
    }
  }

  const kopCenterX = mm(marginXMm + 49);
  ctx.fillStyle = '#0f172a';
  ctx.textAlign = 'center';
  ctx.font = `bold ${mm(2.5)}px Arial, sans-serif`;
  ctx.fillText('PEMERINTAH KABUPATEN PURWAKARTA', kopCenterX, mm(7));
  ctx.font = `bold ${mm(3)}px Arial, sans-serif`;
  ctx.fillText('RSUD " BAYU ASIH "', kopCenterX, mm(10.2));
  ctx.font = `normal ${mm(2.3)}px Arial, sans-serif`;
  ctx.fillText('Telepon : (0264) 200100', kopCenterX, mm(13));
  ctx.font = `bold ${mm(2.45)}px Arial, sans-serif`;
  ctx.fillText('PURWAKARTA 41115', kopCenterX, mm(15.8));
  ctx.font = `normal ${mm(2.2)}px Arial, sans-serif`;
  ctx.fillText(
    'Laman www.rsba.or.id, Pos-el rsud.bayuasih@gmail.com',
    kopCenterX,
    mm(18.4)
  );

  ctx.textAlign = 'right';
  ctx.font = `bold ${mm(4.2)}px Arial, sans-serif`;
  ctx.fillText(
    'PEMANTAUAN TEKANAN UDARA BSC',
    mm(pageWidthMm - marginXMm),
    mm(9.5)
  );

  // 2. Baris Identitas: RUANG, BULAN, TAHUN
  const metaYMm = 23.2;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = Math.max(1, mm(0.2));
  ctx.textAlign = 'left';
  ctx.font = `bold ${mm(2.7)}px Arial, sans-serif`;

  ctx.fillText('RUANG', mm(marginXMm), mm(metaYMm));
  ctx.fillText(':', mm(marginXMm + 12), mm(metaYMm));
  ctx.beginPath();
  ctx.moveTo(mm(marginXMm + 15), mm(metaYMm + 0.7));
  ctx.lineTo(mm(marginXMm + 60), mm(metaYMm + 0.7));
  ctx.stroke();
  if (data.ruang.trim()) {
    ctx.fillText(
      data.ruang.trim().toUpperCase(),
      mm(marginXMm + 16),
      mm(metaYMm)
    );
  }

  const bulanXMm = pageWidthMm - marginXMm - 75;
  ctx.fillText('BULAN', mm(bulanXMm), mm(metaYMm));
  ctx.fillText(':', mm(bulanXMm + 12), mm(metaYMm));
  ctx.beginPath();
  ctx.moveTo(mm(bulanXMm + 15), mm(metaYMm + 0.7));
  ctx.lineTo(mm(bulanXMm + 43), mm(metaYMm + 0.7));
  ctx.stroke();
  if (data.bulan.trim()) {
    ctx.textAlign = 'center';
    ctx.fillText(
      data.bulan.trim().toUpperCase(),
      mm(bulanXMm + 29),
      mm(metaYMm)
    );
  }

  const tahunXMm = pageWidthMm - marginXMm - 28;
  ctx.textAlign = 'left';
  ctx.fillText('TAHUN', mm(tahunXMm), mm(metaYMm));
  ctx.fillText(':', mm(tahunXMm + 11), mm(metaYMm));
  ctx.beginPath();
  ctx.moveTo(mm(tahunXMm + 14), mm(metaYMm + 0.7));
  ctx.lineTo(mm(pageWidthMm - marginXMm), mm(metaYMm + 0.7));
  ctx.stroke();
  if (data.tahun.trim()) {
    ctx.textAlign = 'center';
    ctx.fillText(
      data.tahun.trim(),
      mm((tahunXMm + 14 + pageWidthMm - marginXMm) / 2),
      mm(metaYMm)
    );
  }

  // 3. Tabel Grafik (Shift Pagi = 31 Kolom)
  const tableStartYMm = 25.5;
  const labelColWMm = 11.5;
  const gridWMm = contentWMm - labelColWMm;
  const shiftsPerDay = BSC_SHIFTS.length;
  const totalCols = BSC_DAYS.length * shiftsPerDay;
  const dayColWMm = gridWMm / 31;
  const shiftColWMm = dayColWMm / shiftsPerDay;

  const dayHeaderHMm = 4.2;
  const psmHeaderHMm = 3.8;
  const subHeaderHMm = 4.6;
  const subRowHMm = 3.2;
  const bandHMm = subRowHMm * 2;
  const spacerHMm = 3.0;
  const inisialHMm = 5.4;
  const parafHMm = 5.4;

  const drawBox = (
    xMm: number,
    yMm: number,
    wMm: number,
    hMm: number,
    fillColor?: string
  ) => {
    if (fillColor) {
      ctx.fillStyle = fillColor;
      ctx.fillRect(mm(xMm), mm(yMm), mm(wMm), mm(hMm));
    }
    ctx.strokeRect(mm(xMm), mm(yMm), mm(wMm), mm(hMm));
  };

  drawBox(marginXMm, tableStartYMm, labelColWMm, dayHeaderHMm + psmHeaderHMm);
  ctx.fillStyle = '#0f172a';
  ctx.textAlign = 'center';
  ctx.font = `bold ${mm(2.5)}px Arial, sans-serif`;
  ctx.fillText(
    'Tanggal',
    mm(marginXMm + labelColWMm / 2),
    mm(tableStartYMm + 5)
  );

  BSC_DAYS.forEach((day, dIdx) => {
    const dx = marginXMm + labelColWMm + dIdx * dayColWMm;
    drawBox(dx, tableStartYMm, dayColWMm, dayHeaderHMm);
    ctx.fillStyle = '#0f172a';
    ctx.font = `bold ${mm(2.4)}px Arial, sans-serif`;
    ctx.fillText(
      String(day),
      mm(dx + dayColWMm / 2),
      mm(tableStartYMm + 3)
    );

    BSC_SHIFTS.forEach((shift, sIdx) => {
      const sx = dx + sIdx * shiftColWMm;
      drawBox(sx, tableStartYMm + dayHeaderHMm, shiftColWMm, psmHeaderHMm);
      ctx.fillStyle = '#0f172a';
      ctx.font = `bold ${mm(2.2)}px Arial, sans-serif`;
      ctx.fillText(
        shift,
        mm(sx + shiftColWMm / 2),
        mm(tableStartYMm + dayHeaderHMm + 2.7)
      );
    });
  });

  const subHeaderYMm = tableStartYMm + dayHeaderHMm + psmHeaderHMm;
  drawBox(marginXMm, subHeaderYMm, labelColWMm, subHeaderHMm);
  drawBox(marginXMm + labelColWMm, subHeaderYMm, gridWMm, subHeaderHMm);
  ctx.fillStyle = '#0f172a';
  ctx.textAlign = 'left';
  ctx.font = `bold ${mm(2.7)}px Arial, sans-serif`;
  ctx.fillText(
    'Tekanan (Pa)',
    mm(marginXMm + labelColWMm + 1.5),
    mm(subHeaderYMm + 3.3)
  );

  const gridTopYMm = subHeaderYMm + subHeaderHMm;
  BSC_PRESSURE_BANDS.forEach((band, bIdx) => {
    const by = gridTopYMm + bIdx * bandHMm;
    drawBox(marginXMm, by, labelColWMm, bandHMm, '#ffffff');
    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    ctx.font = `bold ${mm(2.5)}px Arial, sans-serif`;
    ctx.fillText(
      band.label,
      mm(marginXMm + labelColWMm / 2),
      mm(by + bandHMm / 2 + 1)
    );

    for (let subIdx = 0; subIdx < 2; subIdx++) {
      const ry = by + subIdx * subRowHMm;
      if (band.outOfRange) {
        ctx.fillStyle = '#bfbfbf';
        ctx.fillRect(
          mm(marginXMm + labelColWMm),
          mm(ry),
          mm(gridWMm),
          mm(subRowHMm)
        );
      }
      for (let col = 0; col < totalCols; col++) {
        const cx = marginXMm + labelColWMm + col * shiftColWMm;
        ctx.strokeRect(mm(cx), mm(ry), mm(shiftColWMm), mm(subRowHMm));
      }
    }
  });

  const totalGridHMm = BSC_PRESSURE_BANDS.length * bandHMm;
  const pts: { cx: number; cy: number; out: boolean }[] = [];
  BSC_DAYS.forEach((day, dIdx) => {
    const rec = data.entries[String(day)];
    if (!rec) return;
    BSC_SHIFTS.forEach((shift, sIdx) => {
      const val = parseNumericValue(rec[shift]?.pressure ?? '');
      if (val === null) return;
      const col = dIdx * shiftsPerDay + sIdx;
      const cx = mm(marginXMm + labelColWMm + (col + 0.5) * shiftColWMm);
      const yPct = getBscPressureYPct(val);
      const cy = mm(gridTopYMm + (yPct / 100) * totalGridHMm);
      pts.push({ cx, cy, out: isBscPressureOutOfRange(val) });
    });
  });

  if (data.connectDots && pts.length > 1) {
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = mm(0.45);
    ctx.beginPath();
    pts.forEach((p, idx) => {
      if (idx === 0) ctx.moveTo(p.cx, p.cy);
      else ctx.lineTo(p.cx, p.cy);
    });
    ctx.stroke();
    ctx.lineWidth = Math.max(1, mm(0.2));
  }

  for (const pt of pts) {
    ctx.beginPath();
    ctx.arc(pt.cx, pt.cy, mm(1.1), 0, Math.PI * 2);
    ctx.fillStyle = pt.out ? '#be123c' : '#0f172a';
    ctx.fill();
  }

  // Spacer row
  const spacerYMm = gridTopYMm + totalGridHMm;
  drawBox(marginXMm, spacerYMm, contentWMm, spacerHMm);

  // Inisial & Paraf
  const iniTopYMm = spacerYMm + spacerHMm;
  const parafTopYMm = iniTopYMm + inisialHMm;
  drawBox(marginXMm, iniTopYMm, labelColWMm, inisialHMm);
  drawBox(marginXMm, parafTopYMm, labelColWMm, parafHMm);
  ctx.fillStyle = '#0f172a';
  ctx.textAlign = 'center';
  ctx.font = `bold ${mm(2.5)}px Arial, sans-serif`;
  ctx.fillText('Inisial', mm(marginXMm + labelColWMm / 2), mm(iniTopYMm + 3.6));
  ctx.fillText('Paraf', mm(marginXMm + labelColWMm / 2), mm(parafTopYMm + 3.6));

  BSC_DAYS.forEach((day, dIdx) => {
    const rec = data.entries[String(day)];
    BSC_SHIFTS.forEach((shift, sIdx) => {
      const col = dIdx * shiftsPerDay + sIdx;
      const cx = marginXMm + labelColWMm + col * shiftColWMm;
      drawBox(cx, iniTopYMm, shiftColWMm, inisialHMm);
      drawBox(cx, parafTopYMm, shiftColWMm, parafHMm);

      const entry = rec?.[shift];
      if (entry?.inisial?.trim()) {
        ctx.fillStyle = '#0f172a';
        ctx.font = `bold ${mm(2.3)}px Arial, sans-serif`;
        ctx.fillText(
          entry.inisial.trim(),
          mm(cx + shiftColWMm / 2),
          mm(iniTopYMm + 3.6)
        );
      }
      if (entry?.paraf?.trim()) {
        ctx.fillStyle = '#0f172a';
        ctx.font = `normal ${mm(2.5)}px Arial, sans-serif`;
        ctx.fillText(
          entry.paraf.trim(),
          mm(cx + shiftColWMm / 2),
          mm(parafTopYMm + 3.7)
        );
      }
    });
  });

  // 4. Footer: Keterangan Box, CATATAN 4 lines, Penanggung Jawab
  const footerYMm = parafTopYMm + parafHMm + 5;
  const ketWMm = 55;
  const ketHMm = Math.max(15, 8.5 + BSC_SHIFTS.length * 4.5);
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = Math.max(1, mm(0.28));
  ctx.strokeRect(mm(marginXMm), mm(footerYMm), mm(ketWMm), mm(ketHMm));

  ctx.fillStyle = '#0f172a';
  ctx.textAlign = 'left';
  ctx.font = `bold ${mm(2.7)}px Arial, sans-serif`;
  ctx.fillText('Keterangan :', mm(marginXMm + 2.5), mm(footerYMm + 4.8));
  BSC_SHIFTS.forEach((shiftKey, idx) => {
    const meta = BSC_SHIFT_META[shiftKey];
    const lyMm = footerYMm + 9.6 + idx * 4.4;
    ctx.font = `bold ${mm(2.6)}px Arial, sans-serif`;
    ctx.fillText(shiftKey, mm(marginXMm + 2.5), mm(lyMm));
    ctx.font = `normal ${mm(2.6)}px Arial, sans-serif`;
    ctx.fillText(
      `: ${meta.keteranganLabel} ( ${meta.timeRange} )`,
      mm(marginXMm + 6.5),
      mm(lyMm)
    );
  });

  // CATATAN 4 lines
  const catLabelXMm = marginXMm + ketWMm + 14;
  const catColonXMm = catLabelXMm + 16;
  const catLineStartXMm = catColonXMm + 3.5;
  const catLineEndXMm = pageWidthMm - marginXMm - 66;
  const noteLines = wrapSuhuCatatanLines(data.catatan, 95, 4);

  ctx.textAlign = 'left';
  ctx.font = `bold ${mm(2.7)}px Arial, sans-serif`;
  ctx.fillText('CATATAN', mm(catLabelXMm), mm(footerYMm + 3.5));
  ctx.fillText(':', mm(catColonXMm), mm(footerYMm + 3.5));

  ctx.lineWidth = Math.max(1, mm(0.22));
  ctx.font = `normal ${mm(2.6)}px Arial, sans-serif`;
  for (let i = 0; i < 4; i++) {
    const lyMm = footerYMm + 3.5 + i * 5.2;
    ctx.beginPath();
    ctx.moveTo(mm(catLineStartXMm), mm(lyMm + 0.8));
    ctx.lineTo(mm(catLineEndXMm), mm(lyMm + 0.8));
    ctx.stroke();
    if (noteLines[i]?.trim()) {
      ctx.fillText(noteLines[i].trim(), mm(catLineStartXMm + 1), mm(lyMm));
    }
  }

  // Kanan: Purwakarta + Penanggung Jawab
  const pjCenterX = mm(pageWidthMm - marginXMm - 30);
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

  ctx.textAlign = 'center';
  ctx.font = `normal ${mm(2.7)}px Arial, sans-serif`;
  ctx.fillText(signDateLine, pjCenterX, mm(footerYMm + 3.5));
  ctx.font = `bold ${mm(2.7)}px Arial, sans-serif`;
  ctx.fillText('PENANGGUNG JAWAB', pjCenterX, mm(footerYMm + 7.8));

  if (data.penanggungJawabSignatureDataUrl) {
    const sigImg = await loadRawImageElement(
      data.penanggungJawabSignatureDataUrl
    );
    if (sigImg) {
      const sigWMm = 24;
      const sigHMm = sigWMm / (600 / 240);
      ctx.drawImage(
        sigImg,
        pjCenterX - mm(sigWMm / 2),
        mm(footerYMm + 9.2),
        mm(sigWMm),
        mm(sigHMm)
      );
    }
  }

  const pjNameYMm = footerYMm + 21.5;
  ctx.font = `normal ${mm(2.7)}px Arial, sans-serif`;
  ctx.fillText('(', pjCenterX - mm(24), mm(pjNameYMm));
  ctx.fillText(')', pjCenterX + mm(24), mm(pjNameYMm));
  ctx.beginPath();
  ctx.moveTo(pjCenterX - mm(22), mm(pjNameYMm + 0.8));
  ctx.lineTo(pjCenterX + mm(22), mm(pjNameYMm + 0.8));
  ctx.stroke();
  if (data.penanggungJawab.trim()) {
    ctx.font = `bold ${mm(2.7)}px Arial, sans-serif`;
    ctx.fillText(data.penanggungJawab.trim(), pjCenterX, mm(pjNameYMm));
  }

  const pngUrl = canvas.toDataURL('image/png');
  return {
    bytes: dataUrlToUint8Array(pngUrl),
    width: W,
    height: H,
  };
}

export async function exportBscFormToWord(data: BscFormData): Promise<string> {
  const sheetImage = await renderBscSheetToPngBytes(data);
  const targetWidth = 1040;
  const targetHeight = Math.round(
    (targetWidth * sheetImage.height) / sheetImage.width
  );

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: {
              width: 16838,
              height: 11906,
              orientation: PageOrientation.LANDSCAPE,
            },
            margin: {
              top: 280,
              right: 280,
              bottom: 240,
              left: 280,
            },
          },
        },
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new ImageRun({
                data: sheetImage.bytes,
                transformation: {
                  width: targetWidth,
                  height: targetHeight,
                },
                type: 'png',
              }),
            ],
          }),
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const filename = buildBscWordFilename(data);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);

  return filename;
}

export function buildKunciWordFilename(data: KunciFormData): string {
  const parts = ['Serah_Terima_Kunci_Narkotika'];
  const depoPart = sanitizeFilenamePart(data.depoFarmasi);
  const bulanPart = sanitizeFilenamePart(data.bulan);
  const tahunPart = sanitizeFilenamePart(data.tahun);
  if (depoPart) parts.push(depoPart);
  if (bulanPart) parts.push(bulanPart);
  if (tahunPart) parts.push(tahunPart);
  return `${parts.join('_')}.docx`;
}

export async function exportKunciFormToWord(
  data: KunciFormData,
  selectedDay: number,
  pageScope: KunciPageScope
): Promise<string> {
  const kopBytes = await loadAssetPngBytes(KOP_IMAGE_SRC);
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

  const cellBorders = {
    top: { style: BorderStyle.SINGLE, size: 6, color: '0F172A' },
    bottom: { style: BorderStyle.SINGLE, size: 6, color: '0F172A' },
    left: { style: BorderStyle.SINGLE, size: 6, color: '0F172A' },
    right: { style: BorderStyle.SINGLE, size: 6, color: '0F172A' },
  };

  // A4 portrait content width ~10200 dxa
  const colWidths = [1530, 1020, 2244, 1020, 2244, 2142];

  const makeNamaTtdCell = (nama: string, sigDataUrl: string, colW: number) => {
    const runs: (TextRun | ImageRun)[] = [];
    if (nama.trim()) {
      runs.push(
        new TextRun({
          text: `${nama.trim()}  `,
          size: 18,
          font: 'Calibri',
          color: '0F172A',
        })
      );
    }
    if (sigDataUrl) {
      runs.push(
        new ImageRun({
          data: dataUrlToUint8Array(sigDataUrl),
          transformation: { width: 42, height: 18 },
          type: 'png',
        })
      );
    }
    return new TableCell({
      width: { size: colW, type: WidthType.DXA },
      borders: cellBorders,
      verticalAlign: VerticalAlign.CENTER,
      margins: { top: 45, bottom: 45, left: 70, right: 70 },
      children: [
        new Paragraph({
          spacing: { before: 0, after: 0 },
          children: runs.length > 0 ? runs : [new TextRun({ text: '' })],
        }),
      ],
    });
  };

  const sections = targetChunks.map((chunk) => {
    const headerChildren: Paragraph[] = [];

    if (kopBytes) {
      const targetW = 680;
      const targetH = Math.round((targetW * kopBytes.height) / kopBytes.width);
      headerChildren.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 100 },
          children: [
            new ImageRun({
              data: kopBytes.bytes,
              transformation: { width: targetW, height: targetH },
              type: kopBytes.type,
            }),
          ],
        })
      );
    }

    headerChildren.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 40, after: 100 },
        children: [
          new TextRun({
            text: 'FORMULIR SERAH TERIMA KUNCI LEMARI NARKOTIKA DAN PSIKOTROPIKA',
            bold: true,
            size: 21,
            font: 'Calibri',
            color: '0F172A',
          }),
        ],
      }),
      new Paragraph({
        spacing: { before: 0, after: 40 },
        children: [
          new TextRun({
            text: 'DEPO FARMASI\t: ',
            bold: true,
            size: 20,
            font: 'Calibri',
            color: '0F172A',
          }),
          new TextRun({
            text: data.depoFarmasi.trim() || '........................................................',
            size: 20,
            font: 'Calibri',
            color: '0F172A',
          }),
        ],
      }),
      new Paragraph({
        spacing: { before: 0, after: 60 },
        children: [
          new TextRun({
            text: 'BULAN\t\t: ',
            bold: true,
            size: 20,
            font: 'Calibri',
            color: '0F172A',
          }),
          new TextRun({
            text: bulanLabel || '........................................................',
            size: 20,
            font: 'Calibri',
            color: '0F172A',
          }),
        ],
      }),
      new Paragraph({
        spacing: { before: 0, after: 80 },
        children: [
          new TextRun({
            text: KUNCI_SHIFT_SCHEDULE_LINE,
            bold: true,
            size: 19,
            font: 'Calibri',
            color: '0F172A',
          }),
        ],
      })
    );

    const headerRow1 = new TableRow({
      tableHeader: true,
      children: [
        new TableCell({
          rowSpan: 2,
          width: { size: colWidths[0], type: WidthType.DXA },
          borders: cellBorders,
          verticalAlign: VerticalAlign.CENTER,
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [
                new TextRun({ text: 'Tanggal', bold: true, size: 20, font: 'Calibri' }),
              ],
            }),
          ],
        }),
        new TableCell({
          columnSpan: 2,
          width: { size: colWidths[1] + colWidths[2], type: WidthType.DXA },
          borders: cellBorders,
          verticalAlign: VerticalAlign.CENTER,
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [
                new TextRun({
                  text: 'Yang Menyerahkan',
                  bold: true,
                  size: 20,
                  font: 'Calibri',
                }),
              ],
            }),
          ],
        }),
        new TableCell({
          columnSpan: 2,
          width: { size: colWidths[3] + colWidths[4], type: WidthType.DXA },
          borders: cellBorders,
          verticalAlign: VerticalAlign.CENTER,
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [
                new TextRun({
                  text: 'Yang Menerima',
                  bold: true,
                  size: 20,
                  font: 'Calibri',
                }),
              ],
            }),
          ],
        }),
        new TableCell({
          rowSpan: 2,
          width: { size: colWidths[5], type: WidthType.DXA },
          borders: cellBorders,
          verticalAlign: VerticalAlign.CENTER,
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [
                new TextRun({ text: 'Keterangan', bold: true, size: 20, font: 'Calibri' }),
              ],
            }),
          ],
        }),
      ],
    });

    const headerRow2 = new TableRow({
      tableHeader: true,
      children: [
        new TableCell({
          width: { size: colWidths[1], type: WidthType.DXA },
          borders: cellBorders,
          verticalAlign: VerticalAlign.CENTER,
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [new TextRun({ text: 'Shift', bold: true, size: 19, font: 'Calibri' })],
            }),
          ],
        }),
        new TableCell({
          width: { size: colWidths[2], type: WidthType.DXA },
          borders: cellBorders,
          verticalAlign: VerticalAlign.CENTER,
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [new TextRun({ text: 'Nama/Ttd', bold: true, size: 19, font: 'Calibri' })],
            }),
          ],
        }),
        new TableCell({
          width: { size: colWidths[3], type: WidthType.DXA },
          borders: cellBorders,
          verticalAlign: VerticalAlign.CENTER,
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [new TextRun({ text: 'Shift', bold: true, size: 19, font: 'Calibri' })],
            }),
          ],
        }),
        new TableCell({
          width: { size: colWidths[4], type: WidthType.DXA },
          borders: cellBorders,
          verticalAlign: VerticalAlign.CENTER,
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [new TextRun({ text: 'Nama/Ttd', bold: true, size: 19, font: 'Calibri' })],
            }),
          ],
        }),
      ],
    });

    const bodyRows: TableRow[] = [];
    for (const day of chunk.days) {
      const rec = data.entries[String(day)] ?? createEmptyKunciDayRecord();
      const weekday = getIndonesianWeekdayName(data.tahun, data.bulan, day);

      KUNCI_HANDOVERS.forEach((meta, sIdx) => {
        const entry = rec[meta.key];
        const cells: TableCell[] = [];

        if (sIdx === 0) {
          cells.push(
            new TableCell({
              rowSpan: 3,
              width: { size: colWidths[0], type: WidthType.DXA },
              borders: cellBorders,
              verticalAlign: VerticalAlign.CENTER,
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { after: 60 },
                  children: [
                    new TextRun({
                      text: String(day),
                      bold: true,
                      size: 20,
                      font: 'Calibri',
                    }),
                  ],
                }),
                ...(weekday
                  ? [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        spacing: { before: 0, after: 0 },
                        children: [
                          new TextRun({
                            text: weekday,
                            size: 19,
                            font: 'Calibri',
                          }),
                        ],
                      }),
                    ]
                  : []),
              ],
            })
          );
        }

        cells.push(
          new TableCell({
            width: { size: colWidths[1], type: WidthType.DXA },
            borders: cellBorders,
            verticalAlign: VerticalAlign.CENTER,
            margins: { top: 45, bottom: 45, left: 80, right: 60 },
            children: [
              new Paragraph({
                spacing: { before: 0, after: 0 },
                children: [
                  new TextRun({
                    text: meta.menyerahkanLabel,
                    bold: true,
                    size: 19,
                    font: 'Calibri',
                  }),
                ],
              }),
            ],
          }),
          makeNamaTtdCell(
            entry.penyerahNama,
            entry.penyerahSignatureDataUrl,
            colWidths[2]
          ),
          new TableCell({
            width: { size: colWidths[3], type: WidthType.DXA },
            borders: cellBorders,
            verticalAlign: VerticalAlign.CENTER,
            margins: { top: 45, bottom: 45, left: 80, right: 60 },
            children: [
              new Paragraph({
                spacing: { before: 0, after: 0 },
                children: [
                  new TextRun({
                    text: meta.menerimaLabel,
                    bold: true,
                    size: 19,
                    font: 'Calibri',
                  }),
                ],
              }),
            ],
          }),
          makeNamaTtdCell(
            entry.penerimaNama,
            entry.penerimaSignatureDataUrl,
            colWidths[4]
          ),
          new TableCell({
            width: { size: colWidths[5], type: WidthType.DXA },
            borders: cellBorders,
            verticalAlign: VerticalAlign.CENTER,
            margins: { top: 45, bottom: 45, left: 70, right: 70 },
            children: [
              new Paragraph({
                spacing: { before: 0, after: 0 },
                children: [
                  new TextRun({
                    text: entry.keterangan.trim(),
                    size: 17,
                    font: 'Calibri',
                  }),
                ],
              }),
            ],
          })
        );

        bodyRows.push(
          new TableRow({
            cantSplit: true,
            children: cells,
          })
        );
      });
    }

    const table = new Table({
      width: { size: 10200, type: WidthType.DXA },
      columnWidths: colWidths,
      rows: [headerRow1, headerRow2, ...bodyRows],
    });

    return {
      properties: {
        page: {
          size: {
            width: 11906,
            height: 16838,
            orientation: PageOrientation.PORTRAIT,
          },
          margin: { top: 560, right: 780, bottom: 560, left: 780 },
        },
      },
      children: [...headerChildren, table],
    };
  });

  const doc = new Document({ sections });
  const blob = await Packer.toBlob(doc);
  const filename = buildKunciWordFilename(data);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);

  return filename;
}







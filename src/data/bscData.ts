import {
  BscDayRecord,
  BscFormData,
  BscSavedRecord,
  BscShiftEntry,
  BscShiftKey,
} from '../types/form';
import {
  getDaysInMonth,
  getIndonesianMonthIndex,
  INDONESIAN_MONTHS,
  parseNumericValue,
} from './suhuData';

export const BSC_DAYS = Array.from({ length: 31 }, (_, i) => i + 1);
export const BSC_SHIFTS: BscShiftKey[] = ['P'];

export interface BscPressureBand {
  value: number;
  label: string;
  outOfRange: boolean;
}

export const BSC_PRESSURE_BANDS: BscPressureBand[] = [
  { value: 400, label: '400', outOfRange: true },
  { value: 350, label: '350', outOfRange: true },
  { value: 300, label: '300', outOfRange: true },
  { value: 250, label: '250', outOfRange: false },
  { value: 200, label: '200', outOfRange: false },
  { value: 150, label: '150', outOfRange: false },
  { value: 100, label: '100', outOfRange: true },
  { value: 50, label: '50', outOfRange: true },
  { value: 0, label: '0', outOfRange: true },
  { value: -100, label: '-100', outOfRange: true },
  { value: -50, label: '-50', outOfRange: true },
];

export interface BscShiftMeta {
  key: BscShiftKey;
  label: string;
  keteranganLabel: string;
  timeRange: string;
}

export const BSC_SHIFT_META: Record<BscShiftKey, BscShiftMeta> = {
  P: {
    key: 'P',
    label: 'Shift Pagi (P)',
    keteranganLabel: 'Pagi Hari',
    timeRange: '08.00 - 09.00',
  },
  S: {
    key: 'S',
    label: 'Shift Siang (S)',
    keteranganLabel: 'Siang Hari',
    timeRange: '14.00 - 15.00',
  },
  M: {
    key: 'M',
    label: 'Shift Malam (M)',
    keteranganLabel: 'Malam Hari',
    timeRange: '21.00 - 22.00',
  },
};

export const BSC_RUANG_SUGGESTIONS = [
  'Ruang Handling Sitostatika',
  'Ruang Clean Room / Steril',
  'Depo Farmasi Kemoterapi',
  'Instalasi Farmasi Sentral',
  'Depo Farmasi Rawat Inap',
  'Depo Farmasi Rawat Jalan',
];

export const BSC_STORAGE_KEY = 'rsba_bsc_form_v1';
export const BSC_REKAP_STORAGE_KEY = 'rsba_bsc_rekap_v1';

export function isBscPressureOutOfRange(pressure: number): boolean {
  return pressure > 250 || pressure < 150;
}

/**
 * Returns normalized vertical percentage (0..100) within the 11 pressure bands
 * matching the official RSBA BSC sheet layout:
 * bands 0..8 -> 400 down to 0 (50 Pa per band)
 * band 9 -> -100
 * band 10 -> -50
 */
export function getBscPressureYPct(pressure: number): number {
  const totalBands = BSC_PRESSURE_BANDS.length; // 11
  if (pressure === -100) {
    return ((9 + 0.5) / totalBands) * 100;
  }
  if (pressure === -50) {
    return ((10 + 0.5) / totalBands) * 100;
  }
  if (pressure < 0) {
    if (pressure < -50) {
      return ((9 + 0.5) / totalBands) * 100;
    }
    const ratio = Math.min(1, Math.max(0, Math.abs(pressure) / 50));
    const bandPos = 8 + ratio * 2;
    return ((bandPos + 0.5) / totalBands) * 100;
  }
  const clamped = Math.min(400, Math.max(0, pressure));
  const bandFloat = (400 - clamped) / 50; // 0 for 400, 8 for 0
  return ((bandFloat + 0.5) / totalBands) * 100;
}

export function isValidBscDay(
  tahun: string,
  bulan: string,
  day: number
): boolean {
  const yearNum = parseInt(tahun.trim(), 10);
  const monthIdx = getIndonesianMonthIndex(bulan);
  if (!Number.isFinite(yearNum) || yearNum < 1900 || monthIdx === -1) {
    return day >= 1 && day <= 31;
  }
  return day >= 1 && day <= getDaysInMonth(yearNum, monthIdx);
}

export type BscDateLockState = 'active' | 'past' | 'upcoming' | 'invalid_date';

export interface BscDateLockResult {
  allowed: boolean;
  status: BscDateLockState;
  reason: string;
}

export function getBscDateLockStatus(
  tahun: string,
  bulan: string,
  day: number,
  now: Date = new Date()
): BscDateLockResult {
  const yearNum = parseInt(tahun.trim(), 10);
  const monthIdx = getIndonesianMonthIndex(bulan);

  if (!Number.isFinite(yearNum) || yearNum < 1900 || monthIdx === -1) {
    return {
      allowed: false,
      status: 'invalid_date',
      reason: 'Pilih bulan dan tahun yang valid terlebih dahulu.',
    };
  }

  const maxDay = getDaysInMonth(yearNum, monthIdx);
  if (day < 1 || day > maxDay) {
    return {
      allowed: false,
      status: 'invalid_date',
      reason: `Tanggal ${day} tidak ada pada bulan ${INDONESIAN_MONTHS[monthIdx]} ${yearNum}.`,
    };
  }

  const targetMidnight = new Date(yearNum, monthIdx, day, 0, 0, 0, 0).getTime();
  const todayMidnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    0,
    0,
    0,
    0
  ).getTime();

  if (targetMidnight > todayMidnight) {
    return {
      allowed: false,
      status: 'upcoming',
      reason: `Belum memasuki tanggal pengisian (${day} ${INDONESIAN_MONTHS[monthIdx]} ${yearNum}).`,
    };
  }

  if (targetMidnight === todayMidnight) {
    return {
      allowed: true,
      status: 'active',
      reason: `Tanggal pengisian hari ini (${day} ${INDONESIAN_MONTHS[monthIdx]} ${yearNum}).`,
    };
  }

  return {
    allowed: true,
    status: 'past',
    reason: `Tanggal pengisian (${day} ${INDONESIAN_MONTHS[monthIdx]} ${yearNum}) sudah berjalan.`,
  };
}

export function createEmptyBscShiftEntry(): BscShiftEntry {
  return {
    pressure: '',
    inisial: '',
    paraf: '',
    catatan: '',
  };
}

export function createEmptyBscDayRecord(): BscDayRecord {
  return {
    P: createEmptyBscShiftEntry(),
    S: createEmptyBscShiftEntry(),
    M: createEmptyBscShiftEntry(),
  };
}

export function createEmptyBscData(): BscFormData {
  const now = new Date();
  const defaultMonth = INDONESIAN_MONTHS[now.getMonth()] ?? 'DESEMBER';
  const defaultYear = String(now.getFullYear());
  const entries: Record<string, BscDayRecord> = {};
  for (const day of BSC_DAYS) {
    entries[String(day)] = createEmptyBscDayRecord();
  }

  return {
    ruang: '',
    bulan: defaultMonth,
    tahun: defaultYear,
    tanggalSurat: '',
    entries,
    catatan: '',
    penanggungJawab: '',
    penanggungJawabStrokes: [],
    penanggungJawabSignatureDataUrl: '',
    connectDots: false,
  };
}

export function normalizeBscEntries(
  rawEntries: unknown
): Record<string, BscDayRecord> {
  const result: Record<string, BscDayRecord> = {};
  const src =
    rawEntries && typeof rawEntries === 'object'
      ? (rawEntries as Record<string, Partial<BscDayRecord>>)
      : {};

  for (const day of BSC_DAYS) {
    const key = String(day);
    const dayObj = src[key];
    const normalizedDay = createEmptyBscDayRecord();
    if (dayObj && typeof dayObj === 'object') {
      for (const shift of BSC_SHIFTS) {
        const s = dayObj[shift];
        if (s && typeof s === 'object') {
          normalizedDay[shift] = {
            pressure: typeof s.pressure === 'string' ? s.pressure : '',
            inisial: typeof s.inisial === 'string' ? s.inisial : '',
            paraf: typeof s.paraf === 'string' ? s.paraf : '',
            catatan: typeof s.catatan === 'string' ? s.catatan : '',
          };
        }
      }
    }
    result[key] = normalizedDay;
  }
  return result;
}

export function loadInitialBscState(): BscFormData {
  const defaults = createEmptyBscData();
  try {
    const raw = localStorage.getItem(BSC_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<BscFormData>;
      if (parsed && typeof parsed === 'object') {
        return {
          ...defaults,
          ruang: typeof parsed.ruang === 'string' ? parsed.ruang : defaults.ruang,
          bulan: typeof parsed.bulan === 'string' ? parsed.bulan : defaults.bulan,
          tahun: typeof parsed.tahun === 'string' ? parsed.tahun : defaults.tahun,
          tanggalSurat:
            typeof parsed.tanggalSurat === 'string'
              ? parsed.tanggalSurat
              : defaults.tanggalSurat,
          entries: normalizeBscEntries(parsed.entries),
          catatan:
            typeof parsed.catatan === 'string'
              ? parsed.catatan
              : defaults.catatan,
          penanggungJawab:
            typeof parsed.penanggungJawab === 'string'
              ? parsed.penanggungJawab
              : defaults.penanggungJawab,
          penanggungJawabStrokes: Array.isArray(parsed.penanggungJawabStrokes)
            ? parsed.penanggungJawabStrokes
            : [],
          penanggungJawabSignatureDataUrl:
            typeof parsed.penanggungJawabSignatureDataUrl === 'string'
              ? parsed.penanggungJawabSignatureDataUrl
              : '',
          connectDots:
            typeof parsed.connectDots === 'boolean'
              ? parsed.connectDots
              : false,
        };
      }
    }
  } catch {
    // Ignore corrupted storage
  }
  return defaults;
}

export function loadBscRekap(): BscSavedRecord[] {
  try {
    const raw = localStorage.getItem(BSC_REKAP_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter(
          (item): item is BscSavedRecord =>
            Boolean(item) &&
            typeof item.id === 'string' &&
            Boolean(item.snapshot)
        );
      }
    }
  } catch {
    // Ignore corrupted storage
  }
  return [];
}

export function countFilledBscSlots(data: BscFormData): number {
  let count = 0;
  for (const day of BSC_DAYS) {
    const rec = data.entries[String(day)];
    if (!rec) continue;
    for (const shift of BSC_SHIFTS) {
      const s = rec[shift];
      if (s && parseNumericValue(s.pressure) !== null) {
        count += 1;
      }
    }
  }
  return count;
}

export function buildBscSampleData(): BscFormData {
  const base = createEmptyBscData();
  const samplePattern: {
    day: number;
    shift: BscShiftKey;
    pressure: string;
    inisial: string;
    paraf: string;
  }[] = [
    { day: 1, shift: 'P', pressure: '200', inisial: 'GD', paraf: '✓' },
    { day: 2, shift: 'P', pressure: '200', inisial: 'YN', paraf: '✓' },
    { day: 3, shift: 'P', pressure: '175', inisial: 'AF', paraf: '✓' },
    { day: 4, shift: 'P', pressure: '200', inisial: 'GD', paraf: '✓' },
    { day: 5, shift: 'P', pressure: '225', inisial: 'RK', paraf: '✓' },
    { day: 6, shift: 'P', pressure: '200', inisial: 'AF', paraf: '✓' },
    { day: 7, shift: 'P', pressure: '150', inisial: 'GD', paraf: '✓' },
    { day: 8, shift: 'P', pressure: '200', inisial: 'YN', paraf: '✓' },
    { day: 9, shift: 'P', pressure: '225', inisial: 'RK', paraf: '✓' },
    { day: 10, shift: 'P', pressure: '200', inisial: 'GD', paraf: '✓' },
  ];

  for (const item of samplePattern) {
    base.entries[String(item.day)][item.shift] = {
      pressure: item.pressure,
      inisial: item.inisial,
      paraf: item.paraf,
      catatan: '',
    };
  }

  return {
    ...base,
    ruang: 'Ruang Handling Sitostatika',
    bulan: 'DESEMBER',
    tahun: '2026',
    tanggalSurat: '31 Desember',
    catatan:
      'Tekanan udara alat BSC terpantau stabil dalam rentang standar (150–250 Pa).',
    penanggungJawab: 'apt. Gina Dwi Lukasa, S.Farm.',
  };
}

export interface BscKopLogos {
  shieldDataUrl: string;
  shieldWidth: number;
  shieldHeight: number;
  rsbaDataUrl: string;
  rsbaWidth: number;
  rsbaHeight: number;
}

let cachedBscKopLogos: BscKopLogos | null = null;

export function loadBscKopLogos(): Promise<BscKopLogos | null> {
  if (cachedBscKopLogos) {
    return Promise.resolve(cachedBscKopLogos);
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;

        const cropRegion = (
          rx: number,
          ry: number,
          rw: number,
          rh: number
        ) => {
          const sx = Math.round(w * rx);
          const sy = Math.round(h * ry);
          const sw = Math.round(w * rw);
          const sh = Math.round(h * rh);
          const canvas = document.createElement('canvas');
          canvas.width = sw;
          canvas.height = sh;
          const ctx = canvas.getContext('2d');
          if (!ctx) return null;
          ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
          return { dataUrl: canvas.toDataURL('image/png'), sw, sh };
        };

        const shield = cropRegion(0.062, 0.13, 0.116, 0.73);
        const rsba = cropRegion(0.772, 0.10, 0.198, 0.76);
        if (!shield || !rsba) {
          resolve(null);
          return;
        }
        cachedBscKopLogos = {
          shieldDataUrl: shield.dataUrl,
          shieldWidth: shield.sw,
          shieldHeight: shield.sh,
          rsbaDataUrl: rsba.dataUrl,
          rsbaWidth: rsba.sw,
          rsbaHeight: rsba.sh,
        };
        resolve(cachedBscKopLogos);
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = '/assets/aistudio/KOP_BAYU_ASIH.PDF_7f8b2939.png';
  });
}

import {
  SuhuDayRecord,
  SuhuFormData,
  SuhuSavedRecord,
  SuhuShiftEntry,
  SuhuShiftKey,
} from '../types/form';

export const SUHU_DAYS = Array.from({ length: 31 }, (_, i) => i + 1);
export const SUHU_SHIFTS: SuhuShiftKey[] = ['P', 'S', 'M'];

// 36 down to 14 (23 rows)
export const SUHU_TEMP_ROWS = Array.from({ length: 23 }, (_, i) => 36 - i);

// 90 down to 20 step 5 (15 rows)
export const SUHU_HUMIDITY_ROWS = Array.from(
  { length: 15 },
  (_, i) => 90 - i * 5
);

export const INDONESIAN_MONTHS = [
  'JANUARI',
  'FEBRUARI',
  'MARET',
  'APRIL',
  'MEI',
  'JUNI',
  'JULI',
  'AGUSTUS',
  'SEPTEMBER',
  'OKTOBER',
  'NOVEMBER',
  'DESEMBER',
];

export const SUHU_UNIT_SUGGESTIONS = [
  'Depo Farmasi Rawat Jalan',
  'Depo Farmasi Rawat Inap',
  'Depo Farmasi IGD',
  'Depo Farmasi OK',
  'Depo Farmasi ICU',
  'Depo Farmasi Dahlia',
  'Gudang Farmasi',
];

export const SUHU_STORAGE_KEY = 'rsba_suhu_form_v1';
export const SUHU_REKAP_STORAGE_KEY = 'rsba_suhu_rekap_v1';

export interface SuhuShiftScheduleMeta {
  key: SuhuShiftKey;
  label: string;
  shortLabel: string;
  timeRange: string;
  startHour: number;
  startMinute: number;
  endHour: number;
  endMinute: number;
  crossesMidnight: boolean;
}

export const SUHU_SHIFT_SCHEDULES: Record<SuhuShiftKey, SuhuShiftScheduleMeta> = {
  P: {
    key: 'P',
    label: 'Shift Pagi (P)',
    shortLabel: 'Pagi',
    timeRange: '07.30 - 14.00',
    startHour: 7,
    startMinute: 30,
    endHour: 14,
    endMinute: 0,
    crossesMidnight: false,
  },
  S: {
    key: 'S',
    label: 'Shift Siang (S)',
    shortLabel: 'Siang',
    timeRange: '14.00 - 21.00',
    startHour: 14,
    startMinute: 0,
    endHour: 21,
    endMinute: 0,
    crossesMidnight: false,
  },
  M: {
    key: 'M',
    label: 'Shift Malam (M)',
    shortLabel: 'Malam',
    timeRange: '21.00 - 07.30',
    startHour: 21,
    startMinute: 0,
    endHour: 7,
    endMinute: 30,
    crossesMidnight: true,
  },
};

export function getIndonesianMonthIndex(bulan: string): number {
  const normalized = bulan.trim().toUpperCase();
  return INDONESIAN_MONTHS.indexOf(normalized);
}

export function getDaysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate();
}

export type SuhuScheduleState = 'active' | 'past' | 'upcoming' | 'invalid_date';

export interface SuhuShiftScheduleResult {
  allowed: boolean;
  status: SuhuScheduleState;
  schedule: SuhuShiftScheduleMeta;
  reason: string;
}

export function getShiftScheduleStatus(
  tahun: string,
  bulan: string,
  day: number,
  shift: SuhuShiftKey,
  now: Date = new Date()
): SuhuShiftScheduleResult {
  const schedule = SUHU_SHIFT_SCHEDULES[shift];
  const yearNum = parseInt(tahun.trim(), 10);
  const monthIdx = getIndonesianMonthIndex(bulan);

  if (!Number.isFinite(yearNum) || yearNum < 1900 || monthIdx === -1) {
    return {
      allowed: false,
      status: 'invalid_date',
      schedule,
      reason: 'Pilih bulan dan tahun yang valid terlebih dahulu.',
    };
  }

  const maxDay = getDaysInMonth(yearNum, monthIdx);
  if (day < 1 || day > maxDay) {
    return {
      allowed: false,
      status: 'invalid_date',
      schedule,
      reason: `Tanggal ${day} tidak ada pada bulan ${INDONESIAN_MONTHS[monthIdx]} ${yearNum}.`,
    };
  }

  const startAt = new Date(
    yearNum,
    monthIdx,
    day,
    schedule.startHour,
    schedule.startMinute,
    0,
    0
  );
  const endAt = new Date(
    yearNum,
    monthIdx,
    schedule.crossesMidnight ? day + 1 : day,
    schedule.endHour,
    schedule.endMinute,
    0,
    0
  );

  const nowMs = now.getTime();
  if (nowMs < startAt.getTime()) {
    return {
      allowed: false,
      status: 'upcoming',
      schedule,
      reason: `Belum jadwal shift ${schedule.shortLabel} (${schedule.timeRange}).`,
    };
  }

  if (nowMs < endAt.getTime()) {
    return {
      allowed: true,
      status: 'active',
      schedule,
      reason: `Sedang jadwal ${schedule.label} (${schedule.timeRange}).`,
    };
  }

  return {
    allowed: true,
    status: 'past',
    schedule,
    reason: `Jadwal ${schedule.label} (${schedule.timeRange}) sudah berjalan.`,
  };
}

export function getCurrentActiveShiftMeta(now: Date = new Date()): {
  shift: SuhuShiftKey;
  schedule: SuhuShiftScheduleMeta;
  targetDate: Date;
} {
  const minutes = now.getHours() * 60 + now.getMinutes();
  if (minutes >= 7 * 60 + 30 && minutes < 14 * 60) {
    return {
      shift: 'P',
      schedule: SUHU_SHIFT_SCHEDULES.P,
      targetDate: new Date(now.getFullYear(), now.getMonth(), now.getDate()),
    };
  }
  if (minutes >= 14 * 60 && minutes < 21 * 60) {
    return {
      shift: 'S',
      schedule: SUHU_SHIFT_SCHEDULES.S,
      targetDate: new Date(now.getFullYear(), now.getMonth(), now.getDate()),
    };
  }
  // Malam: 21.00 - 23.59 belongs to today; 00.00 - 07.29 belongs to yesterday's night shift
  const targetDate =
    minutes < 7 * 60 + 30
      ? new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)
      : new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return {
    shift: 'M',
    schedule: SUHU_SHIFT_SCHEDULES.M,
    targetDate,
  };
}

export function isTempOutOfRange(temp: number): boolean {
  return temp >= 26 || temp <= 14;
}

export function isHumidityOutOfRange(humidity: number): boolean {
  return humidity >= 65 || humidity <= 35;
}

export function createEmptyShiftEntry(): SuhuShiftEntry {
  return {
    temp: '',
    humidity: '',
    inisial: '',
    paraf: '',
    catatan: '',
  };
}

export function wrapSuhuCatatanLines(
  catatan: string,
  maxCharsPerLine = 112,
  maxLines = 4
): string[] {
  const paragraphs = (catatan || '').split(/\r?\n/);
  const wrapped: string[] = [];

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      wrapped.push('');
      continue;
    }
    const words = trimmed.split(/\s+/);
    let current = '';
    for (const word of words) {
      if (!current) {
        if (word.length <= maxCharsPerLine) {
          current = word;
        } else {
          let rest = word;
          while (rest.length > maxCharsPerLine) {
            wrapped.push(rest.slice(0, maxCharsPerLine));
            rest = rest.slice(maxCharsPerLine);
          }
          current = rest;
        }
      } else if (current.length + 1 + word.length <= maxCharsPerLine) {
        current = `${current} ${word}`;
      } else {
        wrapped.push(current);
        if (word.length <= maxCharsPerLine) {
          current = word;
        } else {
          let rest = word;
          while (rest.length > maxCharsPerLine) {
            wrapped.push(rest.slice(0, maxCharsPerLine));
            rest = rest.slice(maxCharsPerLine);
          }
          current = rest;
        }
      }
    }
    if (current) {
      wrapped.push(current);
    }
  }

  const result: string[] = [];
  for (let i = 0; i < maxLines; i++) {
    result.push(wrapped[i] ?? '');
  }
  return result;
}

export function createEmptyDayRecord(): SuhuDayRecord {
  return {
    P: createEmptyShiftEntry(),
    S: createEmptyShiftEntry(),
    M: createEmptyShiftEntry(),
  };
}

export function createEmptySuhuData(): SuhuFormData {
  const now = new Date();
  const defaultMonth = INDONESIAN_MONTHS[now.getMonth()] ?? 'JANUARI';
  const defaultYear = String(now.getFullYear());
  const entries: Record<string, SuhuDayRecord> = {};
  for (const day of SUHU_DAYS) {
    entries[String(day)] = createEmptyDayRecord();
  }

  return {
    namaRuangan: '',
    bulan: defaultMonth,
    tahun: defaultYear,
    entries,
    catatan: '',
    penanggungJawab: '',
    penanggungJawabStrokes: [],
    penanggungJawabSignatureDataUrl: '',
    connectDots: false,
  };
}

export function normalizeSuhuEntries(
  rawEntries: unknown
): Record<string, SuhuDayRecord> {
  const result: Record<string, SuhuDayRecord> = {};
  const src =
    rawEntries && typeof rawEntries === 'object'
      ? (rawEntries as Record<string, Partial<SuhuDayRecord>>)
      : {};

  for (const day of SUHU_DAYS) {
    const key = String(day);
    const dayObj = src[key];
    const normalizedDay = createEmptyDayRecord();
    if (dayObj && typeof dayObj === 'object') {
      for (const shift of SUHU_SHIFTS) {
        const s = dayObj[shift];
        if (s && typeof s === 'object') {
          normalizedDay[shift] = {
            temp: typeof s.temp === 'string' ? s.temp : '',
            humidity: typeof s.humidity === 'string' ? s.humidity : '',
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

export function loadInitialSuhuState(): SuhuFormData {
  const defaults = createEmptySuhuData();
  try {
    const raw = localStorage.getItem(SUHU_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SuhuFormData>;
      if (parsed && typeof parsed === 'object') {
        return {
          ...defaults,
          namaRuangan:
            typeof parsed.namaRuangan === 'string'
              ? parsed.namaRuangan
              : defaults.namaRuangan,
          bulan:
            typeof parsed.bulan === 'string' ? parsed.bulan : defaults.bulan,
          tahun:
            typeof parsed.tahun === 'string' ? parsed.tahun : defaults.tahun,
          entries: normalizeSuhuEntries(parsed.entries),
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

export function loadSuhuRekap(): SuhuSavedRecord[] {
  try {
    const raw = localStorage.getItem(SUHU_REKAP_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter(
          (item): item is SuhuSavedRecord =>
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

export function countFilledSuhuSlots(data: SuhuFormData): number {
  let count = 0;
  for (const day of SUHU_DAYS) {
    const rec = data.entries[String(day)];
    if (!rec) continue;
    for (const shift of SUHU_SHIFTS) {
      const s = rec[shift];
      if (s && (s.temp.trim() !== '' || s.humidity.trim() !== '')) {
        count += 1;
      }
    }
  }
  return count;
}

export function parseNumericValue(raw: string): number | null {
  const cleaned = raw.trim().replace(',', '.');
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

export function buildSuhuSampleData(): SuhuFormData {
  const base = createEmptySuhuData();
  const samplePattern: {
    day: number;
    shift: SuhuShiftKey;
    temp: string;
    humidity: string;
    inisial: string;
    paraf: string;
  }[] = [
    { day: 1, shift: 'P', temp: '22', humidity: '50', inisial: 'GD', paraf: '✓' },
    { day: 1, shift: 'S', temp: '23', humidity: '55', inisial: 'YN', paraf: '✓' },
    { day: 1, shift: 'M', temp: '21', humidity: '50', inisial: 'AF', paraf: '✓' },
    { day: 2, shift: 'P', temp: '22', humidity: '50', inisial: 'GD', paraf: '✓' },
    { day: 2, shift: 'S', temp: '24', humidity: '55', inisial: 'RK', paraf: '✓' },
    { day: 2, shift: 'M', temp: '22', humidity: '50', inisial: 'AF', paraf: '✓' },
    { day: 3, shift: 'P', temp: '21', humidity: '45', inisial: 'GD', paraf: '✓' },
    { day: 3, shift: 'S', temp: '23', humidity: '50', inisial: 'YN', paraf: '✓' },
    { day: 3, shift: 'M', temp: '21', humidity: '45', inisial: 'RK', paraf: '✓' },
    { day: 4, shift: 'P', temp: '22', humidity: '50', inisial: 'GD', paraf: '✓' },
    { day: 4, shift: 'S', temp: '23', humidity: '55', inisial: 'YN', paraf: '✓' },
    { day: 4, shift: 'M', temp: '22', humidity: '50', inisial: 'AF', paraf: '✓' },
    { day: 5, shift: 'P', temp: '21', humidity: '50', inisial: 'GD', paraf: '✓' },
    { day: 5, shift: 'S', temp: '24', humidity: '60', inisial: 'RK', paraf: '✓' },
    { day: 5, shift: 'M', temp: '22', humidity: '55', inisial: 'AF', paraf: '✓' },
    { day: 6, shift: 'P', temp: '22', humidity: '50', inisial: 'YN', paraf: '✓' },
    { day: 6, shift: 'S', temp: '23', humidity: '50', inisial: 'GD', paraf: '✓' },
    { day: 6, shift: 'M', temp: '21', humidity: '45', inisial: 'RK', paraf: '✓' },
  ];

  for (const item of samplePattern) {
    base.entries[String(item.day)][item.shift] = {
      temp: item.temp,
      humidity: item.humidity,
      inisial: item.inisial,
      paraf: item.paraf,
    };
  }

  return {
    ...base,
    namaRuangan: 'Depo Farmasi Rawat Jalan',
    bulan: 'DESEMBER',
    tahun: '2026',
    catatan:
      'Suhu dan kelembaban ruangan terjaga dalam rentang standar (15–25°C dan 40–60%).',
    penanggungJawab: 'apt. Gina Dwi Lukasa, S.Farm.',
  };
}

let cachedRsbaLogo: { dataUrl: string; width: number; height: number } | null =
  null;

export function loadRsbaLogoDataUrl(): Promise<{
  dataUrl: string;
  width: number;
  height: number;
} | null> {
  if (cachedRsbaLogo) {
    return Promise.resolve(cachedRsbaLogo);
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        const sx = Math.round(w * 0.772);
        const sy = Math.round(h * 0.10);
        const sw = Math.round(w * 0.198);
        const sh = Math.round(h * 0.76);
        const canvas = document.createElement('canvas');
        canvas.width = sw;
        canvas.height = sh;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
        cachedRsbaLogo = {
          dataUrl: canvas.toDataURL('image/png'),
          width: sw,
          height: sh,
        };
        resolve(cachedRsbaLogo);
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = '/assets/aistudio/KOP_BAYU_ASIH.PDF_7f8b2939.png';
  });
}

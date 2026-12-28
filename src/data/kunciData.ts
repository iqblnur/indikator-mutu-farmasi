import {
  KunciDayRecord,
  KunciFormData,
  KunciHandoverEntry,
  KunciHandoverKey,
  KunciSavedRecord,
} from '../types/form';
import { renderStrokesToDataUrl } from '../utils/signatureRenderer';
import {
  getDaysInMonth,
  getIndonesianMonthIndex,
  INDONESIAN_MONTHS,
} from '../utils/dateFormat';

export const KUNCI_DAYS = Array.from({ length: 31 }, (_, i) => i + 1);

export const KUNCI_SHIFT_SCHEDULE_LINE =
  'Shift Pagi 07.30-14.00 ; Siang 14.00-21.00 ; Malam 21.00-08.00';

export const KUNCI_DEPO_SUGGESTIONS = [
  'Edelweiss',
  'Depo Farmasi Rawat Jalan',
  'Depo Farmasi Rawat Inap',
  'Depo Farmasi IGD',
  'Depo Farmasi OK',
  'Depo Farmasi ICU',
  'Depo Farmasi Dahlia',
  'Instalasi Farmasi Sentral',
];

export const KUNCI_STORAGE_KEY = 'rsba_kunci_narkotika_v1';
export const KUNCI_REKAP_STORAGE_KEY = 'rsba_kunci_narkotika_rekap_v1';

export interface KunciHandoverMeta {
  key: KunciHandoverKey;
  menyerahkanLabel: string;
  menerimaLabel: string;
  title: string;
  timeHint: string;
}

export const KUNCI_HANDOVERS: KunciHandoverMeta[] = [
  {
    key: 'pagi_siang',
    menyerahkanLabel: 'Pagi',
    menerimaLabel: 'Siang',
    title: 'Shift Pagi → Shift Siang',
    timeHint: 'Pergantian 14.00 WIB',
  },
  {
    key: 'siang_malam',
    menyerahkanLabel: 'Siang',
    menerimaLabel: 'Malam',
    title: 'Shift Siang → Shift Malam',
    timeHint: 'Pergantian 21.00 WIB',
  },
  {
    key: 'malam_pagi',
    menyerahkanLabel: 'Malam',
    menerimaLabel: 'Pagi',
    title: 'Shift Malam → Shift Pagi',
    timeHint: 'Pergantian 07.30 / 08.00 WIB',
  },
];

const INDONESIAN_WEEKDAYS = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
];

export function getKunciMonthDays(tahun: string, bulan: string): number[] {
  const yearNum = parseInt(tahun.trim(), 10);
  const monthIdx = getIndonesianMonthIndex(bulan);
  if (!Number.isFinite(yearNum) || yearNum < 1900 || monthIdx === -1) {
    return KUNCI_DAYS;
  }
  const maxDay = getDaysInMonth(yearNum, monthIdx);
  return Array.from({ length: maxDay }, (_, i) => i + 1);
}

export function getIndonesianWeekdayName(
  tahun: string,
  bulan: string,
  day: number
): string {
  const yearNum = parseInt(tahun.trim(), 10);
  const monthIdx = getIndonesianMonthIndex(bulan);
  if (!Number.isFinite(yearNum) || yearNum < 1900 || monthIdx === -1) {
    return '';
  }
  const maxDay = getDaysInMonth(yearNum, monthIdx);
  if (day < 1 || day > maxDay) {
    return '';
  }
  const d = new Date(yearNum, monthIdx, day);
  return INDONESIAN_WEEKDAYS[d.getDay()] ?? '';
}

export interface KunciWeekChunk {
  weekIndex: number;
  startDay: number;
  endDay: number;
  days: number[];
}

export function getKunciWeekChunks(
  tahun: string,
  bulan: string
): KunciWeekChunk[] {
  const allDays = getKunciMonthDays(tahun, bulan);
  const chunks: KunciWeekChunk[] = [];
  for (let i = 0; i < allDays.length; i += 7) {
    const slice = allDays.slice(i, i + 7);
    if (slice.length === 0) continue;
    chunks.push({
      weekIndex: chunks.length,
      startDay: slice[0],
      endDay: slice[slice.length - 1],
      days: slice,
    });
  }
  return chunks;
}

export function getKunciWeekIndexForDay(
  tahun: string,
  bulan: string,
  day: number
): number {
  const chunks = getKunciWeekChunks(tahun, bulan);
  const idx = chunks.findIndex((c) => c.days.includes(day));
  return idx === -1 ? 0 : idx;
}

export function createEmptyKunciHandoverEntry(): KunciHandoverEntry {
  return {
    penyerahNama: '',
    penyerahStrokes: [],
    penyerahSignatureDataUrl: '',
    penerimaNama: '',
    penerimaStrokes: [],
    penerimaSignatureDataUrl: '',
    keterangan: '',
  };
}

export function createEmptyKunciDayRecord(): KunciDayRecord {
  return {
    pagi_siang: createEmptyKunciHandoverEntry(),
    siang_malam: createEmptyKunciHandoverEntry(),
    malam_pagi: createEmptyKunciHandoverEntry(),
  };
}

export function createEmptyKunciData(): KunciFormData {
  const now = new Date();
  const defaultMonth = INDONESIAN_MONTHS[now.getMonth()] ?? 'DESEMBER';
  const defaultYear = String(now.getFullYear());
  const entries: Record<string, KunciDayRecord> = {};
  for (const day of KUNCI_DAYS) {
    entries[String(day)] = createEmptyKunciDayRecord();
  }

  return {
    depoFarmasi: '',
    bulan: defaultMonth,
    tahun: defaultYear,
    entries,
  };
}

function normalizeHandoverEntry(
  raw: Partial<KunciHandoverEntry> | undefined
): KunciHandoverEntry {
  const empty = createEmptyKunciHandoverEntry();
  if (!raw || typeof raw !== 'object') return empty;
  return {
    penyerahNama: typeof raw.penyerahNama === 'string' ? raw.penyerahNama : '',
    penyerahStrokes: Array.isArray(raw.penyerahStrokes)
      ? raw.penyerahStrokes
      : [],
    penyerahSignatureDataUrl:
      typeof raw.penyerahSignatureDataUrl === 'string'
        ? raw.penyerahSignatureDataUrl
        : '',
    penerimaNama: typeof raw.penerimaNama === 'string' ? raw.penerimaNama : '',
    penerimaStrokes: Array.isArray(raw.penerimaStrokes)
      ? raw.penerimaStrokes
      : [],
    penerimaSignatureDataUrl:
      typeof raw.penerimaSignatureDataUrl === 'string'
        ? raw.penerimaSignatureDataUrl
        : '',
    keterangan: typeof raw.keterangan === 'string' ? raw.keterangan : '',
  };
}

export function normalizeKunciEntries(
  rawEntries: unknown
): Record<string, KunciDayRecord> {
  const result: Record<string, KunciDayRecord> = {};
  const src =
    rawEntries && typeof rawEntries === 'object'
      ? (rawEntries as Record<string, Partial<KunciDayRecord>>)
      : {};

  for (const day of KUNCI_DAYS) {
    const key = String(day);
    const dayObj = src[key];
    result[key] = {
      pagi_siang: normalizeHandoverEntry(dayObj?.pagi_siang),
      siang_malam: normalizeHandoverEntry(dayObj?.siang_malam),
      malam_pagi: normalizeHandoverEntry(dayObj?.malam_pagi),
    };
  }
  return result;
}

export function cloneKunciData(data: KunciFormData): KunciFormData {
  const clonedEntries: Record<string, KunciDayRecord> = {};
  for (const [k, dayVal] of Object.entries(data.entries)) {
    const cloneHandover = (h: KunciHandoverEntry): KunciHandoverEntry => ({
      ...h,
      penyerahStrokes: h.penyerahStrokes.map((s) => ({
        ...s,
        points: s.points.map((p) => ({ ...p })),
      })),
      penerimaStrokes: h.penerimaStrokes.map((s) => ({
        ...s,
        points: s.points.map((p) => ({ ...p })),
      })),
    });
    clonedEntries[k] = {
      pagi_siang: cloneHandover(dayVal.pagi_siang),
      siang_malam: cloneHandover(dayVal.siang_malam),
      malam_pagi: cloneHandover(dayVal.malam_pagi),
    };
  }
  return {
    ...data,
    entries: clonedEntries,
  };
}

export function loadInitialKunciState(): KunciFormData {
  const defaults = createEmptyKunciData();
  try {
    const raw = localStorage.getItem(KUNCI_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<KunciFormData>;
      if (parsed && typeof parsed === 'object') {
        return {
          depoFarmasi:
            typeof parsed.depoFarmasi === 'string'
              ? parsed.depoFarmasi
              : defaults.depoFarmasi,
          bulan:
            typeof parsed.bulan === 'string' ? parsed.bulan : defaults.bulan,
          tahun:
            typeof parsed.tahun === 'string' ? parsed.tahun : defaults.tahun,
          entries: normalizeKunciEntries(parsed.entries),
        };
      }
    }
  } catch {
    // Ignore corrupted storage
  }
  return defaults;
}

export function loadKunciRekap(): KunciSavedRecord[] {
  try {
    const raw = localStorage.getItem(KUNCI_REKAP_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter(
          (item): item is KunciSavedRecord =>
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

export function isKunciHandoverFilled(entry: KunciHandoverEntry): boolean {
  return (
    entry.penyerahNama.trim() !== '' ||
    entry.penyerahSignatureDataUrl !== '' ||
    entry.penerimaNama.trim() !== '' ||
    entry.penerimaSignatureDataUrl !== '' ||
    entry.keterangan.trim() !== ''
  );
}

export function countFilledKunciSlots(data: KunciFormData): number {
  const days = getKunciMonthDays(data.tahun, data.bulan);
  let count = 0;
  for (const day of days) {
    const rec = data.entries[String(day)];
    if (!rec) continue;
    for (const h of KUNCI_HANDOVERS) {
      if (isKunciHandoverFilled(rec[h.key])) {
        count += 1;
      }
    }
  }
  return count;
}

export function getTotalKunciSlots(data: KunciFormData): number {
  return getKunciMonthDays(data.tahun, data.bulan).length * 3;
}

export function buildKunciSampleData(): KunciFormData {
  const base = createEmptyKunciData();
  const sigStrokes1 = [
    {
      color: '#0f172a',
      width: 3.2,
      points: [
        { x: 0.2, y: 0.72 },
        { x: 0.34, y: 0.24 },
        { x: 0.42, y: 0.65 },
        { x: 0.54, y: 0.32 },
        { x: 0.74, y: 0.62 },
      ],
    },
  ];
  const sigStrokes2 = [
    {
      color: '#0f172a',
      width: 3.2,
      points: [
        { x: 0.22, y: 0.68 },
        { x: 0.3, y: 0.28 },
        { x: 0.48, y: 0.62 },
        { x: 0.64, y: 0.35 },
        { x: 0.78, y: 0.54 },
      ],
    },
  ];
  const sigUrl1 = renderStrokesToDataUrl(sigStrokes1);
  const sigUrl2 = renderStrokesToDataUrl(sigStrokes2);

  base.entries['16'].pagi_siang = {
    penyerahNama: 'Dian',
    penyerahStrokes: sigStrokes1,
    penyerahSignatureDataUrl: sigUrl1,
    penerimaNama: 'Yolanda',
    penerimaStrokes: sigStrokes2,
    penerimaSignatureDataUrl: sigUrl2,
    keterangan: 'Kunci lengkap',
  };
  base.entries['17'].pagi_siang = {
    penyerahNama: 'Dian',
    penyerahStrokes: sigStrokes1,
    penyerahSignatureDataUrl: sigUrl1,
    penerimaNama: 'Epi',
    penerimaStrokes: sigStrokes2,
    penerimaSignatureDataUrl: sigUrl2,
    keterangan: 'Kunci lengkap',
  };

  return {
    ...base,
    depoFarmasi: 'Edelweiss',
    bulan: 'NOVEMBER',
    tahun: '2026',
  };
}

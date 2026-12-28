import {
  DocumentMeta,
  FindingPhoto,
  FindingRow,
  MaintenanceMeta,
  MaintenanceRow,
  MaintenanceSavedRecord,
  PharmacyFindingRow,
  PharmacyLetterMeta,
  PharmacySavedRecord,
  RoomSavedRecord,
  SignatureStroke,
} from '../types/form';
import { formatIndonesianDate } from '../utils/dateFormat';

export const RUANGAN_REKAP_STORAGE_KEY = 'rsba_temuan_ruangan_rekap_v1';
export const FARMASI_REKAP_STORAGE_KEY = 'rsba_temuan_farmasi_rekap_v1';
export const MAINTENANCE_REKAP_STORAGE_KEY = 'rsba_maintenance_rekap_v1';

function cloneStrokes(strokes: SignatureStroke[] | undefined): SignatureStroke[] {
  if (!Array.isArray(strokes)) return [];
  return strokes.map((s) => ({
    ...s,
    points: Array.isArray(s.points) ? s.points.map((p) => ({ ...p })) : [],
  }));
}

function clonePhotos(photos: FindingPhoto[] | undefined): FindingPhoto[] {
  if (!Array.isArray(photos)) return [];
  return photos.map((p) => ({ ...p }));
}

function formatDateRange(dates: string[]): string {
  const valid = dates
    .map((d) => d.trim())
    .filter(Boolean)
    .sort();
  if (valid.length === 0) return '-';
  const first = formatIndonesianDate(valid[0], 'dd MMM yyyy');
  const last = formatIndonesianDate(valid[valid.length - 1], 'dd MMM yyyy');
  return first === last ? first : `${first} – ${last}`;
}

function summarizeUniqueNames(names: string[], fallback: string): string {
  const unique = Array.from(
    new Set(names.map((n) => n.trim()).filter(Boolean))
  );
  if (unique.length === 0) return fallback;
  if (unique.length <= 2) return unique.join(', ');
  return `${unique.slice(0, 2).join(', ')} (+${unique.length - 2} lainnya)`;
}

export function cloneRoomSnapshot(
  rows: FindingRow[],
  meta: DocumentMeta
): { rows: FindingRow[]; meta: DocumentMeta } {
  return {
    rows: rows.map((r) => ({
      ...r,
      photos: clonePhotos(r.photos),
      strokes: cloneStrokes(r.strokes),
    })),
    meta: { ...meta },
  };
}

export function buildRoomSavedRecord(
  rows: FindingRow[],
  meta: DocumentMeta
): RoomSavedRecord {
  const snapshot = cloneRoomSnapshot(rows, meta);
  const photoCount = snapshot.rows.reduce(
    (sum, r) => sum + (r.photos?.length ?? 0),
    0
  );
  return {
    id: `ruangan-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    savedAt: new Date().toISOString(),
    title: meta.title.trim() || 'DAFTAR TEMUAN SUBSTANDAR',
    subtitle: meta.subtitle.trim(),
    dateRange: formatDateRange(snapshot.rows.map((r) => r.date)),
    summaryRooms: summarizeUniqueNames(
      snapshot.rows.map((r) => r.roomName),
      'Belum ada nama ruangan'
    ),
    rowCount: snapshot.rows.length,
    photoCount,
    snapshot,
  };
}

export function loadRoomRekap(): RoomSavedRecord[] {
  try {
    const raw = localStorage.getItem(RUANGAN_REKAP_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is RoomSavedRecord =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        Boolean(item.snapshot) &&
        Array.isArray(item.snapshot.rows) &&
        Boolean(item.snapshot.meta)
    );
  } catch {
    return [];
  }
}

export function clonePharmacySnapshot(
  rows: PharmacyFindingRow[],
  meta: PharmacyLetterMeta
): { rows: PharmacyFindingRow[]; meta: PharmacyLetterMeta } {
  return {
    rows: rows.map((r) => ({
      ...r,
      photos: clonePhotos(r.photos),
    })),
    meta: {
      ...meta,
      pharmacistStrokes: cloneStrokes(meta.pharmacistStrokes),
    },
  };
}

export function buildPharmacySavedRecord(
  rows: PharmacyFindingRow[],
  meta: PharmacyLetterMeta
): PharmacySavedRecord {
  const snapshot = clonePharmacySnapshot(rows, meta);
  const photoCount = snapshot.rows.reduce(
    (sum, r) => sum + (r.photos?.length ?? 0),
    0
  );
  return {
    id: `farmasi-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    savedAt: new Date().toISOString(),
    title: meta.title.trim() || 'DAFTAR TEMUAN SUBSTANDAR PELAYANAN FARMASI',
    letterDate: meta.letterDate,
    dateRange: formatDateRange(snapshot.rows.map((r) => r.date)),
    summaryUnits: summarizeUniqueNames(
      snapshot.rows.map((r) => r.pharmacyUnit),
      'Belum ada depo / unit'
    ),
    rowCount: snapshot.rows.length,
    photoCount,
    snapshot,
  };
}

export function loadPharmacyRekap(): PharmacySavedRecord[] {
  try {
    const raw = localStorage.getItem(FARMASI_REKAP_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is PharmacySavedRecord =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        Boolean(item.snapshot) &&
        Array.isArray(item.snapshot.rows) &&
        Boolean(item.snapshot.meta)
    );
  } catch {
    return [];
  }
}

export function cloneMaintenanceSnapshot(
  rows: MaintenanceRow[],
  meta: MaintenanceMeta
): { rows: MaintenanceRow[]; meta: MaintenanceMeta } {
  return {
    rows: rows.map((r) => ({
      ...r,
      photos: clonePhotos(r.photos),
    })),
    meta: {
      ...meta,
      strokes: cloneStrokes(meta.strokes),
    },
  };
}

export function buildMaintenanceSavedRecord(
  rows: MaintenanceRow[],
  meta: MaintenanceMeta
): MaintenanceSavedRecord {
  const snapshot = cloneMaintenanceSnapshot(rows, meta);
  const photoCount = snapshot.rows.reduce(
    (sum, r) => sum + (r.photos?.length ?? 0),
    0
  );
  return {
    id: `maint-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    savedAt: new Date().toISOString(),
    title: meta.title.trim() || 'LAPORAN MAINTENANCE DEPO / UNIT FARMASI',
    dateRange: formatDateRange(snapshot.rows.map((r) => r.date)),
    summaryUnits: summarizeUniqueNames(
      snapshot.rows.map((r) => r.pharmacyUnit),
      'Belum ada depo / unit'
    ),
    picName: meta.picName.trim(),
    rowCount: snapshot.rows.length,
    photoCount,
    snapshot,
  };
}

export function loadMaintenanceRekap(): MaintenanceSavedRecord[] {
  try {
    const raw = localStorage.getItem(MAINTENANCE_REKAP_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is MaintenanceSavedRecord =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        Boolean(item.snapshot) &&
        Array.isArray(item.snapshot.rows) &&
        Boolean(item.snapshot.meta)
    );
  } catch {
    return [];
  }
}

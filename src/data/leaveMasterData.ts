import { DelegasiCutiData, DelegasiLeaveType, RkkRole } from '../types/form';
import { formatIndonesianDate } from '../utils/dateFormat';
import { DEFAULT_RKK_MASTER_STAFF, RkkStaffMasterEntry } from './rkkMasterData';

export const DEFAULT_ANNUAL_LEAVE_QUOTA = 12;
export const LEAVE_MASTER_STORAGE_KEY = 'rsba_delegasi_leave_master_v1';
export const REKAP_DELEGASI_STORAGE_KEY = 'rsba_delegasi_rekap_v1';
const RKK_MASTER_STORAGE_KEY = 'rsba_rkk_master_staff_v1';

export interface DelegasiRekapRecord {
  id: string;
  savedAt: string;
  leaveType?: DelegasiLeaveType;
  pemberiNama: string;
  pemberiDepoUnit: string;
  pemberiUnitKerja: string;
  pemberiJabatan: string;
  pemberiShiftKerja: string;
  pemberiNip: string;
  penerimaNama: string;
  penerimaDepoUnit: string;
  penerimaJabatan: string;
  terhitungTanggal: string;
  sampaiTanggal: string;
  cutiHari: string;
  sisaCutiHari: string;
  tanggalSurat: string;
  snapshot: DelegasiCutiData;
}

export function loadDelegasiRekap(): DelegasiRekapRecord[] {
  try {
    const raw = localStorage.getItem(REKAP_DELEGASI_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter(
          (item): item is DelegasiRekapRecord =>
            Boolean(item) &&
            typeof item.id === 'string' &&
            typeof item.savedAt === 'string' &&
            Boolean(item.snapshot) &&
            typeof item.snapshot === 'object'
        );
      }
    }
  } catch {
    // Ignore corrupted storage
  }
  return [];
}

function escapeCsvCell(value: string): string {
  const safe = value.replace(/"/g, '""');
  return `"${safe}"`;
}

export function exportDelegasiRekapToCsv(
  records: DelegasiRekapRecord[]
): string {
  const headers = [
    'No',
    'Tanggal Simpan',
    'Jenis Pengajuan',
    'Yang Mendelegasikan Tugas',
    'NIP Pemberi',
    'Depo / Unit',
    'Unit Kerja',
    'Jabatan Pemberi',
    'Shift Pemberi',
    'Penerima Delegasi',
    'NIP Penerima',
    'Jabatan Penerima',
    'Terhitung Tanggal',
    'Sampai Tanggal',
    'Lama (Hari)',
    'Sisa Cuti (Hari)',
    'Tanggal Surat',
  ];

  const rows = records.map((rec, index) => [
    String(index + 1),
    rec.savedAt.slice(0, 10),
    rec.leaveType === 'CAP' ? 'CAP' : 'CUTI',
    rec.pemberiNama,
    rec.pemberiNip,
    rec.pemberiDepoUnit,
    rec.pemberiUnitKerja,
    rec.pemberiJabatan,
    rec.pemberiShiftKerja,
    rec.penerimaNama,
    rec.snapshot?.penerimaNip || '',
    rec.penerimaJabatan,
    rec.terhitungTanggal
      ? formatIndonesianDate(rec.terhitungTanggal, 'dd/MM/yyyy')
      : '',
    rec.sampaiTanggal
      ? formatIndonesianDate(rec.sampaiTanggal, 'dd/MM/yyyy')
      : '',
    rec.cutiHari,
    rec.sisaCutiHari,
    rec.tanggalSurat
      ? formatIndonesianDate(rec.tanggalSurat, 'dd/MM/yyyy')
      : '',
  ]);

  const csvContent =
    '\uFEFF' +
    [headers, ...rows]
      .map((row) => row.map((cell) => escapeCsvCell(cell ?? '')).join(','))
      .join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const filename = `REKAP_DELEGASI_CUTI_${new Date().toISOString().slice(0, 10)}.csv`;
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

export interface LeaveUsageLogEntry {
  id: string;
  terhitungTanggal: string;
  sampaiTanggal: string;
  days: number;
  penerimaNama: string;
  recordedAt: string;
}

export interface LeaveQuotaMasterEntry {
  id: string;
  nama: string;
  role: RkkRole;
  jatahAwal: number;
  cutiTerpakai: number;
  riwayat: LeaveUsageLogEntry[];
}

export function normalizeLeaveStaffName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[.,]+/g, '')
    .replace(/\s+/g, '');
}

export function getRemainingLeaveDays(entry: LeaveQuotaMasterEntry): number {
  return Math.max(0, entry.jatahAwal - entry.cutiTerpakai);
}

export function calculateInclusiveLeaveDays(
  startIso: string,
  endIso: string
): number | null {
  if (!startIso || !endIso) return null;
  const startParts = startIso.split('-').map((n) => parseInt(n, 10));
  const endParts = endIso.split('-').map((n) => parseInt(n, 10));
  if (
    startParts.length !== 3 ||
    endParts.length !== 3 ||
    startParts.some((n) => Number.isNaN(n)) ||
    endParts.some((n) => Number.isNaN(n))
  ) {
    return null;
  }

  const startUtc = Date.UTC(startParts[0], startParts[1] - 1, startParts[2]);
  const endUtc = Date.UTC(endParts[0], endParts[1] - 1, endParts[2]);
  if (endUtc < startUtc) return null;

  return Math.round((endUtc - startUtc) / 86400000) + 1;
}

function getBaseStaffList(): RkkStaffMasterEntry[] {
  try {
    const raw = localStorage.getItem(RKK_MASTER_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const valid = parsed.filter(
          (item): item is RkkStaffMasterEntry =>
            Boolean(item) &&
            typeof item.id === 'string' &&
            typeof item.nama === 'string' &&
            typeof item.noStr === 'string' &&
            (item.role === 'APOTEKER' || item.role === 'ASISTEN APOTEKER')
        );
        if (valid.length > 0) return valid;
      }
    }
  } catch {
    // Fallback to default list
  }
  return DEFAULT_RKK_MASTER_STAFF;
}

export function createInitialLeaveMaster(): LeaveQuotaMasterEntry[] {
  return getBaseStaffList().map((staff) => ({
    id: `leave-${staff.id}`,
    nama: staff.nama,
    role: staff.role,
    jatahAwal: DEFAULT_ANNUAL_LEAVE_QUOTA,
    cutiTerpakai: 0,
    riwayat: [],
  }));
}

export function loadLeaveMaster(): LeaveQuotaMasterEntry[] {
  const baseStaff = getBaseStaffList();
  try {
    const raw = localStorage.getItem(LEAVE_MASTER_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const validEntries: LeaveQuotaMasterEntry[] = parsed
          .filter(
            (item): item is LeaveQuotaMasterEntry =>
              Boolean(item) &&
              typeof item.id === 'string' &&
              typeof item.nama === 'string'
          )
          .map((item) => ({
            id: item.id,
            nama: item.nama,
            role:
              item.role === 'ASISTEN APOTEKER'
                ? 'ASISTEN APOTEKER'
                : 'APOTEKER',
            jatahAwal:
              typeof item.jatahAwal === 'number' && Number.isFinite(item.jatahAwal)
                ? Math.max(0, item.jatahAwal)
                : DEFAULT_ANNUAL_LEAVE_QUOTA,
            cutiTerpakai:
              typeof item.cutiTerpakai === 'number' &&
              Number.isFinite(item.cutiTerpakai)
                ? Math.max(0, item.cutiTerpakai)
                : 0,
            riwayat: Array.isArray(item.riwayat)
              ? item.riwayat.filter(
                  (log): log is LeaveUsageLogEntry =>
                    Boolean(log) &&
                    typeof log.id === 'string' &&
                    typeof log.days === 'number'
                )
              : [],
          }));

        // Ensure every staff from RKK master exists in leave master with default 12 days
        const existingKeys = new Set(
          validEntries.map((e) => normalizeLeaveStaffName(e.nama))
        );
        const missingEntries: LeaveQuotaMasterEntry[] = baseStaff
          .filter((staff) => !existingKeys.has(normalizeLeaveStaffName(staff.nama)))
          .map((staff) => ({
            id: `leave-${staff.id}`,
            nama: staff.nama,
            role: staff.role,
            jatahAwal: DEFAULT_ANNUAL_LEAVE_QUOTA,
            cutiTerpakai: 0,
            riwayat: [],
          }));

        return [...validEntries, ...missingEntries];
      }
    }
  } catch {
    // Ignore corrupted storage
  }
  return createInitialLeaveMaster();
}

export function findLeaveMasterEntryByName(
  entries: LeaveQuotaMasterEntry[],
  nama: string
): LeaveQuotaMasterEntry | undefined {
  const trimmed = nama.trim();
  if (!trimmed) return undefined;

  const exactLower = trimmed.toLowerCase();
  const exactMatch = entries.find(
    (item) => item.nama.trim().toLowerCase() === exactLower
  );
  if (exactMatch) return exactMatch;

  const normalized = normalizeLeaveStaffName(trimmed);
  if (!normalized) return undefined;
  return entries.find(
    (item) => normalizeLeaveStaffName(item.nama) === normalized
  );
}

export function hasMatchingLeaveLog(
  entry: LeaveQuotaMasterEntry,
  terhitungTanggal: string,
  sampaiTanggal: string,
  days: number
): boolean {
  if (!terhitungTanggal && !sampaiTanggal) return false;
  return entry.riwayat.some(
    (log) =>
      log.terhitungTanggal === terhitungTanggal &&
      log.sampaiTanggal === sampaiTanggal &&
      log.days === days
  );
}


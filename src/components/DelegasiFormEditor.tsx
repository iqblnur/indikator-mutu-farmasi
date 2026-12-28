import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarRange,
  Check,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Database,
  Download,
  FileSignature,
  FileSpreadsheet,
  History,
  MinusCircle,
  Plus,
  RotateCcw,
  Save,
  Search,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import {
  DEFAULT_ANNUAL_LEAVE_QUOTA,
  DelegasiRekapRecord,
  exportDelegasiRekapToCsv,
  findLeaveMasterEntryByName,
  getRemainingLeaveDays,
  hasMatchingLeaveLog,
  LeaveQuotaMasterEntry,
} from '../data/leaveMasterData';
import { DEFAULT_RKK_MASTER_STAFF } from '../data/rkkMasterData';
import { DelegasiCutiData, DelegasiLeaveType, RkkRole } from '../types/form';
import { formatIndonesianDate } from '../utils/dateFormat';
import { exportDelegasiRekapToPdf } from '../utils/pdfExport';
import { SignaturePad } from './SignaturePad';

interface DelegasiFormEditorProps {
  data: DelegasiCutiData;
  leaveMaster: LeaveQuotaMasterEntry[];
  rekapRecords: DelegasiRekapRecord[];
  saveNotice: string | null;
  autoDeductOnExport: boolean;
  onToggleAutoDeduct: (enabled: boolean) => void;
  onUpdateData: (partial: Partial<DelegasiCutiData>) => void;
  onUpdateLeaveMaster: (
    updater: (prev: LeaveQuotaMasterEntry[]) => LeaveQuotaMasterEntry[]
  ) => void;
  onRecordLeaveDeduction: () => {
    deducted: boolean;
    alreadyRecorded?: boolean;
    remaining?: number;
  };
  onResetLeaveMaster: () => void;
  onSaveRekap: () => void;
  onLoadRekapRecord: (record: DelegasiRekapRecord) => void;
  onDeleteRekapRecord: (id: string) => void;
  onClearAllRekap: () => void;
}

const DEPO_UNIT_SUGGESTIONS = [
  'Depo Farmasi Rawat Jalan',
  'Depo Farmasi Rawat Inap',
  'Depo Farmasi IGD',
  'Depo Farmasi OK (Bedah Sentral)',
  'Depo Farmasi ICU',
  'Gudang Farmasi',
];

const UNIT_KERJA_SUGGESTIONS = [
  'Instalasi Farmasi RSUD Bayu Asih',
  'RSUD Bayu Asih Kabupaten Purwakarta',
];

const JABATAN_SUGGESTIONS = [
  'Apoteker',
  'Apoteker Penanggung Jawab',
  'Asisten Apoteker / TTK',
  'Koordinator Pelayanan Farmasi',
];

const SHIFT_SUGGESTIONS = ['Pagi', 'Siang', 'Malam', 'Non-Shift'];

export function DelegasiFormEditor({
  data,
  leaveMaster,
  rekapRecords,
  saveNotice,
  autoDeductOnExport,
  onToggleAutoDeduct,
  onUpdateData,
  onUpdateLeaveMaster,
  onRecordLeaveDeduction,
  onResetLeaveMaster,
  onSaveRekap,
  onLoadRekapRecord,
  onDeleteRekapRecord,
  onClearAllRekap,
}: DelegasiFormEditorProps) {
  const [showSignaturePads, setShowSignaturePads] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerSearch, setPickerSearch] = useState('');
  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const [showRekapModal, setShowRekapModal] = useState(false);
  const [rekapSearch, setRekapSearch] = useState('');
  const [rekapTypeFilter, setRekapTypeFilter] = useState<
    'ALL' | DelegasiLeaveType
  >('ALL');
  const [confirmClearRekap, setConfirmClearRekap] = useState(false);
  const [modalSearch, setModalSearch] = useState('');
  const [modalRoleFilter, setModalRoleFilter] = useState<'ALL' | RkkRole>('ALL');
  const [expandedHistoryId, setExpandedHistoryId] = useState<string | null>(
    null
  );
  const [confirmResetAll, setConfirmResetAll] = useState(false);
  const [newStaffNama, setNewStaffNama] = useState('');
  const [newStaffRole, setNewStaffRole] = useState<RkkRole>('APOTEKER');
  const [newStaffQuota, setNewStaffQuota] = useState(
    String(DEFAULT_ANNUAL_LEAVE_QUOTA)
  );
  const [deductFeedback, setDeductFeedback] = useState<string | null>(null);

  const pickerContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!pickerOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (
        pickerContainerRef.current &&
        !pickerContainerRef.current.contains(event.target as Node)
      ) {
        setPickerOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [pickerOpen]);

  useEffect(() => {
    if (!deductFeedback) return;
    const timer = setTimeout(() => setDeductFeedback(null), 3500);
    return () => clearTimeout(timer);
  }, [deductFeedback]);

  const matchedPemberiEntry = useMemo(
    () => findLeaveMasterEntryByName(leaveMaster, data.pemberiNama),
    [leaveMaster, data.pemberiNama]
  );

  const parsedCutiDays = useMemo(() => {
    const n = parseInt(data.cutiHari.trim(), 10);
    return Number.isFinite(n) && n > 0 ? n : 0;
  }, [data.cutiHari]);

  const isAlreadyRecorded = useMemo(() => {
    if (!matchedPemberiEntry || parsedCutiDays <= 0) return false;
    return hasMatchingLeaveLog(
      matchedPemberiEntry,
      data.terhitungTanggal,
      data.sampaiTanggal,
      parsedCutiDays
    );
  }, [
    matchedPemberiEntry,
    parsedCutiDays,
    data.terhitungTanggal,
    data.sampaiTanggal,
  ]);

  const baseQuota = matchedPemberiEntry
    ? matchedPemberiEntry.jatahAwal
    : DEFAULT_ANNUAL_LEAVE_QUOTA;
  const currentUsed = matchedPemberiEntry
    ? matchedPemberiEntry.cutiTerpakai
    : 0;
  const currentRemaining = matchedPemberiEntry
    ? getRemainingLeaveDays(matchedPemberiEntry)
    : DEFAULT_ANNUAL_LEAVE_QUOTA;
  const projectedRemaining = isAlreadyRecorded
    ? currentRemaining
    : Math.max(0, currentRemaining - parsedCutiDays);

  const filteredPickerEntries = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    if (!q) return leaveMaster;
    return leaveMaster.filter((item) => item.nama.toLowerCase().includes(q));
  }, [leaveMaster, pickerSearch]);

  const filteredModalEntries = useMemo(() => {
    const q = modalSearch.trim().toLowerCase();
    return leaveMaster.filter((entry) => {
      if (modalRoleFilter !== 'ALL' && entry.role !== modalRoleFilter) {
        return false;
      }
      if (!q) return true;
      return entry.nama.toLowerCase().includes(q);
    });
  }, [leaveMaster, modalRoleFilter, modalSearch]);

  const masterStats = useMemo(() => {
    const totalUsed = leaveMaster.reduce((acc, e) => acc + e.cutiTerpakai, 0);
    const totalRemaining = leaveMaster.reduce(
      (acc, e) => acc + getRemainingLeaveDays(e),
      0
    );
    return { totalUsed, totalRemaining };
  }, [leaveMaster]);

  const filteredRekapRecords = useMemo(() => {
    const q = rekapSearch.trim().toLowerCase();
    return rekapRecords.filter((rec) => {
      const recType: DelegasiLeaveType =
        rec.leaveType === 'CAP' ? 'CAP' : 'CUTI';
      if (rekapTypeFilter !== 'ALL' && recType !== rekapTypeFilter) {
        return false;
      }
      if (!q) return true;
      return (
        rec.pemberiNama.toLowerCase().includes(q) ||
        rec.penerimaNama.toLowerCase().includes(q) ||
        rec.pemberiDepoUnit.toLowerCase().includes(q) ||
        rec.terhitungTanggal.includes(q) ||
        recType.toLowerCase().includes(q)
      );
    });
  }, [rekapRecords, rekapSearch, rekapTypeFilter]);

  const rekapStats = useMemo(() => {
    let cutiCount = 0;
    let capCount = 0;
    let totalDays = 0;
    for (const rec of rekapRecords) {
      if (rec.leaveType === 'CAP') {
        capCount += 1;
      } else {
        cutiCount += 1;
      }
      const n = parseInt(rec.cutiHari, 10);
      if (Number.isFinite(n) && n > 0) {
        totalDays += n;
      }
    }
    return { cutiCount, capCount, totalDays };
  }, [rekapRecords]);

  const isCapMode = data.leaveType === 'CAP';

  const handleSelectLeaveMasterStaff = (entry: LeaveQuotaMasterEntry) => {
    const defaultJabatan =
      entry.role === 'APOTEKER' ? 'Apoteker' : 'Asisten Apoteker / TTK';
    onUpdateData({
      pemberiNama: entry.nama,
      pemberiJabatan: data.pemberiJabatan.trim()
        ? data.pemberiJabatan
        : defaultJabatan,
    });
    setPickerOpen(false);
    setPickerSearch('');
  };

  const handleManualDeductClick = () => {
    const result = onRecordLeaveDeduction();
    if (result.deducted) {
      setDeductFeedback(
        `Jatah cuti berkurang ${parsedCutiDays} hari (sisa ${result.remaining ?? projectedRemaining} hari).`
      );
    } else if (result.alreadyRecorded) {
      setDeductFeedback('Pengajuan cuti ini sudah tercatat di Master Data.');
    }
  };

  const handleAddMasterStaff = (e: React.FormEvent) => {
    e.preventDefault();
    const namaTrim = newStaffNama.trim();
    if (!namaTrim) return;
    const quotaNum = Math.max(
      0,
      parseInt(newStaffQuota, 10) || DEFAULT_ANNUAL_LEAVE_QUOTA
    );
    const entry: LeaveQuotaMasterEntry = {
      id: `leave-custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      nama: namaTrim,
      role: newStaffRole,
      jatahAwal: quotaNum,
      cutiTerpakai: 0,
      riwayat: [],
    };
    onUpdateLeaveMaster((prev) => [entry, ...prev]);
    setNewStaffNama('');
    setNewStaffQuota(String(DEFAULT_ANNUAL_LEAVE_QUOTA));
  };

  const handleUpdateEntryQuota = (id: string, value: string) => {
    const parsed = Math.max(0, parseInt(value, 10) || 0);
    onUpdateLeaveMaster((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, jatahAwal: parsed } : item
      )
    );
  };

  const handleUpdateEntryUsed = (id: string, value: string) => {
    const parsed = Math.max(0, parseInt(value, 10) || 0);
    onUpdateLeaveMaster((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, cutiTerpakai: parsed } : item
      )
    );
  };

  const handleUndoLogEntry = (staffId: string, logId: string) => {
    onUpdateLeaveMaster((prev) =>
      prev.map((item) => {
        if (item.id !== staffId) return item;
        const target = item.riwayat.find((l) => l.id === logId);
        if (!target) return item;
        return {
          ...item,
          cutiTerpakai: Math.max(0, item.cutiTerpakai - target.days),
          riwayat: item.riwayat.filter((l) => l.id !== logId),
        };
      })
    );
  };

  const handleDeleteEntry = (id: string) => {
    onUpdateLeaveMaster((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <div className="space-y-6 pb-10">
      <datalist id="delegasi-staff-names">
        {leaveMaster.length > 0
          ? leaveMaster.map((staff) => (
              <option key={staff.id} value={staff.nama}>
                {`${staff.role} · Sisa ${getRemainingLeaveDays(staff)} hari`}
              </option>
            ))
          : DEFAULT_RKK_MASTER_STAFF.map((staff) => (
              <option key={staff.id} value={staff.nama}>
                {staff.role}
              </option>
            ))}
      </datalist>

      <datalist id="delegasi-depo-suggestions">
        {DEPO_UNIT_SUGGESTIONS.map((depo) => (
          <option key={depo} value={depo} />
        ))}
      </datalist>

      <datalist id="delegasi-unit-suggestions">
        {UNIT_KERJA_SUGGESTIONS.map((unit) => (
          <option key={unit} value={unit} />
        ))}
      </datalist>

      <datalist id="delegasi-jabatan-suggestions">
        {JABATAN_SUGGESTIONS.map((jab) => (
          <option key={jab} value={jab} />
        ))}
      </datalist>

      <datalist id="delegasi-shift-suggestions">
        {SHIFT_SUGGESTIONS.map((shift) => (
          <option key={shift} value={shift} />
        ))}
      </datalist>

      {/* Aksi Simpan & Rekap Data */}
      <section className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wide text-emerald-900">
              Simpan &amp; Rekap Data Delegasi Cuti
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Simpan pengajuan agar terekap di daftar riwayat sekaligus memotong jatah cuti otomatis.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowRekapModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-800 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ClipboardList className="w-3.5 h-3.5 text-emerald-700" />
              <span>Lihat Rekap ({rekapRecords.length})</span>
            </button>
            <button
              type="button"
              onClick={onSaveRekap}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Simpan ke Rekap</span>
            </button>
          </div>
        </div>
        {saveNotice && (
          <p className="text-xs font-medium text-emerald-800 bg-white/80 border border-emerald-200 rounded-lg px-3 py-1.5">
            {saveNotice}
          </p>
        )}
      </section>

      {/* Toggle Pilihan Jenis Pengajuan (CUTI vs CAP) sebelum pengajuan */}
      <section
        className={`rounded-xl border p-3.5 space-y-2.5 transition-colors ${
          isCapMode
            ? 'border-purple-200 bg-purple-50/60'
            : 'border-emerald-200 bg-emerald-50/40'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              className={`text-xs font-semibold uppercase tracking-wide ${
                isCapMode ? 'text-purple-900' : 'text-emerald-900'
              }`}
            >
              Jenis Pengajuan (Sebelum Mengisi Formulir)
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              {isCapMode
                ? 'CAP (Cuti Alasan Penting) — tidak memotong jatah cuti tahunan 12 hari dan ditandai ungu di Rekap.'
                : 'CUTI (Cuti Tahunan) — memotong jatah cuti 12 hari secara otomatis dan ditandai hijau di Rekap.'}
            </p>
          </div>

          <div
            role="group"
            aria-label="Pilih Jenis Pengajuan CUTI atau CAP"
            className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5 shrink-0"
          >
            <button
              type="button"
              aria-pressed={!isCapMode}
              onClick={() => onUpdateData({ leaveType: 'CUTI' })}
              className={`px-3.5 py-1.5 text-xs font-bold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                !isCapMode
                  ? 'bg-emerald-700 text-white shadow-xs'
                  : 'text-slate-600 hover:text-emerald-800 hover:bg-emerald-50'
              }`}
            >
              CUTI (Hijau)
            </button>
            <button
              type="button"
              aria-pressed={isCapMode}
              onClick={() => onUpdateData({ leaveType: 'CAP' })}
              className={`px-3.5 py-1.5 text-xs font-bold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isCapMode
                  ? 'bg-purple-700 text-white shadow-xs'
                  : 'text-slate-600 hover:text-purple-800 hover:bg-purple-50'
              }`}
            >
              CAP (Ungu)
            </button>
          </div>
        </div>
      </section>

      {/* 1. Yang Bertanda Tangan (Pemberi Delegasi) + Master Data Jatah Cuti */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
          <div className="flex items-center gap-2 min-w-0">
            <UserCheck className="w-4 h-4 text-emerald-700 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-slate-900">
                Yang Bertanda Tangan (Yang Mendelegasikan Tugas)
              </h2>
              <p className="text-xs text-slate-500">
                Pilih pegawai dari Master Jatah Cuti (12 hari/tahun) atau isi manual.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowLeaveModal(true)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50/70 hover:bg-emerald-100/80 border border-emerald-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Database className="w-3.5 h-3.5" />
            <span>Master Jatah Cuti ({leaveMaster.length})</span>
          </button>
        </div>

        {/* Picker Cepat Master Data Jatah Cuti */}
        <div className="relative" ref={pickerContainerRef}>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Pilih Pegawai dari Master Data Jatah Cuti
          </label>
          <button
            type="button"
            onClick={() => setPickerOpen((prev) => !prev)}
            className="w-full px-3 py-2 text-sm text-left bg-slate-50/80 hover:bg-slate-100/80 border border-slate-300 rounded-lg flex items-center justify-between gap-2 transition-colors cursor-pointer"
          >
            <span
              className={
                matchedPemberiEntry
                  ? 'text-slate-900 font-medium truncate'
                  : 'text-slate-500 truncate'
              }
            >
              {matchedPemberiEntry
                ? `${matchedPemberiEntry.nama} — Sisa ${currentRemaining}/${baseQuota} hari`
                : `Cari dari ${leaveMaster.length} pegawai (jatah 12 hari)...`}
            </span>
            <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
          </button>

          {pickerOpen && (
            <div className="absolute z-30 left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden">
              <div className="p-2.5 border-b border-slate-100 bg-slate-50/70">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={pickerSearch}
                    onChange={(e) => setPickerSearch(e.target.value)}
                    placeholder="Ketik nama pegawai..."
                    autoFocus
                    className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
                  />
                </div>
              </div>

              <div className="max-h-56 overflow-y-auto divide-y divide-slate-100">
                {filteredPickerEntries.length === 0 ? (
                  <p className="p-4 text-xs text-slate-500 text-center">
                    Tidak ada pegawai yang cocok.
                  </p>
                ) : (
                  filteredPickerEntries.map((entry) => {
                    const rem = getRemainingLeaveDays(entry);
                    const isSelected =
                      matchedPemberiEntry?.id === entry.id;
                    return (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => handleSelectLeaveMasterStaff(entry)}
                        className={`w-full px-3 py-2 text-left flex items-center justify-between gap-2 hover:bg-emerald-50/70 transition-colors cursor-pointer ${
                          isSelected ? 'bg-emerald-50' : ''
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 truncate">
                            {entry.nama}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {entry.role} · Terpakai {entry.cutiTerpakai}/
                            {entry.jatahAwal} hari
                          </p>
                        </div>
                        <span
                          className={`text-[11px] font-semibold tabular-nums whitespace-nowrap shrink-0 ${
                            rem <= 2
                              ? 'text-rose-700'
                              : rem <= 5
                                ? 'text-amber-700'
                                : 'text-emerald-700'
                          }`}
                        >
                          Sisa {rem} hr
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label
              htmlFor="delegasi-pemberi-nama"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Nama
            </label>
            <input
              id="delegasi-pemberi-nama"
              type="text"
              list="delegasi-staff-names"
              value={data.pemberiNama}
              onChange={(e) => onUpdateData({ pemberiNama: e.target.value })}
              placeholder="Nama lengkap pemberi delegasi..."
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
            />
          </div>

          <div>
            <label
              htmlFor="delegasi-pemberi-depo"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Depo / Unit
            </label>
            <input
              id="delegasi-pemberi-depo"
              type="text"
              list="delegasi-depo-suggestions"
              value={data.pemberiDepoUnit}
              onChange={(e) =>
                onUpdateData({ pemberiDepoUnit: e.target.value })
              }
              placeholder="Contoh: Depo Farmasi Rawat Jalan"
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
            />
          </div>

          <div>
            <label
              htmlFor="delegasi-pemberi-unit"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Unit Kerja
            </label>
            <input
              id="delegasi-pemberi-unit"
              type="text"
              list="delegasi-unit-suggestions"
              value={data.pemberiUnitKerja}
              onChange={(e) =>
                onUpdateData({ pemberiUnitKerja: e.target.value })
              }
              placeholder="Contoh: Instalasi Farmasi"
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
            />
          </div>

          <div>
            <label
              htmlFor="delegasi-pemberi-jabatan"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Jabatan
            </label>
            <input
              id="delegasi-pemberi-jabatan"
              type="text"
              list="delegasi-jabatan-suggestions"
              value={data.pemberiJabatan}
              onChange={(e) => onUpdateData({ pemberiJabatan: e.target.value })}
              placeholder="Contoh: Apoteker / Asisten Apoteker"
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
            />
          </div>

          <div>
            <label
              htmlFor="delegasi-pemberi-shift"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Shift Kerja
            </label>
            <input
              id="delegasi-pemberi-shift"
              type="text"
              list="delegasi-shift-suggestions"
              value={data.pemberiShiftKerja}
              onChange={(e) =>
                onUpdateData({ pemberiShiftKerja: e.target.value })
              }
              placeholder="Contoh: Pagi / Siang / Malam"
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
            />
          </div>

          <div>
            <label
              htmlFor="delegasi-pemberi-nip"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              NIP
            </label>
            <input
              id="delegasi-pemberi-nip"
              type="text"
              value={data.pemberiNip}
              onChange={(e) => onUpdateData({ pemberiNip: e.target.value })}
              placeholder="Nomor Induk Pegawai..."
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
            />
          </div>
        </div>
      </section>

      {/* 2. Mendelegasikan Tugas Kepada (Penerima Delegasi) */}
      <section className="space-y-3.5">
        <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
          <Users className="w-4 h-4 text-emerald-700 shrink-0" />
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Penerima Delegasi (Kepada)
            </h2>
            <p className="text-xs text-slate-500">
              Pegawai yang menerima pelimpahan tugas beserta kewenangan.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label
              htmlFor="delegasi-penerima-nama"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Nama
            </label>
            <input
              id="delegasi-penerima-nama"
              type="text"
              list="delegasi-staff-names"
              value={data.penerimaNama}
              onChange={(e) => onUpdateData({ penerimaNama: e.target.value })}
              placeholder="Nama lengkap penerima delegasi..."
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
            />
          </div>

          <div>
            <label
              htmlFor="delegasi-penerima-depo"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Depo / Unit
            </label>
            <input
              id="delegasi-penerima-depo"
              type="text"
              list="delegasi-depo-suggestions"
              value={data.penerimaDepoUnit}
              onChange={(e) =>
                onUpdateData({ penerimaDepoUnit: e.target.value })
              }
              placeholder="Contoh: Depo Farmasi Rawat Jalan"
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
            />
          </div>

          <div>
            <label
              htmlFor="delegasi-penerima-unit"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Unit Kerja
            </label>
            <input
              id="delegasi-penerima-unit"
              type="text"
              list="delegasi-unit-suggestions"
              value={data.penerimaUnitKerja}
              onChange={(e) =>
                onUpdateData({ penerimaUnitKerja: e.target.value })
              }
              placeholder="Contoh: Instalasi Farmasi"
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
            />
          </div>

          <div>
            <label
              htmlFor="delegasi-penerima-jabatan"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Jabatan
            </label>
            <input
              id="delegasi-penerima-jabatan"
              type="text"
              list="delegasi-jabatan-suggestions"
              value={data.penerimaJabatan}
              onChange={(e) => onUpdateData({ penerimaJabatan: e.target.value })}
              placeholder="Contoh: Apoteker / Asisten Apoteker"
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
            />
          </div>

          <div>
            <label
              htmlFor="delegasi-penerima-shift"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Shift Kerja
            </label>
            <input
              id="delegasi-penerima-shift"
              type="text"
              list="delegasi-shift-suggestions"
              value={data.penerimaShiftKerja}
              onChange={(e) =>
                onUpdateData({ penerimaShiftKerja: e.target.value })
              }
              placeholder="Contoh: Pagi / Siang / Malam"
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
            />
          </div>

          <div>
            <label
              htmlFor="delegasi-penerima-nip"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              NIP
            </label>
            <input
              id="delegasi-penerima-nip"
              type="text"
              value={data.penerimaNip}
              onChange={(e) => onUpdateData({ penerimaNip: e.target.value })}
              placeholder="Nomor Induk Pegawai..."
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
            />
          </div>
        </div>
      </section>

      {/* 3. Rentang Tanggal, Perhitungan Otomatis Jatah Cuti & Tanggal Surat */}
      <section className="space-y-3.5">
        <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
          <CalendarRange className="w-4 h-4 text-emerald-700 shrink-0" />
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Tanggal Cuti &amp; Pengurangan Jatah Otomatis
            </h2>
            <p className="text-xs text-slate-500">
              Isi tanggal cuti untuk menghitung hari &amp; mengurangi jatah cuti (12 hari) secara otomatis.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label
              htmlFor="delegasi-terhitung"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Terhitung tanggal
            </label>
            <input
              id="delegasi-terhitung"
              type="date"
              value={data.terhitungTanggal}
              onChange={(e) =>
                onUpdateData({ terhitungTanggal: e.target.value })
              }
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
            />
          </div>

          <div>
            <label
              htmlFor="delegasi-sampai"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Sampai tanggal
            </label>
            <input
              id="delegasi-sampai"
              type="date"
              value={data.sampaiTanggal}
              onChange={(e) => onUpdateData({ sampaiTanggal: e.target.value })}
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
            />
          </div>

          <div>
            <label
              htmlFor="delegasi-cuti-hari"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              {isCapMode ? 'CAP' : 'CUTI'} (Hari) — otomatis dari tanggal
            </label>
            <div className="flex items-center gap-2">
              <input
                id="delegasi-cuti-hari"
                type="text"
                inputMode="numeric"
                value={data.cutiHari}
                onChange={(e) => onUpdateData({ cutiHari: e.target.value })}
                placeholder="Contoh: 2"
                className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
              />
              <span className="text-xs font-semibold text-slate-600 shrink-0">
                HARI
              </span>
            </div>
          </div>

          <div>
            <label
              htmlFor="delegasi-sisa-cuti-hari"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              {isCapMode
                ? 'SISA CUTI TAHUNAN (Hari) — tetap (CAP tidak memotong)'
                : 'SISA CUTI (Hari) — berkurang otomatis'}
            </label>
            <div className="flex items-center gap-2">
              <input
                id="delegasi-sisa-cuti-hari"
                type="text"
                inputMode="numeric"
                value={data.sisaCutiHari}
                onChange={(e) => onUpdateData({ sisaCutiHari: e.target.value })}
                placeholder="Otomatis dari 12 hari"
                className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
              />
              <span className="text-xs font-semibold text-slate-600 shrink-0">
                HARI
              </span>
            </div>
          </div>

          <div>
            <label
              htmlFor="delegasi-lokasi"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Tempat Surat
            </label>
            <input
              id="delegasi-lokasi"
              type="text"
              value={data.lokasiSurat}
              onChange={(e) => onUpdateData({ lokasiSurat: e.target.value })}
              placeholder="Purwakarta"
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
            />
          </div>

          <div>
            <label
              htmlFor="delegasi-tanggal-surat"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Tanggal Surat
            </label>
            <input
              id="delegasi-tanggal-surat"
              type="date"
              value={data.tanggalSurat}
              onChange={(e) => onUpdateData({ tanggalSurat: e.target.value })}
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
            />
          </div>
        </div>

        {/* Ringkasan Saldo Jatah Cuti Pegawai & Tombol Catat Pengurangan */}
        <div
          className={`rounded-xl border p-3.5 space-y-2.5 ${
            isCapMode
              ? 'border-purple-200 bg-purple-50/50'
              : 'border-emerald-200/80 bg-emerald-50/50'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-slate-700 space-y-0.5">
              <p className="font-semibold text-slate-900">
                {data.pemberiNama.trim()
                  ? `Saldo Jatah Cuti: ${data.pemberiNama.trim()}`
                  : 'Default Jatah Cuti Semua Pegawai: 12 Hari'}
              </p>
              <p className="tabular-nums text-slate-600">
                Jatah Awal: <strong className="text-slate-900">{baseQuota} hari</strong>
                {' · '}Terpakai:{' '}
                <strong className="text-slate-900">{currentUsed} hari</strong>
                {' · '}Sisa di Master:{' '}
                <strong
                  className={isCapMode ? 'text-purple-800' : 'text-emerald-800'}
                >
                  {currentRemaining} hari
                </strong>
                {isCapMode ? (
                  <>
                    {' · '}
                    <strong className="text-purple-800">
                      Mode CAP (tidak memotong jatah cuti tahunan)
                    </strong>
                  </>
                ) : (
                  parsedCutiDays > 0 &&
                  !isAlreadyRecorded && (
                    <>
                      {' → '}Setelah cuti {parsedCutiDays} hr:{' '}
                      <strong className="text-emerald-900">
                        {projectedRemaining} hari
                      </strong>
                    </>
                  )
                )}
              </p>
            </div>

            <button
              type="button"
              onClick={handleManualDeductClick}
              disabled={isCapMode || !data.pemberiNama.trim() || parsedCutiDays <= 0}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                isCapMode
                  ? 'bg-purple-200 text-purple-900 cursor-not-allowed'
                  : 'text-white bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 disabled:text-slate-500 cursor-pointer'
              }`}
            >
              {isCapMode ? (
                <span>CAP · Jatah Tetap</span>
              ) : isAlreadyRecorded ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Sudah Tercatat (-{parsedCutiDays} hr)</span>
                </>
              ) : (
                <>
                  <MinusCircle className="w-3.5 h-3.5" />
                  <span>
                    Kurangi Jatah
                    {parsedCutiDays > 0 ? ` (-${parsedCutiDays} Hari)` : ''}
                  </span>
                </>
              )}
            </button>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={autoDeductOnExport}
              onChange={(e) => onToggleAutoDeduct(e.target.checked)}
              className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
            />
            <span>
              Otomatis kurangi jatah cuti di Master Data saat Unduh PDF, Unduh Word, atau Cetak (khusus pengajuan CUTI)
            </span>
          </label>

          {deductFeedback && (
            <p className="text-xs font-medium text-emerald-800">
              {deductFeedback}
            </p>
          )}
        </div>
      </section>

      {/* 4. Mengetahui (Kepala Instalasi Farmasi) */}
      <section className="space-y-3.5">
        <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
          <FileSignature className="w-4 h-4 text-emerald-700 shrink-0" />
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Mengetahui — Kepala Instalasi Farmasi
            </h2>
            <p className="text-xs text-slate-500">
              Kepala Instalasi Farmasi RSUD Bayu Asih Kabupaten Purwakarta.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label
              htmlFor="delegasi-mengetahui-nama"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Nama Kepala Instalasi Farmasi
            </label>
            <input
              id="delegasi-mengetahui-nama"
              type="text"
              list="delegasi-staff-names"
              value={data.mengetahuiNama}
              onChange={(e) => onUpdateData({ mengetahuiNama: e.target.value })}
              placeholder="Nama lengkap Kepala Instalasi..."
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
            />
          </div>

          <div>
            <label
              htmlFor="delegasi-mengetahui-nip"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              NIP Kepala Instalasi Farmasi
            </label>
            <input
              id="delegasi-mengetahui-nip"
              type="text"
              value={data.mengetahuiNip}
              onChange={(e) => onUpdateData({ mengetahuiNip: e.target.value })}
              placeholder="Nomor Induk Pegawai..."
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
            />
          </div>
        </div>
      </section>

      {/* 5. Isian Bawah: Apoteker Penanggung Jawab & Koordinator (Tabel Paraf Hirarki) */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
          <Users className="w-4 h-4 text-emerald-700 shrink-0" />
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Paraf Hirarki — Apoteker Penanggung Jawab &amp; Koordinator
            </h2>
            <p className="text-xs text-slate-500">
              Isi nama (opsional) dan bubuhkan paraf agar tampil pas di dalam tabel Paraf Hirarki.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label
              htmlFor="delegasi-apj-nama"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Apoteker Penanggung Jawab
            </label>
            <input
              id="delegasi-apj-nama"
              type="text"
              list="delegasi-staff-names"
              value={data.apjNama}
              onChange={(e) => onUpdateData({ apjNama: e.target.value })}
              placeholder="Nama Apoteker Penanggung Jawab (opsional)..."
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
            />
          </div>

          <div>
            <label
              htmlFor="delegasi-koordinator-nama"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Koordinator
            </label>
            <input
              id="delegasi-koordinator-nama"
              type="text"
              list="delegasi-staff-names"
              value={data.koordinatorNama}
              onChange={(e) => onUpdateData({ koordinatorNama: e.target.value })}
              placeholder="Nama Koordinator (opsional)..."
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
            />
          </div>
        </div>

        <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/40 p-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Paraf Apoteker Penanggung Jawab (Isian Tabel)
            </label>
            <SignaturePad
              strokes={data.parafApjStrokes}
              rowIndex={2}
              onChange={(strokes, signatureDataUrl) =>
                onUpdateData({
                  parafApjStrokes: strokes,
                  parafApjDataUrl: signatureDataUrl,
                })
              }
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Paraf Koordinator (Isian Tabel)
            </label>
            <SignaturePad
              strokes={data.parafKoordinatorStrokes}
              rowIndex={3}
              onChange={(strokes, signatureDataUrl) =>
                onUpdateData({
                  parafKoordinatorStrokes: strokes,
                  parafKoordinatorDataUrl: signatureDataUrl,
                })
              }
            />
          </div>
        </div>
      </section>

      {/* 6. Tanda Tangan Digital Opsional (Penerima & Pemberi Delegasi) */}
      <section className="rounded-xl border border-slate-200 overflow-hidden bg-slate-50/50">
        <button
          type="button"
          onClick={() => setShowSignaturePads((prev) => !prev)}
          className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-100/70 transition-colors cursor-pointer"
          aria-expanded={showSignaturePads}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <FileSignature className="w-4 h-4 text-emerald-700 shrink-0" />
            <div className="min-w-0">
              <h3 className="text-xs sm:text-sm font-semibold text-slate-900 truncate">
                Tanda Tangan Digital Penerima &amp; Pemberi (Opsional)
              </h3>
              <p className="text-xs text-slate-500 truncate">
                Kosongkan untuk tanda tangan basah setelah dicetak, atau bubuhkan tanda tangan digital.
              </p>
            </div>
          </div>
          {showSignaturePads ? (
            <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
          )}
        </button>

        {showSignaturePads && (
          <div className="px-4 pb-4 pt-3 border-t border-slate-200/80 bg-white space-y-5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Tanda Tangan Penerima Delegasi
              </label>
              <SignaturePad
                strokes={data.penerimaStrokes}
                rowIndex={0}
                onChange={(strokes, signatureDataUrl) =>
                  onUpdateData({
                    penerimaStrokes: strokes,
                    penerimaSignatureDataUrl: signatureDataUrl,
                  })
                }
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Tanda Tangan Yang Mendelegasikan Tugas
              </label>
              <SignaturePad
                strokes={data.pemberiStrokes}
                rowIndex={1}
                onChange={(strokes, signatureDataUrl) =>
                  onUpdateData({
                    pemberiStrokes: strokes,
                    pemberiSignatureDataUrl: signatureDataUrl,
                  })
                }
              />
            </div>
          </div>
        )}
      </section>

      {/* Tombol Simpan Bawah Formulir */}
      <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200">
        <button
          type="button"
          onClick={() => setShowRekapModal(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ClipboardList className="w-4 h-4 text-emerald-700" />
          <span>Lihat Rekap ({rekapRecords.length})</span>
        </button>

        <button
          type="button"
          onClick={onSaveRekap}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>Simpan &amp; Rekap Data</span>
        </button>
      </div>

      {/* Modal Master Data Jatah Cuti Pegawai */}
      {showLeaveModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[1px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="leave-master-modal-title"
        >
          <div className="w-full max-w-3xl max-h-[88vh] bg-white rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4 bg-slate-50/70">
              <div className="min-w-0">
                <h3
                  id="leave-master-modal-title"
                  className="text-base font-bold text-slate-950"
                >
                  Master Data Jatah Cuti Pegawai
                </h3>
                <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
                  Semua pegawai memiliki jatah awal 12 hari · {leaveMaster.length}{' '}
                  pegawai · Total terpakai {masterStats.totalUsed} hari · Total sisa{' '}
                  {masterStats.totalRemaining} hari
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowLeaveModal(false);
                  setConfirmResetAll(false);
                }}
                aria-label="Tutup Master Data Jatah Cuti"
                className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Tambah Pegawai Baru */}
            <form
              onSubmit={handleAddMasterStaff}
              className="px-5 py-3.5 border-b border-slate-200 bg-emerald-50/35 grid grid-cols-1 sm:grid-cols-[1fr_150px_90px_auto] gap-2 items-end"
            >
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Tambah Pegawai Baru
                </label>
                <input
                  type="text"
                  value={newStaffNama}
                  onChange={(e) => setNewStaffNama(e.target.value)}
                  placeholder="Nama lengkap & gelar..."
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Profesi
                </label>
                <select
                  value={newStaffRole}
                  onChange={(e) => setNewStaffRole(e.target.value as RkkRole)}
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
                >
                  <option value="APOTEKER">APOTEKER</option>
                  <option value="ASISTEN APOTEKER">ASISTEN APOTEKER</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Jatah (Hari)
                </label>
                <input
                  type="number"
                  min={0}
                  value={newStaffQuota}
                  onChange={(e) => setNewStaffQuota(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah</span>
              </button>
            </form>

            {/* Filter & Search Bar */}
            <div className="px-5 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2.5">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={modalSearch}
                  onChange={(e) => setModalSearch(e.target.value)}
                  placeholder="Cari nama pegawai..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
                />
              </div>

              <div className="flex items-center gap-1">
                {(['ALL', 'APOTEKER', 'ASISTEN APOTEKER'] as const).map(
                  (filter) => (
                    <button
                      key={filter}
                      type="button"
                      onClick={() => setModalRoleFilter(filter)}
                      className={`px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        modalRoleFilter === filter
                          ? 'bg-emerald-700 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {filter === 'ALL'
                        ? 'Semua'
                        : filter === 'APOTEKER'
                          ? 'Apoteker'
                          : 'Asisten Apt'}
                    </button>
                  )
                )}
              </div>

              {!confirmResetAll ? (
                <button
                  type="button"
                  onClick={() => setConfirmResetAll(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset ke 12 Hari</span>
                </button>
              ) : (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onResetLeaveMaster();
                      setConfirmResetAll(false);
                    }}
                    className="px-2.5 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Ya, Reset 12 Hari
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmResetAll(false)}
                    className="px-2.5 py-1.5 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Batal
                  </button>
                </div>
              )}
            </div>

            {/* Tabel Daftar Pegawai & Jatah Cuti */}
            <div className="flex-1 overflow-y-auto">
              {filteredModalEntries.length === 0 ? (
                <p className="p-8 text-xs text-slate-500 text-center">
                  Tidak ada pegawai yang sesuai pencarian.
                </p>
              ) : (
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="sticky top-0 z-10 bg-slate-50 border-b border-slate-200 text-slate-700">
                    <tr>
                      <th className="px-4 py-2.5 font-semibold">Pegawai</th>
                      <th className="px-3 py-2.5 font-semibold text-center w-24">
                        Jatah Awal
                      </th>
                      <th className="px-3 py-2.5 font-semibold text-center w-24">
                        Terpakai
                      </th>
                      <th className="px-3 py-2.5 font-semibold text-center w-24">
                        Sisa Cuti
                      </th>
                      <th className="px-4 py-2.5 font-semibold text-right w-40">
                        Aksi
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredModalEntries.map((entry) => {
                      const rem = getRemainingLeaveDays(entry);
                      const isExpanded = expandedHistoryId === entry.id;
                      return (
                        <React.Fragment key={entry.id}>
                          <tr className="hover:bg-slate-50/80">
                            <td className="px-4 py-2.5">
                              <p className="font-semibold text-slate-900">
                                {entry.nama}
                              </p>
                              <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-500">
                                <span>{entry.role}</span>
                                {entry.riwayat.length > 0 && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedHistoryId(
                                        isExpanded ? null : entry.id
                                      )
                                    }
                                    className="inline-flex items-center gap-1 text-emerald-700 hover:text-emerald-900 font-medium cursor-pointer"
                                  >
                                    <History className="w-3 h-3" />
                                    <span>
                                      {entry.riwayat.length} riwayat
                                    </span>
                                  </button>
                                )}
                              </div>
                            </td>
                            <td className="px-3 py-2.5 text-center">
                              <input
                                type="number"
                                min={0}
                                value={entry.jatahAwal}
                                onChange={(e) =>
                                  handleUpdateEntryQuota(
                                    entry.id,
                                    e.target.value
                                  )
                                }
                                aria-label={`Jatah cuti awal ${entry.nama}`}
                                className="w-16 px-2 py-1 text-center text-xs bg-white border border-slate-300 rounded-md tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
                              />
                            </td>
                            <td className="px-3 py-2.5 text-center">
                              <input
                                type="number"
                                min={0}
                                value={entry.cutiTerpakai}
                                onChange={(e) =>
                                  handleUpdateEntryUsed(
                                    entry.id,
                                    e.target.value
                                  )
                                }
                                aria-label={`Cuti terpakai ${entry.nama}`}
                                className="w-16 px-2 py-1 text-center text-xs bg-white border border-slate-300 rounded-md tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
                              />
                            </td>
                            <td className="px-3 py-2.5 text-center">
                              <span
                                className={`font-bold tabular-nums ${
                                  rem <= 2
                                    ? 'text-rose-700'
                                    : rem <= 5
                                      ? 'text-amber-700'
                                      : 'text-emerald-700'
                                }`}
                              >
                                {rem} hari
                              </span>
                            </td>
                            <td className="px-4 py-2.5 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    handleSelectLeaveMasterStaff(entry);
                                    setShowLeaveModal(false);
                                  }}
                                  className="px-2.5 py-1 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-md whitespace-nowrap cursor-pointer"
                                >
                                  Pilih
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteEntry(entry.id)}
                                  title="Hapus dari daftar"
                                  aria-label={`Hapus ${entry.nama}`}
                                  className="p-1.5 text-slate-400 hover:text-rose-700 hover:bg-rose-50 rounded-md cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                          {isExpanded && entry.riwayat.length > 0 && (
                            <tr className="bg-slate-50/70">
                              <td colSpan={5} className="px-4 py-2.5">
                                <p className="text-[11px] font-semibold text-slate-700 mb-1.5">
                                  Riwayat Pemotongan Cuti ({entry.nama})
                                </p>
                                <div className="space-y-1">
                                  {entry.riwayat.map((log) => (
                                    <div
                                      key={log.id}
                                      className="flex items-center justify-between gap-2 text-[11px] bg-white border border-slate-200 rounded-lg px-2.5 py-1.5"
                                    >
                                      <span className="text-slate-700 tabular-nums">
                                        {log.terhitungTanggal
                                          ? `${formatIndonesianDate(
                                              log.terhitungTanggal,
                                              'dd MMM yyyy'
                                            )} s.d. ${formatIndonesianDate(
                                              log.sampaiTanggal ||
                                                log.terhitungTanggal,
                                              'dd MMM yyyy'
                                            )}`
                                          : 'Input manual'}{' '}
                                        ·{' '}
                                        <strong className="text-slate-900">
                                          -{log.days} hari
                                        </strong>
                                        {log.penerimaNama
                                          ? ` (Delegasi ke: ${log.penerimaNama})`
                                          : ''}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleUndoLogEntry(entry.id, log.id)
                                        }
                                        className="text-rose-700 hover:text-rose-900 font-semibold whitespace-nowrap cursor-pointer"
                                      >
                                        Batalkan
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal Rekap Data Delegasi Cuti */}
      {showRekapModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[1px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="rekap-delegasi-modal-title"
        >
          <div className="w-full max-w-4xl max-h-[88vh] bg-white rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
            {/* Header */}
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4 bg-slate-50/70">
              <div className="min-w-0">
                <h3
                  id="rekap-delegasi-modal-title"
                  className="text-base font-bold text-slate-950"
                >
                  Rekapitulasi Data Delegasi Cuti &amp; CAP
                </h3>
                <p className="text-xs text-slate-600 mt-0.5 tabular-nums flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span>
                    {rekapRecords.length} pengajuan tersimpan · Total{' '}
                    {rekapStats.totalDays} hari
                  </span>
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800 border border-emerald-300 font-semibold">
                    CUTI: {rekapStats.cutiCount}
                  </span>
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-purple-100 text-purple-800 border border-purple-300 font-semibold">
                    CAP: {rekapStats.capCount}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowRekapModal(false);
                  setConfirmClearRekap(false);
                }}
                aria-label="Tutup Rekap Data"
                className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Toolbar Pencarian, Filter Jenis & Ekspor Rekap */}
            <div className="px-5 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2.5 bg-white">
              <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
                <div className="relative flex-1 min-w-[180px]">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={rekapSearch}
                    onChange={(e) => setRekapSearch(e.target.value)}
                    placeholder="Cari nama pemberi, penerima, depo, atau tanggal..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
                  />
                </div>

                <div
                  role="group"
                  aria-label="Filter jenis pengajuan"
                  className="inline-flex rounded-lg border border-slate-300 bg-slate-50 p-0.5 shrink-0"
                >
                  <button
                    type="button"
                    onClick={() => setRekapTypeFilter('ALL')}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-md whitespace-nowrap cursor-pointer ${
                      rekapTypeFilter === 'ALL'
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Semua
                  </button>
                  <button
                    type="button"
                    onClick={() => setRekapTypeFilter('CUTI')}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-md whitespace-nowrap cursor-pointer ${
                      rekapTypeFilter === 'CUTI'
                        ? 'bg-emerald-700 text-white'
                        : 'text-emerald-800 hover:bg-emerald-50'
                    }`}
                  >
                    CUTI
                  </button>
                  <button
                    type="button"
                    onClick={() => setRekapTypeFilter('CAP')}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-md whitespace-nowrap cursor-pointer ${
                      rekapTypeFilter === 'CAP'
                        ? 'bg-purple-700 text-white'
                        : 'text-purple-800 hover:bg-purple-50'
                    }`}
                  >
                    CAP
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={rekapRecords.length === 0}
                  onClick={() => exportDelegasiRekapToCsv(rekapRecords)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 disabled:opacity-50 border border-emerald-200 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Ekspor Excel (.csv)</span>
                </button>
                <button
                  type="button"
                  disabled={rekapRecords.length === 0}
                  onClick={() => exportDelegasiRekapToPdf(rekapRecords)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Ekspor Rekap PDF</span>
                </button>

                {rekapRecords.length > 0 &&
                  (!confirmClearRekap ? (
                    <button
                      type="button"
                      onClick={() => setConfirmClearRekap(true)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-rose-700 bg-white border border-rose-200 hover:bg-rose-50 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Hapus Semua</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          onClearAllRekap();
                          setConfirmClearRekap(false);
                        }}
                        className="px-2.5 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Ya, Hapus Semua
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmClearRekap(false)}
                        className="px-2.5 py-1.5 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Batal
                      </button>
                    </div>
                  ))}
              </div>
            </div>

            {/* Tabel Rekap Data */}
            <div className="flex-1 overflow-y-auto">
              {filteredRekapRecords.length === 0 ? (
                <div className="p-10 text-center space-y-2">
                  <p className="text-sm font-semibold text-slate-800">
                    {rekapRecords.length === 0
                      ? 'Belum ada data delegasi cuti yang disimpan'
                      : 'Tidak ada data yang cocok dengan filter atau pencarian'}
                  </p>
                  <p className="text-xs text-slate-500">
                    {rekapRecords.length === 0
                      ? 'Isi formulir delegasi cuti atau CAP lalu klik tombol "Simpan ke Rekap" agar data terekap di sini.'
                      : 'Coba kata kunci atau pilih filter Semua.'}
                  </p>
                </div>
              ) : (
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="sticky top-0 z-10 bg-slate-50 border-b border-slate-200 text-slate-700">
                    <tr>
                      <th className="px-3 py-2.5 font-semibold text-center w-10">
                        No
                      </th>
                      <th className="px-3 py-2.5 font-semibold text-center w-20">
                        Jenis
                      </th>
                      <th className="px-3 py-2.5 font-semibold">
                        Yang Mendelegasikan
                      </th>
                      <th className="px-3 py-2.5 font-semibold">
                        Penerima Delegasi
                      </th>
                      <th className="px-3 py-2.5 font-semibold">
                        Tanggal
                      </th>
                      <th className="px-3 py-2.5 font-semibold text-center w-20">
                        Hari
                      </th>
                      <th className="px-3 py-2.5 font-semibold text-center w-24">
                        Sisa Cuti
                      </th>
                      <th className="px-3 py-2.5 font-semibold text-right w-32">
                        Aksi
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/70">
                    {filteredRekapRecords.map((rec, idx) => {
                      const isCap = rec.leaveType === 'CAP';
                      return (
                        <tr
                          key={rec.id}
                          className={
                            isCap
                              ? 'border-l-4 border-l-purple-600 bg-purple-50/75 hover:bg-purple-100/70 transition-colors'
                              : 'border-l-4 border-l-emerald-600 bg-emerald-50/60 hover:bg-emerald-100/60 transition-colors'
                          }
                        >
                          <td className="px-3 py-2.5 text-center tabular-nums text-slate-600">
                            {idx + 1}
                          </td>
                          <td className="px-3 py-2.5 text-center">
                            <span
                              className={`inline-block px-2 py-0.5 text-[11px] font-bold rounded-md border ${
                                isCap
                                  ? 'bg-purple-100 text-purple-800 border-purple-300'
                                  : 'bg-emerald-100 text-emerald-800 border-emerald-300'
                              }`}
                            >
                              {isCap ? 'CAP' : 'CUTI'}
                            </span>
                          </td>
                          <td className="px-3 py-2.5">
                            <p className="font-semibold text-slate-900">
                              {rec.pemberiNama || '-'}
                            </p>
                            <p className="text-[11px] text-slate-600">
                              {[rec.pemberiDepoUnit, rec.pemberiShiftKerja]
                                .filter(Boolean)
                                .join(' · ') || '-'}
                            </p>
                          </td>
                          <td className="px-3 py-2.5">
                            <p className="font-medium text-slate-900">
                              {rec.penerimaNama || '-'}
                            </p>
                            <p className="text-[11px] text-slate-600">
                              {rec.penerimaJabatan || '-'}
                            </p>
                          </td>
                          <td className="px-3 py-2.5 tabular-nums text-slate-700">
                            {rec.terhitungTanggal
                              ? `${formatIndonesianDate(
                                  rec.terhitungTanggal,
                                  'dd MMM yyyy'
                                )} s.d. ${formatIndonesianDate(
                                  rec.sampaiTanggal || rec.terhitungTanggal,
                                  'dd MMM yyyy'
                                )}`
                              : '-'}
                          </td>
                          <td
                            className={`px-3 py-2.5 text-center font-semibold tabular-nums ${
                              isCap ? 'text-purple-900' : 'text-emerald-900'
                            }`}
                          >
                            {rec.cutiHari ? `${rec.cutiHari} hr` : '-'}
                          </td>
                          <td className="px-3 py-2.5 text-center font-semibold tabular-nums text-slate-800">
                            {rec.sisaCutiHari ? `${rec.sisaCutiHari} hr` : '-'}
                          </td>
                          <td className="px-3 py-2.5 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  onLoadRekapRecord(rec);
                                  setShowRekapModal(false);
                                }}
                                className={`px-2.5 py-1 text-xs font-semibold border rounded-md whitespace-nowrap cursor-pointer ${
                                  isCap
                                    ? 'text-purple-800 bg-white hover:bg-purple-100 border-purple-300'
                                    : 'text-emerald-800 bg-white hover:bg-emerald-100 border-emerald-300'
                                }`}
                              >
                                Muat
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteRekapRecord(rec.id)}
                                title="Hapus baris rekap"
                                aria-label={`Hapus rekap ${rec.pemberiNama}`}
                                className="p-1.5 text-slate-500 hover:text-rose-700 hover:bg-rose-50 rounded-md cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


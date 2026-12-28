import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Database,
  Plus,
  RotateCcw,
  Search,
  Settings2,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import {
  DEFAULT_RKK_MASTER_STAFF,
  getDefaultEducationForRole,
  RkkStaffMasterEntry,
} from '../data/rkkMasterData';
import {
  RKK_OPTION_DEFINITIONS,
  RKK_SECTIONS,
  RKK_TOTAL_QUESTIONS,
} from '../data/rkkQuestions';
import { RkkFormData, RkkOption, RkkRole } from '../types/form';

interface RkkFormEditorProps {
  data: RkkFormData;
  onUpdateData: (partial: Partial<RkkFormData>) => void;
  onToggleAnswer: (questionId: string, option: RkkOption) => void;
  onClearAnswers: () => void;
}

const MASTER_STORAGE_KEY = 'rsba_rkk_master_staff_v1';
const ROLE_OPTIONS: RkkRole[] = ['ASISTEN APOTEKER', 'APOTEKER'];
const OPTION_COLUMNS: RkkOption[] = ['M', 'DS', 'TA', 'TK'];

function loadMasterStaff(): RkkStaffMasterEntry[] {
  try {
    const raw = localStorage.getItem(MASTER_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.filter(
          (item): item is RkkStaffMasterEntry =>
            Boolean(item) &&
            typeof item.id === 'string' &&
            typeof item.nama === 'string' &&
            typeof item.noStr === 'string' &&
            (item.role === 'APOTEKER' || item.role === 'ASISTEN APOTEKER')
        );
      }
    }
  } catch {
    // Ignore corrupted storage
  }
  return DEFAULT_RKK_MASTER_STAFF;
}

export function RkkFormEditor({
  data,
  onUpdateData,
  onToggleAnswer,
  onClearAnswers,
}: RkkFormEditorProps) {
  const [showDocSettings, setShowDocSettings] = useState(false);
  const [masterStaff, setMasterStaff] =
    useState<RkkStaffMasterEntry[]>(loadMasterStaff);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerSearch, setPickerSearch] = useState('');
  const [pickerFilterMode, setPickerFilterMode] = useState<'role' | 'all'>(
    'role'
  );
  const [showMasterModal, setShowMasterModal] = useState(false);
  const [masterModalSearch, setMasterModalSearch] = useState('');
  const [masterModalRole, setMasterModalRole] = useState<'ALL' | RkkRole>(
    'ALL'
  );
  const [newMasterNama, setNewMasterNama] = useState('');
  const [newMasterStr, setNewMasterStr] = useState('');
  const [newMasterRole, setNewMasterRole] = useState<RkkRole>('APOTEKER');

  const pickerContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem(MASTER_STORAGE_KEY, JSON.stringify(masterStaff));
    } catch {
      // Ignore storage quota errors
    }
  }, [masterStaff]);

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

  const roleCount = useMemo(
    () => masterStaff.filter((s) => s.role === data.role).length,
    [masterStaff, data.role]
  );

  const filteredPickerStaff = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    return masterStaff.filter((entry) => {
      if (pickerFilterMode === 'role' && entry.role !== data.role) {
        return false;
      }
      if (!q) return true;
      return (
        entry.nama.toLowerCase().includes(q) ||
        entry.noStr.toLowerCase().includes(q)
      );
    });
  }, [masterStaff, pickerFilterMode, data.role, pickerSearch]);

  const filteredModalStaff = useMemo(() => {
    const q = masterModalSearch.trim().toLowerCase();
    return masterStaff.filter((entry) => {
      if (masterModalRole !== 'ALL' && entry.role !== masterModalRole) {
        return false;
      }
      if (!q) return true;
      return (
        entry.nama.toLowerCase().includes(q) ||
        entry.noStr.toLowerCase().includes(q)
      );
    });
  }, [masterStaff, masterModalRole, masterModalSearch]);

  const handleSelectMasterEntry = (entry: RkkStaffMasterEntry) => {
    onUpdateData({
      role: entry.role,
      nama: entry.nama,
      noStr: entry.noStr,
      pendidikan: getDefaultEducationForRole(entry.role),
    });
    setPickerOpen(false);
    setPickerSearch('');
  };

  const handleNamaInputChange = (value: string) => {
    const exactMatch = masterStaff.find(
      (entry) => entry.nama.trim().toLowerCase() === value.trim().toLowerCase()
    );
    if (exactMatch) {
      onUpdateData({
        role: exactMatch.role,
        nama: exactMatch.nama,
        noStr: exactMatch.noStr,
        pendidikan: getDefaultEducationForRole(exactMatch.role),
      });
    } else {
      onUpdateData({ nama: value });
    }
  };

  const handleAddMasterEntry = (e: React.FormEvent) => {
    e.preventDefault();
    const namaTrim = newMasterNama.trim();
    const strTrim = newMasterStr.trim();
    if (!namaTrim || !strTrim) return;

    const entry: RkkStaffMasterEntry = {
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      nama: namaTrim,
      noStr: strTrim,
      role: newMasterRole,
    };
    setMasterStaff((prev) => [entry, ...prev]);
    setNewMasterNama('');
    setNewMasterStr('');
  };

  const handleDeleteMasterEntry = (id: string) => {
    setMasterStaff((prev) => prev.filter((item) => item.id !== id));
  };

  const handleResetMasterDefault = () => {
    setMasterStaff(DEFAULT_RKK_MASTER_STAFF);
  };

  const answeredCount = Object.keys(data.answers).length;

  return (
    <div className="space-y-6 pb-10">
      {/* 1. Pilihan Profesi (Sebelum Nama) & Identitas */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
          <div className="flex items-center gap-2 min-w-0">
            <UserCheck className="w-4 h-4 text-emerald-700 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-slate-900">
                Identitas &amp; Pilihan Profesi
              </h2>
              <p className="text-xs text-slate-500">
                Pilih profesi sebelum nama, lalu pilih dari Master Data atau isi manual.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setNewMasterRole(data.role);
              setShowMasterModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50/70 hover:bg-emerald-100/80 border border-emerald-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Database className="w-3.5 h-3.5" />
            <span>Master Data ({masterStaff.length})</span>
          </button>
        </div>

        {/* Pilihan Profesi Sebelum Nama: ASISTEN APOTEKER / APOTEKER */}
        <div>
          <span className="block text-xs font-semibold text-slate-700 mb-1.5">
            Pilihan Profesi (Sebelum Nama)
          </span>
          <div
            role="radiogroup"
            aria-label="Pilihan Profesi"
            className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-lg"
          >
            {ROLE_OPTIONS.map((roleOption) => {
              const isSelected = data.role === roleOption;
              return (
                <button
                  key={roleOption}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() =>
                    onUpdateData({
                      role: roleOption,
                      pendidikan: getDefaultEducationForRole(roleOption),
                    })
                  }
                  className={`px-3 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    isSelected
                      ? 'bg-white text-emerald-800 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {roleOption}
                </button>
              );
            })}
          </div>
        </div>

        {/* Pemilih Master Data Pegawai (Nama & No. STR) */}
        <div ref={pickerContainerRef} className="relative">
          <div className="flex items-center justify-between gap-2 mb-1">
            <label className="block text-xs font-semibold text-slate-700">
              Pilih dari Master Data (Isi Otomatis Nama &amp; No. STR)
            </label>
            {(data.nama.trim() || data.noStr.trim()) && (
              <button
                type="button"
                onClick={() => onUpdateData({ nama: '', noStr: '' })}
                className="text-[11px] font-medium text-slate-500 hover:text-rose-700 transition-colors cursor-pointer"
              >
                Kosongkan Nama &amp; STR
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setPickerOpen((prev) => !prev)}
            aria-expanded={pickerOpen}
            className="w-full px-3 py-2 text-left text-sm bg-slate-50 hover:bg-white border border-slate-300 rounded-lg flex items-center justify-between gap-2 transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700 cursor-pointer"
          >
            <span className="truncate text-slate-700">
              {data.nama.trim()
                ? `${data.nama} (${data.noStr || 'Tanpa No. STR'})`
                : `Cari & pilih ${data.role} (${roleCount} data tersedia)...`}
            </span>
            <ChevronDown
              className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${
                pickerOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {pickerOpen && (
            <div className="absolute left-0 right-0 z-30 mt-1.5 bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden">
              <div className="p-2.5 border-b border-slate-100 space-y-2 bg-slate-50/70">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={pickerSearch}
                    onChange={(e) => setPickerSearch(e.target.value)}
                    placeholder="Ketik nama atau nomor STR..."
                    autoFocus
                    className="w-full pl-8 pr-3 py-1.5 text-xs text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
                  />
                </div>
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <div className="flex items-center gap-1 p-0.5 bg-slate-200/70 rounded-md">
                    <button
                      type="button"
                      onClick={() => setPickerFilterMode('role')}
                      className={`px-2 py-1 rounded-xs font-medium transition-colors cursor-pointer ${
                        pickerFilterMode === 'role'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {data.role} ({roleCount})
                    </button>
                    <button
                      type="button"
                      onClick={() => setPickerFilterMode('all')}
                      className={`px-2 py-1 rounded-xs font-medium transition-colors cursor-pointer ${
                        pickerFilterMode === 'all'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Semua ({masterStaff.length})
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setPickerOpen(false);
                      setShowMasterModal(true);
                    }}
                    className="font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
                  >
                    Kelola Data
                  </button>
                </div>
              </div>

              <div className="max-h-60 overflow-y-auto divide-y divide-slate-100">
                {filteredPickerStaff.length === 0 ? (
                  <div className="px-3 py-6 text-center text-xs text-slate-500">
                    Tidak ada data pegawai yang cocok.
                  </div>
                ) : (
                  filteredPickerStaff.map((entry) => {
                    const isCurrent =
                      entry.nama === data.nama && entry.noStr === data.noStr;
                    return (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => handleSelectMasterEntry(entry)}
                        className={`w-full px-3 py-2 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                          isCurrent
                            ? 'bg-emerald-50/80 text-emerald-900'
                            : 'hover:bg-slate-50 text-slate-900'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold truncate">
                            {entry.nama}
                          </p>
                          <p className="text-[11px] text-slate-500 font-mono tabular-nums truncate">
                            {entry.noStr} · {entry.role}
                          </p>
                        </div>
                        {isCurrent && (
                          <Check className="w-4 h-4 text-emerald-700 shrink-0" />
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        <datalist id="rkk-master-nama-list">
          {masterStaff.map((entry) => (
            <option key={entry.id} value={entry.nama}>
              {entry.noStr} ({entry.role})
            </option>
          ))}
        </datalist>

        {/* Identitas: Nama, No. STR, Tempat/Tanggal Lahir, Pendidikan, Unit Kerja */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="sm:col-span-2">
            <label
              htmlFor="rkk-nama"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Nama
            </label>
            <input
              id="rkk-nama"
              type="text"
              list="rkk-master-nama-list"
              value={data.nama}
              onChange={(e) => handleNamaInputChange(e.target.value)}
              placeholder="Kosongkan, pilih dari Master Data, atau ketik nama..."
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
            />
          </div>

          <div>
            <label
              htmlFor="rkk-no-str"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              No. STR
            </label>
            <input
              id="rkk-no-str"
              type="text"
              value={data.noStr}
              onChange={(e) => onUpdateData({ noStr: e.target.value })}
              placeholder="Otomatis dari Master Data atau isi manual..."
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
            />
          </div>

          <div>
            <label
              htmlFor="rkk-ttl"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Tempat/Tanggal Lahir
            </label>
            <input
              id="rkk-ttl"
              type="text"
              value={data.tempatTanggalLahir}
              onChange={(e) =>
                onUpdateData({ tempatTanggalLahir: e.target.value })
              }
              placeholder="Kosongkan atau isi tempat, tanggal lahir..."
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
            />
          </div>

          <div>
            <label
              htmlFor="rkk-pendidikan"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Pendidikan
            </label>
            <input
              id="rkk-pendidikan"
              type="text"
              value={data.pendidikan}
              onChange={(e) => onUpdateData({ pendidikan: e.target.value })}
              placeholder="Kosongkan atau isi pendidikan..."
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
            />
          </div>

          <div>
            <label
              htmlFor="rkk-unit-kerja"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Unit Kerja
            </label>
            <input
              id="rkk-unit-kerja"
              type="text"
              value={data.unitKerja}
              onChange={(e) => onUpdateData({ unitKerja: e.target.value })}
              placeholder="Kosongkan atau isi unit kerja..."
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
            />
          </div>
        </div>
      </section>

      {/* Pengaturan Tambahan Lampiran SK & Direktur */}
      <section className="rounded-xl border border-slate-200 overflow-hidden bg-slate-50/50">
        <button
          type="button"
          onClick={() => setShowDocSettings((prev) => !prev)}
          className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-100/70 transition-colors cursor-pointer"
          aria-expanded={showDocSettings}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Settings2 className="w-4 h-4 text-emerald-700 shrink-0" />
            <div className="min-w-0">
              <h3 className="text-xs sm:text-sm font-semibold text-slate-900 truncate">
                Lampiran Keputusan &amp; Pengesahan
              </h3>
              <p className="text-xs text-slate-500 truncate">
                Nomor SK: {data.skNumber.trim() || '……………'} · Direktur:{' '}
                {data.directorName.trim() || 'TRI MUHAMMAD'}
              </p>
            </div>
          </div>
          {showDocSettings ? (
            <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
          )}
        </button>

        {showDocSettings && (
          <div className="px-4 pb-4 pt-3 border-t border-slate-200/80 bg-white grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="rkk-sk-number"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Nomor Keputusan Direktur (Opsional)
              </label>
              <input
                id="rkk-sk-number"
                type="text"
                value={data.skNumber}
                onChange={(e) => onUpdateData({ skNumber: e.target.value })}
                placeholder="Biarkan kosong untuk titik-titik..."
                className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
              />
            </div>

            <div>
              <label
                htmlFor="rkk-director-name"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Nama Direktur RSUD Bayu Asih
              </label>
              <input
                id="rkk-director-name"
                type="text"
                value={data.directorName}
                onChange={(e) => onUpdateData({ directorName: e.target.value })}
                placeholder="TRI MUHAMMAD"
                className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
              />
            </div>
          </div>
        )}
      </section>

      {/* 2. Tabel Pertanyaan Rincian Kewenangan Klinis */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Tabel Rincian Kewenangan Klinis
            </h2>
            <p className="text-xs text-slate-500 tabular-nums">
              {answeredCount} / {RKK_TOTAL_QUESTIONS} poin terceklis · Klik kolom M, DS, TA, atau TK
            </p>
          </div>

          {answeredCount > 0 && (
            <button
              type="button"
              onClick={onClearAnswers}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-rose-700 bg-white border border-slate-200 hover:border-rose-200 hover:bg-rose-50/50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Hapus Ceklis</span>
            </button>
          )}
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-300 bg-white">
          <table className="w-full border-collapse text-xs text-slate-900">
            <thead>
              <tr className="bg-slate-100 text-slate-900 font-semibold">
                <th
                  rowSpan={2}
                  className="border-b border-r border-slate-300 px-2 py-2 text-center w-10"
                >
                  No
                </th>
                <th
                  rowSpan={2}
                  className="border-b border-r border-slate-300 px-3 py-2 text-left"
                >
                  Kewenangan Klinis
                </th>
                <th
                  colSpan={2}
                  className="border-b border-r border-slate-300 px-2 py-1.5 text-center"
                >
                  Disetujui
                </th>
                <th
                  colSpan={2}
                  className="border-b border-slate-300 px-2 py-1.5 text-center"
                >
                  Ditolak
                </th>
              </tr>
              <tr className="bg-slate-50 text-slate-800 font-semibold">
                <th
                  title="Mandiri"
                  className="border-b border-r border-slate-300 px-1.5 py-1.5 text-center w-10"
                >
                  M
                </th>
                <th
                  title="Dibawah supervisi"
                  className="border-b border-r border-slate-300 px-1.5 py-1.5 text-center w-10"
                >
                  DS
                </th>
                <th
                  title="Tidak ada alat"
                  className="border-b border-r border-slate-300 px-1.5 py-1.5 text-center w-10"
                >
                  TA
                </th>
                <th
                  title="Tidak ada kompetensi"
                  className="border-b border-slate-300 px-1.5 py-1.5 text-center w-10"
                >
                  TK
                </th>
              </tr>
            </thead>
            <tbody>
              {RKK_SECTIONS.map((section) => (
                <React.Fragment key={section.id}>
                  <tr className="bg-slate-100/85">
                    <td
                      colSpan={6}
                      className="border-b border-slate-300 px-3 py-2 font-bold text-slate-950"
                    >
                      {section.title}
                    </td>
                  </tr>
                  {section.items.map((item) => {
                    const selected = data.answers[item.id];
                    return (
                      <tr
                        key={item.id}
                        className="hover:bg-slate-50/80 transition-colors"
                      >
                        <td className="border-b border-r border-slate-200 px-2 py-2 text-center font-medium tabular-nums text-slate-700">
                          {item.no}
                        </td>
                        <td
                          className={`border-b border-r border-slate-200 px-3 py-2 leading-snug ${
                            item.isSubItem
                              ? 'pl-5 text-slate-700'
                              : 'text-slate-900'
                          }`}
                        >
                          {item.label}
                        </td>
                        {OPTION_COLUMNS.map((opt, optIdx) => {
                          const isChecked = selected === opt;
                          const isLastCol = optIdx === OPTION_COLUMNS.length - 1;
                          return (
                            <td
                              key={opt}
                              className={`border-b ${
                                isLastCol ? '' : 'border-r'
                              } border-slate-200 p-0 text-center align-middle`}
                            >
                              <button
                                type="button"
                                onClick={() => onToggleAnswer(item.id, opt)}
                                aria-pressed={isChecked}
                                aria-label={`${item.label} - ${opt}`}
                                title={`${opt} (${
                                  RKK_OPTION_DEFINITIONS.find(
                                    (d) => d.code === opt
                                  )?.label
                                })`}
                                className={`w-full h-9 flex items-center justify-center transition-colors cursor-pointer ${
                                  isChecked
                                    ? 'bg-emerald-50 text-emerald-800'
                                    : 'text-transparent hover:bg-slate-100 hover:text-slate-400'
                                }`}
                              >
                                <Check
                                  className={`w-4 h-4 ${
                                    isChecked ? 'stroke-[2.75]' : 'stroke-[1.75]'
                                  }`}
                                />
                              </button>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>

        {/* Keterangan singkat */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 px-1">
          {RKK_OPTION_DEFINITIONS.map((def) => (
            <span key={def.code}>
              <strong className="text-slate-900">{def.code}</strong>:{' '}
              {def.label}
            </span>
          ))}
        </div>
      </section>

      {/* Modal Kelola & Pilih Master Data Pegawai */}
      {showMasterModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[1px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="rkk-master-dialog-title"
        >
          <div className="w-full max-w-3xl max-h-[88vh] bg-white rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
            {/* Header Modal */}
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4 bg-slate-50/70">
              <div>
                <h3
                  id="rkk-master-dialog-title"
                  className="text-base font-bold text-slate-950"
                >
                  Master Data Nama &amp; Nomor STR
                </h3>
                <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
                  {masterStaff.length} data pegawai (Apoteker &amp; Asisten Apoteker) · Klik Pilih untuk mengisi form RKK
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowMasterModal(false)}
                aria-label="Tutup modal master data"
                className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Tambah Data Baru */}
            <form
              onSubmit={handleAddMasterEntry}
              className="px-5 py-3.5 border-b border-slate-200 bg-white grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end"
            >
              <div className="sm:col-span-4">
                <label
                  htmlFor="new-master-nama"
                  className="block text-[11px] font-semibold text-slate-700 mb-1"
                >
                  Tambah Nama Pegawai
                </label>
                <input
                  id="new-master-nama"
                  type="text"
                  value={newMasterNama}
                  onChange={(e) => setNewMasterNama(e.target.value)}
                  placeholder="Nama lengkap & gelar..."
                  className="w-full px-2.5 py-1.5 text-xs text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
                />
              </div>
              <div className="sm:col-span-4">
                <label
                  htmlFor="new-master-str"
                  className="block text-[11px] font-semibold text-slate-700 mb-1"
                >
                  No. STR
                </label>
                <input
                  id="new-master-str"
                  type="text"
                  value={newMasterStr}
                  onChange={(e) => setNewMasterStr(e.target.value)}
                  placeholder="Nomor STR..."
                  className="w-full px-2.5 py-1.5 text-xs text-slate-900 bg-white border border-slate-300 rounded-md font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
                />
              </div>
              <div className="sm:col-span-2">
                <label
                  htmlFor="new-master-role"
                  className="block text-[11px] font-semibold text-slate-700 mb-1"
                >
                  Profesi
                </label>
                <select
                  id="new-master-role"
                  value={newMasterRole}
                  onChange={(e) => setNewMasterRole(e.target.value as RkkRole)}
                  className="w-full px-2 py-1.5 text-xs text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
                >
                  <option value="APOTEKER">APOTEKER</option>
                  <option value="ASISTEN APOTEKER">ASISTEN APOTEKER</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={!newMasterNama.trim() || !newMasterStr.trim()}
                  className="w-full inline-flex items-center justify-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-45 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah</span>
                </button>
              </div>
            </form>

            {/* Filter & Pencarian */}
            <div className="px-5 py-3 border-b border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={masterModalSearch}
                  onChange={(e) => setMasterModalSearch(e.target.value)}
                  placeholder="Cari nama atau nomor STR..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
                />
              </div>

              <div className="flex items-center gap-1 p-0.5 bg-slate-200/70 rounded-md text-[11px] shrink-0">
                {(['ALL', 'APOTEKER', 'ASISTEN APOTEKER'] as const).map(
                  (tabRole) => (
                    <button
                      key={tabRole}
                      type="button"
                      onClick={() => setMasterModalRole(tabRole)}
                      className={`px-2.5 py-1 rounded-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        masterModalRole === tabRole
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {tabRole === 'ALL' ? 'Semua' : tabRole}
                    </button>
                  )
                )}
              </div>
            </div>

            {/* Tabel Master Data */}
            <div className="flex-1 overflow-y-auto">
              <table className="w-full border-collapse text-xs text-slate-900">
                <thead className="sticky top-0 bg-slate-100 border-b border-slate-200 z-10">
                  <tr>
                    <th className="px-3 py-2 text-center font-semibold w-10">
                      No
                    </th>
                    <th className="px-3 py-2 text-left font-semibold">Nama</th>
                    <th className="px-3 py-2 text-left font-semibold">
                      No. STR
                    </th>
                    <th className="px-3 py-2 text-left font-semibold">
                      Profesi
                    </th>
                    <th className="px-3 py-2 text-right font-semibold w-28">
                      Aksi
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredModalStaff.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-4 py-8 text-center text-slate-500"
                      >
                        Tidak ada data yang sesuai dengan pencarian.
                      </td>
                    </tr>
                  ) : (
                    filteredModalStaff.map((entry, idx) => {
                      const isActive =
                        entry.nama === data.nama && entry.noStr === data.noStr;
                      return (
                        <tr
                          key={entry.id}
                          className={
                            isActive
                              ? 'bg-emerald-50/70'
                              : 'hover:bg-slate-50/80'
                          }
                        >
                          <td className="px-3 py-2 text-center tabular-nums text-slate-500">
                            {idx + 1}
                          </td>
                          <td className="px-3 py-2 font-medium text-slate-900">
                            {entry.nama}
                          </td>
                          <td className="px-3 py-2 font-mono tabular-nums text-slate-700">
                            {entry.noStr}
                          </td>
                          <td className="px-3 py-2 text-slate-600 whitespace-nowrap">
                            {entry.role}
                          </td>
                          <td className="px-3 py-2 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  handleSelectMasterEntry(entry);
                                  setShowMasterModal(false);
                                }}
                                className="px-2.5 py-1 text-[11px] font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                              >
                                {isActive ? 'Dipilih' : 'Pilih'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteMasterEntry(entry.id)}
                                title="Hapus dari master data"
                                aria-label={`Hapus ${entry.nama}`}
                                className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Footer Modal */}
            <div className="px-5 py-3 border-t border-slate-200 bg-slate-50/70 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleResetMasterDefault}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Pulihkan Master Data Awal (49)</span>
              </button>
              <button
                type="button"
                onClick={() => setShowMasterModal(false)}
                className="px-4 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

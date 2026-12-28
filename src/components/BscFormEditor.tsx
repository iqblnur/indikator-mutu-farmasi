import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Eraser,
  FileSignature,
  Gauge,
  History,
  Lock,
  MessageSquarePlus,
  Printer,
  Save,
  Search,
  StickyNote,
  Trash2,
  X,
} from 'lucide-react';
import {
  BSC_DAYS,
  BSC_RUANG_SUGGESTIONS,
  BSC_SHIFT_META,
  BSC_SHIFTS,
  countFilledBscSlots,
  getBscDateLockStatus,
  isBscPressureOutOfRange,
} from '../data/bscData';
import { DEFAULT_RKK_MASTER_STAFF } from '../data/rkkMasterData';
import { INDONESIAN_MONTHS, parseNumericValue } from '../data/suhuData';
import {
  BscFormData,
  BscSavedRecord,
  BscShiftEntry,
  BscShiftKey,
} from '../types/form';
import { SignaturePad } from './SignaturePad';

interface BscFormEditorProps {
  data: BscFormData;
  selectedDay: number;
  savedRecords: BscSavedRecord[];
  saveNotice: string | null;
  onSelectDay: (day: number) => void;
  onUpdateData: (partial: Partial<BscFormData>) => void;
  onUpdateShift: (
    day: number,
    shift: BscShiftKey,
    partial: Partial<BscShiftEntry>
  ) => void;
  onSaveRecord: () => void;
  onLoadSavedRecord: (record: BscSavedRecord, andPrint?: boolean) => void;
  onDeleteSavedRecord: (id: string) => void;
  onClearAllSaved: () => void;
  onPrint: () => void;
}

const QUICK_PRESSURES = ['150', '175', '200', '225', '250'];

export function BscFormEditor({
  data,
  selectedDay,
  savedRecords,
  saveNotice,
  onSelectDay,
  onUpdateData,
  onUpdateShift,
  onSaveRecord,
  onLoadSavedRecord,
  onDeleteSavedRecord,
  onClearAllSaved,
  onPrint,
}: BscFormEditorProps) {
  const [showSignaturePad, setShowSignaturePad] = useState(false);
  const [showSavedModal, setShowSavedModal] = useState(false);
  const [savedSearch, setSavedSearch] = useState('');
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 15000);
    return () => clearInterval(timer);
  }, []);

  const filledSlotCount = useMemo(() => countFilledBscSlots(data), [data]);

  const dayRecord = data.entries[String(selectedDay)] ?? {
    P: { pressure: '', inisial: '', paraf: '', catatan: '' },
    S: { pressure: '', inisial: '', paraf: '', catatan: '' },
    M: { pressure: '', inisial: '', paraf: '', catatan: '' },
  };

  const selectedDayStatus = useMemo(
    () => getBscDateLockStatus(data.tahun, data.bulan, selectedDay, now),
    [data.tahun, data.bulan, selectedDay, now]
  );
  const isSelectedDayLocked = !selectedDayStatus.allowed;

  const formattedTodayLabel = useMemo(() => {
    const dayNum = now.getDate();
    const monthName = INDONESIAN_MONTHS[now.getMonth()] ?? '';
    const yr = now.getFullYear();
    return `${dayNum} ${monthName} ${yr}`;
  }, [now]);

  const filteredSavedRecords = useMemo(() => {
    const q = savedSearch.trim().toLowerCase();
    if (!q) return savedRecords;
    return savedRecords.filter(
      (rec) =>
        rec.ruang.toLowerCase().includes(q) ||
        rec.bulan.toLowerCase().includes(q) ||
        rec.tahun.includes(q)
    );
  }, [savedRecords, savedSearch]);

  const handleCopyPreviousDay = () => {
    if (selectedDay <= 1 || isSelectedDayLocked) return;
    const prev = data.entries[String(selectedDay - 1)];
    if (!prev) return;
    const emptyShift: BscShiftEntry = {
      pressure: '',
      inisial: '',
      paraf: '',
      catatan: '',
    };
    onUpdateData({
      entries: {
        ...data.entries,
        [String(selectedDay)]: {
          P: { ...prev.P },
          S: { ...emptyShift },
          M: { ...emptyShift },
        },
      },
    });
  };

  const handleClearDay = () => {
    if (isSelectedDayLocked) return;
    const emptyShift: BscShiftEntry = {
      pressure: '',
      inisial: '',
      paraf: '',
      catatan: '',
    };
    onUpdateData({
      entries: {
        ...data.entries,
        [String(selectedDay)]: {
          P: { ...emptyShift },
          S: { ...emptyShift },
          M: { ...emptyShift },
        },
      },
    });
  };

  const handleAppendShiftNoteToSheet = (
    day: number,
    shift: BscShiftKey,
    noteText: string
  ) => {
    const clean = noteText.trim();
    if (!clean) return;
    const formattedLine = `Tgl ${day} (${shift}): ${clean}`;
    const existingLines = data.catatan
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (existingLines.includes(formattedLine)) return;
    const nextCatatan =
      existingLines.length > 0
        ? `${data.catatan.trimEnd()}\n${formattedLine}`
        : formattedLine;
    onUpdateData({ catatan: nextCatatan });
  };

  return (
    <div className="space-y-6 pb-10">
      <datalist id="bsc-ruang-suggestions">
        {BSC_RUANG_SUGGESTIONS.map((ruang) => (
          <option key={ruang} value={ruang} />
        ))}
      </datalist>

      <datalist id="bsc-staff-suggestions">
        {DEFAULT_RKK_MASTER_STAFF.map((staff) => (
          <option key={staff.id} value={staff.nama}>
            {staff.role}
          </option>
        ))}
      </datalist>

      {/* Bilah Aksi Cepat */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 tabular-nums">
          <span className="font-semibold text-slate-900">
            Terisi: {filledSlotCount}/31 hari
          </span>
          <span aria-hidden="true">·</span>
          <span>Tanggal aktif: {selectedDay}</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onSaveRecord}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Simpan</span>
          </button>
          <button
            type="button"
            onClick={() => setShowSavedModal(true)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <History className="w-3.5 h-3.5 text-emerald-700" />
            <span>Tersimpan ({savedRecords.length})</span>
          </button>
          <button
            type="button"
            onClick={onPrint}
            title="Cetak langsung ke printer (A4 Landscape)"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak</span>
          </button>
        </div>
      </div>

      {saveNotice && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-900">
          {saveNotice}
        </div>
      )}

      {/* 1. Identitas Lembar Pemantauan Tekanan BSC */}
      <section className="space-y-3.5">
        <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
          <Gauge className="w-4 h-4 text-emerald-700 shrink-0" />
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Identitas Pemantauan Tekanan Udara BSC
            </h2>
            <p className="text-xs text-slate-500">
              Isi nama ruang, bulan, tahun, penanggung jawab, dan opsi tampilan garis grafik.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="sm:col-span-2">
            <label
              htmlFor="bsc-ruang"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Ruang
            </label>
            <input
              id="bsc-ruang"
              type="text"
              list="bsc-ruang-suggestions"
              value={data.ruang}
              onChange={(e) => onUpdateData({ ruang: e.target.value })}
              placeholder="Contoh: Ruang Handling Sitostatika"
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
            />
          </div>

          <div>
            <label
              htmlFor="bsc-bulan"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Bulan
            </label>
            <select
              id="bsc-bulan"
              value={data.bulan}
              onChange={(e) => onUpdateData({ bulan: e.target.value })}
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
            >
              <option value="">-- Pilih Bulan --</option>
              {INDONESIAN_MONTHS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="bsc-tahun"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Tahun
            </label>
            <input
              id="bsc-tahun"
              type="text"
              inputMode="numeric"
              value={data.tahun}
              onChange={(e) => onUpdateData({ tahun: e.target.value })}
              placeholder="Contoh: 2026"
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
            />
          </div>

          <div>
            <label
              htmlFor="bsc-tanggal-surat"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Tanggal Pengesahan (Purwakarta, ...)
            </label>
            <input
              id="bsc-tanggal-surat"
              type="text"
              value={data.tanggalSurat}
              onChange={(e) => onUpdateData({ tanggalSurat: e.target.value })}
              placeholder="Contoh: 31 Desember"
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
            />
          </div>

          <div>
            <label
              htmlFor="bsc-pj"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Penanggung Jawab
            </label>
            <input
              id="bsc-pj"
              type="text"
              list="bsc-staff-suggestions"
              value={data.penanggungJawab}
              onChange={(e) =>
                onUpdateData({ penanggungJawab: e.target.value })
              }
              placeholder="Contoh: apt. Gina Dwi Lukasa, S.Farm."
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
            />
          </div>
        </div>

        <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 cursor-pointer select-none pt-1">
          <input
            type="checkbox"
            checked={data.connectDots}
            onChange={(e) => onUpdateData({ connectDots: e.target.checked })}
            className="w-4 h-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
          />
          <span>
            Hubungkan penanda titik (●) dengan garis grafik antar tanggal
          </span>
        </label>
      </section>

      {/* 2. Pemilih Tanggal (1 - 31) */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-emerald-700 shrink-0" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Pilih Tanggal (1 – 31)
              </h2>
              <p className="text-xs text-slate-500">
                Klik tanggal di bawah atau klik langsung sel pada grafik A4 Landscape untuk memberi penanda titik tekanan (Pa).
              </p>
            </div>
          </div>
        </div>

        {/* Keterangan Jadwal Pemeriksaan BSC (Shift Pagi saja) */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2.5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
              <Clock className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
              <span>Jadwal Pemantauan BSC (Hanya Shift Pagi)</span>
            </div>
            <span className="text-[11px] font-semibold text-emerald-800 tabular-nums">
              Hari ini: {formattedTodayLabel}
            </span>
          </div>
          <div className="grid grid-cols-1 gap-1.5 text-[11px]">
            {BSC_SHIFTS.map((shiftKey) => {
              const meta = BSC_SHIFT_META[shiftKey];
              return (
                <div
                  key={shiftKey}
                  className="px-2.5 py-1.5 rounded-lg border bg-white border-slate-200 text-slate-700 flex items-center justify-between gap-1.5 tabular-nums"
                >
                  <span className="font-semibold">
                    {shiftKey} · {meta.keteranganLabel}
                  </span>
                  <span>{meta.timeRange}</span>
                </div>
              );
            })}
          </div>
          <p className="text-[11px] text-slate-500">
            Tanggal yang belum memasuki hari pengisian otomatis terkunci dan tidak dapat diisi.
          </p>
        </div>

        <div className="grid grid-cols-7 sm:grid-cols-11 gap-1.5">
          {BSC_DAYS.map((day) => {
            const rec = data.entries[String(day)];
            const dayFilledCount = BSC_SHIFTS.filter(
              (s) =>
                rec?.[s] && parseNumericValue(rec[s].pressure) !== null
            ).length;
            const dateStatus = getBscDateLockStatus(
              data.tahun,
              data.bulan,
              day,
              now
            );
            const isInvalidDate = dateStatus.status === 'invalid_date';
            const isLocked = !dateStatus.allowed;
            const isSelected = selectedDay === day;

            return (
              <button
                key={day}
                type="button"
                disabled={isInvalidDate}
                onClick={() => onSelectDay(day)}
                title={
                  isInvalidDate
                    ? dateStatus.reason
                    : isLocked
                      ? `Tanggal ${day}: belum tanggal pengisian`
                      : `Pilih Tanggal ${day}`
                }
                className={`relative py-1.5 px-1 text-xs font-semibold rounded-lg border transition-colors tabular-nums ${
                  isInvalidDate
                    ? 'bg-slate-100 text-slate-300 border-slate-200 cursor-not-allowed'
                    : isSelected
                      ? 'bg-emerald-700 text-white border-emerald-700 shadow-xs cursor-pointer'
                      : dayFilledCount > 0
                        ? 'bg-emerald-50/70 text-emerald-900 border-emerald-300 hover:bg-emerald-100/70 cursor-pointer'
                        : isLocked
                          ? 'bg-slate-50 text-slate-400 border-slate-200 hover:bg-slate-100 cursor-pointer'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50 cursor-pointer'
                }`}
              >
                <span>{day}</span>
                {dayFilledCount > 0 ? (
                  <span
                    className={`block mx-auto mt-0.5 w-1.5 h-1.5 rounded-full ${
                      isSelected ? 'bg-white' : 'bg-emerald-600'
                    }`}
                  />
                ) : !isInvalidDate && isLocked ? (
                  <Lock
                    className={`block mx-auto mt-0.5 w-2.5 h-2.5 ${
                      isSelected ? 'text-emerald-100' : 'text-slate-400'
                    }`}
                  />
                ) : null}
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Isian Shift P untuk Tanggal Terpilih */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200">
          <h2 className="text-sm font-bold text-slate-900">
            Pemantauan Tanggal {selectedDay}{' '}
            {data.bulan ? `(${data.bulan})` : ''}
          </h2>
          <div className="flex items-center gap-1.5">
            {selectedDay > 1 && (
              <button
                type="button"
                disabled={isSelectedDayLocked}
                onClick={handleCopyPreviousDay}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed border border-slate-300 rounded-lg cursor-pointer"
              >
                <Copy className="w-3 h-3" />
                <span>Salin Tgl {selectedDay - 1}</span>
              </button>
            )}
            <button
              type="button"
              disabled={isSelectedDayLocked}
              onClick={handleClearDay}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-600 bg-white hover:text-rose-700 hover:bg-rose-50 disabled:opacity-50 disabled:cursor-not-allowed border border-slate-300 rounded-lg cursor-pointer"
            >
              <Eraser className="w-3 h-3" />
              <span>Kosongkan</span>
            </button>
          </div>
        </div>

        <div className="space-y-3">
          {BSC_SHIFTS.map((shift) => {
            const entry = dayRecord[shift];
            const meta = BSC_SHIFT_META[shift];
            const parsedPressure = parseNumericValue(entry.pressure);
            const pressureWarn =
              parsedPressure !== null &&
              isBscPressureOutOfRange(parsedPressure);
            const isLocked = isSelectedDayLocked;

            return (
              <div
                key={shift}
                className={`rounded-xl border p-3.5 space-y-3 transition-colors ${
                  isLocked
                    ? 'border-slate-200 bg-slate-50/90'
                    : selectedDayStatus.status === 'active'
                      ? 'border-emerald-300 bg-white shadow-2xs'
                      : 'border-slate-200 bg-white'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-xs font-bold uppercase tracking-wide ${
                        isLocked ? 'text-slate-500' : 'text-slate-900'
                      }`}
                    >
                      {meta.label}
                    </span>
                    <span className="text-[11px] font-medium text-slate-500 tabular-nums">
                      ({meta.timeRange})
                    </span>
                  </div>

                  {isLocked ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700">
                      <Lock className="w-3 h-3 shrink-0" />
                      <span>Belum tanggal pengisian</span>
                    </span>
                  ) : parsedPressure !== null ? (
                    <span className="text-[11px] font-semibold text-emerald-700">
                      ● Penanda titik aktif
                    </span>
                  ) : selectedDayStatus.status === 'active' ? (
                    <span className="text-[11px] font-semibold text-emerald-700">
                      Terbuka untuk hari ini
                    </span>
                  ) : null}
                </div>

                {isLocked && (
                  <p className="text-xs text-slate-500 bg-white/80 border border-slate-200 rounded-lg px-2.5 py-1.5">
                    {selectedDayStatus.reason} Pengisian baru dapat dilakukan saat memasuki tanggal tersebut.
                  </p>
                )}

                <div
                  className={`space-y-3 ${
                    isLocked ? 'opacity-55 pointer-events-none select-none' : ''
                  }`}
                >
                  {/* Tekanan (Pa) */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor={`bsc-pressure-${selectedDay}-${shift}`}
                        className="text-xs font-semibold text-slate-700"
                      >
                        Tekanan Udara (Pa)
                      </label>
                      {pressureWarn && (
                        <span className="text-[10px] font-semibold text-rose-700">
                          Di luar rentang standar 150–250 Pa
                        </span>
                      )}
                    </div>
                    <input
                      id={`bsc-pressure-${selectedDay}-${shift}`}
                      type="number"
                      min={-100}
                      max={400}
                      step={5}
                      disabled={isLocked}
                      value={entry.pressure}
                      onChange={(e) =>
                        onUpdateShift(selectedDay, shift, {
                          pressure: e.target.value,
                        })
                      }
                      placeholder="-100 s.d. 400 Pa (normal 150 – 250 Pa)"
                      className={`w-full px-3 py-1.5 text-sm tabular-nums bg-white border rounded-lg focus:outline-none focus:ring-2 disabled:bg-slate-100 disabled:cursor-not-allowed ${
                        pressureWarn
                          ? 'border-rose-400 text-rose-800 focus:ring-rose-500/20'
                          : 'border-slate-300 text-slate-900 focus:ring-emerald-600/25 focus:border-emerald-700'
                      }`}
                    />
                    <div className="flex flex-wrap gap-1">
                      {QUICK_PRESSURES.map((val) => (
                        <button
                          key={val}
                          type="button"
                          disabled={isLocked}
                          onClick={() =>
                            onUpdateShift(selectedDay, shift, {
                              pressure: entry.pressure === val ? '' : val,
                            })
                          }
                          className={`px-2 py-0.5 text-[11px] rounded border tabular-nums disabled:cursor-not-allowed ${
                            entry.pressure === val
                              ? 'bg-emerald-700 text-white border-emerald-700 font-semibold'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 cursor-pointer'
                          }`}
                        >
                          {val} Pa
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Inisial & Paraf */}
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div>
                      <label
                        htmlFor={`bsc-inisial-${selectedDay}-${shift}`}
                        className="block text-[11px] font-semibold text-slate-600 mb-1"
                      >
                        Inisial Petugas
                      </label>
                      <input
                        id={`bsc-inisial-${selectedDay}-${shift}`}
                        type="text"
                        maxLength={4}
                        disabled={isLocked}
                        value={entry.inisial}
                        onChange={(e) =>
                          onUpdateShift(selectedDay, shift, {
                            inisial: e.target.value.toUpperCase(),
                          })
                        }
                        placeholder="Contoh: GD"
                        className="w-full px-2.5 py-1.5 text-xs uppercase text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700 disabled:bg-slate-100 disabled:cursor-not-allowed"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor={`bsc-paraf-${selectedDay}-${shift}`}
                        className="block text-[11px] font-semibold text-slate-600 mb-1"
                      >
                        Paraf
                      </label>
                      <div className="flex items-center gap-1.5">
                        <input
                          id={`bsc-paraf-${selectedDay}-${shift}`}
                          type="text"
                          maxLength={4}
                          disabled={isLocked}
                          value={entry.paraf}
                          onChange={(e) =>
                            onUpdateShift(selectedDay, shift, {
                              paraf: e.target.value,
                            })
                          }
                          placeholder="✓"
                          className="w-full px-2.5 py-1.5 text-xs text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700 disabled:bg-slate-100 disabled:cursor-not-allowed"
                        />
                        <button
                          type="button"
                          disabled={isLocked}
                          onClick={() =>
                            onUpdateShift(selectedDay, shift, {
                              paraf: entry.paraf === '✓' ? '' : '✓',
                            })
                          }
                          title="Tandai paraf ✓"
                          className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg border shrink-0 disabled:cursor-not-allowed ${
                            entry.paraf === '✓'
                              ? 'bg-emerald-700 text-white border-emerald-700'
                              : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100 cursor-pointer'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Catatan Shift (Opsional) */}
                  <div className="pt-1">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <label
                        htmlFor={`bsc-shift-catatan-${selectedDay}-${shift}`}
                        className="block text-[11px] font-semibold text-slate-600"
                      >
                        Catatan Shift (Opsional)
                      </label>
                      {(entry.catatan ?? '').trim() !== '' && (
                        <button
                          type="button"
                          disabled={isLocked}
                          onClick={() =>
                            handleAppendShiftNoteToSheet(
                              selectedDay,
                              shift,
                              entry.catatan ?? ''
                            )
                          }
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer disabled:cursor-not-allowed"
                        >
                          <MessageSquarePlus className="w-3 h-3" />
                          <span>Masukkan ke Catatan Lembar</span>
                        </button>
                      )}
                    </div>
                    <input
                      id={`bsc-shift-catatan-${selectedDay}-${shift}`}
                      type="text"
                      disabled={isLocked}
                      value={entry.catatan ?? ''}
                      onChange={(e) =>
                        onUpdateShift(selectedDay, shift, {
                          catatan: e.target.value,
                        })
                      }
                      placeholder="Contoh: Filter HEPA normal / tekanan stabil"
                      className="w-full px-2.5 py-1.5 text-xs text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700 disabled:bg-slate-100 disabled:cursor-not-allowed"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. Catatan Lembar Pemantauan */}
      <section className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <StickyNote className="w-4 h-4 text-emerald-700 shrink-0" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Catatan Lembar Pemantauan
              </h2>
              <p className="text-xs text-slate-500">
                Ditampilkan pada 4 baris garis CATATAN di bagian bawah lembar grafik BSC.
              </p>
            </div>
          </div>
          {data.catatan.trim() !== '' && (
            <button
              type="button"
              onClick={() => onUpdateData({ catatan: '' })}
              className="text-xs font-medium text-slate-500 hover:text-rose-700 cursor-pointer"
            >
              Kosongkan
            </button>
          )}
        </div>

        <div>
          <label
            htmlFor="bsc-catatan"
            className="block text-xs font-semibold text-slate-700 mb-1"
          >
            Isi Catatan
          </label>
          <textarea
            id="bsc-catatan"
            rows={4}
            value={data.catatan}
            onChange={(e) => onUpdateData({ catatan: e.target.value })}
            placeholder="Tuliskan catatan tekanan BSC, kondisi alarm/HEPA, atau tindak lanjut di sini (hingga 4 baris)..."
            className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg leading-relaxed resize-y focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
          />
        </div>
      </section>

      {/* 5. Tanda Tangan Penanggung Jawab (Opsional) */}
      <section className="rounded-xl border border-slate-200 bg-slate-50/50 overflow-hidden">
        <button
          type="button"
          onClick={() => setShowSignaturePad((prev) => !prev)}
          className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-100/60 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2">
            <FileSignature className="w-4 h-4 text-emerald-700 shrink-0" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Tanda Tangan Penanggung Jawab (Opsional)
              </h2>
              <p className="text-xs text-slate-500">
                Tampil di atas nama Penanggung Jawab di kanan bawah lembar pemantauan BSC.
              </p>
            </div>
          </div>
          {showSignaturePad ? (
            <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
          )}
        </button>

        {showSignaturePad && (
          <div className="p-4 pt-2 border-t border-slate-200 bg-white">
            <SignaturePad
              rowIndex={0}
              strokes={data.penanggungJawabStrokes}
              onChange={(strokes, dataUrl) =>
                onUpdateData({
                  penanggungJawabStrokes: strokes,
                  penanggungJawabSignatureDataUrl: dataUrl,
                })
              }
            />
          </div>
        )}
      </section>

      {/* Modal Arsip Tersimpan */}
      {showSavedModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[1px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="bsc-saved-title"
        >
          <div className="w-full max-w-2xl max-h-[85vh] bg-white rounded-2xl border border-slate-200 shadow-xl flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
              <div>
                <h3
                  id="bsc-saved-title"
                  className="text-base font-bold text-slate-950"
                >
                  Arsip Pemantauan Tekanan BSC Tersimpan ({savedRecords.length})
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Pilih catatan bulanan untuk dimuat kembali atau langsung dicetak.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowSavedModal(false);
                  setConfirmClearAll(false);
                }}
                aria-label="Tutup daftar tersimpan"
                className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 py-3 border-b border-slate-100 bg-slate-50/70">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={savedSearch}
                  onChange={(e) => setSavedSearch(e.target.value)}
                  placeholder="Cari nama ruang, bulan, atau tahun..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-2.5">
              {filteredSavedRecords.length === 0 ? (
                <div className="text-center py-10 px-4 border border-dashed border-slate-200 rounded-xl">
                  <p className="text-sm font-medium text-slate-700">
                    {savedRecords.length === 0
                      ? 'Belum ada data pemantauan BSC yang disimpan.'
                      : 'Tidak ada data yang cocok dengan pencarian.'}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Klik tombol Simpan untuk mengarsipkan grafik bulan aktif.
                  </p>
                </div>
              ) : (
                filteredSavedRecords.map((rec) => (
                  <div
                    key={rec.id}
                    className="rounded-xl border border-slate-200 bg-white p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {rec.ruang || 'Pemantauan Tekanan Udara BSC'}
                      </p>
                      <p className="text-xs text-slate-600 tabular-nums">
                        Periode:{' '}
                        <span className="font-semibold text-slate-800">
                          {rec.bulan || '-'} {rec.tahun || ''}
                        </span>
                        {' · '}
                        Terisi:{' '}
                        <span className="font-semibold text-slate-800">
                          {rec.filledCount}/31 hari
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          onLoadSavedRecord(rec, false);
                          setShowSavedModal(false);
                        }}
                        className="px-2.5 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Muat
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowSavedModal(false);
                          onLoadSavedRecord(rec, true);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Cetak</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteSavedRecord(rec.id)}
                        aria-label="Hapus arsip ini"
                        className="p-1.5 text-slate-400 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
              <div>
                {savedRecords.length > 0 &&
                  (!confirmClearAll ? (
                    <button
                      type="button"
                      onClick={() => setConfirmClearAll(true)}
                      className="text-xs font-medium text-rose-700 hover:text-rose-800 cursor-pointer"
                    >
                      Hapus semua arsip
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-rose-700 font-medium">
                        Yakin hapus semua?
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          onClearAllSaved();
                          setConfirmClearAll(false);
                        }}
                        className="px-2 py-1 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-md cursor-pointer"
                      >
                        Ya, Hapus
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmClearAll(false)}
                        className="px-2 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                      >
                        Batal
                      </button>
                    </div>
                  ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowSavedModal(false);
                  setConfirmClearAll(false);
                }}
                className="px-4 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg cursor-pointer"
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

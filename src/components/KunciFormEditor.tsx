import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CalendarDays,
  Copy,
  Eraser,
  History,
  KeyRound,
  PenTool,
  Printer,
  Save,
  Search,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import {
  countFilledKunciSlots,
  createEmptyKunciDayRecord,
  getIndonesianWeekdayName,
  getKunciMonthDays,
  getKunciWeekChunks,
  getKunciWeekIndexForDay,
  getTotalKunciSlots,
  isKunciHandoverFilled,
  KUNCI_DEPO_SUGGESTIONS,
  KUNCI_HANDOVERS,
  KUNCI_SHIFT_SCHEDULE_LINE,
} from '../data/kunciData';
import { DEFAULT_RKK_MASTER_STAFF } from '../data/rkkMasterData';
import { INDONESIAN_MONTHS } from '../utils/dateFormat';
import {
  KunciFormData,
  KunciHandoverEntry,
  KunciHandoverKey,
  KunciPageScope,
  KunciSavedRecord,
  SignatureStroke,
} from '../types/form';
import { SignaturePad } from './SignaturePad';

interface KunciFormEditorProps {
  data: KunciFormData;
  selectedDay: number;
  pageScope: KunciPageScope;
  savedRecords: KunciSavedRecord[];
  saveNotice: string | null;
  onSelectDay: (day: number) => void;
  onChangePageScope: (scope: KunciPageScope) => void;
  onUpdateData: (partial: Partial<KunciFormData>) => void;
  onUpdateHandover: (
    day: number,
    handover: KunciHandoverKey,
    partial: Partial<KunciHandoverEntry>
  ) => void;
  onSaveRecord: () => void;
  onLoadSavedRecord: (record: KunciSavedRecord, andPrint?: boolean) => void;
  onDeleteSavedRecord: (id: string) => void;
  onClearAllSaved: () => void;
  onPrint: () => void;
}

interface ActiveSignatureTarget {
  day: number;
  handover: KunciHandoverKey;
  role: 'penyerah' | 'penerima';
  title: string;
}

const QUICK_KETERANGAN = ['Kunci lengkap', 'Sesuai jumlah', 'Terkunci aman'];

export function KunciFormEditor({
  data,
  selectedDay,
  pageScope,
  savedRecords,
  saveNotice,
  onSelectDay,
  onChangePageScope,
  onUpdateData,
  onUpdateHandover,
  onSaveRecord,
  onLoadSavedRecord,
  onDeleteSavedRecord,
  onClearAllSaved,
  onPrint,
}: KunciFormEditorProps) {
  const [showSavedModal, setShowSavedModal] = useState(false);
  const [savedSearch, setSavedSearch] = useState('');
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [sigTarget, setSigTarget] = useState<ActiveSignatureTarget | null>(
    null
  );

  const monthDays = useMemo(
    () => getKunciMonthDays(data.tahun, data.bulan),
    [data.tahun, data.bulan]
  );
  const weekChunks = useMemo(
    () => getKunciWeekChunks(data.tahun, data.bulan),
    [data.tahun, data.bulan]
  );
  const activeWeekIdx = useMemo(
    () => getKunciWeekIndexForDay(data.tahun, data.bulan, selectedDay),
    [data.tahun, data.bulan, selectedDay]
  );

  const filledCount = useMemo(() => countFilledKunciSlots(data), [data]);
  const totalSlots = useMemo(() => getTotalKunciSlots(data), [data]);

  const effectiveDay = monthDays.includes(selectedDay)
    ? selectedDay
    : monthDays[0] ?? 1;
  const weekdayName = getIndonesianWeekdayName(
    data.tahun,
    data.bulan,
    effectiveDay
  );
  const dayRecord =
    data.entries[String(effectiveDay)] ?? createEmptyKunciDayRecord();

  const filteredSavedRecords = useMemo(() => {
    const q = savedSearch.trim().toLowerCase();
    if (!q) return savedRecords;
    return savedRecords.filter(
      (rec) =>
        rec.depoFarmasi.toLowerCase().includes(q) ||
        rec.bulan.toLowerCase().includes(q) ||
        rec.tahun.includes(q)
    );
  }, [savedRecords, savedSearch]);

  const handleCopyPreviousDay = () => {
    if (effectiveDay <= 1) return;
    const prev = data.entries[String(effectiveDay - 1)];
    if (!prev) return;
    const cloneEntry = (e: KunciHandoverEntry): KunciHandoverEntry => ({
      ...e,
      penyerahStrokes: e.penyerahStrokes.map((s) => ({
        ...s,
        points: s.points.map((p) => ({ ...p })),
      })),
      penerimaStrokes: e.penerimaStrokes.map((s) => ({
        ...s,
        points: s.points.map((p) => ({ ...p })),
      })),
    });
    onUpdateData({
      entries: {
        ...data.entries,
        [String(effectiveDay)]: {
          pagi_siang: cloneEntry(prev.pagi_siang),
          siang_malam: cloneEntry(prev.siang_malam),
          malam_pagi: cloneEntry(prev.malam_pagi),
        },
      },
    });
  };

  const handleClearDay = () => {
    onUpdateData({
      entries: {
        ...data.entries,
        [String(effectiveDay)]: createEmptyKunciDayRecord(),
      },
    });
  };

  const activeSigEntry = sigTarget
    ? data.entries[String(sigTarget.day)]?.[sigTarget.handover]
    : null;
  const activeSigStrokes: SignatureStroke[] = activeSigEntry
    ? sigTarget?.role === 'penyerah'
      ? activeSigEntry.penyerahStrokes
      : activeSigEntry.penerimaStrokes
    : [];

  return (
    <div className="space-y-6 pb-10">
      <datalist id="kunci-depo-suggestions">
        {KUNCI_DEPO_SUGGESTIONS.map((depo) => (
          <option key={depo} value={depo} />
        ))}
      </datalist>

      <datalist id="kunci-staff-suggestions">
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
            Terisi: {filledCount}/{totalSlots} shift
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Tgl {effectiveDay}
            {weekdayName ? ` (${weekdayName})` : ''}
          </span>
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
            title="Cetak langsung ke printer (A4 Portrait)"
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

      {/* 1. Identitas Formulir */}
      <section className="space-y-3.5">
        <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
          <KeyRound className="w-4 h-4 text-emerald-700 shrink-0" />
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Identitas Serah Terima Kunci Narkotika &amp; Psikotropika
            </h2>
            <p className="text-xs text-slate-500">
              {KUNCI_SHIFT_SCHEDULE_LINE}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="sm:col-span-2">
            <label
              htmlFor="kunci-depo"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Depo Farmasi
            </label>
            <input
              id="kunci-depo"
              type="text"
              list="kunci-depo-suggestions"
              value={data.depoFarmasi}
              onChange={(e) => onUpdateData({ depoFarmasi: e.target.value })}
              placeholder="Contoh: Edelweiss"
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
            />
          </div>

          <div>
            <label
              htmlFor="kunci-bulan"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Bulan
            </label>
            <select
              id="kunci-bulan"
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
              htmlFor="kunci-tahun"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Tahun
            </label>
            <input
              id="kunci-tahun"
              type="text"
              inputMode="numeric"
              value={data.tahun}
              onChange={(e) => onUpdateData({ tahun: e.target.value })}
              placeholder="Contoh: 2026"
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
            />
          </div>
        </div>

        {/* Mode halaman pratinjau / cetak */}
        <div className="pt-1">
          <p className="text-xs font-semibold text-slate-700 mb-1.5">
            Tampilan &amp; Cetak Halaman A4
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onChangePageScope('week')}
              className={`px-3 py-2 text-xs font-semibold rounded-lg border text-left transition-colors cursor-pointer ${
                pageScope === 'week'
                  ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <span className="block">Lembar Minggu Aktif (7 hari)</span>
              <span className="block text-[11px] font-normal text-slate-500 mt-0.5">
                1 lembar (Tgl {weekChunks[activeWeekIdx]?.startDay ?? 1}–
                {weekChunks[activeWeekIdx]?.endDay ?? 7})
              </span>
            </button>
            <button
              type="button"
              onClick={() => onChangePageScope('month')}
              className={`px-3 py-2 text-xs font-semibold rounded-lg border text-left transition-colors cursor-pointer ${
                pageScope === 'month'
                  ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <span className="block">Semua Halaman Bulan</span>
              <span className="block text-[11px] font-normal text-slate-500 mt-0.5">
                {weekChunks.length} lembar (Tgl 1–{monthDays.length})
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* 2. Pemilih Minggu & Tanggal */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-emerald-700 shrink-0" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Pilih Minggu &amp; Tanggal
              </h2>
              <p className="text-xs text-slate-500">
                Setiap lembar A4 memuat 7 tanggal (3 shift per tanggal). Hari otomatis mengikuti kalender bulan &amp; tahun.
              </p>
            </div>
          </div>
        </div>

        {/* Pilihan Blok 7 Hari */}
        <div className="flex flex-wrap gap-1.5">
          {weekChunks.map((chunk) => {
            const isActiveWeek = chunk.weekIndex === activeWeekIdx;
            return (
              <button
                key={`kunci-wk-${chunk.weekIndex}`}
                type="button"
                onClick={() => onSelectDay(chunk.startDay)}
                className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg border tabular-nums transition-colors cursor-pointer ${
                  isActiveWeek
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                Tgl {chunk.startDay}–{chunk.endDay}
              </button>
            );
          })}
        </div>

        {/* Grid Tanggal */}
        <div className="grid grid-cols-7 gap-1.5">
          {monthDays.map((day) => {
            const rec = data.entries[String(day)];
            const dayFilled = rec
              ? KUNCI_HANDOVERS.filter((h) => isKunciHandoverFilled(rec[h.key]))
                  .length
              : 0;
            const wd = getIndonesianWeekdayName(data.tahun, data.bulan, day);
            const shortWd = wd ? wd.slice(0, 3) : '';
            const isSelected = effectiveDay === day;
            const inActiveWeek =
              weekChunks[activeWeekIdx]?.days.includes(day) ?? false;

            return (
              <button
                key={day}
                type="button"
                onClick={() => onSelectDay(day)}
                title={`Pilih Tanggal ${day}${wd ? ` (${wd})` : ''}`}
                className={`relative py-1.5 px-1 rounded-lg border transition-colors tabular-nums text-center cursor-pointer ${
                  isSelected
                    ? 'bg-emerald-700 text-white border-emerald-700 shadow-xs'
                    : dayFilled > 0
                      ? 'bg-emerald-50/70 text-emerald-900 border-emerald-300 hover:bg-emerald-100/70'
                      : inActiveWeek
                        ? 'bg-white text-slate-800 border-slate-300 hover:bg-slate-50'
                        : 'bg-slate-50/70 text-slate-500 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <span className="block text-xs font-bold leading-tight">
                  {day}
                </span>
                {shortWd && (
                  <span
                    className={`block text-[10px] leading-tight ${
                      isSelected ? 'text-emerald-100' : 'text-slate-500'
                    }`}
                  >
                    {shortWd}
                  </span>
                )}
                {dayFilled > 0 && (
                  <span
                    className={`block mx-auto mt-0.5 w-1.5 h-1.5 rounded-full ${
                      isSelected ? 'bg-white' : 'bg-emerald-600'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Isian 3 Pergantian Shift untuk Tanggal Terpilih */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200">
          <h2 className="text-sm font-bold text-slate-900">
            Serah Terima Tanggal {effectiveDay}
            {weekdayName ? `, ${weekdayName}` : ''}{' '}
            {data.bulan ? `(${data.bulan})` : ''}
          </h2>
          <div className="flex items-center gap-1.5">
            {effectiveDay > 1 && (
              <button
                type="button"
                onClick={handleCopyPreviousDay}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg cursor-pointer"
              >
                <Copy className="w-3 h-3" />
                <span>Salin Tgl {effectiveDay - 1}</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleClearDay}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-600 bg-white hover:text-rose-700 hover:bg-rose-50 border border-slate-300 rounded-lg cursor-pointer"
            >
              <Eraser className="w-3 h-3" />
              <span>Kosongkan</span>
            </button>
          </div>
        </div>

        <div className="space-y-3.5">
          {KUNCI_HANDOVERS.map((meta, idx) => {
            const entry = dayRecord[meta.key];
            const isFilled = isKunciHandoverFilled(entry);
            const prevHandover =
              idx > 0 ? dayRecord[KUNCI_HANDOVERS[idx - 1].key] : null;
            const canCarryOverReceiver =
              Boolean(prevHandover) &&
              (prevHandover!.penerimaNama.trim() !== '' ||
                prevHandover!.penerimaSignatureDataUrl !== '');

            return (
              <div
                key={meta.key}
                className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wide text-slate-900">
                      <span>{meta.menyerahkanLabel}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-emerald-700" />
                      <span>{meta.menerimaLabel}</span>
                    </span>
                    <span className="text-[11px] font-medium text-slate-500">
                      ({meta.timeHint})
                    </span>
                  </div>
                  {isFilled && (
                    <span className="text-[11px] font-semibold text-emerald-700">
                      Terisi
                    </span>
                  )}
                </div>

                {canCarryOverReceiver && prevHandover && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateHandover(effectiveDay, meta.key, {
                        penyerahNama: prevHandover.penerimaNama,
                        penyerahStrokes: prevHandover.penerimaStrokes.map(
                          (s) => ({
                            ...s,
                            points: s.points.map((p) => ({ ...p })),
                          })
                        ),
                        penyerahSignatureDataUrl:
                          prevHandover.penerimaSignatureDataUrl,
                      })
                    }
                    className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>
                      Gunakan penerima sebelumnya ({prevHandover.penerimaNama || 'Ttd'}) sebagai Yang Menyerahkan
                    </span>
                  </button>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Yang Menyerahkan */}
                  <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase text-slate-700">
                        Yang Menyerahkan ({meta.menyerahkanLabel})
                      </span>
                      {entry.penyerahSignatureDataUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateHandover(effectiveDay, meta.key, {
                              penyerahStrokes: [],
                              penyerahSignatureDataUrl: '',
                            })
                          }
                          className="text-[10px] font-medium text-rose-600 hover:text-rose-700 cursor-pointer"
                        >
                          Hapus Ttd
                        </button>
                      )}
                    </div>

                    <input
                      type="text"
                      list="kunci-staff-suggestions"
                      value={entry.penyerahNama}
                      onChange={(e) =>
                        onUpdateHandover(effectiveDay, meta.key, {
                          penyerahNama: e.target.value,
                        })
                      }
                      placeholder="Nama petugas"
                      aria-label={`Nama yang menyerahkan ${meta.title}`}
                      className="w-full px-2.5 py-1.5 text-xs text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setSigTarget({
                          day: effectiveDay,
                          handover: meta.key,
                          role: 'penyerah',
                          title: `Ttd Yang Menyerahkan (${meta.menyerahkanLabel}) — Tgl ${effectiveDay}`,
                        })
                      }
                      className="w-full h-11 px-2.5 rounded-lg border border-dashed border-slate-300 bg-white hover:border-emerald-600 hover:bg-emerald-50/40 flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      {entry.penyerahSignatureDataUrl ? (
                        <img
                          src={entry.penyerahSignatureDataUrl}
                          alt="Tanda tangan penyerah"
                          className="max-h-9 max-w-full object-contain"
                        />
                      ) : (
                        <>
                          <PenTool className="w-3.5 h-3.5 text-slate-400" />
                          <span className="text-[11px] font-medium text-slate-500">
                            Tambah Ttd / Paraf
                          </span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Yang Menerima */}
                  <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase text-slate-700">
                        Yang Menerima ({meta.menerimaLabel})
                      </span>
                      {entry.penerimaSignatureDataUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateHandover(effectiveDay, meta.key, {
                              penerimaStrokes: [],
                              penerimaSignatureDataUrl: '',
                            })
                          }
                          className="text-[10px] font-medium text-rose-600 hover:text-rose-700 cursor-pointer"
                        >
                          Hapus Ttd
                        </button>
                      )}
                    </div>

                    <input
                      type="text"
                      list="kunci-staff-suggestions"
                      value={entry.penerimaNama}
                      onChange={(e) =>
                        onUpdateHandover(effectiveDay, meta.key, {
                          penerimaNama: e.target.value,
                        })
                      }
                      placeholder="Nama petugas"
                      aria-label={`Nama yang menerima ${meta.title}`}
                      className="w-full px-2.5 py-1.5 text-xs text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setSigTarget({
                          day: effectiveDay,
                          handover: meta.key,
                          role: 'penerima',
                          title: `Ttd Yang Menerima (${meta.menerimaLabel}) — Tgl ${effectiveDay}`,
                        })
                      }
                      className="w-full h-11 px-2.5 rounded-lg border border-dashed border-slate-300 bg-white hover:border-emerald-600 hover:bg-emerald-50/40 flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      {entry.penerimaSignatureDataUrl ? (
                        <img
                          src={entry.penerimaSignatureDataUrl}
                          alt="Tanda tangan penerima"
                          className="max-h-9 max-w-full object-contain"
                        />
                      ) : (
                        <>
                          <PenTool className="w-3.5 h-3.5 text-slate-400" />
                          <span className="text-[11px] font-medium text-slate-500">
                            Tambah Ttd / Paraf
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Keterangan */}
                <div className="space-y-1.5">
                  <label
                    htmlFor={`kunci-ket-${effectiveDay}-${meta.key}`}
                    className="block text-[11px] font-semibold text-slate-600"
                  >
                    Keterangan (Opsional)
                  </label>
                  <input
                    id={`kunci-ket-${effectiveDay}-${meta.key}`}
                    type="text"
                    value={entry.keterangan}
                    onChange={(e) =>
                      onUpdateHandover(effectiveDay, meta.key, {
                        keterangan: e.target.value,
                      })
                    }
                    placeholder="Contoh: Kunci lengkap / lemari terkunci aman"
                    className="w-full px-2.5 py-1.5 text-xs text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
                  />
                  <div className="flex flex-wrap gap-1">
                    {QUICK_KETERANGAN.map((txt) => (
                      <button
                        key={txt}
                        type="button"
                        onClick={() =>
                          onUpdateHandover(effectiveDay, meta.key, {
                            keterangan: entry.keterangan === txt ? '' : txt,
                          })
                        }
                        className={`px-2 py-0.5 text-[11px] rounded border cursor-pointer ${
                          entry.keterangan === txt
                            ? 'bg-emerald-700 text-white border-emerald-700 font-semibold'
                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {txt}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Modal Tanda Tangan */}
      {sigTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[1px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="kunci-sig-title"
        >
          <div className="w-full max-w-lg bg-white rounded-2xl border border-slate-200 shadow-xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h3
                  id="kunci-sig-title"
                  className="text-sm font-bold text-slate-950"
                >
                  {sigTarget.title}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tanda tangan langsung tampil di kolom Nama/Ttd pada formulir.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSigTarget(null)}
                aria-label="Tutup jendela tanda tangan"
                className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <SignaturePad
              rowIndex={sigTarget.day}
              strokes={activeSigStrokes}
              onChange={(strokes, dataUrl) => {
                if (sigTarget.role === 'penyerah') {
                  onUpdateHandover(sigTarget.day, sigTarget.handover, {
                    penyerahStrokes: strokes,
                    penyerahSignatureDataUrl: dataUrl,
                  });
                } else {
                  onUpdateHandover(sigTarget.day, sigTarget.handover, {
                    penerimaStrokes: strokes,
                    penerimaSignatureDataUrl: dataUrl,
                  });
                }
              }}
            />

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setSigTarget(null)}
                className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg cursor-pointer"
              >
                Selesai
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Arsip Tersimpan */}
      {showSavedModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[1px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="kunci-saved-title"
        >
          <div className="w-full max-w-2xl max-h-[85vh] bg-white rounded-2xl border border-slate-200 shadow-xl flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
              <div>
                <h3
                  id="kunci-saved-title"
                  className="text-base font-bold text-slate-950"
                >
                  Arsip Serah Terima Kunci Tersimpan ({savedRecords.length})
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Pilih arsip bulanan untuk dimuat kembali atau langsung dicetak.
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
                  placeholder="Cari nama depo farmasi, bulan, atau tahun..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-2.5">
              {filteredSavedRecords.length === 0 ? (
                <div className="text-center py-10 px-4 border border-dashed border-slate-200 rounded-xl">
                  <p className="text-sm font-medium text-slate-700">
                    {savedRecords.length === 0
                      ? 'Belum ada arsip serah terima kunci yang disimpan.'
                      : 'Tidak ada data yang cocok dengan pencarian.'}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Klik tombol Simpan untuk mengarsipkan formulir bulan aktif.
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
                        {rec.depoFarmasi || 'Depo Farmasi'}
                      </p>
                      <p className="text-xs text-slate-600 tabular-nums">
                        Periode:{' '}
                        <span className="font-semibold text-slate-800">
                          {rec.bulan || '-'} {rec.tahun || ''}
                        </span>
                        {' · '}
                        Terisi:{' '}
                        <span className="font-semibold text-slate-800">
                          {rec.filledCount} shift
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

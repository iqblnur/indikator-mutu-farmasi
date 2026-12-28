import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  Copy,
  FileSignature,
  Plus,
  Settings2,
  Trash2,
} from 'lucide-react';
import {
  DateFormatOption,
  MaintenanceMeta,
  MaintenanceRow,
  MaintenanceSavedRecord,
} from '../types/form';
import { formatIndonesianDate } from '../utils/dateFormat';
import { RekapArchiveBar } from './RekapArchiveBar';
import { RowPhotoUploader } from './RowPhotoUploader';
import { SignaturePad } from './SignaturePad';

interface MaintenanceFormEditorProps {
  rows: MaintenanceRow[];
  meta: MaintenanceMeta;
  activeRowId: string | null;
  savedRecords: MaintenanceSavedRecord[];
  saveNotice: string | null;
  onSelectRow: (id: string) => void;
  onUpdateMeta: (partial: Partial<MaintenanceMeta>) => void;
  onAddRow: () => void;
  onUpdateRow: (id: string, partial: Partial<MaintenanceRow>) => void;
  onDeleteRow: (id: string) => void;
  onDuplicateRow: (id: string) => void;
  onMoveRow: (index: number, direction: 'up' | 'down') => void;
  onSaveRecord: () => void;
  onLoadSavedRecord: (id: string, andPrint?: boolean) => void;
  onDeleteSavedRecord: (id: string) => void;
  onClearAllSaved: () => void;
  onPrint: () => void;
}

const PHARMACY_UNIT_SUGGESTIONS = [
  'Depo Farmasi Rawat Jalan',
  'Depo Farmasi Rawat Inap',
  'Depo Farmasi IGD',
  'Depo Farmasi OK (Bedah Sentral)',
  'Depo Farmasi ICU',
  'Gudang Farmasi',
  'Instalasi Farmasi Pusat',
  'Unit Pelayanan Obat Kronis',
];

export function MaintenanceFormEditor({
  rows,
  meta,
  activeRowId,
  savedRecords,
  saveNotice,
  onSelectRow,
  onUpdateMeta,
  onAddRow,
  onUpdateRow,
  onDeleteRow,
  onDuplicateRow,
  onMoveRow,
  onSaveRecord,
  onLoadSavedRecord,
  onDeleteSavedRecord,
  onClearAllSaved,
  onPrint,
}: MaintenanceFormEditorProps) {
  const [showDocSettings, setShowDocSettings] = useState(false);

  const totalPhotos = rows.reduce((sum, r) => sum + (r.photos?.length ?? 0), 0);

  return (
    <div className="space-y-5 pb-10">
      <RekapArchiveBar
        sectionLabel="Rekapan Laporan Maintenance"
        modalTitle="Rekapan Laporan Maintenance"
        modalDescription="Pilih arsip laporan maintenance yang pernah disimpan untuk dimuat kembali atau langsung dicetak."
        emptyLabel="Belum ada rekapan Laporan Maintenance yang disimpan."
        searchPlaceholder="Cari judul, depo/unit farmasi, petugas, atau tanggal..."
        statusSummary={`${rows.length} laporan · ${totalPhotos} foto dokumentasi pada lembar aktif`}
        items={savedRecords.map((rec) => ({
          id: rec.id,
          title: rec.title,
          subtitleLine: rec.picName
            ? `${rec.summaryUnits} · Petugas: ${rec.picName}`
            : rec.summaryUnits,
          metaLine: `Tanggal: ${rec.dateRange} · ${rec.rowCount} laporan · ${rec.photoCount} foto`,
          savedAt: rec.savedAt,
          searchText: `${rec.picName} ${rec.dateRange} ${rec.summaryUnits}`,
        }))}
        saveNotice={saveNotice}
        onSave={onSaveRecord}
        onLoad={onLoadSavedRecord}
        onDelete={onDeleteSavedRecord}
        onClearAll={onClearAllSaved}
        onPrint={onPrint}
      />

      {/* Pengaturan Judul & Format Tanggal */}
      <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <button
          type="button"
          onClick={() => setShowDocSettings((prev) => !prev)}
          className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50/80 transition-colors cursor-pointer"
          aria-expanded={showDocSettings}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Settings2 className="w-4 h-4 text-emerald-700 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-slate-900 truncate">
                Pengaturan Judul &amp; Format Tanggal
              </h2>
              <p className="text-xs text-slate-500 truncate">
                {meta.title || 'LAPORAN MAINTENANCE DEPO / UNIT FARMASI'} · Format{' '}
                {meta.dateFormat}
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
          <div className="px-4 pb-4 pt-3 border-t border-slate-100 space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="sm:col-span-2">
                <label
                  htmlFor="maint-doc-title"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Judul Dokumen (di bawah Kop Surat)
                </label>
                <input
                  id="maint-doc-title"
                  type="text"
                  value={meta.title}
                  onChange={(e) => onUpdateMeta({ title: e.target.value })}
                  placeholder="LAPORAN MAINTENANCE DEPO / UNIT FARMASI"
                  className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="maint-date-format"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Format Tampilan Tanggal
                </label>
                <select
                  id="maint-date-format"
                  value={meta.dateFormat}
                  onChange={(e) =>
                    onUpdateMeta({
                      dateFormat: e.target.value as DateFormatOption,
                    })
                  }
                  className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
                >
                  <option value="dd/MM/yyyy">30/11/2026 (Angka ringkas)</option>
                  <option value="dd MMM yyyy">30 Nov 2026 (Bulan singkat)</option>
                  <option value="dd MMMM yyyy">
                    30 November 2026 (Bulan lengkap)
                  </option>
                </select>
              </div>
            </div>
          </div>
        )}
      </section>

      <datalist id="rsba-maintenance-unit-suggestions">
        {PHARMACY_UNIT_SUGGESTIONS.map((unit) => (
          <option key={unit} value={unit} />
        ))}
      </datalist>

      {/* Daftar Isian Maintenance */}
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-4 px-0.5">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Isian Laporan Maintenance
            </h2>
            <p className="text-xs text-slate-500 tabular-nums">
              {rows.length} laporan · Siap diunduh ke Word &amp; PDF
            </p>
          </div>
          <button
            type="button"
            onClick={onAddRow}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Laporan</span>
          </button>
        </div>

        {rows.length === 0 ? (
          <div className="bg-white rounded-xl border border-dashed border-slate-300 p-8 text-center space-y-3">
            <p className="text-sm font-medium text-slate-700">
              Belum ada laporan maintenance yang diisi.
            </p>
            <button
              type="button"
              onClick={onAddRow}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Laporan Pertama</span>
            </button>
          </div>
        ) : (
          rows.map((row, index) => {
            const isActive = activeRowId === row.id;

            return (
              <article
                key={row.id}
                id={`maintenance-row-${row.id}`}
                onClick={() => onSelectRow(row.id)}
                className={`bg-white rounded-xl border transition-colors p-4 space-y-4 ${
                  isActive
                    ? 'border-emerald-700 ring-1 ring-emerald-700/20'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                {/* Header Baris */}
                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                  <div className="flex items-center gap-2 min-w-0 text-xs">
                    <span className="font-mono font-semibold text-slate-900 tabular-nums shrink-0">
                      Laporan {String(index + 1).padStart(2, '0')}
                    </span>
                    {row.pharmacyUnit.trim() && (
                      <>
                        <span className="text-slate-300" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-slate-600 truncate">
                          {row.pharmacyUnit}
                        </span>
                      </>
                    )}
                    {row.date && (
                      <>
                        <span
                          className="text-slate-300 hidden sm:inline"
                          aria-hidden="true"
                        >
                          ·
                        </span>
                        <span className="text-slate-500 tabular-nums hidden sm:inline shrink-0">
                          {formatIndonesianDate(row.date, meta.dateFormat)}
                        </span>
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onMoveRow(index, 'up');
                      }}
                      disabled={index === 0}
                      title="Pindah ke atas"
                      className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-30 disabled:pointer-events-none rounded-md transition-colors cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onMoveRow(index, 'down');
                      }}
                      disabled={index === rows.length - 1}
                      title="Pindah ke bawah"
                      className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-30 disabled:pointer-events-none rounded-md transition-colors cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDuplicateRow(row.id);
                      }}
                      title="Duplikat laporan ini"
                      className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteRow(row.id);
                      }}
                      title="Hapus laporan ini"
                      className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* 1. Tanggal & 2. Nama Depo / Unit Farmasi */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
                  <div className="sm:col-span-5">
                    <label
                      htmlFor={`maint-date-${row.id}`}
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Tanggal
                    </label>
                    <input
                      id={`maint-date-${row.id}`}
                      type="date"
                      value={row.date}
                      onChange={(e) =>
                        onUpdateRow(row.id, { date: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
                    />
                  </div>

                  <div className="sm:col-span-7">
                    <label
                      htmlFor={`maint-unit-${row.id}`}
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Nama Depo / Unit Farmasi
                    </label>
                    <input
                      id={`maint-unit-${row.id}`}
                      type="text"
                      list="rsba-maintenance-unit-suggestions"
                      value={row.pharmacyUnit}
                      onChange={(e) =>
                        onUpdateRow(row.id, { pharmacyUnit: e.target.value })
                      }
                      placeholder="Contoh: Depo Farmasi Rawat Jalan"
                      className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
                    />
                  </div>
                </div>

                {/* 3. Laporan Maintenance */}
                <div>
                  <label
                    htmlFor={`maint-report-${row.id}`}
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Laporan Maintenance
                  </label>
                  <textarea
                    id={`maint-report-${row.id}`}
                    rows={4}
                    value={row.maintenanceReport}
                    onChange={(e) =>
                      onUpdateRow(row.id, { maintenanceReport: e.target.value })
                    }
                    placeholder="Tuliskan detail kegiatan, pengecekan, atau perbaikan maintenance..."
                    className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg leading-relaxed resize-y focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
                  />
                </div>

                {/* 4. Catatan (Opsional) */}
                <div>
                  <label
                    htmlFor={`maint-catatan-${row.id}`}
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Catatan (Opsional)
                  </label>
                  <textarea
                    id={`maint-catatan-${row.id}`}
                    rows={2}
                    value={row.catatan ?? ''}
                    onChange={(e) =>
                      onUpdateRow(row.id, { catatan: e.target.value })
                    }
                    placeholder="Tambahkan catatan tindak lanjut, kendala, atau keterangan tambahan..."
                    className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg leading-relaxed resize-y focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
                  />
                </div>

                {/* 5. Tambahkan Foto (Maks. 2) */}
                <RowPhotoUploader
                  rowId={`maint-${row.id}`}
                  photos={row.photos ?? []}
                  onChange={(photos) => onUpdateRow(row.id, { photos })}
                  label="Tambahkan Foto (Maks. 2)"
                  maxPhotos={2}
                />
              </article>
            );
          })
        )}

        {rows.length > 0 && (
          <button
            type="button"
            onClick={onAddRow}
            className="w-full py-3 px-4 border border-dashed border-slate-300 hover:border-emerald-700 bg-white/70 hover:bg-emerald-50/40 rounded-xl text-sm font-semibold text-slate-700 hover:text-emerald-800 flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Laporan Berikutnya</span>
          </button>
        )}
      </div>

      {/* Blok Paraf & Nama Tunggal untuk Seluruh Halaman */}
      <section className="bg-white rounded-xl border border-slate-200 p-4 space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <FileSignature className="w-4 h-4 text-emerald-700 shrink-0" />
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Paraf &amp; Nama
            </h2>
            <p className="text-xs text-slate-500">
              Ditampilkan satu kali pada bagian kanan bawah halaman laporan
            </p>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Paraf
          </label>
          <SignaturePad
            strokes={meta.strokes}
            rowIndex={0}
            onChange={(strokes, signatureDataUrl) =>
              onUpdateMeta({ strokes, signatureDataUrl })
            }
          />
        </div>

        <div>
          <label
            htmlFor="maint-pic-name"
            className="block text-xs font-semibold text-slate-700 mb-1"
          >
            Nama
          </label>
          <input
            id="maint-pic-name"
            type="text"
            value={meta.picName}
            onChange={(e) => onUpdateMeta({ picName: e.target.value })}
            placeholder="Contoh: Ahmad Fauzi / apt. Rina Kartika, S.Farm"
            className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
          />
        </div>
      </section>
    </div>
  );
}

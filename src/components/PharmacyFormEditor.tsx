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
  PharmacyFindingRow,
  PharmacyLetterMeta,
  PharmacySavedRecord,
} from '../types/form';
import { formatIndonesianDate } from '../utils/dateFormat';
import { RekapArchiveBar } from './RekapArchiveBar';
import { RowPhotoUploader } from './RowPhotoUploader';
import { SignaturePad } from './SignaturePad';

interface PharmacyFormEditorProps {
  rows: PharmacyFindingRow[];
  meta: PharmacyLetterMeta;
  activeRowId: string | null;
  savedRecords: PharmacySavedRecord[];
  saveNotice: string | null;
  onSelectRow: (id: string) => void;
  onUpdateMeta: (partial: Partial<PharmacyLetterMeta>) => void;
  onAddRow: () => void;
  onUpdateRow: (id: string, partial: Partial<PharmacyFindingRow>) => void;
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

export function PharmacyFormEditor({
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
}: PharmacyFormEditorProps) {
  const [showDocSettings, setShowDocSettings] = useState(false);

  const totalPhotos = rows.reduce((sum, r) => sum + (r.photos?.length ?? 0), 0);

  return (
    <div className="space-y-5 pb-10">
      <RekapArchiveBar
        sectionLabel="Rekapan Penyimpanan Temuan Depo Farmasi"
        modalTitle="Rekapan Temuan Depo Farmasi"
        modalDescription="Pilih rekapan temuan depo/unit farmasi yang tersimpan untuk dimuat kembali atau langsung dicetak."
        emptyLabel="Belum ada rekapan Temuan Depo Farmasi yang disimpan."
        searchPlaceholder="Cari judul, nama depo/unit farmasi, atau tanggal..."
        statusSummary={`${rows.length} temuan · ${totalPhotos} foto dokumentasi pada lembar aktif`}
        items={savedRecords.map((rec) => ({
          id: rec.id,
          title: rec.title,
          subtitleLine: rec.summaryUnits,
          metaLine: `Tanggal: ${rec.dateRange} · ${rec.rowCount} baris · ${rec.photoCount} foto`,
          savedAt: rec.savedAt,
          searchText: `${rec.letterDate} ${rec.dateRange} ${rec.summaryUnits}`,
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
                {meta.title || 'DAFTAR TEMUAN SUBSTANDAR PELAYANAN FARMASI'} · Format{' '}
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
                  htmlFor="pharm-doc-title"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Judul Dokumen (di bawah Kop Surat)
                </label>
                <input
                  id="pharm-doc-title"
                  type="text"
                  value={meta.title}
                  onChange={(e) => onUpdateMeta({ title: e.target.value })}
                  placeholder="DAFTAR TEMUAN SUBSTANDAR PELAYANAN FARMASI"
                  className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
                />
              </div>

              <div>
                <label
                  htmlFor="pharm-date-format"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Format Tampilan Tanggal
                </label>
                <select
                  id="pharm-date-format"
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

              <div>
                <label
                  htmlFor="pharm-sign-date"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Tanggal Pengesahan (Kanan Bawah)
                </label>
                <input
                  id="pharm-sign-date"
                  type="date"
                  value={meta.letterDate}
                  onChange={(e) => onUpdateMeta({ letterDate: e.target.value })}
                  className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
                />
              </div>
            </div>
          </div>
        )}
      </section>

      <datalist id="rsba-pharmacy-unit-suggestions">
        {PHARMACY_UNIT_SUGGESTIONS.map((unit) => (
          <option key={unit} value={unit} />
        ))}
      </datalist>

      {/* Daftar Baris Temuan Farmasi */}
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-4 px-0.5">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Isian Temuan Depo / Unit Farmasi
            </h2>
            <p className="text-xs text-slate-500 tabular-nums">
              {rows.length} isian · Ditampilkan ke bawah rapi pada pratinjau
            </p>
          </div>
          <button
            type="button"
            onClick={onAddRow}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Isian</span>
          </button>
        </div>

        {rows.length === 0 ? (
          <div className="bg-white rounded-xl border border-dashed border-slate-300 p-8 text-center space-y-3">
            <p className="text-sm font-medium text-slate-700">
              Belum ada isian temuan depo / unit farmasi.
            </p>
            <button
              type="button"
              onClick={onAddRow}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Isian Pertama</span>
            </button>
          </div>
        ) : (
          rows.map((row, index) => {
            const isActive = activeRowId === row.id;

            return (
              <article
                key={row.id}
                id={`pharmacy-row-${row.id}`}
                onClick={() => onSelectRow(row.id)}
                className={`bg-white rounded-xl border transition-colors p-4 space-y-4 ${
                  isActive
                    ? 'border-emerald-700 ring-1 ring-emerald-700/20'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                {/* Header Isian */}
                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                  <div className="flex items-center gap-2 min-w-0 text-xs">
                    <span className="font-mono font-semibold text-slate-900 tabular-nums shrink-0">
                      Isian {String(index + 1).padStart(2, '0')}
                    </span>
                    {index === 0 ? (
                      <>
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
                      </>
                    ) : (
                      row.findings.trim() && (
                        <>
                          <span className="text-slate-300" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-slate-600 truncate">
                            {row.findings}
                          </span>
                        </>
                      )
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
                      title="Duplikat isian ini"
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
                      title="Hapus isian ini"
                      className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Tanggal & Depo / Unit Farmasi hanya pada baris pertama */}
                {index === 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
                    <div className="sm:col-span-5">
                      <label
                        htmlFor={`pharm-date-${row.id}`}
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        Tanggal
                      </label>
                      <input
                        id={`pharm-date-${row.id}`}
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
                        htmlFor={`pharm-unit-${row.id}`}
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        Depo Farmasi / Unit Farmasi
                      </label>
                      <input
                        id={`pharm-unit-${row.id}`}
                        type="text"
                        list="rsba-pharmacy-unit-suggestions"
                        value={row.pharmacyUnit}
                        onChange={(e) =>
                          onUpdateRow(row.id, { pharmacyUnit: e.target.value })
                        }
                        placeholder="Contoh: Depo Farmasi Rawat Jalan"
                        className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
                      />
                    </div>
                  </div>
                )}

                {/* Temuan */}
                <div>
                  <label
                    htmlFor={`pharm-findings-${row.id}`}
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Temuan
                  </label>
                  <textarea
                    id={`pharm-findings-${row.id}`}
                    rows={3}
                    value={row.findings}
                    onChange={(e) =>
                      onUpdateRow(row.id, { findings: e.target.value })
                    }
                    placeholder="Tuliskan detail temuan di depo/unit farmasi..."
                    className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg leading-relaxed resize-y focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
                  />
                </div>

                {/* Upload Gambar di bawah Temuan */}
                <RowPhotoUploader
                  rowId={`pharm-${row.id}`}
                  photos={row.photos ?? []}
                  onChange={(photos) => onUpdateRow(row.id, { photos })}
                  label="Gambar di Bawah Temuan (Opsional)"
                />

                {/* Rencana Tindak Lanjut */}
                <div>
                  <label
                    htmlFor={`pharm-followup-${row.id}`}
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Rencana Tindak Lanjut
                  </label>
                  <textarea
                    id={`pharm-followup-${row.id}`}
                    rows={2}
                    value={row.followUpPlan}
                    onChange={(e) =>
                      onUpdateRow(row.id, { followUpPlan: e.target.value })
                    }
                    placeholder="Langkah perbaikan / tindak lanjut yang akan dilakukan..."
                    className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg leading-relaxed resize-y focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
                  />
                </div>

                {/* Estimasi Waktu & Sanksi */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor={`pharm-est-${row.id}`}
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Estimasi Waktu
                    </label>
                    <input
                      id={`pharm-est-${row.id}`}
                      type="text"
                      value={row.estimatedTime}
                      onChange={(e) =>
                        onUpdateRow(row.id, { estimatedTime: e.target.value })
                      }
                      placeholder="Contoh: 3 Hari Kerja / 05 Des 2026"
                      className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={`pharm-sanction-${row.id}`}
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Sanksi
                    </label>
                    <input
                      id={`pharm-sanction-${row.id}`}
                      type="text"
                      value={row.sanction}
                      onChange={(e) =>
                        onUpdateRow(row.id, { sanction: e.target.value })
                      }
                      placeholder="Contoh: Teguran Lisan / Peringatan Tertulis"
                      className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
                    />
                  </div>
                </div>

                {/* Keterangan */}
                <div>
                  <label
                    htmlFor={`pharm-notes-${row.id}`}
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Keterangan
                  </label>
                  <textarea
                    id={`pharm-notes-${row.id}`}
                    rows={2}
                    value={row.notes}
                    onChange={(e) =>
                      onUpdateRow(row.id, { notes: e.target.value })
                    }
                    placeholder="Catatan tambahan atau status verifikasi..."
                    className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg leading-relaxed resize-y focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
                  />
                </div>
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
            <span>Tambah Isian Berikutnya</span>
          </button>
        )}
      </div>

      {/* Blok Tanda Tangan Apoteker Penanggung Jawab (Kanan Bawah) */}
      <section className="bg-white rounded-xl border border-slate-200 p-4 space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <FileSignature className="w-4 h-4 text-emerald-700 shrink-0" />
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Tanda Tangan Apoteker Penanggung Jawab
            </h2>
            <p className="text-xs text-slate-500">
              Ditampilkan pada bagian kanan bawah dokumen
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label
              htmlFor="pharm-sign-location"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Kota / Tempat
            </label>
            <input
              id="pharm-sign-location"
              type="text"
              value={meta.location}
              onChange={(e) => onUpdateMeta({ location: e.target.value })}
              placeholder="Purwakarta"
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
            />
          </div>

          <div>
            <label
              htmlFor="pharm-sign-title"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Jabatan Penandatangan
            </label>
            <input
              id="pharm-sign-title"
              type="text"
              value={meta.pharmacistTitle}
              onChange={(e) =>
                onUpdateMeta({ pharmacistTitle: e.target.value })
              }
              placeholder="Apoteker Penanggung Jawab,"
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="pharm-sign-name"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Nama Apoteker Penanggung Jawab
            </label>
            <input
              id="pharm-sign-name"
              type="text"
              value={meta.pharmacistName}
              onChange={(e) => onUpdateMeta({ pharmacistName: e.target.value })}
              placeholder="Contoh: apt. Rina Kartika, S.Farm"
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Tanda Tangan Apoteker Penanggung Jawab
          </label>
          <SignaturePad
            strokes={meta.pharmacistStrokes}
            rowIndex={0}
            onChange={(pharmacistStrokes, pharmacistSignatureDataUrl) =>
              onUpdateMeta({ pharmacistStrokes, pharmacistSignatureDataUrl })
            }
          />
        </div>
      </section>
    </div>
  );
}

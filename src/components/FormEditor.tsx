import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  Copy,
  Plus,
  Settings2,
  Trash2,
} from 'lucide-react';
import {
  DateFormatOption,
  DocumentMeta,
  FindingRow,
  RoomSavedRecord,
} from '../types/form';
import { formatIndonesianDate } from '../utils/dateFormat';
import { RekapArchiveBar } from './RekapArchiveBar';
import { RowPhotoUploader } from './RowPhotoUploader';
import { SignaturePad } from './SignaturePad';

interface FormEditorProps {
  rows: FindingRow[];
  meta: DocumentMeta;
  activeRowId: string | null;
  savedRecords: RoomSavedRecord[];
  saveNotice: string | null;
  onSelectRow: (id: string) => void;
  onUpdateMeta: (partial: Partial<DocumentMeta>) => void;
  onAddRow: () => void;
  onUpdateRow: (id: string, partial: Partial<FindingRow>) => void;
  onDeleteRow: (id: string) => void;
  onDuplicateRow: (id: string) => void;
  onMoveRow: (index: number, direction: 'up' | 'down') => void;
  onCopySignatureFromPrevious: (index: number) => void;
  onSaveRecord: () => void;
  onLoadSavedRecord: (id: string, andPrint?: boolean) => void;
  onDeleteSavedRecord: (id: string) => void;
  onClearAllSaved: () => void;
  onPrint: () => void;
}

const HOSPITAL_ROOM_SUGGESTIONS = [
  'IGD (Instalasi Gawat Darurat)',
  'ICU / ICCU',
  'NICU / PICU',
  'Poli Umum',
  'Poli Penyakit Dalam',
  'Poli Anak',
  'Poli Bedah',
  'Poli Kebidanan & Kandungan',
  'Ruang Rawat Inap Mawar',
  'Ruang Rawat Inap Melati',
  'Ruang Rawat Inap Anggrek',
  'Ruang Rawat Inap Kenanga',
  'Ruang Operasi (OK)',
  'Instalasi Farmasi',
  'Laboratorium Patologi Klinik',
  'Instalasi Radiologi',
  'Instalasi Gizi',
  'CSSD & Laundry',
  'IPSRS',
  'Rekam Medis',
];

export function FormEditor({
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
  onCopySignatureFromPrevious,
  onSaveRecord,
  onLoadSavedRecord,
  onDeleteSavedRecord,
  onClearAllSaved,
  onPrint,
}: FormEditorProps) {
  const [showDocSettings, setShowDocSettings] = useState(false);

  const totalPhotos = rows.reduce((sum, r) => sum + (r.photos?.length ?? 0), 0);

  return (
    <div className="space-y-5 pb-10">
      <RekapArchiveBar
        sectionLabel="Rekapan Penyimpanan Temuan Ruangan"
        modalTitle="Rekapan Temuan Ruangan"
        modalDescription="Pilih rekapan yang pernah disimpan untuk dimuat kembali ke formulir atau langsung dicetak."
        emptyLabel="Belum ada rekapan Temuan Ruangan yang disimpan."
        searchPlaceholder="Cari judul, nama ruangan, atau tanggal temuan..."
        statusSummary={`${rows.length} baris temuan · ${totalPhotos} foto dokumentasi pada lembar aktif`}
        items={savedRecords.map((rec) => ({
          id: rec.id,
          title: rec.title,
          subtitleLine: rec.summaryRooms,
          metaLine: `Tanggal: ${rec.dateRange} · ${rec.rowCount} baris · ${rec.photoCount} foto`,
          savedAt: rec.savedAt,
          searchText: `${rec.subtitle} ${rec.dateRange} ${rec.summaryRooms}`,
        }))}
        saveNotice={saveNotice}
        onSave={onSaveRecord}
        onLoad={onLoadSavedRecord}
        onDelete={onDeleteSavedRecord}
        onClearAll={onClearAllSaved}
        onPrint={onPrint}
      />

      {/* Pengaturan Kop & Judul Dokumen */}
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
                Pengaturan Judul & Format Dokumen
              </h2>
              <p className="text-xs text-slate-500 truncate">
                {meta.title || 'DAFTAR TEMUAN SUBSTANDAR'} · Format tanggal {meta.dateFormat}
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
          <div className="px-4 pb-4 pt-2 border-t border-slate-100 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="sm:col-span-2">
                <label
                  htmlFor="doc-title"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Judul Formulir (di bawah Kop Surat)
                </label>
                <input
                  id="doc-title"
                  type="text"
                  value={meta.title}
                  onChange={(e) => onUpdateMeta({ title: e.target.value })}
                  placeholder="Contoh: DAFTAR TEMUAN SUBSTANDAR"
                  className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
                />
              </div>

              <div>
                <label
                  htmlFor="doc-subtitle"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Subjudul / Unit / Periode (Opsional)
                </label>
                <input
                  id="doc-subtitle"
                  type="text"
                  value={meta.subtitle}
                  onChange={(e) => onUpdateMeta({ subtitle: e.target.value })}
                  placeholder="Contoh: Monitoring Kebersihan & Sarana"
                  className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
                />
              </div>

              <div>
                <label
                  htmlFor="doc-number"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Nomor Dokumen (Opsional)
                </label>
                <input
                  id="doc-number"
                  type="text"
                  value={meta.documentNumber}
                  onChange={(e) => onUpdateMeta({ documentNumber: e.target.value })}
                  placeholder="Contoh: FM-RSBA-01/2026"
                  className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
                />
              </div>

              <div>
                <label
                  htmlFor="doc-date-format"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Format Tampilan Tanggal
                </label>
                <select
                  id="doc-date-format"
                  value={meta.dateFormat}
                  onChange={(e) =>
                    onUpdateMeta({ dateFormat: e.target.value as DateFormatOption })
                  }
                  className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
                >
                  <option value="dd/MM/yyyy">30/11/2026 (Angka ringkas)</option>
                  <option value="dd MMM yyyy">30 Nov 2026 (Bulan singkat)</option>
                  <option value="dd MMMM yyyy">30 November 2026 (Bulan lengkap)</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="doc-blank-rows"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Baris Kosong Tambahan di Pratinjau
                </label>
                <select
                  id="doc-blank-rows"
                  value={meta.extraBlankRows}
                  onChange={(e) =>
                    onUpdateMeta({ extraBlankRows: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
                >
                  <option value={0}>0 baris (Persis sesuai data diisi)</option>
                  <option value={1}>+1 baris kosong</option>
                  <option value={2}>+2 baris kosong</option>
                  <option value={3}>+3 baris kosong</option>
                  <option value={5}>+5 baris kosong</option>
                </select>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={meta.showSignOff}
                  onChange={(e) => onUpdateMeta({ showSignOff: e.target.checked })}
                  className="w-4 h-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
                />
                <span className="text-xs font-medium text-slate-700">
                  Tampilkan blok tanda tangan pengesahan di bagian bawah dokumen
                </span>
              </label>

              {meta.showSignOff && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Kota / Lokasi
                    </label>
                    <input
                      type="text"
                      value={meta.signOffLocation}
                      onChange={(e) =>
                        onUpdateMeta({ signOffLocation: e.target.value })
                      }
                      placeholder="Purwakarta"
                      className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Jabatan Penandatangan
                    </label>
                    <input
                      type="text"
                      value={meta.signOffRole}
                      onChange={(e) => onUpdateMeta({ signOffRole: e.target.value })}
                      placeholder="Petugas Pemeriksa,"
                      className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Nama Lengkap & Gelar
                    </label>
                    <input
                      type="text"
                      value={meta.signOffName}
                      onChange={(e) => onUpdateMeta({ signOffName: e.target.value })}
                      placeholder="dr. / Ns. ..."
                      className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      NIP / NRP (Opsional)
                    </label>
                    <input
                      type="text"
                      value={meta.signOffNip}
                      onChange={(e) => onUpdateMeta({ signOffNip: e.target.value })}
                      placeholder="19850101 201001 1 001"
                      className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Datalist untuk saran nama ruangan */}
      <datalist id="rsba-room-suggestions">
        {HOSPITAL_ROOM_SUGGESTIONS.map((room) => (
          <option key={room} value={room} />
        ))}
      </datalist>

      {/* Daftar Baris Form */}
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-4 px-0.5">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Isian Baris Formulir
            </h2>
            <p className="text-xs text-slate-500 tabular-nums">
              {rows.length} baris terdaftar · Perubahan tampil otomatis di pratinjau
            </p>
          </div>
          <button
            type="button"
            onClick={onAddRow}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Baris</span>
          </button>
        </div>

        {rows.length === 0 ? (
          <div className="bg-white rounded-xl border border-dashed border-slate-300 p-8 text-center space-y-3">
            <p className="text-sm font-medium text-slate-700">
              Belum ada baris temuan pada formulir ini.
            </p>
            <p className="text-xs text-slate-500">
              Tambahkan baris baru untuk mulai mengisi tanggal, nama ruangan, temuan, dan paraf tanda tangan.
            </p>
            <button
              type="button"
              onClick={onAddRow}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Baris Pertama</span>
            </button>
          </div>
        ) : (
          rows.map((row, index) => {
            const isActive = activeRowId === row.id;
            const prevHasSignature =
              index > 0 && rows[index - 1].strokes.length > 0;

            return (
              <article
                key={row.id}
                id={`form-row-${row.id}`}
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
                      Baris {String(index + 1).padStart(2, '0')}
                    </span>
                    {row.roomName.trim() && (
                      <>
                        <span className="text-slate-300" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-slate-600 truncate">
                          {row.roomName}
                        </span>
                      </>
                    )}
                    {row.date && (
                      <>
                        <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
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
                      aria-label={`Pindah baris ${index + 1} ke atas`}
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
                      aria-label={`Pindah baris ${index + 1} ke bawah`}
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
                      title="Duplikat baris ini"
                      aria-label={`Duplikat baris ${index + 1}`}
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
                      title="Hapus baris ini"
                      aria-label={`Hapus baris ${index + 1}`}
                      className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Tanggal & Nama Ruangan */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
                  <div className="sm:col-span-5">
                    <label
                      htmlFor={`date-${row.id}`}
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Tanggal
                    </label>
                    <input
                      id={`date-${row.id}`}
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
                      htmlFor={`room-${row.id}`}
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Nama Ruangan
                    </label>
                    <input
                      id={`room-${row.id}`}
                      type="text"
                      list="rsba-room-suggestions"
                      value={row.roomName}
                      onChange={(e) =>
                        onUpdateRow(row.id, { roomName: e.target.value })
                      }
                      placeholder="Contoh: Ruang Rawat Inap Mawar / IGD"
                      className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
                    />
                  </div>
                </div>

                {/* Temuan */}
                <div>
                  <label
                    htmlFor={`findings-${row.id}`}
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Temuan
                  </label>
                  <textarea
                    id={`findings-${row.id}`}
                    rows={3}
                    value={row.findings}
                    onChange={(e) =>
                      onUpdateRow(row.id, { findings: e.target.value })
                    }
                    placeholder="Tuliskan detail temuan di ruangan ini (mendukung beberapa baris teks)..."
                    className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg leading-relaxed resize-y focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
                  />
                </div>

                {/* Upload Foto di bawah Temuan */}
                <RowPhotoUploader
                  rowId={row.id}
                  photos={row.photos ?? []}
                  onChange={(photos) => onUpdateRow(row.id, { photos })}
                />

                {/* Paraf Tanda Tangan */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Paraf (Tanda Tangan)
                  </label>
                  <SignaturePad
                    strokes={row.strokes}
                    rowIndex={index}
                    canCopyPrevious={prevHasSignature}
                    onCopyPrevious={() => onCopySignatureFromPrevious(index)}
                    onChange={(strokes, signatureDataUrl) =>
                      onUpdateRow(row.id, { strokes, signatureDataUrl })
                    }
                  />
                </div>

                {/* Nama Kepala Ruangan di bawah Paraf */}
                <div>
                  <label
                    htmlFor={`room-head-${row.id}`}
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Nama Kepala Ruangan
                  </label>
                  <input
                    id={`room-head-${row.id}`}
                    type="text"
                    value={row.roomHeadName ?? ''}
                    onChange={(e) =>
                      onUpdateRow(row.id, { roomHeadName: e.target.value })
                    }
                    placeholder="Contoh: Ns. Siti Aminah, S.Kep"
                    className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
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
            <span>Tambah Baris Berikutnya</span>
          </button>
        )}
      </div>
    </div>
  );
}

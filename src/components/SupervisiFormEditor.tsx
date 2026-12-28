import React, { useMemo, useState } from 'react';
import {
  Camera,
  CheckCheck,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Eraser,
  FileSignature,
  History,
  Image as ImageIcon,
  Plus,
  Printer,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { DEFAULT_RKK_MASTER_STAFF } from '../data/rkkMasterData';
import {
  getSupervisiBannerTitle,
  getSupervisiSections,
  SUPERVISI_DEPO_UNIT_SUGGESTIONS,
  SUPERVISI_UNIT_SUGGESTIONS,
} from '../data/supervisiQuestions';
import {
  SupervisiAnswer,
  SupervisiAspectItem,
  SupervisiFormData,
  SupervisiMode,
  SupervisiSavedRecord,
  SupervisiSectionId,
} from '../types/form';
import { formatIndonesianDate } from '../utils/dateFormat';
import { RowPhotoUploader } from './RowPhotoUploader';
import { SignaturePad } from './SignaturePad';

interface SupervisiFormEditorProps {
  mode: SupervisiMode;
  onChangeMode: (mode: SupervisiMode) => void;
  data: SupervisiFormData;
  activeItemId: string | null;
  savedRecords: SupervisiSavedRecord[];
  saveNotice: string | null;
  onSelectItem: (id: string) => void;
  onUpdateData: (partial: Partial<SupervisiFormData>) => void;
  onUpdateItem: (id: string, partial: Partial<SupervisiAspectItem>) => void;
  onSaveRecord: () => void;
  onLoadSavedRecord: (record: SupervisiSavedRecord, andPrint?: boolean) => void;
  onDeleteSavedRecord: (id: string) => void;
  onClearAllSaved: () => void;
  onPrint: () => void;
}

const RUANGAN_ANSWER_OPTIONS: { value: SupervisiAnswer; label: string }[] = [
  { value: 'YA', label: 'YA' },
  { value: 'TIDAK', label: 'TIDAK' },
  { value: '', label: 'Kosong' },
];

const DEPO_QUICK_OPTIONS: { value: SupervisiAnswer; label: string }[] = [
  { value: 'Ya', label: 'Ya' },
  { value: 'Tidak', label: 'Tidak' },
  { value: 'Ada', label: 'Ada' },
  { value: '-', label: '-' },
  { value: '', label: 'Kosong' },
];

export function SupervisiFormEditor({
  mode,
  onChangeMode,
  data,
  activeItemId,
  savedRecords,
  saveNotice,
  onSelectItem,
  onUpdateData,
  onUpdateItem,
  onSaveRecord,
  onLoadSavedRecord,
  onDeleteSavedRecord,
  onClearAllSaved,
  onPrint,
}: SupervisiFormEditorProps) {
  const [expandedPhotoIds, setExpandedPhotoIds] = useState<
    Record<string, boolean>
  >({});
  const [expandedNoteIds, setExpandedNoteIds] = useState<
    Record<string, boolean>
  >({});
  const [showSignatures, setShowSignatures] = useState(false);
  const [showSavedModal, setShowSavedModal] = useState(false);
  const [savedSearch, setSavedSearch] = useState('');
  const [savedModeFilter, setSavedModeFilter] = useState<'ALL' | SupervisiMode>(
    'ALL'
  );
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const sections = useMemo(() => getSupervisiSections(mode), [mode]);
  const isDepoMode = mode === 'depo';

  const filteredSavedRecords = useMemo(() => {
    const q = savedSearch.trim().toLowerCase();
    return savedRecords.filter((rec) => {
      if (savedModeFilter !== 'ALL' && rec.mode !== savedModeFilter) {
        return false;
      }
      if (!q) return true;
      return (
        rec.namaUnit.toLowerCase().includes(q) ||
        rec.petugasMensupervisi.toLowerCase().includes(q) ||
        rec.petugasDisupervisi.toLowerCase().includes(q) ||
        rec.tanggalSupervisi.includes(q)
      );
    });
  }, [savedRecords, savedModeFilter, savedSearch]);

  const stats = useMemo(() => {
    const total = data.items.length;
    const answered = data.items.filter((i) => i.hasil.trim() !== '').length;
    const yaCount = data.items.filter((i) =>
      i.hasil.trim().toLowerCase().startsWith('ya')
    ).length;
    const tidakCount = data.items.filter((i) =>
      i.hasil.trim().toLowerCase().startsWith('tidak')
    ).length;
    const photoCount = data.items.reduce(
      (acc, i) => acc + (i.photos?.length ?? 0),
      0
    );
    return { total, answered, yaCount, tidakCount, photoCount };
  }, [data.items]);

  const handleSetSectionAnswer = (
    sectionId: SupervisiSectionId,
    hasil: SupervisiAnswer
  ) => {
    onUpdateData({
      items: data.items.map((item) =>
        item.section === sectionId ? { ...item, hasil } : item
      ),
    });
  };

  const handleAddCustomItem = (sectionId: SupervisiSectionId) => {
    const sectionCount = data.items.filter(
      (item) => item.section === sectionId
    ).length;
    const newItem: SupervisiAspectItem = {
      id: `custom-${sectionId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      section: sectionId,
      no: sectionCount + 1,
      aspek: 'Aspek penilaian tambahan...',
      supportsPhotoHint: true,
      isCustom: true,
      hasil: '',
      catatan: '',
      photos: [],
    };
    onUpdateData({
      items: [...data.items, newItem],
    });
    onSelectItem(newItem.id);
  };

  const handleDeleteCustomItem = (
    itemId: string,
    sectionId: SupervisiSectionId
  ) => {
    const filtered = data.items.filter((item) => item.id !== itemId);
    let seq = 1;
    const renumbered = filtered.map((item) => {
      if (item.section !== sectionId) return item;
      const updated = { ...item, no: seq };
      seq += 1;
      return updated;
    });
    onUpdateData({ items: renumbered });
  };

  const unitSuggestions = isDepoMode
    ? SUPERVISI_DEPO_UNIT_SUGGESTIONS
    : SUPERVISI_UNIT_SUGGESTIONS;

  return (
    <div className="space-y-6 pb-10">
      <datalist id="supervisi-unit-suggestions">
        {unitSuggestions.map((unit) => (
          <option key={unit} value={unit} />
        ))}
      </datalist>

      <datalist id="supervisi-staff-suggestions">
        {DEFAULT_RKK_MASTER_STAFF.map((staff) => (
          <option key={staff.id} value={staff.nama}>
            {staff.role}
          </option>
        ))}
      </datalist>

      {/* Sub-Tab Selector: SUPERVISI APOTEKER RUANGAN vs SUPERVISI DEPO FARMASI */}
      <div
        role="tablist"
        aria-label="Jenis Formulir Supervisi"
        className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 p-1 rounded-xl border border-slate-200 bg-slate-100"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'ruangan'}
          onClick={() => onChangeMode('ruangan')}
          className={`px-3 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap truncate cursor-pointer ${
            mode === 'ruangan'
              ? 'bg-emerald-700 text-white shadow-xs'
              : 'text-slate-700 hover:bg-white/70 hover:text-slate-950'
          }`}
        >
          SUPERVISI APOTEKER RUANGAN
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'depo'}
          onClick={() => onChangeMode('depo')}
          className={`px-3 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap truncate cursor-pointer ${
            mode === 'depo'
              ? 'bg-emerald-700 text-white shadow-xs'
              : 'text-slate-700 hover:bg-white/70 hover:text-slate-950'
          }`}
        >
          SUPERVISI DEPO FARMASI
        </button>
      </div>

      {/* Bilah Aksi Cepat: Simpan, Tersimpan, dan Cetak Langsung */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 tabular-nums">
          <span className="font-semibold text-slate-900">
            Progres: {stats.answered}/{stats.total} aspek
          </span>
          <span aria-hidden="true">·</span>
          <span className="text-emerald-800 font-medium">
            {isDepoMode ? 'Ya' : 'YA'}: {stats.yaCount}
          </span>
          <span aria-hidden="true">·</span>
          <span className="text-rose-700 font-medium">
            {isDepoMode ? 'Tidak' : 'TIDAK'}: {stats.tidakCount}
          </span>
          <span aria-hidden="true">·</span>
          <span>Foto: {stats.photoCount}</span>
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
            title="Cetak langsung ke printer"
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

      {/* 1. Identitas Supervisi */}
      <section className="space-y-3.5">
        <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
          <ClipboardCheck className="w-4 h-4 text-emerald-700 shrink-0" />
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Identitas {getSupervisiBannerTitle(mode)}
            </h2>
            <p className="text-xs text-slate-500">
              {isDepoMode
                ? 'Isi nama depo/unit farmasi, petugas yang mensupervisi, petugas depo yang disupervisi, dan tanggal supervisi.'
                : 'Isi unit/ruangan, petugas yang mensupervisi, petugas yang disupervisi, dan tanggal supervisi.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label
              htmlFor="supervisi-nama-unit"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Nama Unit Yang Disupervisi
            </label>
            <input
              id="supervisi-nama-unit"
              type="text"
              list="supervisi-unit-suggestions"
              value={data.namaUnit}
              onChange={(e) => onUpdateData({ namaUnit: e.target.value })}
              placeholder={
                isDepoMode
                  ? 'Contoh: DEPO FARMASI DAHLIA'
                  : 'Contoh: VK, IGD, ICU, Rawat Inap'
              }
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
            />
          </div>

          <div>
            <label
              htmlFor="supervisi-tanggal"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Tanggal Supervisi
            </label>
            <input
              id="supervisi-tanggal"
              type="date"
              value={data.tanggalSupervisi}
              onChange={(e) =>
                onUpdateData({ tanggalSupervisi: e.target.value })
              }
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
            />
          </div>

          <div>
            <label
              htmlFor="supervisi-mensupervisi"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Petugas Yang Men-Supervisi
            </label>
            <input
              id="supervisi-mensupervisi"
              type="text"
              list="supervisi-staff-suggestions"
              value={data.petugasMensupervisi}
              onChange={(e) =>
                onUpdateData({ petugasMensupervisi: e.target.value })
              }
              placeholder={isDepoMode ? 'Contoh: Gina' : 'Contoh: YOLANDA'}
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
            />
          </div>

          <div>
            <label
              htmlFor="supervisi-disupervisi"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Petugas Yang Di-Supervisi
            </label>
            <input
              id="supervisi-disupervisi"
              type="text"
              list={isDepoMode ? 'supervisi-staff-suggestions' : undefined}
              value={data.petugasDisupervisi}
              onChange={(e) =>
                onUpdateData({ petugasDisupervisi: e.target.value })
              }
              placeholder={isDepoMode ? 'Contoh: Epi' : 'Contoh: Bidan Ani'}
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
            />
          </div>
        </div>
      </section>

      {/* Aspek Penilaian per Bagian */}
      {sections.map((section) => {
        const sectionItems = data.items.filter(
          (item) => item.section === section.id
        );
        const sectionAnswered = sectionItems.filter(
          (item) => item.hasil !== ''
        ).length;

        return (
          <section key={section.id} className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  {section.title}
                </h2>
                <p className="text-xs text-slate-500 tabular-nums">
                  {sectionAnswered}/{sectionItems.length} aspek dinilai
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    handleSetSectionAnswer(section.id, isDepoMode ? 'Ya' : 'YA')
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>{isDepoMode ? 'Semua Ya' : 'Semua YA'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSetSectionAnswer(section.id, '')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Eraser className="w-3.5 h-3.5" />
                  <span>Kosongkan</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleAddCustomItem(section.id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Aspek</span>
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {sectionItems.map((item) => {
                const isSelected = activeItemId === item.id;
                const showPhotoSection =
                  Boolean(item.supportsPhotoHint) ||
                  (item.photos?.length ?? 0) > 0 ||
                  Boolean(expandedPhotoIds[item.id]);
                const showNoteInput =
                  Boolean(item.catatan.trim()) ||
                  Boolean(expandedNoteIds[item.id]);

                return (
                  <div
                    key={item.id}
                    id={`supervisi-item-${item.id}`}
                    onClick={() => onSelectItem(item.id)}
                    className={`rounded-xl border p-3.5 space-y-3 transition-colors ${
                      isSelected
                        ? 'border-emerald-600/70 bg-emerald-50/25'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5 min-w-0 flex-1">
                        <span className="w-6 h-6 rounded-md bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-700 flex items-center justify-center shrink-0 tabular-nums mt-0.5">
                          {item.no}
                        </span>
                        {item.isCustom ? (
                          <textarea
                            rows={2}
                            value={item.aspek}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) =>
                              onUpdateItem(item.id, { aspek: e.target.value })
                            }
                            placeholder="Tulis aspek penilaian..."
                            className="w-full px-2.5 py-1.5 text-xs sm:text-[13px] text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
                          />
                        ) : (
                          <p className="text-xs sm:text-[13px] text-slate-900 leading-relaxed">
                            {item.aspek}
                          </p>
                        )}
                      </div>

                      {/* Segmented Toggle / Quick-Pick + Free-Text */}
                      <div
                        role="group"
                        aria-label={`Hasil penilaian nomor ${item.no}`}
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1.5 shrink-0 self-start"
                      >
                        <div className="inline-flex rounded-lg border border-slate-300 bg-slate-50 p-0.5">
                          {(isDepoMode
                            ? DEPO_QUICK_OPTIONS
                            : RUANGAN_ANSWER_OPTIONS
                          ).map((opt) => {
                            const isActive =
                              item.hasil.trim().toLowerCase() ===
                              opt.value.toLowerCase();
                            let activeStyle =
                              'bg-white text-slate-900 shadow-xs font-semibold';
                            if (
                              isActive &&
                              (opt.value === 'YA' ||
                                opt.value === 'Ya' ||
                                opt.value === 'Ada')
                            ) {
                              activeStyle =
                                'bg-emerald-700 text-white shadow-xs font-semibold';
                            } else if (
                              isActive &&
                              (opt.value === 'TIDAK' || opt.value === 'Tidak')
                            ) {
                              activeStyle =
                                'bg-rose-700 text-white shadow-xs font-semibold';
                            }

                            return (
                              <button
                                key={opt.label}
                                type="button"
                                aria-pressed={isActive}
                                onClick={() =>
                                  onUpdateItem(item.id, { hasil: opt.value })
                                }
                                className={`px-2.5 py-1 text-xs rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                  isActive
                                    ? activeStyle
                                    : 'text-slate-600 hover:text-slate-900 font-medium'
                                }`}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                        {item.isCustom && (
                          <button
                            type="button"
                            onClick={() =>
                              handleDeleteCustomItem(item.id, item.section)
                            }
                            title="Hapus aspek tambahan"
                            aria-label={`Hapus aspek ${item.no}`}
                            className="p-1.5 text-slate-400 hover:text-rose-700 hover:bg-rose-50 rounded-md cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {isDepoMode && (
                      <div onClick={(e) => e.stopPropagation()}>
                        <label
                          htmlFor={`supervisi-hasil-text-${item.id}`}
                          className="block text-[11px] font-semibold text-slate-600 mb-1"
                        >
                          Hasil Penilaian (dapat diisi keterangan detail)
                        </label>
                        <input
                          id={`supervisi-hasil-text-${item.id}`}
                          type="text"
                          value={item.hasil}
                          onChange={(e) =>
                            onUpdateItem(item.id, { hasil: e.target.value })
                          }
                          placeholder="Ketik hasil penilaian (misal: Ya, Tidak, Ada, -, atau detail temuan)..."
                          className="w-full px-3 py-1.5 text-xs text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
                        />
                      </div>
                    )}

                    {/* Aksi Tambahan: Catatan & Foto */}
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="flex flex-wrap items-center gap-2 pt-0.5"
                    >
                      {!showNoteInput && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedNoteIds((prev) => ({
                              ...prev,
                              [item.id]: true,
                            }))
                          }
                          className="text-xs font-medium text-slate-600 hover:text-slate-900 underline-offset-2 hover:underline cursor-pointer"
                        >
                          + Tambah catatan
                        </button>
                      )}
                      {!showPhotoSection && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedPhotoIds((prev) => ({
                              ...prev,
                              [item.id]: true,
                            }))
                          }
                          className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-800 cursor-pointer"
                        >
                          <Camera className="w-3.5 h-3.5" />
                          <span>Tambah foto dokumentasi</span>
                        </button>
                      )}
                    </div>

                    {showNoteInput && (
                      <div onClick={(e) => e.stopPropagation()}>
                        <label
                          htmlFor={`supervisi-note-${item.id}`}
                          className="block text-xs font-semibold text-slate-700 mb-1"
                        >
                          Catatan / Keterangan (Opsional)
                        </label>
                        <input
                          id={`supervisi-note-${item.id}`}
                          type="text"
                          value={item.catatan}
                          onChange={(e) =>
                            onUpdateItem(item.id, { catatan: e.target.value })
                          }
                          placeholder="Tambahkan catatan singkat jika diperlukan..."
                          className="w-full px-3 py-1.5 text-xs text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
                        />
                      </div>
                    )}

                    {showPhotoSection && (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="pt-2 border-t border-slate-100"
                      >
                        <RowPhotoUploader
                          rowId={`supervisi-${mode}-${item.id}`}
                          photos={item.photos ?? []}
                          maxPhotos={2}
                          label={
                            item.supportsPhotoHint
                              ? 'Foto Dokumentasi (jika diperlukan)'
                              : 'Foto Dokumentasi Tambahan (Opsional)'
                          }
                          onChange={(photos) =>
                            onUpdateItem(item.id, { photos })
                          }
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}

      {/* Tanda Tangan Petugas (Opsional) */}
      <section className="rounded-xl border border-slate-200 bg-slate-50/50 overflow-hidden">
        <button
          type="button"
          onClick={() => setShowSignatures((prev) => !prev)}
          className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-100/60 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2">
            <FileSignature className="w-4 h-4 text-emerald-700 shrink-0" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Tanda Tangan Digital Petugas (Opsional)
              </h2>
              <p className="text-xs text-slate-500">
                Petugas Yang Disupervisi &amp; Petugas Yang Mensupervisi di bagian bawah lembar.
              </p>
            </div>
          </div>
          {showSignatures ? (
            <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
          )}
        </button>

        {showSignatures && (
          <div className="p-4 pt-2 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-4 bg-white">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-slate-800">
                Petugas Yang Disupervisi
                {data.petugasDisupervisi.trim()
                  ? ` (${data.petugasDisupervisi.trim()})`
                  : ''}
              </p>
              <SignaturePad
                rowIndex={0}
                strokes={data.disupervisiStrokes}
                onChange={(strokes, dataUrl) =>
                  onUpdateData({
                    disupervisiStrokes: strokes,
                    disupervisiSignatureDataUrl: dataUrl,
                  })
                }
              />
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-slate-800">
                Petugas Yang Mensupervisi
                {data.petugasMensupervisi.trim()
                  ? ` (${data.petugasMensupervisi.trim()})`
                  : ''}
              </p>
              <SignaturePad
                rowIndex={1}
                strokes={data.mensupervisiStrokes}
                onChange={(strokes, dataUrl) =>
                  onUpdateData({
                    mensupervisiStrokes: strokes,
                    mensupervisiSignatureDataUrl: dataUrl,
                  })
                }
              />
            </div>
          </div>
        )}
      </section>

      {/* Info ringkas foto */}
      <div className="flex items-center gap-2 text-xs text-slate-500 px-1">
        <ImageIcon className="w-3.5 h-3.5 shrink-0" />
        <span>
          Foto yang diunggah tampil langsung di kolom HASIL PENILAIAN pada pratinjau, PDF, dan Word.
        </span>
      </div>

      {/* Modal Data Supervisi Tersimpan */}
      {showSavedModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[1px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="supervisi-saved-title"
        >
          <div className="w-full max-w-2xl max-h-[85vh] bg-white rounded-2xl border border-slate-200 shadow-xl flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
              <div>
                <h3
                  id="supervisi-saved-title"
                  className="text-base font-bold text-slate-950"
                >
                  Data Supervisi Tersimpan ({savedRecords.length})
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Pilih arsip supervisi untuk dimuat kembali ke formulir atau langsung dicetak.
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

            <div className="px-5 py-3 border-b border-slate-100 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center gap-2.5">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={savedSearch}
                  onChange={(e) => setSavedSearch(e.target.value)}
                  placeholder="Cari unit, petugas, atau tanggal..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
                />
              </div>
              <div className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5 shrink-0">
                {(
                  [
                    { id: 'ALL', label: 'Semua' },
                    { id: 'ruangan', label: 'Ruangan' },
                    { id: 'depo', label: 'Depo Farmasi' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSavedModeFilter(tab.id)}
                    className={`px-2.5 py-1 text-xs rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      savedModeFilter === tab.id
                        ? 'bg-emerald-700 text-white font-semibold'
                        : 'text-slate-600 hover:text-slate-900 font-medium'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-2.5">
              {filteredSavedRecords.length === 0 ? (
                <div className="text-center py-10 px-4 border border-dashed border-slate-200 rounded-xl">
                  <p className="text-sm font-medium text-slate-700">
                    {savedRecords.length === 0
                      ? 'Belum ada data supervisi yang disimpan.'
                      : 'Tidak ada data yang cocok dengan filter pencarian.'}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Klik tombol Simpan untuk mengarsipkan hasil supervisi aktif.
                  </p>
                </div>
              ) : (
                filteredSavedRecords.map((rec) => {
                  const dateLabel = rec.tanggalSupervisi
                    ? formatIndonesianDate(rec.tanggalSupervisi, 'dd MMMM yyyy') ||
                      rec.tanggalSupervisi
                    : '-';
                  const isDepoRec = rec.mode === 'depo';

                  return (
                    <div
                      key={rec.id}
                      className="rounded-xl border border-slate-200 bg-white p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide rounded-md border ${
                              isDepoRec
                                ? 'bg-sky-50 text-sky-900 border-sky-200'
                                : 'bg-indigo-50 text-indigo-900 border-indigo-200'
                            }`}
                          >
                            {isDepoRec ? 'Depo Farmasi' : 'Apoteker Ruangan'}
                          </span>
                          <span className="text-sm font-bold text-slate-900 truncate">
                            {rec.namaUnit || '(Unit belum diisi)'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 tabular-nums">
                          Tanggal: <span className="font-medium text-slate-800">{dateLabel}</span>
                          {' · '}
                          Terisi: <span className="font-medium text-slate-800">{rec.answeredCount}/{rec.totalCount}</span>
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          Mensupervisi: {rec.petugasMensupervisi || '-'} · Disupervisi:{' '}
                          {rec.petugasDisupervisi || '-'}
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
                          title="Muat dan langsung buka dialog cetak"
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
                  );
                })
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

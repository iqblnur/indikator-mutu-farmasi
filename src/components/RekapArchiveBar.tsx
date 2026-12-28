import React, { useMemo, useState } from 'react';
import {
  History,
  Printer,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { formatSavedTimestamp } from '../utils/dateFormat';

export interface RekapArchiveItemView {
  id: string;
  title: string;
  subtitleLine: string;
  metaLine: string;
  savedAt: string;
  searchText: string;
}

interface RekapArchiveBarProps {
  sectionLabel: string;
  modalTitle: string;
  modalDescription: string;
  emptyLabel: string;
  searchPlaceholder: string;
  statusSummary: string;
  items: RekapArchiveItemView[];
  saveNotice: string | null;
  onSave: () => void;
  onLoad: (id: string, andPrint?: boolean) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
  onPrint?: () => void;
}

export function RekapArchiveBar({
  sectionLabel,
  modalTitle,
  modalDescription,
  emptyLabel,
  searchPlaceholder,
  statusSummary,
  items,
  saveNotice,
  onSave,
  onLoad,
  onDelete,
  onClearAll,
  onPrint,
}: RekapArchiveBarProps) {
  const [showModal, setShowModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.subtitleLine.toLowerCase().includes(q) ||
        item.metaLine.toLowerCase().includes(q) ||
        item.searchText.toLowerCase().includes(q)
    );
  }, [items, searchQuery]);

  return (
    <>
      <section className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="min-w-0">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-emerald-900">
              {sectionLabel}
            </h2>
            <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
              {statusSummary}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onSave}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Simpan ke Rekap</span>
            </button>
            <button
              type="button"
              onClick={() => setShowModal(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <History className="w-3.5 h-3.5 text-emerald-700" />
              <span>Rekapan ({items.length})</span>
            </button>
            {onPrint && (
              <button
                type="button"
                onClick={onPrint}
                title="Cetak langsung ke printer"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Cetak</span>
              </button>
            )}
          </div>
        </div>
        {saveNotice && (
          <p className="text-xs font-medium text-emerald-900 bg-white/85 border border-emerald-200 rounded-lg px-3 py-1.5">
            {saveNotice}
          </p>
        )}
      </section>

      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[1px] p-4"
          role="dialog"
          aria-modal="true"
          aria-label={modalTitle}
        >
          <div className="w-full max-w-2xl max-h-[85vh] bg-white rounded-2xl border border-slate-200 shadow-xl flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-base font-bold text-slate-950 truncate">
                  {modalTitle} ({items.length})
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {modalDescription}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowModal(false);
                  setConfirmClearAll(false);
                }}
                aria-label="Tutup jendela rekapan"
                className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 py-3 border-b border-slate-100 bg-slate-50/70">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-700"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-2.5">
              {filteredItems.length === 0 ? (
                <div className="text-center py-10 px-4 border border-dashed border-slate-200 rounded-xl">
                  <p className="text-sm font-medium text-slate-700">
                    {items.length === 0
                      ? emptyLabel
                      : 'Tidak ada data rekapan yang cocok dengan pencarian.'}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Klik tombol Simpan ke Rekap untuk menyimpan laporan saat ini.
                  </p>
                </div>
              ) : (
                filteredItems.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-slate-200 bg-white p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {item.title}
                      </p>
                      <p className="text-xs text-slate-700 truncate">
                        {item.subtitleLine}
                      </p>
                      <p className="text-[11px] text-slate-500 tabular-nums">
                        {item.metaLine} · Disimpan {formatSavedTimestamp(item.savedAt)}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          onLoad(item.id, false);
                          setShowModal(false);
                        }}
                        className="px-2.5 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Muat
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowModal(false);
                          onLoad(item.id, true);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Cetak</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(item.id)}
                        aria-label="Hapus rekapan ini"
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
                {items.length > 0 &&
                  (!confirmClearAll ? (
                    <button
                      type="button"
                      onClick={() => setConfirmClearAll(true)}
                      className="text-xs font-medium text-rose-700 hover:text-rose-800 cursor-pointer"
                    >
                      Hapus semua rekapan
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-rose-700 font-medium">
                        Yakin hapus semua?
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          onClearAll();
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
                  setShowModal(false);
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
    </>
  );
}

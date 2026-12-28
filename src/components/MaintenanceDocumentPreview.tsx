import React, { useEffect, useRef, useState } from 'react';
import { Building2 } from 'lucide-react';
import { MaintenanceMeta, MaintenanceRow } from '../types/form';
import { formatIndonesianDate } from '../utils/dateFormat';

interface MaintenanceDocumentPreviewProps {
  rows: MaintenanceRow[];
  meta: MaintenanceMeta;
  activeRowId: string | null;
  onSelectRow?: (id: string) => void;
  zoom: number;
}

const KOP_IMAGE_SRC = '/assets/aistudio/KOP_BAYU_ASIH.PDF_7f8b2939.png';

export function MaintenanceDocumentPreview({
  rows,
  meta,
  activeRowId,
  onSelectRow,
  zoom,
}: MaintenanceDocumentPreviewProps) {
  const [kopError, setKopError] = useState(false);
  const sheetRef = useRef<HTMLElement>(null);
  const [sheetHeight, setSheetHeight] = useState<number | null>(null);

  useEffect(() => {
    const el = sheetRef.current;
    if (!el) return;

    const updateHeight = () => {
      setSheetHeight(el.offsetHeight);
    };
    updateHeight();

    const observer = new ResizeObserver(updateHeight);
    observer.observe(el);
    return () => observer.disconnect();
  }, [rows, meta]);

  return (
    <div className="print-only-container flex justify-center w-full">
      <div
        className="print-scale-box relative mx-auto"
        style={{
          width: `calc(210mm * ${zoom})`,
          height: sheetHeight ? `${Math.round(sheetHeight * zoom)}px` : undefined,
        }}
      >
        <div
          className="print-scale-inner origin-top-left transition-transform duration-150 ease-out"
          style={{
            transform: `scale(${zoom})`,
            width: '210mm',
          }}
        >
          <article
            ref={sheetRef}
            className="a4-sheet bg-white text-slate-950 w-[210mm] min-h-[297mm] px-[14mm] py-[12mm] shadow-[0_6px_30px_rgba(15,23,42,0.08)] border border-slate-200/90 print:shadow-none print:border-none"
            aria-label="Pratinjau Dokumen Laporan Maintenance"
          >
            {/* Kop Surat Resmi RSUD Bayu Asih */}
            <header className="mb-5">
              {!kopError ? (
                <img
                  src={KOP_IMAGE_SRC}
                  alt="Kop Surat Pemerintah Kabupaten Purwakarta RSUD Bayu Asih"
                  referrerPolicy="no-referrer"
                  onError={() => setKopError(true)}
                  className="w-full h-auto block object-contain select-none"
                />
              ) : (
                <div className="border-b-4 border-double border-slate-900 pb-3 flex items-center gap-3">
                  <div className="w-12 h-12 rounded-md border border-slate-300 flex items-center justify-center text-emerald-700">
                    <Building2 className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold tracking-wide uppercase text-slate-800">
                      Pemerintah Kabupaten Purwakarta
                    </p>
                    <h2 className="text-lg font-bold text-slate-950">
                      RSUD &ldquo;BAYU ASIH&rdquo;
                    </h2>
                    <p className="text-[11px] text-slate-600">
                      Jalan Veteran Nomor 39, Purwakarta, Jawa Barat 41115 · Telepon (0264) 200100
                    </p>
                  </div>
                </div>
              )}
            </header>

            {/* Judul Dokumen */}
            <div className="text-center mb-6">
              <h1 className="text-[14.5px] font-bold tracking-wide text-slate-950 uppercase">
                {meta.title.trim() || 'LAPORAN MAINTENANCE DEPO / UNIT FARMASI'}
              </h1>
            </div>

            {rows.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400 italic border-y border-slate-200">
                Belum ada laporan maintenance yang diisi.
              </div>
            ) : (
              <div className="space-y-7">
                {rows.map((row, index) => {
                  const isActive = activeRowId === row.id;
                  const formattedDate = formatIndonesianDate(
                    row.date,
                    meta.dateFormat
                  );

                  return (
                    <div
                      key={row.id}
                      onClick={() => onSelectRow?.(row.id)}
                      className={`break-inside-avoid rounded-md transition-colors ${
                        onSelectRow
                          ? 'cursor-pointer hover:bg-emerald-50/35 print:hover:bg-transparent'
                          : ''
                      } ${
                        isActive
                          ? 'bg-emerald-50/45 print:bg-transparent'
                          : ''
                      } ${
                        index > 0 ? 'pt-6 border-t border-slate-300' : ''
                      }`}
                    >
                      {rows.length > 1 && (
                        <div className="text-[11.5px] font-bold text-slate-900 mb-3">
                          Laporan #{index + 1}
                        </div>
                      )}

                      <dl className="text-[12px] leading-relaxed text-slate-950 space-y-2.5">
                        {/* Tanggal */}
                        <div className="grid grid-cols-[175px_12px_1fr] items-baseline pb-1.5 border-b border-slate-200/80">
                          <dt className="font-semibold text-slate-800">
                            Tanggal
                          </dt>
                          <dd className="text-slate-700">:</dd>
                          <dd className="tabular-nums text-slate-950">
                            {formattedDate || (
                              <span className="text-slate-300 print:hidden">
                                -
                              </span>
                            )}
                          </dd>
                        </div>

                        {/* Nama Depo / Unit Farmasi */}
                        <div className="grid grid-cols-[175px_12px_1fr] items-baseline pb-1.5 border-b border-slate-200/80">
                          <dt className="font-semibold text-slate-800">
                            Nama Depo / Unit Farmasi
                          </dt>
                          <dd className="text-slate-700">:</dd>
                          <dd className="font-semibold text-slate-950 break-words">
                            {row.pharmacyUnit.trim() || (
                              <span className="text-slate-300 font-normal print:hidden">
                                Nama Depo / Unit Farmasi...
                              </span>
                            )}
                          </dd>
                        </div>

                        {/* Laporan Maintenance + Foto (maks 2) disusun vertikal */}
                        <div className="grid grid-cols-[175px_12px_1fr] items-start pb-2.5 border-b border-slate-200/80">
                          <dt className="font-semibold text-slate-800">
                            Laporan Maintenance
                          </dt>
                          <dd className="text-slate-700">:</dd>
                          <dd className="space-y-3 min-w-0">
                            {row.maintenanceReport.trim() ? (
                              <div className="whitespace-pre-wrap break-words text-slate-950">
                                {row.maintenanceReport}
                              </div>
                            ) : !row.photos || row.photos.length === 0 ? (
                              <span className="text-slate-300 print:hidden">
                                Uraian laporan maintenance...
                              </span>
                            ) : null}

                            {row.photos && row.photos.length > 0 && (
                              <div className="grid grid-cols-1 max-w-[340px] gap-2.5 pt-0.5">
                                {row.photos.slice(0, 2).map((photo, photoIdx) => (
                                  <div
                                    key={photo.id}
                                    className="border border-slate-200 bg-white rounded-xs overflow-hidden flex items-center justify-center p-1"
                                  >
                                    <img
                                      src={photo.dataUrl}
                                      alt={
                                        photo.name ||
                                        `Foto maintenance ${index + 1} #${photoIdx + 1}`
                                      }
                                      referrerPolicy="no-referrer"
                                      className="w-full max-h-[175px] object-contain"
                                    />
                                  </div>
                                ))}
                              </div>
                            )}
                          </dd>
                        </div>

                        {/* Catatan (Opsional, tampil bila diisi) */}
                        {(row.catatan ?? '').trim() && (
                          <div className="grid grid-cols-[175px_12px_1fr] items-start pb-1.5 border-b border-slate-200/80">
                            <dt className="font-semibold text-slate-800">
                              Catatan
                            </dt>
                            <dd className="text-slate-700">:</dd>
                            <dd className="whitespace-pre-wrap break-words text-slate-950">
                              {row.catatan}
                            </dd>
                          </div>
                        )}
                      </dl>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Paraf & Nama Tunggal di Kanan Bawah */}
            <div className="mt-8 flex justify-end break-inside-avoid">
              <div className="w-60 text-center text-[12px] text-slate-950">
                <p className="font-semibold text-slate-800">Paraf,</p>
                <div className="h-[62px] my-1.5 flex items-center justify-center">
                  {meta.signatureDataUrl ? (
                    <img
                      src={meta.signatureDataUrl}
                      alt="Paraf laporan maintenance"
                      referrerPolicy="no-referrer"
                      className="max-h-[58px] max-w-full w-auto object-contain select-none"
                    />
                  ) : (
                    <span className="text-[10px] text-slate-300 print:hidden">
                      Belum paraf
                    </span>
                  )}
                </div>
                <div className="pt-1 border-t border-slate-400">
                  <p className="font-bold text-slate-950 break-words">
                    {meta.picName.trim() ||
                      '..........................................'}
                  </p>
                </div>
              </div>
            </div>
          </article>
        </div>
      </div>
    </div>
  );
}

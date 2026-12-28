import React, { useEffect, useRef, useState } from 'react';
import { Building2 } from 'lucide-react';
import { PharmacyFindingRow, PharmacyLetterMeta } from '../types/form';
import { formatIndonesianDate, getTodayIsoDate } from '../utils/dateFormat';

interface PharmacyDocumentPreviewProps {
  rows: PharmacyFindingRow[];
  meta: PharmacyLetterMeta;
  activeRowId: string | null;
  onSelectRow?: (id: string) => void;
  zoom: number;
}

const KOP_IMAGE_SRC = '/assets/aistudio/KOP_BAYU_ASIH.PDF_7f8b2939.png';

export function PharmacyDocumentPreview({
  rows,
  meta,
  activeRowId,
  onSelectRow,
  zoom,
}: PharmacyDocumentPreviewProps) {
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

  const signDateFormatted = formatIndonesianDate(
    meta.letterDate || getTodayIsoDate(),
    'dd MMMM yyyy'
  );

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
            aria-label="Pratinjau Dokumen Temuan Depo Farmasi"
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
                {meta.title.trim() || 'DAFTAR TEMUAN SUBSTANDAR PELAYANAN FARMASI'}
              </h1>
            </div>

            {/* Daftar Isian Ke Bawah Rapi (Bukan Tabel) */}
            {rows.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400 italic border-y border-slate-200">
                Belum ada isian temuan depo / unit farmasi.
              </div>
            ) : (
              <div className="space-y-6">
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
                        index > 0
                          ? 'pt-5 border-t border-slate-300'
                          : ''
                      }`}
                    >
                      {rows.length > 1 && (
                        <div className="text-[11.5px] font-bold text-slate-900 mb-2.5">
                          Temuan #{index + 1}
                        </div>
                      )}

                      <dl className="text-[12px] leading-relaxed text-slate-950 space-y-2.5">
                        {index === 0 && (
                          <>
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

                            {/* Depo Farmasi / Unit Farmasi */}
                            <div className="grid grid-cols-[175px_12px_1fr] items-baseline pb-1.5 border-b border-slate-200/80">
                              <dt className="font-semibold text-slate-800">
                                Depo Farmasi / Unit Farmasi
                              </dt>
                              <dd className="text-slate-700">:</dd>
                              <dd className="font-semibold text-slate-950 break-words">
                                {row.pharmacyUnit.trim() || (
                                  <span className="text-slate-300 font-normal print:hidden">
                                    Depo / Unit Farmasi...
                                  </span>
                                )}
                              </dd>
                            </div>
                          </>
                        )}

                        {/* Temuan + Gambar di bawah Temuan */}
                        <div className="grid grid-cols-[175px_12px_1fr] items-start pb-2 border-b border-slate-200/80">
                          <dt className="font-semibold text-slate-800">
                            Temuan
                          </dt>
                          <dd className="text-slate-700">:</dd>
                          <dd className="space-y-2.5 min-w-0">
                            {row.findings.trim() ? (
                              <div className="whitespace-pre-wrap break-words text-slate-950">
                                {row.findings}
                              </div>
                            ) : !row.photos || row.photos.length === 0 ? (
                              <span className="text-slate-300 print:hidden">
                                Uraian temuan...
                              </span>
                            ) : null}

                            {row.photos && row.photos.length > 0 && (
                              <div className="grid grid-cols-1 max-w-[320px] gap-2 pt-0.5">
                                {row.photos.map((photo, photoIdx) => (
                                  <div
                                    key={photo.id}
                                    className="border border-slate-200 bg-white rounded-xs overflow-hidden flex items-center justify-center p-1"
                                  >
                                    <img
                                      src={photo.dataUrl}
                                      alt={
                                        photo.name ||
                                        `Gambar temuan ${index + 1} #${photoIdx + 1}`
                                      }
                                      referrerPolicy="no-referrer"
                                      className="w-full max-h-[160px] object-contain"
                                    />
                                  </div>
                                ))}
                              </div>
                            )}
                          </dd>
                        </div>

                        {/* Rencana Tindak Lanjut */}
                        <div className="grid grid-cols-[175px_12px_1fr] items-start pb-1.5 border-b border-slate-200/80">
                          <dt className="font-semibold text-slate-800">
                            Rencana Tindak Lanjut
                          </dt>
                          <dd className="text-slate-700">:</dd>
                          <dd className="whitespace-pre-wrap break-words text-slate-950">
                            {row.followUpPlan.trim() || (
                              <span className="text-slate-300 print:hidden">
                                Rencana tindak lanjut...
                              </span>
                            )}
                          </dd>
                        </div>

                        {/* Estimasi Waktu */}
                        <div className="grid grid-cols-[175px_12px_1fr] items-baseline pb-1.5 border-b border-slate-200/80">
                          <dt className="font-semibold text-slate-800">
                            Estimasi Waktu
                          </dt>
                          <dd className="text-slate-700">:</dd>
                          <dd className="break-words text-slate-950">
                            {row.estimatedTime.trim() || (
                              <span className="text-slate-300 print:hidden">
                                Estimasi waktu...
                              </span>
                            )}
                          </dd>
                        </div>

                        {/* Sanksi */}
                        <div className="grid grid-cols-[175px_12px_1fr] items-start pb-1.5 border-b border-slate-200/80">
                          <dt className="font-semibold text-slate-800">
                            Sanksi
                          </dt>
                          <dd className="text-slate-700">:</dd>
                          <dd className="whitespace-pre-wrap break-words text-slate-950">
                            {row.sanction.trim() || (
                              <span className="text-slate-300 print:hidden">
                                Sanksi...
                              </span>
                            )}
                          </dd>
                        </div>

                        {/* Keterangan */}
                        <div className="grid grid-cols-[175px_12px_1fr] items-start pb-1.5 border-b border-slate-200/80">
                          <dt className="font-semibold text-slate-800">
                            Keterangan
                          </dt>
                          <dd className="text-slate-700">:</dd>
                          <dd className="whitespace-pre-wrap break-words text-slate-950">
                            {row.notes.trim() || (
                              <span className="text-slate-300 print:hidden">
                                Keterangan...
                              </span>
                            )}
                          </dd>
                        </div>
                      </dl>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Tanda Tangan di Kanan Bawah */}
            <div className="mt-9 flex justify-end break-inside-avoid">
              <div className="w-64 text-center text-[12px] text-slate-950">
                <p>
                  {meta.location.trim() || 'Purwakarta'}, {signDateFormatted}
                </p>
                <p className="font-medium mt-0.5">
                  {meta.pharmacistTitle.trim() || 'Apoteker Penanggung Jawab,'}
                </p>

                <div className="h-[68px] my-1.5 flex items-center justify-center">
                  {meta.pharmacistSignatureDataUrl ? (
                    <img
                      src={meta.pharmacistSignatureDataUrl}
                      alt="Tanda tangan Apoteker Penanggung Jawab"
                      referrerPolicy="no-referrer"
                      className="max-h-[64px] max-w-full w-auto object-contain select-none"
                    />
                  ) : (
                    <span className="text-[10px] text-slate-300 print:hidden">
                      Area tanda tangan
                    </span>
                  )}
                </div>

                <p className="font-bold underline underline-offset-4">
                  {meta.pharmacistName.trim() ||
                    '................................................'}
                </p>
              </div>
            </div>
          </article>
        </div>
      </div>
    </div>
  );
}

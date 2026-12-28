import React, { useEffect, useRef, useState } from 'react';
import { Building2 } from 'lucide-react';
import { DocumentMeta, FindingRow } from '../types/form';
import { formatIndonesianDate, getTodayIsoDate } from '../utils/dateFormat';

interface DocumentPreviewProps {
  rows: FindingRow[];
  meta: DocumentMeta;
  activeRowId: string | null;
  onSelectRow?: (id: string) => void;
  zoom: number;
}

const KOP_IMAGE_SRC = '/assets/aistudio/KOP_BAYU_ASIH.PDF_7f8b2939.png';

export function DocumentPreview({
  rows,
  meta,
  activeRowId,
  onSelectRow,
  zoom,
}: DocumentPreviewProps) {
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

  const blankRows = Array.from({ length: Math.max(0, meta.extraBlankRows) });
  const todayFormatted = formatIndonesianDate(getTodayIsoDate(), 'dd MMMM yyyy');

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
            aria-label="Pratinjau Dokumen Formulir Temuan Ruangan"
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
              <div className="border-b-4 border-double border-slate-900 pb-3 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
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
              </div>
            )}
          </header>

          {/* Judul Formulir */}
          <div className="text-center mb-5 space-y-1">
            <h1 className="text-[15px] font-bold tracking-wide text-slate-950 uppercase">
              {meta.title.trim() || 'DAFTAR TEMUAN SUBSTANDAR'}
            </h1>
            {meta.subtitle.trim() && (
              <p className="text-[12px] font-medium text-slate-700">
                {meta.subtitle}
              </p>
            )}
            {meta.documentNumber.trim() && (
              <p className="text-[11px] text-slate-600 font-mono tabular-nums">
                Nomor: {meta.documentNumber}
              </p>
            )}
          </div>

          {/* Tabel Form Utama */}
          <table className="a4-table w-full border-collapse border border-slate-900 text-[12px] leading-snug">
            <thead>
              <tr className="bg-slate-100/90 print:bg-slate-100">
                <th className="border border-slate-900 px-2 py-2 text-center font-bold text-slate-950 w-[6%]">
                  No.
                </th>
                <th className="border border-slate-900 px-2.5 py-2 text-center font-bold text-slate-950 w-[17%]">
                  Tanggal
                </th>
                <th className="border border-slate-900 px-2.5 py-2 text-left font-bold text-slate-950 w-[22%]">
                  Nama Ruangan
                </th>
                <th className="border border-slate-900 px-3 py-2 text-left font-bold text-slate-950 w-[37%]">
                  Temuan
                </th>
                <th className="border border-slate-900 px-2 py-2 text-center font-bold text-slate-950 w-[18%]">
                  Paraf
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && blankRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="border border-slate-900 px-4 py-8 text-center text-slate-400 italic"
                  >
                    Belum ada baris data yang diisi. Tambahkan baris pada panel formulir.
                  </td>
                </tr>
              ) : (
                <>
                  {rows.map((row, index) => {
                    const isActive = activeRowId === row.id;
                    const formattedDate = formatIndonesianDate(row.date, meta.dateFormat);

                    return (
                      <tr
                        key={row.id}
                        onClick={() => onSelectRow?.(row.id)}
                        className={`align-top transition-colors ${
                          onSelectRow ? 'cursor-pointer hover:bg-emerald-50/40 print:hover:bg-transparent' : ''
                        } ${isActive ? 'bg-emerald-50/60 print:bg-transparent' : ''}`}
                      >
                        <td className="border border-slate-900 px-2 py-2.5 text-center tabular-nums font-medium text-slate-900">
                          {index + 1}
                        </td>
                        <td className="border border-slate-900 px-2.5 py-2.5 text-center tabular-nums text-slate-900 whitespace-nowrap">
                          {formattedDate || (
                            <span className="text-slate-300 print:hidden">-</span>
                          )}
                        </td>
                        <td className="border border-slate-900 px-2.5 py-2.5 text-slate-900 font-medium break-words">
                          {row.roomName.trim() || (
                            <span className="text-slate-300 font-normal print:hidden">
                              Nama ruangan...
                            </span>
                          )}
                        </td>
                        <td className="border border-slate-900 px-3 py-2.5 text-slate-900 break-words">
                          <div className="space-y-2">
                            {row.findings.trim() ? (
                              <div className="whitespace-pre-wrap">
                                {row.findings}
                              </div>
                            ) : !row.photos || row.photos.length === 0 ? (
                              <span className="text-slate-300 print:hidden">
                                Catatan temuan...
                              </span>
                            ) : null}

                            {row.photos && row.photos.length > 0 && (
                              <div className="grid grid-cols-1 gap-2">
                                {row.photos.map((photo, photoIdx) => (
                                  <div
                                    key={photo.id}
                                    className="border border-slate-200 bg-white rounded-xs overflow-hidden flex items-center justify-center"
                                  >
                                    <img
                                      src={photo.dataUrl}
                                      alt={
                                        photo.name ||
                                        `Foto temuan baris ${index + 1} #${photoIdx + 1}`
                                      }
                                      referrerPolicy="no-referrer"
                                      className="w-full max-h-[115px] object-contain"
                                    />
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="border border-slate-900 px-2 py-1.5 text-center align-bottom">
                          <div className="flex flex-col items-center justify-between min-h-[66px]">
                            <div className="h-[44px] w-full flex items-center justify-center">
                              {row.signatureDataUrl ? (
                                <img
                                  src={row.signatureDataUrl}
                                  alt={`Paraf baris ${index + 1}`}
                                  referrerPolicy="no-referrer"
                                  className="max-h-[42px] max-w-full w-auto object-contain select-none"
                                />
                              ) : (
                                <span className="text-[10px] text-slate-300 print:hidden">
                                  Belum paraf
                                </span>
                              )}
                            </div>
                            <div className="w-full pt-1 mt-0.5 border-t border-slate-300/90 text-[10.5px] leading-tight">
                              {row.roomHeadName?.trim() ? (
                                <span className="font-semibold text-slate-900 break-words">
                                  {row.roomHeadName}
                                </span>
                              ) : (
                                <span className="text-slate-300 print:hidden">
                                  Kepala Ruangan...
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    );
                  })}

                  {blankRows.map((_, blankIdx) => (
                    <tr key={`blank-${blankIdx}`} className="align-top">
                      <td className="border border-slate-900 px-2 py-2.5 text-center tabular-nums text-slate-900">
                        {rows.length + blankIdx + 1}
                      </td>
                      <td className="border border-slate-900 px-2.5 py-2.5">&nbsp;</td>
                      <td className="border border-slate-900 px-2.5 py-2.5">&nbsp;</td>
                      <td className="border border-slate-900 px-3 py-2.5">&nbsp;</td>
                      <td className="border border-slate-900 px-2 py-1.5 align-bottom">
                        <div className="flex flex-col justify-end min-h-[66px]">
                          <div className="w-full pt-1 border-t border-slate-300/90 text-center text-[10px] text-slate-400">
                            Kepala Ruangan
                          </div>
                        </div>
                      </td>
                    </tr>
                  ))}
                </>
              )}
            </tbody>
          </table>

          {/* Blok Pengesahan Opsional */}
          {meta.showSignOff && (
            <div className="mt-8 flex justify-end break-inside-avoid">
              <div className="w-64 text-center text-[12px] text-slate-950">
                <p>
                  {meta.signOffLocation || 'Purwakarta'}, {todayFormatted}
                </p>
                <p className="mt-0.5 font-medium">
                  {meta.signOffRole || 'Petugas Pemeriksa,'}
                </p>
                <div className="h-20" />
                <p className="font-bold underline underline-offset-4">
                  {meta.signOffName.trim() || '................................................'}
                </p>
                {meta.signOffNip.trim() && (
                  <p className="text-[11px] text-slate-700 mt-0.5 tabular-nums">
                    NIP. {meta.signOffNip}
                  </p>
                )}
              </div>
            </div>
          )}
          </article>
        </div>
      </div>
    </div>
  );
}

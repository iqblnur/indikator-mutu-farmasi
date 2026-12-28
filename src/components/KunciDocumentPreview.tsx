import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Building2 } from 'lucide-react';
import {
  createEmptyKunciDayRecord,
  getIndonesianWeekdayName,
  getKunciWeekChunks,
  getKunciWeekIndexForDay,
  KUNCI_HANDOVERS,
  KUNCI_SHIFT_SCHEDULE_LINE,
} from '../data/kunciData';
import { KunciFormData, KunciPageScope } from '../types/form';

interface KunciDocumentPreviewProps {
  data: KunciFormData;
  selectedDay: number;
  pageScope: KunciPageScope;
  zoom: number;
  onSelectDay: (day: number) => void;
}

const KOP_IMAGE_SRC = '/assets/aistudio/KOP_BAYU_ASIH.PDF_7f8b2939.png';

export function KunciDocumentPreview({
  data,
  selectedDay,
  pageScope,
  zoom,
  onSelectDay,
}: KunciDocumentPreviewProps) {
  const [kopError, setKopError] = useState(false);
  const stackRef = useRef<HTMLDivElement>(null);
  const [stackHeight, setStackHeight] = useState<number | null>(null);

  const weekChunks = useMemo(
    () => getKunciWeekChunks(data.tahun, data.bulan),
    [data.tahun, data.bulan]
  );

  const visibleChunks = useMemo(() => {
    if (pageScope === 'month') {
      return weekChunks;
    }
    const activeIdx = getKunciWeekIndexForDay(
      data.tahun,
      data.bulan,
      selectedDay
    );
    return weekChunks[activeIdx] ? [weekChunks[activeIdx]] : weekChunks.slice(0, 1);
  }, [pageScope, weekChunks, data.tahun, data.bulan, selectedDay]);

  useEffect(() => {
    const el = stackRef.current;
    if (!el) return;

    const updateHeight = () => {
      setStackHeight(el.offsetHeight);
    };
    updateHeight();

    const observer = new ResizeObserver(updateHeight);
    observer.observe(el);
    return () => observer.disconnect();
  }, [data, visibleChunks.length]);

  const bulanText = [data.bulan.trim(), data.tahun.trim()]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="print-only-container flex justify-center w-full">
      <div
        className="print-scale-box relative mx-auto"
        style={{
          width: `calc(210mm * ${zoom})`,
          height: stackHeight ? `${Math.round(stackHeight * zoom)}px` : undefined,
        }}
      >
        <div
          ref={stackRef}
          className="print-scale-inner origin-top-left transition-transform duration-150 ease-out space-y-6 print:space-y-0"
          style={{
            transform: `scale(${zoom})`,
            width: '210mm',
          }}
        >
          {visibleChunks.map((chunk, chunkPos) => {
            const isLastPage = chunkPos === visibleChunks.length - 1;
            return (
              <article
                key={`kunci-sheet-${chunk.weekIndex}`}
                className={`a4-sheet bg-white text-slate-950 w-[210mm] min-h-[297mm] px-[14mm] py-[11mm] shadow-[0_6px_30px_rgba(15,23,42,0.08)] border border-slate-200/90 print:shadow-none print:border-none ${
                  !isLastPage ? 'print:break-after-page' : ''
                }`}
                aria-label={`Formulir Serah Terima Kunci Lemari Narkotika Tanggal ${chunk.startDay}-${chunk.endDay}`}
              >
                {/* Kop Surat Resmi RSUD Bayu Asih */}
                <header className="mb-3">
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

                {/* Judul Formulir */}
                <div className="text-center mb-3">
                  <h1 className="text-[11.5px] font-bold tracking-wide text-slate-950 uppercase">
                    FORMULIR SERAH TERIMA KUNCI LEMARI NARKOTIKA DAN PSIKOTROPIKA
                  </h1>
                </div>

                {/* Identitas DEPO FARMASI & BULAN */}
                <div className="space-y-1 text-[11px] font-bold text-slate-950 mb-1.5">
                  <div className="flex items-end gap-1.5">
                    <span className="w-[105px] shrink-0 uppercase">
                      DEPO FARMASI
                    </span>
                    <span>:</span>
                    {data.depoFarmasi.trim() ? (
                      <span className="min-w-[240px] px-1 border-b border-dotted border-slate-900 font-semibold">
                        {data.depoFarmasi.trim()}
                      </span>
                    ) : (
                      <span className="inline-block w-[240px] border-b border-dotted border-slate-900">
                        {'\u00A0'}
                      </span>
                    )}
                  </div>

                  <div className="flex items-end gap-1.5">
                    <span className="w-[105px] shrink-0 uppercase">BULAN</span>
                    <span>:</span>
                    {bulanText ? (
                      <span className="min-w-[240px] px-1 border-b border-dotted border-slate-900 font-semibold uppercase">
                        {bulanText}
                      </span>
                    ) : (
                      <span className="inline-block w-[240px] border-b border-dotted border-slate-900">
                        {'\u00A0'}
                      </span>
                    )}
                  </div>
                </div>

                {/* Baris Keterangan Jam Shift */}
                <p className="text-[10.5px] font-bold text-slate-950 mb-1.5">
                  {KUNCI_SHIFT_SCHEDULE_LINE}
                </p>

                {/* Tabel Utama 6 Kolom */}
                <table className="a4-table w-full border-collapse border border-slate-900 text-[10.5px] text-slate-950">
                  <thead>
                    <tr>
                      <th
                        rowSpan={2}
                        className="border border-slate-900 px-1.5 py-1.5 text-center font-bold w-[15%] align-middle"
                      >
                        Tanggal
                      </th>
                      <th
                        colSpan={2}
                        className="border border-slate-900 px-1.5 py-1 text-center font-bold w-[32%]"
                      >
                        Yang Menyerahkan
                      </th>
                      <th
                        colSpan={2}
                        className="border border-slate-900 px-1.5 py-1 text-center font-bold w-[32%]"
                      >
                        Yang Menerima
                      </th>
                      <th
                        rowSpan={2}
                        className="border border-slate-900 px-1.5 py-1.5 text-center font-bold w-[21%] align-middle"
                      >
                        Keterangan
                      </th>
                    </tr>
                    <tr>
                      <th className="border border-slate-900 px-1.5 py-1 text-center font-bold w-[10%]">
                        Shift
                      </th>
                      <th className="border border-slate-900 px-1.5 py-1 text-center font-bold w-[22%]">
                        Nama/Ttd
                      </th>
                      <th className="border border-slate-900 px-1.5 py-1 text-center font-bold w-[10%]">
                        Shift
                      </th>
                      <th className="border border-slate-900 px-1.5 py-1 text-center font-bold w-[22%]">
                        Nama/Ttd
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {chunk.days.map((day) => {
                      const rec =
                        data.entries[String(day)] ?? createEmptyKunciDayRecord();
                      const weekday = getIndonesianWeekdayName(
                        data.tahun,
                        data.bulan,
                        day
                      );
                      const isSelected = day === selectedDay;

                      return KUNCI_HANDOVERS.map((meta, shiftIdx) => {
                        const entry = rec[meta.key];
                        return (
                          <tr
                            key={`kunci-r-${day}-${meta.key}`}
                            onClick={() => onSelectDay(day)}
                            className={`cursor-pointer transition-colors ${
                              isSelected
                                ? 'bg-emerald-50/45 print:bg-white'
                                : 'hover:bg-slate-50/70 print:hover:bg-white'
                            }`}
                          >
                            {shiftIdx === 0 && (
                              <td
                                rowSpan={3}
                                className="border border-slate-900 px-1.5 py-1.5 text-center align-middle"
                              >
                                <div className="flex flex-col items-center justify-center gap-1 leading-tight">
                                  <span className="text-[11px] font-bold tabular-nums">
                                    {day}
                                  </span>
                                  {weekday && (
                                    <span className="text-[10.5px] font-medium">
                                      {weekday}
                                    </span>
                                  )}
                                </div>
                              </td>
                            )}

                            {/* Yang Menyerahkan: Shift */}
                            <td className="border border-slate-900 px-2 py-1 text-left font-bold h-[25px] align-middle">
                              {meta.menyerahkanLabel}
                            </td>

                            {/* Yang Menyerahkan: Nama/Ttd */}
                            <td className="border border-slate-900 px-1.5 py-0.5 align-middle">
                              {(entry.penyerahNama.trim() ||
                                entry.penyerahSignatureDataUrl) && (
                                <div className="flex items-center justify-between gap-1 min-h-[22px]">
                                  <span className="text-[10px] font-medium leading-tight truncate">
                                    {entry.penyerahNama.trim()}
                                  </span>
                                  {entry.penyerahSignatureDataUrl && (
                                    <img
                                      src={entry.penyerahSignatureDataUrl}
                                      alt="Ttd Penyerah"
                                      className="h-[20px] max-w-[42px] object-contain shrink-0"
                                    />
                                  )}
                                </div>
                              )}
                            </td>

                            {/* Yang Menerima: Shift */}
                            <td className="border border-slate-900 px-2 py-1 text-left font-bold align-middle">
                              {meta.menerimaLabel}
                            </td>

                            {/* Yang Menerima: Nama/Ttd */}
                            <td className="border border-slate-900 px-1.5 py-0.5 align-middle">
                              {(entry.penerimaNama.trim() ||
                                entry.penerimaSignatureDataUrl) && (
                                <div className="flex items-center justify-between gap-1 min-h-[22px]">
                                  <span className="text-[10px] font-medium leading-tight truncate">
                                    {entry.penerimaNama.trim()}
                                  </span>
                                  {entry.penerimaSignatureDataUrl && (
                                    <img
                                      src={entry.penerimaSignatureDataUrl}
                                      alt="Ttd Penerima"
                                      className="h-[20px] max-w-[42px] object-contain shrink-0"
                                    />
                                  )}
                                </div>
                              )}
                            </td>

                            {/* Keterangan */}
                            <td className="border border-slate-900 px-1.5 py-0.5 text-[9.5px] leading-tight align-middle">
                              {entry.keterangan.trim()}
                            </td>
                          </tr>
                        );
                      });
                    })}
                  </tbody>
                </table>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}

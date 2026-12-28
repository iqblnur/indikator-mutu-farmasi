import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BSC_DAYS,
  BSC_PRESSURE_BANDS,
  BSC_SHIFT_META,
  BSC_SHIFTS,
  BscKopLogos,
  getBscDateLockStatus,
  getBscPressureYPct,
  isBscPressureOutOfRange,
  loadBscKopLogos,
} from '../data/bscData';
import { parseNumericValue, wrapSuhuCatatanLines } from '../data/suhuData';
import { BscFormData, BscShiftEntry, BscShiftKey } from '../types/form';

interface BscDocumentPreviewProps {
  data: BscFormData;
  selectedDay: number;
  zoom: number;
  onSelectDay: (day: number) => void;
  onUpdateData?: (partial: Partial<BscFormData>) => void;
  onUpdateShift: (
    day: number,
    shift: BscShiftKey,
    partial: Partial<BscShiftEntry>
  ) => void;
}

interface BscDotPoint {
  colIdx: number;
  xPct: number;
  yPct: number;
  outOfRange: boolean;
  label: string;
}

export function BscDocumentPreview({
  data,
  selectedDay,
  zoom,
  onSelectDay,
  onUpdateData,
  onUpdateShift,
}: BscDocumentPreviewProps) {
  const sheetRef = useRef<HTMLElement>(null);
  const [sheetHeight, setSheetHeight] = useState<number | null>(null);
  const [kopLogos, setKopLogos] = useState<BscKopLogos | null>(null);
  const [isEditingCatatan, setIsEditingCatatan] = useState(false);
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 15000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let active = true;
    loadBscKopLogos().then((res) => {
      if (active && res) {
        setKopLogos(res);
      }
    });
    return () => {
      active = false;
    };
  }, []);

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
  }, [data]);

  const shiftsPerDay = BSC_SHIFTS.length;
  const totalCols = BSC_DAYS.length * shiftsPerDay;

  const pressurePoints = useMemo(() => {
    const pts: BscDotPoint[] = [];
    BSC_DAYS.forEach((day, dayIdx) => {
      const rec = data.entries[String(day)];
      if (!rec) return;
      BSC_SHIFTS.forEach((shift, shiftIdx) => {
        const entry = rec[shift];
        if (!entry) return;
        const parsed = parseNumericValue(entry.pressure);
        if (parsed === null) return;
        const colIdx = dayIdx * shiftsPerDay + shiftIdx;
        const xPct = ((colIdx + 0.5) / totalCols) * 100;
        const yPct = getBscPressureYPct(parsed);
        pts.push({
          colIdx,
          xPct,
          yPct,
          outOfRange: isBscPressureOutOfRange(parsed),
          label: `Tgl ${day} (${shift}): ${entry.pressure} Pa`,
        });
      });
    });
    return pts;
  }, [data.entries, shiftsPerDay, totalCols]);

  const noteLines = useMemo(
    () => wrapSuhuCatatanLines(data.catatan, 95, 4),
    [data.catatan]
  );

  const flatSlots = useMemo(() => {
    const list: {
      day: number;
      shift: BscShiftKey;
      colIdx: number;
      allowed: boolean;
      reason: string;
    }[] = [];
    BSC_DAYS.forEach((day, dayIdx) => {
      const status = getBscDateLockStatus(data.tahun, data.bulan, day, now);
      BSC_SHIFTS.forEach((shift, shiftIdx) => {
        list.push({
          day,
          shift,
          colIdx: dayIdx * shiftsPerDay + shiftIdx,
          allowed: status.allowed,
          reason: status.reason,
        });
      });
    });
    return list;
  }, [data.tahun, data.bulan, shiftsPerDay, now]);

  const handleCellTogglePressure = (
    day: number,
    shift: BscShiftKey,
    targetVal: number
  ) => {
    onSelectDay(day);
    const status = getBscDateLockStatus(data.tahun, data.bulan, day, now);
    if (!status.allowed) return;
    const current = data.entries[String(day)]?.[shift]?.pressure ?? '';
    const targetStr = String(targetVal);
    onUpdateShift(day, shift, {
      pressure: parseNumericValue(current) === targetVal ? '' : targetStr,
    });
  };

  const formattedSignOffDate = useMemo(() => {
    const tgl = data.tanggalSurat.trim();
    const yr = data.tahun.trim();
    if (tgl && yr) {
      return `Purwakarta, ${tgl} ${yr}`;
    }
    if (tgl) {
      return `Purwakarta, ${tgl} 20......`;
    }
    if (yr) {
      return `Purwakarta, ............................. ${yr}`;
    }
    return 'Purwakarta, ............................. 20......';
  }, [data.tanggalSurat, data.tahun]);

  return (
    <div className="print-only-container flex justify-center w-full">
      <style>{`@media print { @page { size: A4 landscape; margin: 5mm 7mm; } }`}</style>
      <div
        className="print-scale-box relative mx-auto"
        style={{
          width: `calc(297mm * ${zoom})`,
          height: sheetHeight ? `${Math.round(sheetHeight * zoom)}px` : undefined,
        }}
      >
        <div
          className="print-scale-inner origin-top-left transition-transform duration-150 ease-out"
          style={{
            transform: `scale(${zoom})`,
            width: '297mm',
          }}
        >
          <article
            ref={sheetRef}
            className="a4-sheet bg-white text-slate-950 w-[297mm] min-h-[210mm] px-[7mm] py-[5.5mm] shadow-[0_6px_30px_rgba(15,23,42,0.08)] border border-slate-200/90 print:shadow-none print:border-none"
            aria-label="Pratinjau Pemantauan Tekanan Udara BSC"
          >
            {/* 1. Kop Surat (kiri) + Judul Dokumen (kanan atas) */}
            <header className="flex items-start justify-between gap-4 mb-2">
              <div className="flex items-center gap-3">
                {kopLogos ? (
                  <img
                    src={kopLogos.shieldDataUrl}
                    alt="Lambang Kabupaten Purwakarta"
                    referrerPolicy="no-referrer"
                    className="h-[46px] w-auto object-contain select-none"
                  />
                ) : (
                  <div className="h-[46px] w-[38px] border border-slate-300 flex items-center justify-center text-[7px] font-bold text-slate-600">
                    PWK
                  </div>
                )}

                <div className="text-center leading-[1.28] text-slate-950">
                  <p className="text-[8.5px] font-semibold tracking-wide">
                    PEMERINTAH KABUPATEN PURWAKARTA
                  </p>
                  <p className="text-[10px] font-bold tracking-wide">
                    RSUD &ldquo; BAYU ASIH &rdquo;
                  </p>
                  <p className="text-[8px]">Telepon : (0264) 200100</p>
                  <p className="text-[8.5px] font-semibold">PURWAKARTA 41115</p>
                  <p className="text-[7.5px]">
                    Laman www.rsba.or.id, Pos-el rsud.bayuasih@gmail.com
                  </p>
                </div>

                {kopLogos ? (
                  <img
                    src={kopLogos.rsbaDataUrl}
                    alt="Logo RSUD Bayu Asih"
                    referrerPolicy="no-referrer"
                    className="h-[44px] w-auto object-contain select-none"
                  />
                ) : (
                  <div className="h-[44px] w-[46px] border border-slate-300 flex items-center justify-center text-[8px] font-bold text-emerald-800">
                    RSBA
                  </div>
                )}
              </div>

              <div className="pt-1 text-right">
                <h1 className="text-[13.5px] font-bold tracking-wide uppercase text-slate-950">
                  PEMANTAUAN TEKANAN UDARA BSC
                </h1>
              </div>
            </header>

            {/* 2. Baris Identitas: RUANG, BULAN, TAHUN */}
            <div className="flex items-end justify-between gap-6 text-[8.5px] font-bold text-slate-950 mb-1 px-0.5">
              <div className="flex items-end gap-1.5">
                <span className="w-[46px] shrink-0">RUANG</span>
                <span>:</span>
                {data.ruang.trim() ? (
                  <span className="min-w-[160px] px-1 border-b border-dotted border-slate-900 font-bold uppercase">
                    {data.ruang.trim()}
                  </span>
                ) : (
                  <span className="inline-block w-[160px] border-b border-dotted border-slate-900">
                    {'\u00A0'}
                  </span>
                )}
              </div>

              <div className="flex items-end gap-5">
                <div className="flex items-end gap-1.5">
                  <span>BULAN</span>
                  <span>:</span>
                  {data.bulan.trim() ? (
                    <span className="min-w-[95px] px-1 border-b border-dotted border-slate-900 font-bold uppercase text-center">
                      {data.bulan.trim()}
                    </span>
                  ) : (
                    <span className="inline-block w-[95px] border-b border-dotted border-slate-900">
                      {'\u00A0'}
                    </span>
                  )}
                </div>

                <div className="flex items-end gap-1.5">
                  <span>TAHUN</span>
                  <span>:</span>
                  {data.tahun.trim() ? (
                    <span className="min-w-[60px] px-1 border-b border-dotted border-slate-900 font-bold tabular-nums text-center">
                      {data.tahun.trim()}
                    </span>
                  ) : (
                    <span className="inline-block w-[60px] border-b border-dotted border-slate-900">
                      {'\u00A0'}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* 3. Tabel Grafik 94 Kolom (Label + 31 Hari x P/S/M) */}
            <div className="border-t border-l border-slate-900 select-none">
              {/* Row 1 & 2: Tanggal & 1..31 / P S M */}
              <div
                className="grid items-stretch text-[7.5px] font-bold text-slate-950"
                style={{
                  gridTemplateColumns: '42px repeat(31, minmax(0, 1fr))',
                }}
              >
                <div className="row-span-2 border-r border-b border-slate-900 flex items-center justify-center px-0.5">
                  Tanggal
                </div>
                {BSC_DAYS.map((day) => (
                  <div
                    key={`bsc-h-day-${day}`}
                    onClick={() => onSelectDay(day)}
                    title={`Pilih Tanggal ${day}`}
                    className={`border-r border-b border-slate-900 text-center py-[1.5px] cursor-pointer tabular-nums ${
                      selectedDay === day
                        ? 'bg-emerald-100/70 print:bg-transparent'
                        : 'hover:bg-slate-100 print:hover:bg-transparent'
                    }`}
                  >
                    {day}
                  </div>
                ))}

                {BSC_DAYS.map((day) => (
                  <div
                    key={`bsc-h-psm-${day}`}
                    className="grid border-b border-slate-900 text-[6.8px] font-semibold"
                    style={{
                      gridTemplateColumns: `repeat(${shiftsPerDay}, minmax(0, 1fr))`,
                    }}
                  >
                    {BSC_SHIFTS.map((shift) => (
                      <div
                        key={`bsc-h-${day}-${shift}`}
                        onClick={() => onSelectDay(day)}
                        className={`border-r border-slate-900 text-center py-[1px] cursor-pointer ${
                          selectedDay === day
                            ? 'bg-emerald-50/70 print:bg-transparent'
                            : ''
                        }`}
                      >
                        {shift}
                      </div>
                    ))}
                  </div>
                ))}
              </div>

              {/* Sub-header: [blank] | Tekanan (Pa) */}
              <div
                className="grid text-[8.5px] font-bold text-slate-950"
                style={{ gridTemplateColumns: '42px minmax(0, 1fr)' }}
              >
                <div className="border-r border-b border-slate-900 py-[2px]" />
                <div className="border-r border-b border-slate-900 px-1.5 py-[2px]">
                  Tekanan (Pa)
                </div>
              </div>

              {/* Grid Tekanan: 11 band x 2 sub-rows (total 22 baris) */}
              <div
                className="grid"
                style={{ gridTemplateColumns: '42px minmax(0, 1fr)' }}
              >
                {/* Kolom Label Angka 400 .. -50 */}
                <div className="flex flex-col">
                  {BSC_PRESSURE_BANDS.map((band) => (
                    <div
                      key={`bsc-lbl-${band.label}`}
                      className="h-[22px] border-r border-b border-slate-900 bg-white text-[8px] font-semibold leading-none flex items-center justify-center tabular-nums"
                    >
                      {band.label}
                    </div>
                  ))}
                </div>

                {/* Area 31 Kolom (Shift Pagi) x 22 Sub-baris + Overlay Titik */}
                <div className="relative">
                  <div className="flex flex-col">
                    {BSC_PRESSURE_BANDS.map((band) => (
                      <React.Fragment key={`bsc-band-${band.label}`}>
                        {[0, 1].map((subIdx) => (
                          <div
                            key={`bsc-row-${band.label}-${subIdx}`}
                            className="grid h-[11px]"
                            style={{
                              gridTemplateColumns: `repeat(${totalCols}, minmax(0, 1fr))`,
                            }}
                          >
                            {flatSlots.map((slot) => (
                              <div
                                key={`bsc-c-${band.label}-${subIdx}-${slot.colIdx}`}
                                onClick={() =>
                                  handleCellTogglePressure(
                                    slot.day,
                                    slot.shift,
                                    band.value
                                  )
                                }
                                title={
                                  slot.allowed
                                    ? `Tgl ${slot.day} (${slot.shift}) · ${band.label} Pa`
                                    : `Tgl ${slot.day} (${slot.shift}) · ${slot.reason}`
                                }
                                className={`border-r border-b border-slate-900 transition-colors ${
                                  !slot.allowed
                                    ? band.outOfRange
                                      ? 'bg-[#bfbfbf] cursor-not-allowed'
                                      : 'bg-slate-100/80 print:bg-white cursor-not-allowed'
                                    : band.outOfRange
                                      ? 'bg-[#bfbfbf] hover:bg-slate-400/70 cursor-pointer'
                                      : selectedDay === slot.day
                                        ? 'bg-emerald-50/35 hover:bg-emerald-100/70 print:bg-white cursor-pointer'
                                        : 'bg-white hover:bg-emerald-50 cursor-pointer'
                                }`}
                              />
                            ))}
                          </div>
                        ))}
                      </React.Fragment>
                    ))}
                  </div>

                  {/* Garis penghubung opsional */}
                  {data.connectDots && pressurePoints.length > 1 && (
                    <svg
                      viewBox={`0 0 ${totalCols * 10} 220`}
                      preserveAspectRatio="none"
                      className="pointer-events-none absolute inset-0 w-full h-full"
                    >
                      <polyline
                        fill="none"
                        stroke="#0f172a"
                        strokeWidth="1.6"
                        points={pressurePoints
                          .map(
                            (p) =>
                              `${(p.xPct / 100) * (totalCols * 10)},${(p.yPct / 100) * 220}`
                          )
                          .join(' ')}
                      />
                    </svg>
                  )}

                  {/* Penanda Titik Tekanan (Pa) */}
                  {pressurePoints.map((pt) => (
                    <div
                      key={`bsc-dot-${pt.colIdx}`}
                      title={pt.label}
                      className={`pointer-events-none absolute w-[8px] h-[8px] rounded-full -translate-x-1/2 -translate-y-1/2 ${
                        pt.outOfRange
                          ? 'bg-rose-700 ring-1 ring-white'
                          : 'bg-slate-950 ring-1 ring-white'
                      }`}
                      style={{
                        left: `${pt.xPct}%`,
                        top: `${pt.yPct}%`,
                      }}
                    />
                  ))}
                </div>
              </div>

              {/* Spacer baris kosong antara grid dan Inisial */}
              <div className="h-[10px] border-r border-b border-slate-900 bg-white" />

              {/* Row: Inisial */}
              <div
                className="grid items-stretch h-[20px]"
                style={{
                  gridTemplateColumns: `42px repeat(${totalCols}, minmax(0, 1fr))`,
                }}
              >
                <div className="border-r border-b border-slate-900 text-[7.5px] font-bold flex items-center justify-center">
                  Inisial
                </div>
                {flatSlots.map((slot) => {
                  const val =
                    data.entries[String(slot.day)]?.[slot.shift]?.inisial ?? '';
                  return (
                    <div
                      key={`bsc-ini-${slot.colIdx}`}
                      onClick={() => onSelectDay(slot.day)}
                      className="border-r border-b border-slate-900 text-[7.5px] font-semibold flex items-center justify-center overflow-hidden leading-none cursor-pointer"
                    >
                      {val}
                    </div>
                  );
                })}
              </div>

              {/* Row: Paraf */}
              <div
                className="grid items-stretch h-[20px]"
                style={{
                  gridTemplateColumns: `42px repeat(${totalCols}, minmax(0, 1fr))`,
                }}
              >
                <div className="border-r border-b border-slate-900 text-[7.5px] font-bold flex items-center justify-center">
                  Paraf
                </div>
                {flatSlots.map((slot) => {
                  const val =
                    data.entries[String(slot.day)]?.[slot.shift]?.paraf ?? '';
                  return (
                    <div
                      key={`bsc-paraf-${slot.colIdx}`}
                      onClick={() => onSelectDay(slot.day)}
                      className="border-r border-b border-slate-900 text-[8.5px] flex items-center justify-center overflow-hidden leading-none cursor-pointer"
                    >
                      {val}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 4. Footer: Keterangan Box (kiri), CATATAN 4 baris (tengah), Penanggung Jawab (kanan) */}
            <div className="mt-3 flex items-start justify-between gap-6 text-[8.5px] text-slate-950">
              {/* Kiri: Kotak Keterangan */}
              <div className="w-[22%] shrink-0 border border-slate-900 px-2.5 py-2 leading-[1.45]">
                <p className="font-bold mb-0.5">Keterangan :</p>
                {BSC_SHIFTS.map((shiftKey) => {
                  const meta = BSC_SHIFT_META[shiftKey];
                  return (
                    <p key={`ket-${shiftKey}`} className="tabular-nums">
                      <span className="font-bold inline-block w-3">
                        {shiftKey}
                      </span>{' '}
                      : {meta.keteranganLabel} ( {meta.timeRange} )
                    </p>
                  );
                })}
              </div>

              {/* Tengah: CATATAN + 4 garis horizontal */}
              <div className="flex-1 flex items-start gap-2.5 pt-0.5">
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="font-bold uppercase">CATATAN</span>
                  <span>:</span>
                </div>
                {isEditingCatatan && onUpdateData ? (
                  <div className="flex-1 print:hidden">
                    <textarea
                      autoFocus
                      rows={4}
                      value={data.catatan}
                      onChange={(e) =>
                        onUpdateData({ catatan: e.target.value })
                      }
                      onBlur={() => setIsEditingCatatan(false)}
                      placeholder="Ketik catatan pemantauan BSC di sini..."
                      className="w-full text-[8.5px] leading-[18px] text-slate-950 bg-emerald-50/40 border border-emerald-500 rounded px-1.5 py-0.5 focus:outline-none resize-none"
                    />
                  </div>
                ) : null}
                <div
                  onClick={() => {
                    if (onUpdateData) {
                      setIsEditingCatatan(true);
                    }
                  }}
                  title={
                    onUpdateData
                      ? 'Klik untuk mengisi atau mengubah catatan'
                      : undefined
                  }
                  className={`flex-1 space-y-2.5 ${
                    isEditingCatatan && onUpdateData
                      ? 'hidden print:block'
                      : onUpdateData
                        ? 'cursor-text rounded-xs hover:bg-emerald-50/40 print:hover:bg-transparent transition-colors'
                        : ''
                  }`}
                >
                  {noteLines.map((line, idx) => (
                    <div
                      key={`bsc-note-line-${idx}`}
                      className="border-b border-slate-900 min-h-[13px] px-1 text-[8px] leading-tight"
                    >
                      {line || '\u00A0'}
                    </div>
                  ))}
                </div>
              </div>

              {/* Kanan: Purwakarta, ... + PENANGGUNG JAWAB */}
              <div className="w-[23%] shrink-0 text-center pt-0.5">
                <p className="text-[8.5px] tabular-nums">
                  {formattedSignOffDate}
                </p>
                <p className="font-bold uppercase tracking-wide mt-0.5">
                  PENANGGUNG JAWAB
                </p>
                <div className="h-[34px] flex items-center justify-center my-0.5">
                  {data.penanggungJawabSignatureDataUrl ? (
                    <img
                      src={data.penanggungJawabSignatureDataUrl}
                      alt="Tanda tangan Penanggung Jawab"
                      referrerPolicy="no-referrer"
                      className="max-h-[32px] max-w-[110px] object-contain select-none"
                    />
                  ) : null}
                </div>
                <p className="whitespace-nowrap text-[8px]">
                  (
                  {data.penanggungJawab.trim() ? (
                    <span className="inline-block min-w-[140px] px-2 border-b border-dotted border-slate-900 font-semibold">
                      {data.penanggungJawab.trim()}
                    </span>
                  ) : (
                    <span className="inline-block w-[145px] border-b border-dotted border-slate-900">
                      {'\u00A0'}
                    </span>
                  )}
                  )
                </p>
              </div>
            </div>
          </article>
        </div>
      </div>
    </div>
  );
}

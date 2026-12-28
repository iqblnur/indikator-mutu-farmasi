import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  getShiftScheduleStatus,
  isHumidityOutOfRange,
  isTempOutOfRange,
  loadRsbaLogoDataUrl,
  parseNumericValue,
  SUHU_DAYS,
  SUHU_HUMIDITY_ROWS,
  SUHU_SHIFTS,
  SUHU_TEMP_ROWS,
  wrapSuhuCatatanLines,
} from '../data/suhuData';
import { SuhuFormData, SuhuShiftEntry, SuhuShiftKey } from '../types/form';

interface SuhuDocumentPreviewProps {
  data: SuhuFormData;
  selectedDay: number;
  zoom: number;
  onSelectDay: (day: number) => void;
  onUpdateData?: (partial: Partial<SuhuFormData>) => void;
  onUpdateShift: (
    day: number,
    shift: SuhuShiftKey,
    partial: Partial<SuhuShiftEntry>
  ) => void;
}

interface DotPoint {
  colIdx: number;
  xPct: number;
  yPct: number;
  outOfRange: boolean;
  label: string;
}

export function SuhuDocumentPreview({
  data,
  selectedDay,
  zoom,
  onSelectDay,
  onUpdateData,
  onUpdateShift,
}: SuhuDocumentPreviewProps) {
  const sheetRef = useRef<HTMLElement>(null);
  const [sheetHeight, setSheetHeight] = useState<number | null>(null);
  const [logoDataUrl, setLogoDataUrl] = useState<string | null>(null);
  const [now, setNow] = useState<Date>(() => new Date());
  const [isEditingCatatan, setIsEditingCatatan] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 15000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let active = true;
    loadRsbaLogoDataUrl().then((res) => {
      if (active && res) {
        setLogoDataUrl(res.dataUrl);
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

  const { tempPoints, humPoints } = useMemo(() => {
    const tPts: DotPoint[] = [];
    const hPts: DotPoint[] = [];

    SUHU_DAYS.forEach((day, dayIdx) => {
      const rec = data.entries[String(day)];
      if (!rec) return;
      SUHU_SHIFTS.forEach((shift, shiftIdx) => {
        const entry = rec[shift];
        if (!entry) return;
        const colIdx = dayIdx * 3 + shiftIdx;
        const xPct = ((colIdx + 0.5) / 93) * 100;

        const parsedTemp = parseNumericValue(entry.temp);
        if (parsedTemp !== null) {
          const clamped = Math.min(36, Math.max(14, parsedTemp));
          const rowFloat = 36 - clamped;
          const yPct = ((rowFloat + 0.5) / SUHU_TEMP_ROWS.length) * 100;
          tPts.push({
            colIdx,
            xPct,
            yPct,
            outOfRange: isTempOutOfRange(parsedTemp),
            label: `Tgl ${day} (${shift}): ${entry.temp}°C`,
          });
        }

        const parsedHum = parseNumericValue(entry.humidity);
        if (parsedHum !== null) {
          const clamped = Math.min(90, Math.max(20, parsedHum));
          const rowFloat = (90 - clamped) / 5;
          const yPct = ((rowFloat + 0.5) / SUHU_HUMIDITY_ROWS.length) * 100;
          hPts.push({
            colIdx,
            xPct,
            yPct,
            outOfRange: isHumidityOutOfRange(parsedHum),
            label: `Tgl ${day} (${shift}): ${entry.humidity}%`,
          });
        }
      });
    });

    return { tempPoints: tPts, humPoints: hPts };
  }, [data.entries]);

  const noteLines = useMemo(
    () => wrapSuhuCatatanLines(data.catatan, 112, 4),
    [data.catatan]
  );

  const flatSlots = useMemo(() => {
    const list: {
      day: number;
      shift: SuhuShiftKey;
      colIdx: number;
      allowed: boolean;
      reason: string;
    }[] = [];
    SUHU_DAYS.forEach((day, dayIdx) => {
      SUHU_SHIFTS.forEach((shift, shiftIdx) => {
        const status = getShiftScheduleStatus(
          data.tahun,
          data.bulan,
          day,
          shift,
          now
        );
        list.push({
          day,
          shift,
          colIdx: dayIdx * 3 + shiftIdx,
          allowed: status.allowed,
          reason: status.reason,
        });
      });
    });
    return list;
  }, [data.tahun, data.bulan, now]);

  const handleCellToggleTemp = (
    day: number,
    shift: SuhuShiftKey,
    tempVal: number
  ) => {
    onSelectDay(day);
    const status = getShiftScheduleStatus(
      data.tahun,
      data.bulan,
      day,
      shift,
      now
    );
    if (!status.allowed) return;
    const current = data.entries[String(day)]?.[shift]?.temp ?? '';
    const targetStr = String(tempVal);
    onUpdateShift(day, shift, {
      temp: parseNumericValue(current) === tempVal ? '' : targetStr,
    });
  };

  const handleCellToggleHum = (
    day: number,
    shift: SuhuShiftKey,
    humVal: number
  ) => {
    onSelectDay(day);
    const status = getShiftScheduleStatus(
      data.tahun,
      data.bulan,
      day,
      shift,
      now
    );
    if (!status.allowed) return;
    const current = data.entries[String(day)]?.[shift]?.humidity ?? '';
    const targetStr = String(humVal);
    onUpdateShift(day, shift, {
      humidity: parseNumericValue(current) === humVal ? '' : targetStr,
    });
  };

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
            aria-label="Pratinjau Check List Temperatur Ruangan dan Kelembaban"
          >
            {/* 1. Kop & Judul */}
            <header className="flex items-start justify-between gap-4 mb-1">
              <div className="flex items-center gap-2.5">
                {logoDataUrl ? (
                  <img
                    src={logoDataUrl}
                    alt="Logo RSUD Bayu Asih"
                    className="h-[38px] w-auto object-contain select-none"
                  />
                ) : (
                  <div className="h-[38px] w-[46px] border border-slate-300 flex items-center justify-center text-[8px] font-bold text-emerald-800">
                    RSBA
                  </div>
                )}
                <div className="text-center leading-[1.2] text-slate-950">
                  <p className="text-[10px] font-bold tracking-wide">
                    RSUD &ldquo; BAYU ASIH &rdquo;
                  </p>
                  <p className="text-[8px] font-semibold">
                    Jl. Veteran No.39 Telp. (0264) 200100-202215 Fax. 202215
                  </p>
                  <p className="text-[8.5px] font-bold">PURWAKARTA 41115</p>
                </div>
              </div>

              <div className="flex-1 text-right pt-4 pr-2">
                {data.namaRuangan.trim() && (
                  <p className="text-[8.5px] font-bold uppercase text-slate-700 mb-0.5">
                    UNIT / RUANGAN : {data.namaRuangan.trim()}
                  </p>
                )}
                <h1 className="text-[10.5px] font-bold tracking-wide uppercase text-slate-950 text-center">
                  CHECK LIST TEMPERATUR RUANGAN DAN KELEMBABAN
                </h1>
              </div>
            </header>

            {/* 2. Tabel Grafik 94 Kolom (Label + 31 Hari x P/S/M) */}
            <div className="border-t border-l border-slate-900 select-none">
              {/* Row 1: Tanggal & 1..31 */}
              <div
                className="grid items-stretch text-[7.5px] font-bold text-slate-950"
                style={{
                  gridTemplateColumns: '38px repeat(31, minmax(0, 1fr))',
                }}
              >
                <div className="row-span-2 border-r border-b border-slate-900 flex items-center justify-center px-0.5">
                  Tanggal
                </div>
                {SUHU_DAYS.map((day) => (
                  <div
                    key={`h-day-${day}`}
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

                {/* Row 2: P S M */}
                {SUHU_DAYS.map((day) => (
                  <div
                    key={`h-psm-${day}`}
                    className="grid grid-cols-3 border-b border-slate-900 text-[6.5px] font-semibold"
                  >
                    {SUHU_SHIFTS.map((shift) => (
                      <div
                        key={`h-${day}-${shift}`}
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

              {/* Sub-header: °C | TEMPERATUR RUANGAN */}
              <div
                className="grid text-[8px] font-bold text-slate-950"
                style={{ gridTemplateColumns: '38px minmax(0, 1fr)' }}
              >
                <div className="border-r border-b border-slate-900 text-center py-[1.5px]">
                  °C
                </div>
                <div className="border-r border-b border-slate-900 px-1.5 py-[1.5px] uppercase tracking-wide">
                  TEMPERATUR RUANGAN
                </div>
              </div>

              {/* Grid Temperatur: 36..14 */}
              <div
                className="grid"
                style={{ gridTemplateColumns: '38px minmax(0, 1fr)' }}
              >
                {/* Kolom Label Angka 36..14 */}
                <div className="flex flex-col">
                  {SUHU_TEMP_ROWS.map((temp) => {
                    const gray = isTempOutOfRange(temp);
                    return (
                      <div
                        key={`lbl-t-${temp}`}
                        className={`h-[11px] border-r border-b border-slate-900 text-[7.5px] leading-none flex items-center justify-center tabular-nums ${
                          gray ? 'bg-[#bfbfbf]' : 'bg-white'
                        }`}
                      >
                        {temp}
                      </div>
                    );
                  })}
                </div>

                {/* Area 93 Kolom x 23 Baris + Overlay Titik */}
                <div className="relative">
                  <div className="flex flex-col">
                    {SUHU_TEMP_ROWS.map((temp) => {
                      const gray = isTempOutOfRange(temp);
                      return (
                        <div
                          key={`row-t-${temp}`}
                          className="grid h-[11px]"
                          style={{
                            gridTemplateColumns: 'repeat(93, minmax(0, 1fr))',
                          }}
                        >
                          {flatSlots.map((slot) => (
                            <div
                              key={`c-t-${temp}-${slot.colIdx}`}
                              onClick={() =>
                                handleCellToggleTemp(slot.day, slot.shift, temp)
                              }
                              title={
                                slot.allowed
                                  ? `Tgl ${slot.day} (${slot.shift}) · ${temp}°C`
                                  : `Tgl ${slot.day} (${slot.shift}) · ${slot.reason}`
                              }
                              className={`border-r border-b border-slate-900 transition-colors ${
                                !slot.allowed
                                  ? gray
                                    ? 'bg-[#bfbfbf] cursor-not-allowed'
                                    : 'bg-slate-50/70 print:bg-white cursor-not-allowed'
                                  : gray
                                    ? 'bg-[#bfbfbf] hover:bg-slate-400/70 cursor-pointer'
                                    : selectedDay === slot.day
                                      ? 'bg-emerald-50/35 hover:bg-emerald-100/70 print:bg-white cursor-pointer'
                                      : 'bg-white hover:bg-emerald-50 cursor-pointer'
                              }`}
                            />
                          ))}
                        </div>
                      );
                    })}
                  </div>

                  {/* Garis penghubung opsional */}
                  {data.connectDots && tempPoints.length > 1 && (
                    <svg
                      viewBox="0 0 930 230"
                      preserveAspectRatio="none"
                      className="pointer-events-none absolute inset-0 w-full h-full"
                    >
                      <polyline
                        fill="none"
                        stroke="#0f172a"
                        strokeWidth="1.6"
                        points={tempPoints
                          .map(
                            (p) =>
                              `${(p.xPct / 100) * 930},${(p.yPct / 100) * 230}`
                          )
                          .join(' ')}
                      />
                    </svg>
                  )}

                  {/* Penanda Titik Temperatur */}
                  {tempPoints.map((pt) => (
                    <div
                      key={`dot-t-${pt.colIdx}`}
                      title={pt.label}
                      className={`pointer-events-none absolute w-[6.5px] h-[6.5px] rounded-full -translate-x-1/2 -translate-y-1/2 ${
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

              {/* Sub-header: % | KELEMBABAN RUANGAN */}
              <div
                className="grid text-[8px] font-bold text-slate-950"
                style={{ gridTemplateColumns: '38px minmax(0, 1fr)' }}
              >
                <div className="border-r border-b border-slate-900 text-center py-[1.5px]">
                  %
                </div>
                <div className="border-r border-b border-slate-900 px-1.5 py-[1.5px] uppercase tracking-wide">
                  KELEMBABAN RUANGAN
                </div>
              </div>

              {/* Grid Kelembaban: 90..20 */}
              <div
                className="grid"
                style={{ gridTemplateColumns: '38px minmax(0, 1fr)' }}
              >
                {/* Kolom Label Angka 90..20 */}
                <div className="flex flex-col">
                  {SUHU_HUMIDITY_ROWS.map((hum) => {
                    const gray = isHumidityOutOfRange(hum);
                    return (
                      <div
                        key={`lbl-h-${hum}`}
                        className={`h-[11px] border-r border-b border-slate-900 text-[7.5px] leading-none flex items-center justify-center tabular-nums ${
                          gray ? 'bg-[#bfbfbf]' : 'bg-white'
                        }`}
                      >
                        {hum}
                      </div>
                    );
                  })}
                </div>

                {/* Area 93 Kolom x 15 Baris + Overlay Titik */}
                <div className="relative">
                  <div className="flex flex-col">
                    {SUHU_HUMIDITY_ROWS.map((hum) => {
                      const gray = isHumidityOutOfRange(hum);
                      return (
                        <div
                          key={`row-h-${hum}`}
                          className="grid h-[11px]"
                          style={{
                            gridTemplateColumns: 'repeat(93, minmax(0, 1fr))',
                          }}
                        >
                          {flatSlots.map((slot) => (
                            <div
                              key={`c-h-${hum}-${slot.colIdx}`}
                              onClick={() =>
                                handleCellToggleHum(slot.day, slot.shift, hum)
                              }
                              title={
                                slot.allowed
                                  ? `Tgl ${slot.day} (${slot.shift}) · ${hum}%`
                                  : `Tgl ${slot.day} (${slot.shift}) · ${slot.reason}`
                              }
                              className={`border-r border-b border-slate-900 transition-colors ${
                                !slot.allowed
                                  ? gray
                                    ? 'bg-[#bfbfbf] cursor-not-allowed'
                                    : 'bg-slate-50/70 print:bg-white cursor-not-allowed'
                                  : gray
                                    ? 'bg-[#bfbfbf] hover:bg-slate-400/70 cursor-pointer'
                                    : selectedDay === slot.day
                                      ? 'bg-emerald-50/35 hover:bg-emerald-100/70 print:bg-white cursor-pointer'
                                      : 'bg-white hover:bg-emerald-50 cursor-pointer'
                              }`}
                            />
                          ))}
                        </div>
                      );
                    })}
                  </div>

                  {/* Garis penghubung opsional */}
                  {data.connectDots && humPoints.length > 1 && (
                    <svg
                      viewBox="0 0 930 150"
                      preserveAspectRatio="none"
                      className="pointer-events-none absolute inset-0 w-full h-full"
                    >
                      <polyline
                        fill="none"
                        stroke="#0f172a"
                        strokeWidth="1.6"
                        points={humPoints
                          .map(
                            (p) =>
                              `${(p.xPct / 100) * 930},${(p.yPct / 100) * 150}`
                          )
                          .join(' ')}
                      />
                    </svg>
                  )}

                  {/* Penanda Titik Kelembaban */}
                  {humPoints.map((pt) => (
                    <div
                      key={`dot-h-${pt.colIdx}`}
                      title={pt.label}
                      className={`pointer-events-none absolute w-[6.5px] h-[6.5px] rounded-full -translate-x-1/2 -translate-y-1/2 ${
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

              {/* Row: Inisial */}
              <div
                className="grid items-stretch h-[18px]"
                style={{
                  gridTemplateColumns: '38px repeat(93, minmax(0, 1fr))',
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
                      key={`ini-${slot.colIdx}`}
                      onClick={() => onSelectDay(slot.day)}
                      className="border-r border-b border-slate-900 text-[6px] font-semibold flex items-center justify-center overflow-hidden leading-none cursor-pointer"
                    >
                      {val}
                    </div>
                  );
                })}
              </div>

              {/* Row: Paraf */}
              <div
                className="grid items-stretch h-[18px]"
                style={{
                  gridTemplateColumns: '38px repeat(93, minmax(0, 1fr))',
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
                      key={`paraf-${slot.colIdx}`}
                      onClick={() => onSelectDay(slot.day)}
                      className="border-r border-b border-slate-900 text-[7px] flex items-center justify-center overflow-hidden leading-none cursor-pointer"
                    >
                      {val}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 3. Footer: BULAN, TAHUN, PENANGGUNG JAWAB, CATATAN */}
            <div className="mt-2.5 flex items-start justify-between gap-8 text-[8.5px] text-slate-950">
              {/* Kiri: Bulan, Tahun, Penanggung Jawab */}
              <div className="w-[24%] shrink-0 space-y-1.5">
                <div className="flex items-end gap-1.5">
                  <span className="font-bold w-[52px] shrink-0">BULAN</span>
                  <span>:</span>
                  <span className="flex-1 border-b border-slate-900 font-semibold uppercase px-1 min-h-[13px]">
                    {data.bulan.trim() || '\u00A0'}
                  </span>
                </div>
                <div className="flex items-end gap-1.5">
                  <span className="font-bold w-[52px] shrink-0">TAHUN</span>
                  <span>:</span>
                  <span className="flex-1 border-b border-slate-900 font-semibold px-1 min-h-[13px] tabular-nums">
                    {data.tahun.trim() || '\u00A0'}
                  </span>
                </div>

                <div className="pt-2.5 text-center">
                  <p className="font-bold uppercase tracking-wide">
                    PENANGGUNG JAWAB
                  </p>
                  <div className="h-[34px] flex items-center justify-center my-0.5">
                    {data.penanggungJawabSignatureDataUrl ? (
                      <img
                        src={data.penanggungJawabSignatureDataUrl}
                        alt="Tanda tangan Penanggung Jawab"
                        className="max-h-[32px] max-w-[110px] object-contain select-none"
                      />
                    ) : null}
                  </div>
                  <p className="whitespace-nowrap text-[8px]">
                    (
                    {data.penanggungJawab.trim() ? (
                      <span className="inline-block min-w-[145px] px-2 border-b border-dotted border-slate-900 font-semibold">
                        {data.penanggungJawab.trim()}
                      </span>
                    ) : (
                      <span className="inline-block w-[155px] border-b border-dotted border-slate-900">
                        {'\u00A0'}
                      </span>
                    )}
                    )
                  </p>
                </div>
              </div>

              {/* Kanan: CATATAN + 4 garis horizontal */}
              <div className="flex-1 flex items-start gap-3 pt-0.5">
                <div className="flex items-center gap-2 shrink-0">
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
                      placeholder="Ketik catatan pemantauan di sini..."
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
                      key={`note-line-${idx}`}
                      className="border-b border-slate-900 min-h-[13px] px-1 text-[8px] leading-tight"
                    >
                      {line || '\u00A0'}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </article>
        </div>
      </div>
    </div>
  );
}

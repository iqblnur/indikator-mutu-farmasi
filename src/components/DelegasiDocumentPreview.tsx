import React, { useEffect, useRef, useState } from 'react';
import { Building2 } from 'lucide-react';
import { DelegasiCutiData } from '../types/form';
import { formatIndonesianDate } from '../utils/dateFormat';

interface DelegasiDocumentPreviewProps {
  data: DelegasiCutiData;
  zoom: number;
}

const KOP_IMAGE_SRC = '/assets/aistudio/KOP_BAYU_ASIH.PDF_7f8b2939.png';

interface DelegasiFormSheetProps {
  data: DelegasiCutiData;
  compact: boolean;
  kopError: boolean;
  onKopError: () => void;
}

function DelegasiFormContent({
  data,
  compact,
  kopError,
  onKopError,
}: DelegasiFormSheetProps) {
  const startDateDisplay = data.terhitungTanggal
    ? formatIndonesianDate(data.terhitungTanggal, 'dd MMMM yyyy')
    : '';
  const endDateDisplay = data.sampaiTanggal
    ? formatIndonesianDate(data.sampaiTanggal, 'dd MMMM yyyy')
    : '';
  const letterDateDisplay = data.tanggalSurat
    ? formatIndonesianDate(data.tanggalSurat, 'dd MMMM yyyy')
    : '';
  const lokasi = data.lokasiSurat.trim() || 'Purwakarta';

  const pemberiFields = [
    { label: 'Nama', value: data.pemberiNama, bold: true },
    { label: 'Depo / Unit', value: data.pemberiDepoUnit },
    { label: 'Unit Kerja', value: data.pemberiUnitKerja },
    { label: 'Jabatan', value: data.pemberiJabatan },
    { label: 'Shift Kerja', value: data.pemberiShiftKerja },
  ];

  const penerimaFields = [
    { label: 'Nama', value: data.penerimaNama, bold: true },
    { label: 'Depo / Unit', value: data.penerimaDepoUnit },
    { label: 'Unit Kerja', value: data.penerimaUnitKerja },
    { label: 'Jabatan', value: data.penerimaJabatan },
    { label: 'Shift Kerja', value: data.penerimaShiftKerja },
  ];

  const bodyFont = compact
    ? 'text-[9px] leading-[1.35]'
    : 'text-[11.5px] leading-[1.55]';
  const labelCols = compact
    ? 'grid-cols-[84px_10px_1fr]'
    : 'grid-cols-[120px_14px_1fr]';
  const dateCols = compact
    ? 'grid-cols-[84px_10px_140px]'
    : 'grid-cols-[120px_14px_220px]';
  const fieldHeight = compact ? 'min-h-[14px]' : 'min-h-[20px]';
  const sigBoxHeight = compact ? 'h-[36px]' : 'h-[56px]';
  const sigLineWidth = compact ? 'w-full max-w-[230px]' : 'w-full max-w-[260px]';
  const tableText = compact ? 'text-[8.5px]' : 'text-[10.5px]';

  const getSingleLineSigNameClass = (name: string) => {
    const len = name.trim().length;
    if (len > 36) return 'text-[11px]';
    if (len > 31) return 'text-[12.5px]';
    return 'text-[14px]';
  };

  const getSingleLineTableNameClass = (name: string) => {
    const len = name.trim().length;
    if (len > 30) return 'text-[5.8px]';
    if (len > 22) return 'text-[6.4px]';
    return 'text-[7px]';
  };

  const footerLabel =
    data.leaveType === 'CAP' ? 'Cuti Alasan Penting' : 'CUTI';

  return (
    <div className="flex flex-col justify-between flex-1 h-full text-slate-950">
      <div>
        {/* Kop Surat Resmi RSUD Bayu Asih */}
        <header className={compact ? 'mb-2.5' : 'mb-4'}>
          {!kopError ? (
            <img
              src={KOP_IMAGE_SRC}
              alt="Kop Surat Pemerintah Kabupaten Purwakarta RSUD Bayu Asih"
              referrerPolicy="no-referrer"
              onError={onKopError}
              className="w-full h-auto block object-contain select-none"
            />
          ) : (
            <div className="border-b-4 border-double border-slate-900 pb-2 flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-md border border-slate-300 flex items-center justify-center text-emerald-700 shrink-0">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <p
                  className={`${
                    compact ? 'text-[9px]' : 'text-xs'
                  } font-semibold tracking-wide uppercase text-slate-800`}
                >
                  Pemerintah Kabupaten Purwakarta
                </p>
                <h2
                  className={`${
                    compact ? 'text-sm' : 'text-lg'
                  } font-bold text-slate-950`}
                >
                  RSUD &ldquo;BAYU ASIH&rdquo;
                </h2>
                <p
                  className={`${
                    compact ? 'text-[8px]' : 'text-[11px]'
                  } text-slate-600`}
                >
                  Jalan Veteran Nomor 39, Purwakarta Kode Pos 41115 · Telepon (0264) 200100
                </p>
              </div>
            </div>
          )}
        </header>

        {/* Judul Surat */}
        <div className={`text-center ${compact ? 'mb-3' : 'mb-5'}`}>
          <h1
            className={`${
              compact ? 'text-[10.5px]' : 'text-[13px]'
            } font-bold tracking-wide text-slate-950 uppercase inline-block border-b-[1.5px] border-slate-950 pb-0.5`}
          >
            SURAT PENDELEGASIAN TUGAS
          </h1>
        </div>

        {/* Isi Formulir */}
        <div className={`${bodyFont} ${compact ? 'space-y-2' : 'space-y-3'}`}>
          <p>Yang bertanda tangan dibawah ini :</p>

          <dl className={compact ? 'space-y-0.5' : 'space-y-1.5'}>
            {pemberiFields.map((field) => (
              <div
                key={`pemberi-${field.label}`}
                className={`grid ${labelCols} items-end`}
              >
                <dt>{field.label}</dt>
                <dd>:</dd>
                <dd
                  className={`border-b border-slate-900 ${
                    compact ? 'pb-[1px]' : 'pb-0.5'
                  } ${fieldHeight} ${
                    field.bold
                      ? 'whitespace-nowrap text-[11px] leading-tight font-semibold'
                      : 'break-words'
                  }`}
                >
                  {field.value.trim() || '\u00A0'}
                </dd>
              </div>
            ))}
          </dl>

          <p className={compact ? 'pt-1.5' : 'pt-2'}>
            Dengan ini saya mendelegasikan tugas beserta kewenangan kepada :
          </p>

          <dl className={compact ? 'space-y-0.5' : 'space-y-1.5'}>
            {penerimaFields.map((field) => (
              <div
                key={`penerima-${field.label}`}
                className={`grid ${labelCols} items-end`}
              >
                <dt>{field.label}</dt>
                <dd>:</dd>
                <dd
                  className={`border-b border-slate-900 ${
                    compact ? 'pb-[1px]' : 'pb-0.5'
                  } ${fieldHeight} ${
                    field.bold
                      ? 'whitespace-nowrap text-[14px] leading-tight font-semibold'
                      : 'break-words'
                  }`}
                >
                  {field.value.trim() || '\u00A0'}
                </dd>
              </div>
            ))}
          </dl>

          {/* Garis pemisah horizontal */}
          <div className={compact ? 'pt-2' : 'pt-3'}>
            <hr className="border-t border-slate-900" />
          </div>

          {/* Terhitung tanggal & Sampai tanggal */}
          <dl className={`${compact ? 'space-y-0.5 pt-0.5' : 'space-y-1.5 pt-1'}`}>
            <div className={`grid ${dateCols} items-end`}>
              <dt>Terhitung tanggal</dt>
              <dd>:</dd>
              <dd
                className={`border-b border-slate-900 ${
                  compact ? 'pb-[1px]' : 'pb-0.5'
                } ${fieldHeight} tabular-nums`}
              >
                {startDateDisplay || '\u00A0'}
              </dd>
            </div>
            <div className={`grid ${dateCols} items-end`}>
              <dt>Sampai tanggal</dt>
              <dd>:</dd>
              <dd
                className={`border-b border-slate-900 ${
                  compact ? 'pb-[1px]' : 'pb-0.5'
                } ${fieldHeight} tabular-nums`}
              >
                {endDateDisplay || '\u00A0'}
              </dd>
            </div>
          </dl>

          <p className={`${compact ? 'indent-5 pt-1' : 'indent-8 pt-2'}`}>
            Demikian surat pendelegasian tugas ini saya buat dengan sebenar-benarnya .
          </p>
        </div>
      </div>

      {/* Blok Tanda Tangan & Bagian Bawah */}
      <div className={`${bodyFont} ${compact ? 'mt-2' : 'mt-4'} break-inside-avoid`}>
        <div
          className={`grid grid-cols-2 ${compact ? 'gap-2' : 'gap-8'} items-start`}
        >
          {/* Kiri: Penerima Delegasi */}
          <div className={`text-center ${compact ? 'pt-3.5' : 'pt-5'}`}>
            <p className="mb-0.5 text-[10px] font-medium leading-tight whitespace-nowrap">
              Penerima Delegasi
            </p>
            <div className={`${sigBoxHeight} flex items-center justify-center my-0.5`}>
              {data.penerimaSignatureDataUrl ? (
                <img
                  src={data.penerimaSignatureDataUrl}
                  alt="Tanda tangan penerima delegasi"
                  referrerPolicy="no-referrer"
                  className={`${
                    compact ? 'max-h-[34px] max-w-[100px]' : 'max-h-[52px] max-w-[150px]'
                  } object-contain select-none`}
                />
              ) : null}
            </div>
            <div className={`inline-block ${sigLineWidth}`}>
              <div className="flex items-end justify-between">
                <span className="shrink-0 text-[14px] leading-tight">(</span>
                <span
                  className={`flex-1 border-b border-slate-900 px-0.5 pb-[1px] text-center font-semibold leading-tight whitespace-nowrap ${getSingleLineSigNameClass(
                    data.penerimaNama
                  )}`}
                >
                  {data.penerimaNama.trim() || '\u00A0'}
                </span>
                <span className="shrink-0 text-[14px] leading-tight">)</span>
              </div>
              <div className="flex items-end gap-1 mt-0.5 text-left">
                <span className="shrink-0">NIP :</span>
                <span className="flex-1 border-b border-slate-900 pb-[1px] tabular-nums break-all">
                  {data.penerimaNip.trim() || '\u00A0'}
                </span>
              </div>
            </div>
          </div>

          {/* Kanan: Purwakarta & Yang Mendelegasikan Tugas */}
          <div className="text-center">
            <div className="flex items-end gap-1 justify-start pl-2 mb-0.5">
              <span className="shrink-0">{lokasi},</span>
              <span className="flex-1 border-b border-slate-900 pb-[1px] text-left tabular-nums">
                {letterDateDisplay || '\u00A0'}
              </span>
            </div>
            <p className="mb-0.5 text-[10px] font-medium leading-tight whitespace-nowrap">
              Yang Mendelegasikan Tugas
            </p>
            <div className={`${sigBoxHeight} flex items-center justify-center my-0.5`}>
              {data.pemberiSignatureDataUrl ? (
                <img
                  src={data.pemberiSignatureDataUrl}
                  alt="Tanda tangan pemberi delegasi"
                  referrerPolicy="no-referrer"
                  className={`${
                    compact ? 'max-h-[34px] max-w-[100px]' : 'max-h-[52px] max-w-[150px]'
                  } object-contain select-none`}
                />
              ) : null}
            </div>
            <div className={`inline-block ${sigLineWidth}`}>
              <div className="flex items-end justify-between">
                <span className="shrink-0 text-[14px] leading-tight">(</span>
                <span
                  className={`flex-1 border-b border-slate-900 px-0.5 pb-[1px] text-center font-semibold leading-tight whitespace-nowrap ${getSingleLineSigNameClass(
                    data.pemberiNama
                  )}`}
                >
                  {data.pemberiNama.trim() || '\u00A0'}
                </span>
                <span className="shrink-0 text-[14px] leading-tight">)</span>
              </div>
              <div className="flex items-end gap-1 mt-0.5 text-left">
                <span className="shrink-0">NIP:</span>
                <span className="flex-1 border-b border-slate-900 pb-[1px] tabular-nums break-all">
                  {data.pemberiNip.trim() || '\u00A0'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Bagian Bawah: CUTI/SISA CUTI + Paraf Hirarki (Kiri) & Mengetahui (Kanan) */}
        <div
          className={`${compact ? 'mt-3' : 'mt-5'} grid grid-cols-2 ${
            compact ? 'gap-4' : 'gap-10'
          } items-start break-inside-avoid`}
        >
          {/* Kiri Bawah: Kotak CUTI / SISA CUTI + Tabel Paraf Hirarki */}
          <div className={compact ? 'space-y-2' : 'space-y-3'}>
            {/* Tabel CUTI & SISA CUTI */}
            <table
              className={`w-[86%] border-collapse border border-slate-900 ${tableText} text-slate-950`}
            >
              <tbody>
                <tr>
                  <td
                    className={`border border-slate-900 ${
                      compact ? 'px-1.5 py-1' : 'px-2 py-1.5'
                    } w-[38%] uppercase`}
                  >
                    {data.leaveType === 'CAP' ? 'CAP' : 'CUTI'}
                  </td>
                  <td
                    className={`border border-slate-900 ${
                      compact ? 'px-1 py-1' : 'px-1.5 py-1.5'
                    } text-center w-[8%]`}
                  >
                    :
                  </td>
                  <td
                    className={`border border-slate-900 ${
                      compact ? 'px-1.5 py-1' : 'px-2 py-1.5'
                    } text-center w-[32%]`}
                  >
                    <span className="inline-block w-full border-b border-dotted border-slate-900 tabular-nums leading-tight">
                      {data.cutiHari.trim() || '\u00A0'}
                    </span>
                  </td>
                  <td
                    className={`border border-slate-900 ${
                      compact ? 'px-1.5 py-1' : 'px-2 py-1.5'
                    } text-center w-[22%] uppercase`}
                  >
                    HARI
                  </td>
                </tr>
                <tr>
                  <td
                    className={`border border-slate-900 ${
                      compact ? 'px-1.5 py-1' : 'px-2 py-1.5'
                    } uppercase`}
                  >
                    SISA CUTI
                  </td>
                  <td
                    className={`border border-slate-900 ${
                      compact ? 'px-1 py-1' : 'px-1.5 py-1.5'
                    } text-center`}
                  >
                    :
                  </td>
                  <td
                    className={`border border-slate-900 ${
                      compact ? 'px-1.5 py-1' : 'px-2 py-1.5'
                    } text-center`}
                  >
                    <span className="inline-block w-full border-b border-dotted border-slate-900 tabular-nums leading-tight">
                      {data.sisaCutiHari.trim() || '\u00A0'}
                    </span>
                  </td>
                  <td
                    className={`border border-slate-900 ${
                      compact ? 'px-1.5 py-1' : 'px-2 py-1.5'
                    } text-center uppercase`}
                  >
                    HARI
                  </td>
                </tr>
              </tbody>
            </table>

            {/* Tabel Paraf Hirarki */}
            <table
              className={`w-full border-collapse border border-slate-900 ${tableText} text-slate-950`}
            >
              <thead>
                <tr>
                  <th
                    colSpan={2}
                    className={`border border-slate-900 ${
                      compact ? 'px-1.5 py-0.5' : 'px-2 py-1'
                    } text-center font-bold`}
                  >
                    Paraf Hirarki
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td
                    className={`border border-slate-900 ${
                      compact ? 'px-1.5 py-1' : 'px-2 py-2'
                    } align-middle w-[64%]`}
                  >
                    <div className="leading-tight">Apoteker Penanggung Jawab</div>
                    {data.apjNama?.trim() && (
                      <div
                        className={`${getSingleLineTableNameClass(
                          data.apjNama
                        )} font-medium text-slate-700 leading-tight mt-0.5 whitespace-nowrap`}
                      >
                        {data.apjNama.trim()}
                      </div>
                    )}
                  </td>
                  <td
                    className={`border border-slate-900 ${
                      compact ? 'px-1 py-1' : 'px-1.5 py-1.5'
                    } align-middle w-[36%]`}
                  >
                    <div className="flex items-center gap-1 min-h-[20px]">
                      <span className="shrink-0">:</span>
                      {data.parafApjDataUrl ? (
                        <img
                          src={data.parafApjDataUrl}
                          alt="Paraf Apoteker Penanggung Jawab"
                          referrerPolicy="no-referrer"
                          className="max-h-[20px] max-w-[54px] w-auto h-auto object-contain select-none"
                        />
                      ) : null}
                    </div>
                  </td>
                </tr>
                <tr>
                  <td
                    className={`border border-slate-900 ${
                      compact ? 'px-1.5 py-1' : 'px-2 py-2'
                    } align-middle`}
                  >
                    <div className="leading-tight">Koordinator</div>
                    {data.koordinatorNama?.trim() && (
                      <div
                        className={`${getSingleLineTableNameClass(
                          data.koordinatorNama
                        )} font-medium text-slate-700 leading-tight mt-0.5 whitespace-nowrap`}
                      >
                        {data.koordinatorNama.trim()}
                      </div>
                    )}
                  </td>
                  <td
                    className={`border border-slate-900 ${
                      compact ? 'px-1 py-1' : 'px-1.5 py-1.5'
                    } align-middle`}
                  >
                    <div className="flex items-center gap-1 min-h-[20px]">
                      <span className="shrink-0">:</span>
                      {data.parafKoordinatorDataUrl ? (
                        <img
                          src={data.parafKoordinatorDataUrl}
                          alt="Paraf Koordinator"
                          referrerPolicy="no-referrer"
                          className="max-h-[20px] max-w-[54px] w-auto h-auto object-contain select-none"
                        />
                      ) : null}
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Kanan Bawah: Mengetahui Kepala Instalasi Farmasi */}
          <div className="text-center">
            <p>Mengetahui</p>
            <p className={compact ? 'mt-2' : 'mt-3'}>Kepala Instalasi Farmasi</p>
            <p className="leading-tight">RSUD Bayu Asih Kabupaten Purwakarta</p>

            <div className={`${sigBoxHeight} flex items-center justify-center my-0.5`} />

            <div className={`inline-block ${sigLineWidth}`}>
              <div className="flex items-end justify-between">
                <span className="shrink-0">(</span>
                <span className="flex-1 border-b border-slate-900 px-1 pb-[1px] text-center font-medium leading-tight whitespace-nowrap text-[11px]">
                  {data.mengetahuiNama.trim() || '\u00A0'}
                </span>
                <span className="shrink-0">)</span>
              </div>
              <div className="flex items-end gap-1 mt-0.5 text-left">
                <span className="shrink-0">NIP :</span>
                <span className="flex-1 border-b border-slate-900 pb-[1px] tabular-nums break-all">
                  {data.mengetahuiNip.trim() || '\u00A0'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer Pojok Kanan Bawah */}
      <footer className="mt-2 pt-1.5 flex justify-end break-inside-avoid">
        <span className="text-[9.5px] font-bold tracking-wide text-slate-900">
          {footerLabel}
        </span>
      </footer>
    </div>
  );
}

export function DelegasiDocumentPreview({
  data,
  zoom,
}: DelegasiDocumentPreviewProps) {
  const [kopError, setKopError] = useState(false);
  const sheetRef = useRef<HTMLElement>(null);
  const [sheetHeight, setSheetHeight] = useState<number | null>(null);

  const paperWidthCss = '148mm';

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

  return (
    <div className="print-only-container flex justify-center w-full">
      <style>{`@media print { @page { size: A5 portrait; margin: 7mm 9mm; } }`}</style>
      <div
        className="print-scale-box relative mx-auto"
        style={{
          width: `calc(${paperWidthCss} * ${zoom})`,
          height: sheetHeight ? `${Math.round(sheetHeight * zoom)}px` : undefined,
        }}
      >
        <div
          className="print-scale-inner origin-top-left transition-transform duration-150 ease-out"
          style={{
            transform: `scale(${zoom})`,
            width: paperWidthCss,
          }}
        >
          <article
            ref={sheetRef}
            className="a4-sheet bg-white text-slate-950 w-[148mm] min-h-[210mm] px-[9mm] py-[7mm] flex flex-col shadow-[0_6px_30px_rgba(15,23,42,0.08)] border border-slate-200/90 print:shadow-none print:border-none"
            aria-label="Pratinjau Dokumen Surat Pendelegasian Tugas (A5 Portrait)"
          >
            <DelegasiFormContent
              data={data}
              compact
              kopError={kopError}
              onKopError={() => setKopError(true)}
            />
          </article>
        </div>
      </div>
    </div>
  );
}

import React, { useEffect, useRef, useState } from 'react';
import { Building2 } from 'lucide-react';
import { RKK_OPTION_DEFINITIONS, RKK_SECTIONS } from '../data/rkkQuestions';
import { RkkFormData, RkkOption } from '../types/form';

interface RkkDocumentPreviewProps {
  data: RkkFormData;
  zoom: number;
  onToggleAnswer?: (questionId: string, option: RkkOption) => void;
}

const KOP_IMAGE_SRC = '/assets/aistudio/KOP_BAYU_ASIH.PDF_7f8b2939.png';
const EMPTY_DOTS =
  '…………………………………………………………………………………………';
const OPTION_COLUMNS: RkkOption[] = ['M', 'DS', 'TA', 'TK'];

export function RkkDocumentPreview({
  data,
  zoom,
  onToggleAnswer,
}: RkkDocumentPreviewProps) {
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
  }, [data]);

  const identityRows = [
    { label: 'Nama', value: data.nama.trim() },
    { label: 'No. STR', value: data.noStr.trim() },
    { label: 'Tempat/Tanggal Lahir', value: data.tempatTanggalLahir.trim() },
    { label: 'Pendidikan', value: data.pendidikan.trim() },
    { label: 'Unit Kerja', value: data.unitKerja.trim() },
  ];

  const lampiranName = data.nama.trim() || '………………';
  const lampiranNumber = data.skNumber.trim() || '……………..';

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
            aria-label="Pratinjau Dokumen Rincian Kewenangan Klinis"
          >
            {/* Kop Surat Resmi RSUD Bayu Asih */}
            <header className="mb-4">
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

            {/* Judul & Pilihan Profesi (Sebelum Nama) */}
            <div className="text-center mb-4">
              <h1 className="text-[13px] font-bold text-slate-950">
                Rincian Kewenangan Klinis (RKK)
              </h1>
              <p className="text-[12.5px] font-bold text-slate-950 mt-1.5">
                {data.role}
              </p>
            </div>

            {/* Identitas */}
            <dl className="text-[11.5px] leading-relaxed text-slate-950 space-y-1.5 mb-5">
              {identityRows.map((item) => (
                <div
                  key={item.label}
                  className="grid grid-cols-[170px_14px_1fr] items-baseline"
                >
                  <dt className="text-slate-950">{item.label}</dt>
                  <dd className="text-slate-950">:</dd>
                  <dd className="text-slate-950 break-words">
                    {item.value ? (
                      item.value
                    ) : (
                      <span className="tracking-tight text-slate-900">
                        {EMPTY_DOTS}
                      </span>
                    )}
                  </dd>
                </div>
              ))}
            </dl>

            {/* Pengantar & Lampiran SK */}
            <div className="text-[11.5px] text-slate-950 space-y-2.5 mb-4">
              <p className="font-bold">
                Dengan kompetensi/kewenangan klinis sebagai berikut :
              </p>

              <p className="text-center font-bold uppercase tracking-wide pt-0.5">
                RINCIAN KEWENANGAN KLINIS
              </p>

              <div className="flex justify-end">
                <div className="w-[54%] text-[10.5px] leading-[1.45] uppercase text-slate-950">
                  <p>LAMPIRAN</p>
                  <p>KEPUTUSAN DIREKTUR RUMAH SAKIT UMUM</p>
                  <p>DAERAH BAYU ASIH</p>
                  <p>NOMOR {lampiranNumber}</p>
                  <p>TENTANG</p>
                  <p>SURAT PENUGASAN KLINIS DAN RINCIAN</p>
                  <p>KEWENANGAN KLINIS ATAS NAMA {lampiranName}</p>
                </div>
              </div>

              <p className="text-center font-bold uppercase tracking-wide pt-1">
                RINCIAN KEWENANGAN KLINIS
              </p>
            </div>

            {/* Tabel Rincian Kewenangan Klinis */}
            <table className="a4-table w-full border-collapse border border-slate-900 text-[11px] text-slate-950 mb-5">
              <thead>
                <tr>
                  <th
                    rowSpan={2}
                    className="border border-slate-900 px-2 py-1.5 text-center font-bold w-10 align-middle"
                  >
                    No
                  </th>
                  <th
                    rowSpan={2}
                    className="border border-slate-900 px-3 py-1.5 text-center font-bold align-middle"
                  >
                    Kewenangan Klinis
                  </th>
                  <th
                    colSpan={2}
                    className="border border-slate-900 px-2 py-1 text-center font-bold"
                  >
                    Disetujui
                  </th>
                  <th
                    colSpan={2}
                    className="border border-slate-900 px-2 py-1 text-center font-bold"
                  >
                    Ditolak
                  </th>
                </tr>
                <tr>
                  <th className="border border-slate-900 px-2 py-1 text-center font-bold w-12">
                    M
                  </th>
                  <th className="border border-slate-900 px-2 py-1 text-center font-bold w-12">
                    DS
                  </th>
                  <th className="border border-slate-900 px-2 py-1 text-center font-bold w-12">
                    TA
                  </th>
                  <th className="border border-slate-900 px-2 py-1 text-center font-bold w-12">
                    TK
                  </th>
                </tr>
              </thead>
              <tbody>
                {RKK_SECTIONS.map((section) => (
                  <React.Fragment key={section.id}>
                    <tr>
                      <td
                        colSpan={6}
                        className="border border-slate-900 px-2.5 py-1.5 font-bold text-slate-950"
                      >
                        {section.title}
                      </td>
                    </tr>
                    {section.items.map((item) => {
                      const selected = data.answers[item.id];
                      return (
                        <tr key={item.id}>
                          <td className="border border-slate-900 px-2 py-1.5 text-center tabular-nums">
                            {item.no}
                          </td>
                          <td className="border border-slate-900 px-2.5 py-1.5 leading-snug">
                            {item.label}
                          </td>
                          {OPTION_COLUMNS.map((opt) => {
                            const isChecked = selected === opt;
                            return (
                              <td
                                key={opt}
                                onClick={() =>
                                  onToggleAnswer?.(item.id, opt)
                                }
                                title={
                                  onToggleAnswer
                                    ? `Pilih ${opt} untuk ${item.label}`
                                    : undefined
                                }
                                className={`border border-slate-900 px-1 py-1 text-center font-bold text-[13px] leading-none select-none ${
                                  onToggleAnswer
                                    ? 'cursor-pointer hover:bg-emerald-50/70 print:hover:bg-transparent'
                                    : ''
                                }`}
                              >
                                {isChecked ? '✓' : ''}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </React.Fragment>
                ))}
              </tbody>
            </table>

            {/* Keterangan */}
            <div className="break-inside-avoid text-[11px] text-slate-950 mb-8">
              <p className="font-bold mb-2">KETERANGAN :</p>
              <div className="space-y-1.5">
                {RKK_OPTION_DEFINITIONS.map((def) => (
                  <div
                    key={def.code}
                    className="grid grid-cols-[44px_12px_1fr]"
                  >
                    <span>{def.code}</span>
                    <span>:</span>
                    <span>{def.label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Paraf Hierarki & Direktur RSUD Bayu Asih */}
            <div className="break-inside-avoid flex flex-row items-start justify-between gap-6 text-[11px] text-slate-950 pt-2">
              <table className="border-collapse border border-slate-900 w-[230px]">
                <thead>
                  <tr>
                    <th
                      colSpan={2}
                      className="border border-slate-900 px-3 py-1.5 text-center font-normal"
                    >
                      PARAF HIERARKI
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-slate-900 px-3 py-2 w-[170px]">
                      Kabid. Penunjang
                    </td>
                    <td className="border border-slate-900 px-2 py-2 w-[60px]" />
                  </tr>
                  <tr>
                    <td className="border border-slate-900 px-3 py-2">
                      Wakil Direktur Pelayanan
                    </td>
                    <td className="border border-slate-900 px-2 py-2" />
                  </tr>
                </tbody>
              </table>

              <div className="w-[230px] text-center">
                <p className="uppercase">DIREKTUR RSUD BAYU ASIH,</p>
                <div className="h-16" />
                <p className="uppercase">
                  {data.directorName.trim() || 'TRI MUHAMMAD'}
                </p>
              </div>
            </div>
          </article>
        </div>
      </div>
    </div>
  );
}

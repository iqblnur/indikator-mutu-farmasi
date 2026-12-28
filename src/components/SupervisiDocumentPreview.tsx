import React, { useEffect, useRef, useState } from 'react';
import { Building2 } from 'lucide-react';
import {
  getSupervisiBannerTitle,
  getSupervisiSections,
  getSupervisiUnitFieldLabel,
} from '../data/supervisiQuestions';
import { SupervisiFormData, SupervisiMode } from '../types/form';
import { formatIndonesianDate } from '../utils/dateFormat';

interface SupervisiDocumentPreviewProps {
  mode: SupervisiMode;
  data: SupervisiFormData;
  activeItemId: string | null;
  onSelectItem: (id: string) => void;
  zoom: number;
}

const KOP_IMAGE_SRC = '/assets/aistudio/KOP_BAYU_ASIH.PDF_7f8b2939.png';

export function SupervisiDocumentPreview({
  mode,
  data,
  activeItemId,
  onSelectItem,
  zoom,
}: SupervisiDocumentPreviewProps) {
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
  }, [data, mode]);

  const formattedDate = data.tanggalSupervisi
    ? (
        formatIndonesianDate(data.tanggalSupervisi, 'dd MMMM yyyy') ||
        data.tanggalSupervisi
      ).toUpperCase()
    : '';

  const bannerTitle = getSupervisiBannerTitle(mode);
  const sections = getSupervisiSections(mode);
  const isDepo = mode === 'depo';
  const accentBgClass = isDepo ? 'bg-[#d9e8f5]' : 'bg-[#e2ddf5]';

  const infoRows = [
    { label: getSupervisiUnitFieldLabel(mode), value: data.namaUnit.trim() },
    {
      label: isDepo ? 'PETUGAS YANG MEN-SUPERVISI' : 'PETUGAS YANG MENSUPERVISI',
      value: data.petugasMensupervisi.trim(),
    },
    {
      label: 'PETUGAS YANG DI-SUPERVISI',
      value: data.petugasDisupervisi.trim(),
    },
    { label: 'TANGGAL SUPERVISI', value: formattedDate },
  ];

  return (
    <div className="print-only-container flex justify-center w-full">
      <style>{`@media print { @page { size: A4 portrait; margin: 8mm 11mm; } }`}</style>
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
            className={`a4-sheet bg-white text-slate-950 w-[210mm] min-h-[297mm] ${
              isDepo ? 'px-[11mm] py-[7mm]' : 'px-[12mm] py-[10mm]'
            } shadow-[0_6px_30px_rgba(15,23,42,0.08)] border border-slate-200/90 print:shadow-none print:border-none`}
            aria-label={`Pratinjau Dokumen ${bannerTitle}`}
          >
            {/* 1. Kop Surat Resmi RSUD Bayu Asih */}
            <header className={isDepo ? 'mb-1.5' : 'mb-2.5'}>
              {!kopError ? (
                <img
                  src={KOP_IMAGE_SRC}
                  alt="Kop Surat Pemerintah Kabupaten Purwakarta RSUD Bayu Asih"
                  referrerPolicy="no-referrer"
                  onError={() => setKopError(true)}
                  className="w-full h-auto block object-contain select-none"
                />
              ) : (
                <div className="border-b-4 border-double border-slate-900 pb-2.5 flex items-center gap-3">
                  <div className="w-12 h-12 rounded-lg border border-slate-300 flex items-center justify-center text-emerald-700 shrink-0">
                    <Building2 className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold tracking-wide uppercase text-slate-700">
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

            {/* Garis tipis atas & Judul Banner */}
            <div className="border-t border-slate-900 pt-1">
              <div
                className={`border border-slate-900 ${accentBgClass} ${
                  isDepo ? 'py-0.5 px-3' : 'py-1 px-3'
                } text-center`}
              >
                <h1
                  className={`${
                    isDepo ? 'text-[12px]' : 'text-[13px]'
                  } font-medium italic tracking-wide text-slate-950 uppercase`}
                >
                  {bannerTitle}
                </h1>
              </div>
            </div>

            {/* 2. Tabel Identitas Supervisi */}
            <table
              className={`w-full border-collapse border border-slate-900 ${
                isDepo ? 'text-[10px] mt-1.5' : 'text-[11px] mt-2'
              } text-slate-950`}
            >
              <tbody>
                {infoRows.map((row) => (
                  <tr key={row.label}>
                    <td
                      className={`border border-slate-900 ${
                        isDepo ? 'px-2 py-[2px] w-[42%]' : 'px-2 py-1 w-[34%]'
                      } uppercase tracking-tight`}
                    >
                      {row.label}
                    </td>
                    <td
                      className={`border border-slate-900 ${
                        isDepo ? 'px-1 py-[2px] w-[2.5%]' : 'px-1.5 py-1 w-[3%]'
                      } text-center`}
                    >
                      :
                    </td>
                    <td
                      className={`border border-slate-900 ${
                        isDepo ? 'px-2 py-[2px]' : 'px-2 py-1'
                      } font-normal`}
                    >
                      {row.value || '\u00A0'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* 3. Tabel Aspek & Hasil Penilaian */}
            <table
              className={`a4-table w-full border-collapse border border-slate-900 ${
                isDepo
                  ? 'text-[9px] leading-[1.22] mt-1.5'
                  : 'text-[10.5px] mt-2.5'
              } text-slate-950`}
            >
              <thead>
                <tr className="bg-white">
                  <th
                    className={`border border-slate-900 text-center font-normal ${
                      isDepo
                        ? 'px-1 py-1 text-[10.5px] w-[28px]'
                        : 'px-1.5 py-1.5 text-[12px] w-[34px]'
                    }`}
                  >
                    NO
                  </th>
                  <th
                    className={`border border-slate-900 text-center font-normal ${
                      isDepo
                        ? 'px-2 py-1 text-[11px]'
                        : 'px-2 py-1.5 text-[13px]'
                    }`}
                  >
                    ASPEK PENILAIAN
                  </th>
                  <th
                    className={`border border-slate-900 text-center font-normal ${
                      isDepo
                        ? 'px-2 py-1 text-[11px] w-[25%]'
                        : 'px-2 py-1.5 text-[13px] w-[26%]'
                    }`}
                  >
                    HASIL PENILAIAN
                  </th>
                </tr>
              </thead>
              <tbody>
                {sections.map((section) => {
                  const sectionItems = data.items.filter(
                    (item) => item.section === section.id
                  );

                  return (
                    <React.Fragment key={section.id}>
                      {/* Sub-header Bagian */}
                      <tr className={accentBgClass}>
                        <td
                          colSpan={3}
                          className={`border border-slate-900 italic text-slate-950 ${
                            isDepo
                              ? 'px-2 py-[1.5px] text-[9px]'
                              : 'px-3 py-0.5 text-[11px]'
                          }`}
                        >
                          {section.title}
                        </td>
                      </tr>

                      {/* Baris Aspek */}
                      {sectionItems.map((item) => {
                        const isSelected = activeItemId === item.id;
                        const photos = item.photos ?? [];
                        const hasNote = Boolean(item.catatan.trim());

                        return (
                          <tr
                            key={item.id}
                            onClick={() => onSelectItem(item.id)}
                            title="Klik untuk mengedit aspek ini"
                            className={`cursor-pointer transition-colors ${
                              isSelected
                                ? 'bg-emerald-50/50 print:bg-transparent'
                                : 'hover:bg-slate-50/80 print:hover:bg-transparent'
                            }`}
                          >
                            <td
                              className={`border border-slate-900 text-center align-middle italic tabular-nums ${
                                isDepo ? 'px-1 py-[2px]' : 'px-1.5 py-1'
                              }`}
                            >
                              {item.no}
                            </td>
                            <td
                              className={`border border-slate-900 align-middle italic ${
                                isDepo
                                  ? 'px-1.5 py-[2px] text-[10.5px] leading-[1.24]'
                                  : 'px-2 py-1 text-[12px] leading-snug'
                              }`}
                            >
                              {item.aspek}
                            </td>
                            <td className="border border-slate-900 p-0 align-middle">
                              <div
                                className={`text-center break-words ${
                                  isDepo
                                    ? 'px-1.5 py-[2px] leading-[1.2]'
                                    : 'px-2 py-1'
                                }`}
                              >
                                <span className="font-normal">
                                  {item.hasil || '\u00A0'}
                                </span>
                                {hasNote && (
                                  <p className="text-[8.5px] text-slate-600 mt-0.5 leading-tight">
                                    {item.catatan.trim()}
                                  </p>
                                )}
                              </div>
                              {photos.length > 0 && (
                                <div className="border-t border-slate-900 p-1.5 flex flex-col items-center gap-1.5">
                                  {photos.map((photo, idx) => (
                                    <img
                                      key={photo.id}
                                      src={photo.dataUrl}
                                      alt={
                                        photo.name ||
                                        `Dokumentasi aspek ${item.no} #${idx + 1}`
                                      }
                                      referrerPolicy="no-referrer"
                                      className="max-h-[165px] w-auto max-w-full object-contain block"
                                    />
                                  ))}
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>

            {/* 4. Blok Tanda Tangan Petugas (Bawah) */}
            <div
              className={`${
                isDepo ? 'mt-3 text-[10px]' : 'mt-5 text-[11.5px]'
              } grid grid-cols-2 gap-10 text-slate-950 break-inside-avoid`}
            >
              <div className="text-center">
                <p>Petugas Yang Disupervisi</p>
                <div className="h-[52px] flex items-center justify-center my-1">
                  {data.disupervisiSignatureDataUrl ? (
                    <img
                      src={data.disupervisiSignatureDataUrl}
                      alt="Tanda tangan petugas yang disupervisi"
                      referrerPolicy="no-referrer"
                      className="max-h-[48px] max-w-[140px] object-contain select-none"
                    />
                  ) : null}
                </div>
                <p className="whitespace-nowrap">
                  (
                  {data.petugasDisupervisi.trim() ? (
                    <span className="inline-block min-w-[140px] px-2 border-b border-slate-900 font-medium">
                      {data.petugasDisupervisi.trim()}
                    </span>
                  ) : (
                    <span className="inline-block w-[150px] border-b border-slate-900">
                      {'\u00A0'}
                    </span>
                  )}
                  )
                </p>
              </div>

              <div className="text-center">
                <p>Petugas Yang Mensupervisi</p>
                <div className="h-[52px] flex items-center justify-center my-1">
                  {data.mensupervisiSignatureDataUrl ? (
                    <img
                      src={data.mensupervisiSignatureDataUrl}
                      alt="Tanda tangan petugas yang mensupervisi"
                      referrerPolicy="no-referrer"
                      className="max-h-[48px] max-w-[140px] object-contain select-none"
                    />
                  ) : null}
                </div>
                <p className="whitespace-nowrap">
                  (
                  {data.petugasMensupervisi.trim() ? (
                    <span className="inline-block min-w-[140px] px-2 border-b border-slate-900 font-medium">
                      {data.petugasMensupervisi.trim()}
                    </span>
                  ) : (
                    <span className="inline-block w-[150px] border-b border-slate-900">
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

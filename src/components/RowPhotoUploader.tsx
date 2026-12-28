import React, { useState } from 'react';
import { ImagePlus, X } from 'lucide-react';
import { FindingPhoto } from '../types/form';
import { processUploadedImage } from '../utils/imageUpload';

interface RowPhotoUploaderProps {
  rowId: string;
  photos: FindingPhoto[];
  onChange: (photos: FindingPhoto[]) => void;
  label?: string;
  maxPhotos?: number;
}

export function RowPhotoUploader({
  rowId,
  photos,
  onChange,
  label = 'Foto Temuan (Opsional)',
  maxPhotos,
}: RowPhotoUploaderProps) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isAtLimit = typeof maxPhotos === 'number' && photos.length >= maxPhotos;

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    if (isAtLimit) {
      setErrorMsg(`Maksimal ${maxPhotos} foto yang dapat diunggah.`);
      return;
    }

    setIsProcessing(true);
    setErrorMsg(null);

    try {
      let files = Array.from(fileList).filter((f) =>
        f.type.startsWith('image/')
      );
      if (files.length === 0) {
        setErrorMsg('Pilih file gambar (JPG, PNG, WEBP).');
        return;
      }

      if (typeof maxPhotos === 'number') {
        const remaining = Math.max(0, maxPhotos - photos.length);
        if (files.length > remaining) {
          files = files.slice(0, remaining);
          setErrorMsg(`Maksimal ${maxPhotos} foto; hanya ${remaining} foto tambahan yang disimpan.`);
        }
      }

      const processed = await Promise.all(files.map(processUploadedImage));
      onChange([...photos, ...processed]);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal memproses foto.'
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRemove = (photoId: string) => {
    setErrorMsg(null);
    onChange(photos.filter((p) => p.id !== photoId));
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={`photo-upload-${rowId}`}
          className="text-xs font-semibold text-slate-700"
        >
          {label}
        </label>
        <span className="text-xs text-slate-500 tabular-nums">
          {typeof maxPhotos === 'number'
            ? `${photos.length}/${maxPhotos} foto`
            : photos.length === 0
              ? 'Belum ada gambar'
              : `${photos.length} gambar`}
        </span>
      </div>

      {photos.length > 0 && (
        <div className="grid grid-cols-1 gap-2.5 max-w-[280px]">
          {photos.map((photo, idx) => (
            <div
              key={photo.id}
              className="relative group rounded-lg border border-slate-200 bg-slate-50 overflow-hidden"
            >
              <img
                src={photo.dataUrl}
                alt={photo.name || `Gambar temuan ${idx + 1}`}
                referrerPolicy="no-referrer"
                className="w-full h-28 object-contain bg-white"
              />
              <button
                type="button"
                onClick={() => handleRemove(photo.id)}
                title="Hapus gambar"
                aria-label={`Hapus gambar ${idx + 1}`}
                className="absolute top-1 right-1 p-1 rounded-md bg-slate-900/75 text-white hover:bg-rose-600 transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      <div
        onDragOver={(e) => {
          e.preventDefault();
        }}
        onDrop={(e) => {
          e.preventDefault();
          void handleFiles(e.dataTransfer.files);
        }}
        className="flex flex-wrap items-center gap-2"
      >
        <input
          id={`photo-upload-${rowId}`}
          type="file"
          accept="image/*"
          multiple
          disabled={isAtLimit}
          onChange={(e) => {
            void handleFiles(e.target.files);
            e.target.value = '';
          }}
          className="sr-only"
        />
        {!isAtLimit && (
          <label
            htmlFor={`photo-upload-${rowId}`}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50/60 hover:bg-emerald-50 border border-dashed border-emerald-600/60 hover:border-emerald-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ImagePlus className="w-4 h-4 text-emerald-700" />
            <span>{isProcessing ? 'Memproses gambar...' : 'Tambah Gambar'}</span>
          </label>
        )}

        {photos.length > 1 && (
          <button
            type="button"
            onClick={() => {
              setErrorMsg(null);
              onChange([]);
            }}
            className="px-2.5 py-2 text-xs font-medium text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Hapus Semua
          </button>
        )}
      </div>

      {errorMsg && (
        <p className="text-xs text-rose-600" role="alert">
          {errorMsg}
        </p>
      )}
    </div>
  );
}

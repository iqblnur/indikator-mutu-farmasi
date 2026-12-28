import { FindingPhoto } from '../types/form';

const MAX_IMAGE_DIMENSION = 900;
const JPEG_QUALITY = 0.82;

export function processUploadedImage(file: File): Promise<FindingPhoto> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak didukung.'));
      img.onload = () => {
        const origW = img.naturalWidth || img.width;
        const origH = img.naturalHeight || img.height;

        if (!origW || !origH) {
          reject(new Error('Dimensi gambar tidak valid.'));
          return;
        }

        const scale = Math.min(
          1,
          MAX_IMAGE_DIMENSION / origW,
          MAX_IMAGE_DIMENSION / origH
        );
        const targetW = Math.max(1, Math.round(origW * scale));
        const targetH = Math.max(1, Math.round(origH * scale));

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Kanvas tidak tersedia.'));
          return;
        }

        // Fill white background so transparent PNGs convert cleanly to JPEG
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.drawImage(img, 0, 0, targetW, targetH);

        const dataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);
        resolve({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          dataUrl,
          width: targetW,
          height: targetH,
          name: file.name,
        });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

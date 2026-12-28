import {
  SupervisiAspectItem,
  SupervisiMode,
  SupervisiSavedRecord,
  SupervisiSectionId,
} from '../types/form';

export interface SupervisiSectionMeta {
  id: SupervisiSectionId;
  title: string;
}

export const SUPERVISI_SECTIONS: SupervisiSectionMeta[] = [
  {
    id: 'TROLI_EMERGENCY',
    title: 'TROLI EMERGENCY',
  },
  {
    id: 'PENYIMPANAN_PENDISTRIBUSIAN',
    title: 'PENYIMPANAN dan PENDISTRIBUSIAN',
  },
];

export const SUPERVISI_DEPO_SECTIONS: SupervisiSectionMeta[] = [
  {
    id: 'DEPO_MUTU',
    title: 'MUTU',
  },
  {
    id: 'DEPO_PELAYANAN_FARMASI',
    title: 'PELAYANAN FARMASI',
  },
  {
    id: 'DEPO_SARANA_PRASARANA',
    title: 'SARANA PRASARANA',
  },
  {
    id: 'DEPO_PERBEKALAN_FARMASI',
    title: 'PERBEKALAN FARMASI',
  },
];

export function getSupervisiSections(
  mode: SupervisiMode
): SupervisiSectionMeta[] {
  return mode === 'depo' ? SUPERVISI_DEPO_SECTIONS : SUPERVISI_SECTIONS;
}

export function getSupervisiBannerTitle(mode: SupervisiMode): string {
  return mode === 'depo'
    ? 'SUPERVISI DEPO FARMASI'
    : 'SUPERVISI APOTEKER RUANGAN';
}

export function getSupervisiUnitFieldLabel(_mode: SupervisiMode): string {
  return 'NAMA UNIT YANG DISUPERVISI';
}

export const SUPERVISI_UNIT_SUGGESTIONS = [
  'VK',
  'IGD',
  'ICU',
  'NICU',
  'PICU',
  'OK / Bedah Sentral',
  'Rawat Inap',
  'Poliklinik Rawat Jalan',
  'Hemodialisa',
];

export const SUPERVISI_DEPO_UNIT_SUGGESTIONS = [
  'DEPO FARMASI DAHLIA',
  'DEPO FARMASI RAWAT JALAN',
  'DEPO FARMASI RAWAT INAP',
  'DEPO FARMASI IGD',
  'DEPO FARMASI OK',
  'DEPO FARMASI ICU',
  'GUDANG FARMASI',
];

interface SupervisiTemplateItem {
  id: string;
  section: SupervisiSectionId;
  no: number;
  aspek: string;
  supportsPhotoHint?: boolean;
}

export const SUPERVISI_TEMPLATE_ITEMS: SupervisiTemplateItem[] = [
  // Section 1: TROLI EMERGENCY
  {
    id: 'te-1',
    section: 'TROLI_EMERGENCY',
    no: 1,
    aspek: 'Tersedianya daftar obat emergency di ruangan',
  },
  {
    id: 'te-2',
    section: 'TROLI_EMERGENCY',
    no: 2,
    aspek:
      'Tersedianya formulir serah terima troli emergency antar shift yang selalu di isi oleh petugas terkait',
  },
  {
    id: 'te-3',
    section: 'TROLI_EMERGENCY',
    no: 3,
    aspek:
      'Tersedia formulir berita acara pembukaan dan penutupan kunci sekali pakai troli emergency',
  },
  {
    id: 'te-4',
    section: 'TROLI_EMERGENCY',
    no: 4,
    aspek:
      'Troli emergency diletakkan ditempat yang mudah diakses dan aman dari pencurian',
  },
  {
    id: 'te-5',
    section: 'TROLI_EMERGENCY',
    no: 5,
    aspek: 'Troli emergency selalu terkunci saat tidak digunakan',
  },
  {
    id: 'te-6',
    section: 'TROLI_EMERGENCY',
    no: 6,
    aspek:
      'Troli emergency dalam keadaan bersih, tidak digunakan untuk menyimpan barang-barang yang lain ( tambah foto jika diperlukan )',
    supportsPhotoHint: true,
  },
  {
    id: 'te-7',
    section: 'TROLI_EMERGENCY',
    no: 7,
    aspek:
      'Tidak ada obat atau BMHP kadaluarsa dan rusak di dalam Troli emergensi, obat atau BMHP yang mendekati expired date 3 bulan kadaluarsa ditarik dan diganti dengan yang baru',
  },
  {
    id: 'te-8',
    section: 'TROLI_EMERGENCY',
    no: 8,
    aspek:
      'Obat atau BMHP emergency yang digunakan diganti maximal 1 x 24 jam',
  },

  // Section 2: PENYIMPANAN dan PENDISTRIBUSIAN
  {
    id: 'pp-1',
    section: 'PENYIMPANAN_PENDISTRIBUSIAN',
    no: 1,
    aspek:
      'Obat disimpan sesuai pada loker pasien yang telah disediakan ( tambah foto jika diperlukan)',
    supportsPhotoHint: true,
  },
  {
    id: 'pp-2',
    section: 'PENYIMPANAN_PENDISTRIBUSIAN',
    no: 2,
    aspek:
      'Dilakukan retur obat oleh perawat ketika obat sudah tidak digunakan ( tambah foto jika diperlukan)',
    supportsPhotoHint: true,
  },
  {
    id: 'pp-3',
    section: 'PENYIMPANAN_PENDISTRIBUSIAN',
    no: 3,
    aspek:
      'Jumlah stok BHP ruangan sesuai dengan kebutuhan ruangan ( tambah foto jika diperlukan)',
    supportsPhotoHint: true,
  },
  {
    id: 'pp-4',
    section: 'PENYIMPANAN_PENDISTRIBUSIAN',
    no: 4,
    aspek:
      'Kebersihan dan Kerapihan tempat penyimpanan obat ( tambah foto jika diperlukan)',
    supportsPhotoHint: true,
  },
];

export const SUPERVISI_DEPO_TEMPLATE_ITEMS: SupervisiTemplateItem[] = [
  // Section 1: MUTU
  {
    id: 'depo-mutu-1',
    section: 'DEPO_MUTU',
    no: 1,
    aspek: 'Petugas depo memahami SPO pelayanan farmasi',
  },
  {
    id: 'depo-mutu-2',
    section: 'DEPO_MUTU',
    no: 2,
    aspek: 'Petugas melakukan pelaporan mutu setiap hari',
  },
  {
    id: 'depo-mutu-3',
    section: 'DEPO_MUTU',
    no: 3,
    aspek: 'Petugas melakukan pelaporan suhu setiap hari',
  },
  {
    id: 'depo-mutu-4',
    section: 'DEPO_MUTU',
    no: 4,
    aspek: 'Petugas melakukan pelaporan high alert setiap hari',
  },
  {
    id: 'depo-mutu-5',
    section: 'DEPO_MUTU',
    no: 5,
    aspek: 'Petugas hadir sesuai jadwal yang sudah ditentukan',
  },
  {
    id: 'depo-mutu-6',
    section: 'DEPO_MUTU',
    no: 6,
    aspek:
      'Petugas berpakaian sesuai jadwal yang telah ditentukan lengkap dengan atributnya',
  },
  {
    id: 'depo-mutu-7',
    section: 'DEPO_MUTU',
    no: 7,
    aspek: 'Kepatuhan Kebersihan Tangan',
  },

  // Section 2: PELAYANAN FARMASI
  {
    id: 'depo-pf-1',
    section: 'DEPO_PELAYANAN_FARMASI',
    no: 1,
    aspek: 'Petugas melakukan telaah resep dan telaah obat',
  },
  {
    id: 'depo-pf-2',
    section: 'DEPO_PELAYANAN_FARMASI',
    no: 2,
    aspek:
      'Petugas melakukan Pemantauan Terapi Obat (PTO) atau Visite dan mendokumentasikannya',
  },
  {
    id: 'depo-pf-3',
    section: 'DEPO_PELAYANAN_FARMASI',
    no: 3,
    aspek: 'Petugas melakukan konseling dan mendokumentasikannya',
  },
  {
    id: 'depo-pf-4',
    section: 'DEPO_PELAYANAN_FARMASI',
    no: 4,
    aspek: 'Ketersediaan formulir MESO di setiap depo',
  },
  {
    id: 'depo-pf-5',
    section: 'DEPO_PELAYANAN_FARMASI',
    no: 5,
    aspek:
      'Petugas melakukan Pelayanan Informasi Obat (PIO) dan mendokumentasikannya',
  },
  {
    id: 'depo-pf-6',
    section: 'DEPO_PELAYANAN_FARMASI',
    no: 6,
    aspek: 'Petugas mendistribusikan obat secara Unit Dose Dispensing (UDD)',
  },
  {
    id: 'depo-pf-7',
    section: 'DEPO_PELAYANAN_FARMASI',
    no: 7,
    aspek: 'Petugas memakai kelengkapan APD pada saat peracikan obat',
  },

  // Section 3: SARANA PRASARANA
  {
    id: 'depo-sp-1',
    section: 'DEPO_SARANA_PRASARANA',
    no: 1,
    aspek: 'Kesesuaian pembuangan sampah ke tempat yang telah disediakan',
  },
  {
    id: 'depo-sp-2',
    section: 'DEPO_SARANA_PRASARANA',
    no: 2,
    aspek: 'Kesesuaian suhu dan kelembapan ruangan',
  },
  {
    id: 'depo-sp-3',
    section: 'DEPO_SARANA_PRASARANA',
    no: 3,
    aspek: 'Kesesuaian sarana dan prasarana sesuai dengan daftar inventaris',
  },
  {
    id: 'depo-sp-4',
    section: 'DEPO_SARANA_PRASARANA',
    no: 4,
    aspek: 'Kondisi ruangan bersih dan rapi bebas debu',
  },
  {
    id: 'depo-sp-5',
    section: 'DEPO_SARANA_PRASARANA',
    no: 5,
    aspek: 'Kondisi ventilasi dan pencahayaan yang cukup serta memadai',
  },
  {
    id: 'depo-sp-6',
    section: 'DEPO_SARANA_PRASARANA',
    no: 6,
    aspek: 'Area penyimpanan obat selalu terkunci',
  },
  {
    id: 'depo-sp-7',
    section: 'DEPO_SARANA_PRASARANA',
    no: 7,
    aspek:
      'Ketersediaan peralatan penunjang seperti timbangan, mortar, stemper, gelas ukur, spatula, sudip, blender obat dan kulkas yang berfungsi dengan baik',
  },
  {
    id: 'depo-sp-8',
    section: 'DEPO_SARANA_PRASARANA',
    no: 8,
    aspek: 'Kalibrasi kulkas, BSC, dan timbangan secara berkala',
  },
  {
    id: 'depo-sp-9',
    section: 'DEPO_SARANA_PRASARANA',
    no: 9,
    aspek: 'Ketersediaan APAR yang masih berlaku disetiap depo',
  },

  // Section 4: PERBEKALAN FARMASI
  {
    id: 'depo-pb-1',
    section: 'DEPO_PERBEKALAN_FARMASI',
    no: 1,
    aspek: 'Kesesuaian kartu stok sistem dan fisik',
  },
  {
    id: 'depo-pb-2',
    section: 'DEPO_PERBEKALAN_FARMASI',
    no: 2,
    aspek:
      'Penyimpanan obat sesuai alfabetis, stabilitas, FEFO/FIFO, dan bentuk sediaan',
  },
  {
    id: 'depo-pb-3',
    section: 'DEPO_PERBEKALAN_FARMASI',
    no: 3,
    aspek: 'Kunci OKT dipegang oleh dua orang',
  },
  {
    id: 'depo-pb-4',
    section: 'DEPO_PERBEKALAN_FARMASI',
    no: 4,
    aspek:
      'Tersedia formulir delegasi serah terima kunci OKT dan buku operan antar shift yang selalu di isi oleh petugas',
  },
  {
    id: 'depo-pb-5',
    section: 'DEPO_PERBEKALAN_FARMASI',
    no: 5,
    aspek: 'Tersedia daftar obat high alert dan LASA',
  },
];

export function createDefaultSupervisiItems(): SupervisiAspectItem[] {
  return SUPERVISI_TEMPLATE_ITEMS.map((item) => ({
    ...item,
    hasil: '',
    catatan: '',
    photos: [],
  }));
}

export function createDefaultSupervisiDepoItems(): SupervisiAspectItem[] {
  return SUPERVISI_DEPO_TEMPLATE_ITEMS.map((item) => ({
    ...item,
    hasil: '',
    catatan: '',
    photos: [],
  }));
}

export const SUPERVISI_REKAP_STORAGE_KEY = 'rsba_supervisi_rekap_v1';

export function loadSupervisiRekap(): SupervisiSavedRecord[] {
  try {
    const raw = localStorage.getItem(SUPERVISI_REKAP_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter(
          (item): item is SupervisiSavedRecord =>
            Boolean(item) &&
            typeof item.id === 'string' &&
            (item.mode === 'ruangan' || item.mode === 'depo') &&
            Boolean(item.snapshot)
        );
      }
    }
  } catch {
    // Ignore corrupted storage
  }
  return [];
}

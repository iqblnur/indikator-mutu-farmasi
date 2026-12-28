export interface RkkQuestionItem {
  id: string;
  no: string;
  label: string;
  isSubItem?: boolean;
}

export interface RkkSection {
  id: string;
  title: string;
  items: RkkQuestionItem[];
}

export const RKK_SECTIONS: RkkSection[] = [
  {
    id: 'pengelolaan',
    title: 'Pengelolaan',
    items: [
      {
        id: 'p-1',
        no: '1',
        label: 'Pemilihan Sediaan Farmasi, alkes, dan BMHP',
      },
      {
        id: 'p-2',
        no: '2',
        label: 'Perencanaan Sediaan Farmasi, alkes, dan BMHP',
      },
      {
        id: 'p-3',
        no: '3',
        label: 'Pengadaan Sediaan Farmasi, alkes, dan BMHP',
      },
      {
        id: 'p-4',
        no: '4',
        label: 'Penerimaan Sediaan Farmasi, alkes, dan BMHP',
      },
      {
        id: 'p-5',
        no: '5',
        label: 'Penyimpanan Sediaan Farmasi, alkes, dan BMHP',
      },
      {
        id: 'p-6',
        no: '6',
        label: 'Distribusi Sediaan Farmasi, alkes, dan BMHP',
      },
      {
        id: 'p-7',
        no: '7',
        label: 'Pemusnahan Sediaan Farmasi, alkes, dan BMHP',
      },
      {
        id: 'p-8',
        no: '8',
        label: 'Penarikan Sediaan Farmasi, alkes, dan BMHP',
      },
      {
        id: 'p-9',
        no: '9',
        label: 'Pengendalian Sediaan Farmasi, alkes, dan BMHP',
      },
      {
        id: 'p-10',
        no: '10',
        label: 'Manajemen risiko Sediaan Farmasi, alkes, dan BMHP',
      },
    ],
  },
  {
    id: 'pelayanan-farmasi-klinis',
    title: 'Pelayanan Farmasi Klinis',
    items: [
      { id: 'k-1', no: '1', label: 'Telaah Resep' },
      {
        id: 'k-1a',
        no: '',
        label: 'a. Persyaratan Administrasi',
        isSubItem: true,
      },
      {
        id: 'k-1b',
        no: '',
        label: 'b. Persyaratan Farmasetika',
        isSubItem: true,
      },
      {
        id: 'k-1c',
        no: '',
        label: 'c. Persyaratan Klinis',
        isSubItem: true,
      },
      { id: 'k-2', no: '2', label: 'Telaah Obat' },
      { id: 'k-3', no: '3', label: 'Dispensing Sediaan Steril' },
      {
        id: 'k-3a',
        no: '',
        label: 'a. Pencampuran obat suntik (IV admixture)',
        isSubItem: true,
      },
      {
        id: 'k-3b',
        no: '',
        label: 'b. Penyiapan nutrisi parenteral',
        isSubItem: true,
      },
      {
        id: 'k-3c',
        no: '',
        label: 'c. Penanganan sediaan sitostatika',
        isSubItem: true,
      },
      { id: 'k-4', no: '4', label: 'Dispensing Sediaan Non Steril' },
      {
        id: 'k-5',
        no: '5',
        label: 'Pemberian / penyerahan dan Edukasi obat',
      },
      {
        id: 'k-6',
        no: '6',
        label: 'Penelusuran riwayat penggunaan obat',
      },
      { id: 'k-7', no: '7', label: 'Rekonsiliasi obat' },
      { id: 'k-8', no: '8', label: 'Pelayanan Informasi Obat' },
      { id: 'k-9', no: '9', label: 'Visite' },
      { id: 'k-10', no: '10', label: 'Pemantauan Terapi Obat (PTO)' },
      {
        id: 'k-11',
        no: '11',
        label: 'Monitoring Efek Samping Obat (MESO)',
      },
      { id: 'k-12', no: '12', label: 'Evaluasi Penggunaan Obat' },
      { id: 'k-13', no: '13', label: 'Konseling' },
      {
        id: 'k-14',
        no: '14',
        label: 'Manajemen Risiko Pelayanan Farmasi Klinik',
      },
    ],
  },
];

export const RKK_TOTAL_QUESTIONS = RKK_SECTIONS.reduce(
  (sum, section) => sum + section.items.length,
  0
);

export const RKK_OPTION_DEFINITIONS = [
  { code: 'M' as const, label: 'Mandiri', group: 'Disetujui' },
  { code: 'DS' as const, label: 'Dibawah supervisi', group: 'Disetujui' },
  { code: 'TA' as const, label: 'Tidak ada alat', group: 'Ditolak' },
  { code: 'TK' as const, label: 'Tidak ada kompetensi', group: 'Ditolak' },
];

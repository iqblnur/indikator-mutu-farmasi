export interface SignaturePoint {
  /** Normalized horizontal coordinate (0.0 to 1.0) relative to canvas width */
  x: number;
  /** Normalized vertical coordinate (0.0 to 1.0) relative to canvas height */
  y: number;
}

export interface SignatureStroke {
  points: SignaturePoint[];
  color: string;
  /** Base stroke width in pixels on a standard 400x160 canvas */
  width: number;
}

export interface FindingPhoto {
  id: string;
  dataUrl: string;
  width: number;
  height: number;
  name: string;
}

export interface FindingRow {
  id: string;
  /** ISO date string YYYY-MM-DD */
  date: string;
  roomName: string;
  findings: string;
  photos: FindingPhoto[];
  strokes: SignatureStroke[];
  signatureDataUrl: string;
  roomHeadName: string;
}

export type DateFormatOption = 'dd/MM/yyyy' | 'dd MMM yyyy' | 'dd MMMM yyyy';

export interface DocumentMeta {
  title: string;
  subtitle: string;
  documentNumber: string;
  dateFormat: DateFormatOption;
  extraBlankRows: number;
  showSignOff: boolean;
  signOffLocation: string;
  signOffRole: string;
  signOffName: string;
  signOffNip: string;
}

export type ActiveFormTab =
  | 'ruangan'
  | 'farmasi'
  | 'supervisi'
  | 'suhu'
  | 'bsc'
  | 'kunci'
  | 'maintenance'
  | 'rkk'
  | 'delegasi';

export interface PharmacyFindingRow {
  id: string;
  date: string;
  pharmacyUnit: string;
  findings: string;
  photos: FindingPhoto[];
  followUpPlan: string;
  estimatedTime: string;
  sanction: string;
  notes: string;
}

export interface PharmacyLetterMeta {
  title: string;
  dateFormat: DateFormatOption;
  letterDate: string;
  location: string;
  pharmacistTitle: string;
  pharmacistName: string;
  pharmacistStrokes: SignatureStroke[];
  pharmacistSignatureDataUrl: string;
}

export interface MaintenanceRow {
  id: string;
  date: string;
  pharmacyUnit: string;
  maintenanceReport: string;
  catatan?: string;
  photos: FindingPhoto[];
}

export interface MaintenanceMeta {
  title: string;
  dateFormat: DateFormatOption;
  strokes: SignatureStroke[];
  signatureDataUrl: string;
  picName: string;
}

export type RkkRole = 'ASISTEN APOTEKER' | 'APOTEKER';

export type RkkOption = 'M' | 'DS' | 'TA' | 'TK';

export interface RkkFormData {
  role: RkkRole;
  nama: string;
  noStr: string;
  tempatTanggalLahir: string;
  pendidikan: string;
  unitKerja: string;
  skNumber: string;
  directorName: string;
  answers: Record<string, RkkOption>;
}

export type DelegasiLayoutMode = '2up' | '1up';
export type DelegasiLeaveType = 'CUTI' | 'CAP';

export interface DelegasiCutiData {
  layoutMode: DelegasiLayoutMode;
  leaveType: DelegasiLeaveType;
  pemberiNama: string;
  pemberiDepoUnit: string;
  pemberiUnitKerja: string;
  pemberiJabatan: string;
  pemberiShiftKerja: string;
  pemberiNip: string;
  pemberiStrokes: SignatureStroke[];
  pemberiSignatureDataUrl: string;
  penerimaNama: string;
  penerimaDepoUnit: string;
  penerimaUnitKerja: string;
  penerimaJabatan: string;
  penerimaShiftKerja: string;
  penerimaNip: string;
  penerimaStrokes: SignatureStroke[];
  penerimaSignatureDataUrl: string;
  terhitungTanggal: string;
  sampaiTanggal: string;
  cutiHari: string;
  sisaCutiHari: string;
  lokasiSurat: string;
  tanggalSurat: string;
  mengetahuiNama: string;
  mengetahuiNip: string;
  mengetahuiStrokes: SignatureStroke[];
  mengetahuiSignatureDataUrl: string;
  apjNama: string;
  parafApjStrokes: SignatureStroke[];
  parafApjDataUrl: string;
  koordinatorNama: string;
  parafKoordinatorStrokes: SignatureStroke[];
  parafKoordinatorDataUrl: string;
}

export type SupervisiAnswer = string;

export type SupervisiMode = 'ruangan' | 'depo';

export type SupervisiSectionId =
  | 'TROLI_EMERGENCY'
  | 'PENYIMPANAN_PENDISTRIBUSIAN'
  | 'DEPO_MUTU'
  | 'DEPO_PELAYANAN_FARMASI'
  | 'DEPO_SARANA_PRASARANA'
  | 'DEPO_PERBEKALAN_FARMASI';

export interface SupervisiAspectItem {
  id: string;
  section: SupervisiSectionId;
  no: number;
  aspek: string;
  supportsPhotoHint?: boolean;
  isCustom?: boolean;
  hasil: SupervisiAnswer;
  catatan: string;
  photos: FindingPhoto[];
}

export interface SupervisiFormData {
  namaUnit: string;
  petugasMensupervisi: string;
  petugasDisupervisi: string;
  tanggalSupervisi: string;
  items: SupervisiAspectItem[];
  disupervisiStrokes: SignatureStroke[];
  disupervisiSignatureDataUrl: string;
  mensupervisiStrokes: SignatureStroke[];
  mensupervisiSignatureDataUrl: string;
}

export interface SupervisiSavedRecord {
  id: string;
  savedAt: string;
  mode: SupervisiMode;
  namaUnit: string;
  petugasMensupervisi: string;
  petugasDisupervisi: string;
  tanggalSupervisi: string;
  answeredCount: number;
  totalCount: number;
  snapshot: SupervisiFormData;
}

export type SuhuShiftKey = 'P' | 'S' | 'M';

export interface SuhuShiftEntry {
  temp: string;
  humidity: string;
  inisial: string;
  paraf: string;
  catatan?: string;
}

export type SuhuDayRecord = Record<SuhuShiftKey, SuhuShiftEntry>;

export interface SuhuFormData {
  namaRuangan: string;
  bulan: string;
  tahun: string;
  entries: Record<string, SuhuDayRecord>;
  catatan: string;
  penanggungJawab: string;
  penanggungJawabStrokes: SignatureStroke[];
  penanggungJawabSignatureDataUrl: string;
  connectDots: boolean;
}

export interface SuhuSavedRecord {
  id: string;
  savedAt: string;
  namaRuangan: string;
  bulan: string;
  tahun: string;
  filledCount: number;
  snapshot: SuhuFormData;
}

export type BscShiftKey = 'P' | 'S' | 'M';

export interface BscShiftEntry {
  pressure: string;
  inisial: string;
  paraf: string;
  catatan?: string;
}

export type BscDayRecord = Record<BscShiftKey, BscShiftEntry>;

export interface BscFormData {
  ruang: string;
  bulan: string;
  tahun: string;
  tanggalSurat: string;
  entries: Record<string, BscDayRecord>;
  catatan: string;
  penanggungJawab: string;
  penanggungJawabStrokes: SignatureStroke[];
  penanggungJawabSignatureDataUrl: string;
  connectDots: boolean;
}

export interface BscSavedRecord {
  id: string;
  savedAt: string;
  ruang: string;
  bulan: string;
  tahun: string;
  filledCount: number;
  snapshot: BscFormData;
}

export type KunciHandoverKey = 'pagi_siang' | 'siang_malam' | 'malam_pagi';

export type KunciPageScope = 'week' | 'month';

export interface KunciHandoverEntry {
  penyerahNama: string;
  penyerahStrokes: SignatureStroke[];
  penyerahSignatureDataUrl: string;
  penerimaNama: string;
  penerimaStrokes: SignatureStroke[];
  penerimaSignatureDataUrl: string;
  keterangan: string;
}

export type KunciDayRecord = Record<KunciHandoverKey, KunciHandoverEntry>;

export interface KunciFormData {
  depoFarmasi: string;
  bulan: string;
  tahun: string;
  entries: Record<string, KunciDayRecord>;
}

export interface KunciSavedRecord {
  id: string;
  savedAt: string;
  depoFarmasi: string;
  bulan: string;
  tahun: string;
  filledCount: number;
  snapshot: KunciFormData;
}



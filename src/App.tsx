import React, { useEffect, useRef, useState } from 'react';
import {
  Building2,
  CalendarClock,
  Check,
  ClipboardCheck,
  Columns2,
  Download,
  Eye,
  FileCheck2,
  FileDown,
  FileText,
  Gauge,
  KeyRound,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Pill,
  Printer,
  Save,
  Thermometer,
  Wrench,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { BscDocumentPreview } from './components/BscDocumentPreview';
import { BscFormEditor } from './components/BscFormEditor';
import { DelegasiDocumentPreview } from './components/DelegasiDocumentPreview';
import { DelegasiFormEditor } from './components/DelegasiFormEditor';
import { DocumentPreview } from './components/DocumentPreview';
import { FormEditor } from './components/FormEditor';
import { KunciDocumentPreview } from './components/KunciDocumentPreview';
import { KunciFormEditor } from './components/KunciFormEditor';
import { MaintenanceDocumentPreview } from './components/MaintenanceDocumentPreview';
import { MaintenanceFormEditor } from './components/MaintenanceFormEditor';
import { PharmacyDocumentPreview } from './components/PharmacyDocumentPreview';
import { PharmacyFormEditor } from './components/PharmacyFormEditor';
import { RkkDocumentPreview } from './components/RkkDocumentPreview';
import { RkkFormEditor } from './components/RkkFormEditor';
import { SuhuDocumentPreview } from './components/SuhuDocumentPreview';
import { SuhuFormEditor } from './components/SuhuFormEditor';
import { SupervisiDocumentPreview } from './components/SupervisiDocumentPreview';
import { SupervisiFormEditor } from './components/SupervisiFormEditor';
import {
  BSC_REKAP_STORAGE_KEY,
  BSC_STORAGE_KEY,
  buildBscSampleData,
  countFilledBscSlots,
  createEmptyBscData,
  getBscDateLockStatus,
  loadBscRekap,
  loadInitialBscState,
} from './data/bscData';
import {
  buildKunciSampleData,
  cloneKunciData,
  countFilledKunciSlots,
  createEmptyKunciData,
  createEmptyKunciDayRecord,
  getTotalKunciSlots,
  KUNCI_REKAP_STORAGE_KEY,
  KUNCI_STORAGE_KEY,
  loadInitialKunciState,
  loadKunciRekap,
} from './data/kunciData';
import {
  calculateInclusiveLeaveDays,
  createInitialLeaveMaster,
  DEFAULT_ANNUAL_LEAVE_QUOTA,
  DelegasiRekapRecord,
  findLeaveMasterEntryByName,
  getRemainingLeaveDays,
  hasMatchingLeaveLog,
  LEAVE_MASTER_STORAGE_KEY,
  LeaveQuotaMasterEntry,
  loadDelegasiRekap,
  loadLeaveMaster,
  REKAP_DELEGASI_STORAGE_KEY,
} from './data/leaveMasterData';
import { getDefaultEducationForRole } from './data/rkkMasterData';
import { RKK_TOTAL_QUESTIONS } from './data/rkkQuestions';
import {
  buildSuhuSampleData,
  countFilledSuhuSlots,
  createEmptySuhuData,
  getShiftScheduleStatus,
  loadInitialSuhuState,
  loadSuhuRekap,
  SUHU_REKAP_STORAGE_KEY,
  SUHU_STORAGE_KEY,
} from './data/suhuData';
import {
  createDefaultSupervisiDepoItems,
  createDefaultSupervisiItems,
  loadSupervisiRekap,
  SUPERVISI_REKAP_STORAGE_KEY,
} from './data/supervisiQuestions';
import {
  ActiveFormTab,
  BscFormData,
  BscSavedRecord,
  BscShiftEntry,
  BscShiftKey,
  DelegasiCutiData,
  DocumentMeta,
  FindingRow,
  KunciFormData,
  KunciHandoverEntry,
  KunciHandoverKey,
  KunciPageScope,
  KunciSavedRecord,
  MaintenanceMeta,
  MaintenanceRow,
  PharmacyFindingRow,
  PharmacyLetterMeta,
  RkkFormData,
  RkkOption,
  SuhuFormData,
  SuhuSavedRecord,
  SuhuShiftEntry,
  SuhuShiftKey,
  SupervisiAspectItem,
  SupervisiFormData,
  SupervisiMode,
  SupervisiSavedRecord,
} from './types/form';
import { getTodayIsoDate } from './utils/dateFormat';
import {
  buildBscPdfFilename,
  buildDelegasiPdfFilename,
  buildKunciPdfFilename,
  buildMaintenancePdfFilename,
  buildPdfFilename,
  buildPharmacyPdfFilename,
  buildRkkPdfFilename,
  buildSuhuPdfFilename,
  buildSupervisiPdfFilename,
  exportBscFormToPdf,
  exportDelegasiFormToPdf,
  exportFormToPdf,
  exportKunciFormToPdf,
  exportMaintenanceFormToPdf,
  exportPharmacyFormToPdf,
  exportRkkFormToPdf,
  exportSuhuFormToPdf,
  exportSupervisiFormToPdf,
} from './utils/pdfExport';
import { renderStrokesToDataUrl } from './utils/signatureRenderer';
import {
  buildBscWordFilename,
  buildDelegasiWordFilename,
  buildKunciWordFilename,
  buildMaintenanceWordFilename,
  buildRkkWordFilename,
  buildSuhuWordFilename,
  buildSupervisiWordFilename,
  exportBscFormToWord,
  exportDelegasiFormToWord,
  exportKunciFormToWord,
  exportMaintenanceFormToWord,
  exportRkkFormToWord,
  exportSuhuFormToWord,
  exportSupervisiFormToWord,
} from './utils/wordExport';

const STORAGE_KEY = 'rsba_temuan_form_v1';
const PHARMACY_STORAGE_KEY = 'rsba_temuan_farmasi_v1';
const SUPERVISI_STORAGE_KEY = 'rsba_supervisi_form_v1';
const SUPERVISI_DEPO_STORAGE_KEY = 'rsba_supervisi_depo_v1';
const SUPERVISI_MODE_STORAGE_KEY = 'rsba_supervisi_mode_v1';
const MAINTENANCE_STORAGE_KEY = 'rsba_maintenance_form_v1';
const RKK_STORAGE_KEY = 'rsba_rkk_form_v1';
const DELEGASI_STORAGE_KEY = 'rsba_delegasi_cuti_v1';
const DELEGASI_AUTO_DEDUCT_KEY = 'rsba_delegasi_auto_deduct_v1';
const TAB_STORAGE_KEY = 'rsba_active_tab_v1';
const SIDEBAR_STORAGE_KEY = 'rsba_sidebar_collapsed_v1';

function computeAutoDelegasiLeaveFields(
  draft: DelegasiCutiData,
  masterList: LeaveQuotaMasterEntry[],
  manualSisaEdit: boolean
): DelegasiCutiData {
  if (manualSisaEdit) return draft;
  const matched = findLeaveMasterEntryByName(masterList, draft.pemberiNama);
  const baseRemaining = matched
    ? getRemainingLeaveDays(matched)
    : DEFAULT_ANNUAL_LEAVE_QUOTA;
  const daysNum = parseInt(draft.cutiHari.trim(), 10);

  if (draft.leaveType === 'CAP') {
    if (draft.pemberiNama.trim() || draft.cutiHari.trim()) {
      return { ...draft, sisaCutiHari: String(baseRemaining) };
    }
    return { ...draft, sisaCutiHari: '' };
  }

  if (Number.isFinite(daysNum) && daysNum > 0) {
    if (
      matched &&
      hasMatchingLeaveLog(
        matched,
        draft.terhitungTanggal,
        draft.sampaiTanggal,
        daysNum
      )
    ) {
      return { ...draft, sisaCutiHari: String(baseRemaining) };
    }
    return {
      ...draft,
      sisaCutiHari: String(Math.max(0, baseRemaining - daysNum)),
    };
  }

  if (draft.pemberiNama.trim() && matched) {
    return { ...draft, sisaCutiHari: String(baseRemaining) };
  }

  if (!draft.pemberiNama.trim() && !draft.cutiHari.trim()) {
    return { ...draft, sisaCutiHari: '' };
  }

  return draft;
}

const PANEL_ITEMS: {
  id: ActiveFormTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: 'ruangan',
    label: 'Formulir Catatan Temuan Ruangan',
    icon: Building2,
  },
  {
    id: 'farmasi',
    label: 'Temuan Depo Farmasi',
    icon: Pill,
  },
  {
    id: 'supervisi',
    label: 'Supervisi',
    icon: ClipboardCheck,
  },
  {
    id: 'suhu',
    label: 'Pemantauan Suhu',
    icon: Thermometer,
  },
  {
    id: 'bsc',
    label: 'Pemantauan Tekanan BSC',
    icon: Gauge,
  },
  {
    id: 'kunci',
    label: 'Serah Terima Kunci Narkotika',
    icon: KeyRound,
  },
  {
    id: 'maintenance',
    label: 'Laporan Maintenance',
    icon: Wrench,
  },
  {
    id: 'rkk',
    label: 'Rincian Kewenangan Klinis (RKK)',
    icon: FileCheck2,
  },
  {
    id: 'delegasi',
    label: 'Delegasi Cuti',
    icon: CalendarClock,
  },
];

function createEmptyRow(date?: string): FindingRow {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    date: date ?? getTodayIsoDate(),
    roomName: '',
    findings: '',
    photos: [],
    strokes: [],
    signatureDataUrl: '',
    roomHeadName: '',
  };
}

function createEmptyPharmacyRow(date?: string): PharmacyFindingRow {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    date: date ?? getTodayIsoDate(),
    pharmacyUnit: '',
    findings: '',
    photos: [],
    followUpPlan: '',
    estimatedTime: '',
    sanction: '',
    notes: '',
  };
}

const DEFAULT_META: DocumentMeta = {
  title: 'DAFTAR TEMUAN SUBSTANDAR',
  subtitle: '',
  documentNumber: '',
  dateFormat: 'dd/MM/yyyy',
  extraBlankRows: 0,
  showSignOff: false,
  signOffLocation: 'Purwakarta',
  signOffRole: 'Petugas Pemeriksa,',
  signOffName: '',
  signOffNip: '',
};

function createDefaultPharmacyMeta(): PharmacyLetterMeta {
  return {
    title: 'DAFTAR TEMUAN SUBSTANDAR PELAYANAN FARMASI',
    dateFormat: 'dd/MM/yyyy',
    letterDate: getTodayIsoDate(),
    location: 'Purwakarta',
    pharmacistTitle: 'Apoteker Penanggung Jawab,',
    pharmacistName: '',
    pharmacistStrokes: [],
    pharmacistSignatureDataUrl: '',
  };
}

function createEmptyMaintenanceRow(date?: string): MaintenanceRow {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    date: date ?? getTodayIsoDate(),
    pharmacyUnit: '',
    maintenanceReport: '',
    catatan: '',
    photos: [],
  };
}

function createDefaultMaintenanceMeta(): MaintenanceMeta {
  return {
    title: 'LAPORAN MAINTENANCE DEPO / UNIT FARMASI',
    dateFormat: 'dd/MM/yyyy',
    strokes: [],
    signatureDataUrl: '',
    picName: '',
  };
}

function loadInitialState(): { rows: FindingRow[]; meta: DocumentMeta } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.rows) && parsed.meta) {
        return {
          rows: parsed.rows.map((r: Partial<FindingRow>) => ({
            ...createEmptyRow(),
            ...r,
            photos: Array.isArray(r.photos) ? r.photos : [],
            roomHeadName: r.roomHeadName ?? '',
          })),
          meta: {
            ...DEFAULT_META,
            ...parsed.meta,
            title:
              !parsed.meta.title ||
              parsed.meta.title === 'FORMULIR CATATAN TEMUAN RUANGAN'
                ? DEFAULT_META.title
                : parsed.meta.title,
          },
        };
      }
    }
  } catch {
    // Ignore corrupted storage
  }
  return {
    rows: [createEmptyRow()],
    meta: DEFAULT_META,
  };
}

function loadInitialPharmacyState(): {
  rows: PharmacyFindingRow[];
  meta: PharmacyLetterMeta;
} {
  const defaults = createDefaultPharmacyMeta();
  try {
    const raw = localStorage.getItem(PHARMACY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.rows) && parsed.meta) {
        return {
          rows: parsed.rows.map((r: Partial<PharmacyFindingRow>) => ({
            ...createEmptyPharmacyRow(),
            ...r,
            photos: Array.isArray(r.photos) ? r.photos : [],
          })),
          meta: {
            ...defaults,
            ...parsed.meta,
            title:
              !parsed.meta.title ||
              parsed.meta.title === 'LAPORAN TEMUAN DEPO / UNIT FARMASI'
                ? defaults.title
                : parsed.meta.title,
          },
        };
      }
    }
  } catch {
    // Ignore corrupted storage
  }
  return {
    rows: [createEmptyPharmacyRow()],
    meta: defaults,
  };
}

function loadInitialMaintenanceState(): {
  rows: MaintenanceRow[];
  meta: MaintenanceMeta;
} {
  const defaults = createDefaultMaintenanceMeta();
  try {
    const raw = localStorage.getItem(MAINTENANCE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.rows) && parsed.meta) {
        const legacyFirst = parsed.rows[0] as
          | Partial<{
              strokes: MaintenanceMeta['strokes'];
              signatureDataUrl: string;
              picName: string;
            }>
          | undefined;

        return {
          rows: parsed.rows.map((r: Partial<MaintenanceRow>) => ({
            ...createEmptyMaintenanceRow(),
            id: r.id || createEmptyMaintenanceRow().id,
            date: r.date ?? getTodayIsoDate(),
            pharmacyUnit: r.pharmacyUnit ?? '',
            maintenanceReport: r.maintenanceReport ?? '',
            catatan: r.catatan ?? '',
            photos: Array.isArray(r.photos) ? r.photos.slice(0, 2) : [],
          })),
          meta: {
            ...defaults,
            ...parsed.meta,
            strokes: Array.isArray(parsed.meta.strokes)
              ? parsed.meta.strokes
              : Array.isArray(legacyFirst?.strokes)
                ? legacyFirst.strokes
                : [],
            signatureDataUrl:
              parsed.meta.signatureDataUrl ?? legacyFirst?.signatureDataUrl ?? '',
            picName: parsed.meta.picName ?? legacyFirst?.picName ?? '',
          },
        };
      }
    }
  } catch {
    // Ignore corrupted storage
  }
  return {
    rows: [createEmptyMaintenanceRow()],
    meta: defaults,
  };
}

function createEmptyRkkData(): RkkFormData {
  const defaultRole = 'APOTEKER' as const;
  return {
    role: defaultRole,
    nama: '',
    noStr: '',
    tempatTanggalLahir: '',
    pendidikan: getDefaultEducationForRole(defaultRole),
    unitKerja: '',
    skNumber: '',
    directorName: 'TRI MUHAMMAD',
    answers: {},
  };
}

function loadInitialRkkState(): RkkFormData {
  const defaults = createEmptyRkkData();
  try {
    const raw = localStorage.getItem(RKK_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<RkkFormData>;
      if (parsed && typeof parsed === 'object') {
        const resolvedRole =
          parsed.role === 'ASISTEN APOTEKER' ? 'ASISTEN APOTEKER' : 'APOTEKER';
        const resolvedPendidikan =
          typeof parsed.pendidikan === 'string' && parsed.pendidikan.trim()
            ? parsed.pendidikan
            : getDefaultEducationForRole(resolvedRole);
        return {
          ...defaults,
          ...parsed,
          role: resolvedRole,
          pendidikan: resolvedPendidikan,
          answers:
            parsed.answers && typeof parsed.answers === 'object'
              ? parsed.answers
              : {},
        };
      }
    }
  } catch {
    // Ignore corrupted storage
  }
  return defaults;
}

function createEmptyDelegasiData(): DelegasiCutiData {
  return {
    layoutMode: '1up',
    leaveType: 'CUTI',
    pemberiNama: '',
    pemberiDepoUnit: '',
    pemberiUnitKerja: '',
    pemberiJabatan: '',
    pemberiShiftKerja: '',
    pemberiNip: '',
    pemberiStrokes: [],
    pemberiSignatureDataUrl: '',
    penerimaNama: '',
    penerimaDepoUnit: '',
    penerimaUnitKerja: '',
    penerimaJabatan: '',
    penerimaShiftKerja: '',
    penerimaNip: '',
    penerimaStrokes: [],
    penerimaSignatureDataUrl: '',
    terhitungTanggal: '',
    sampaiTanggal: '',
    cutiHari: '',
    sisaCutiHari: '',
    lokasiSurat: 'Purwakarta',
    tanggalSurat: '',
    mengetahuiNama: '',
    mengetahuiNip: '',
    mengetahuiStrokes: [],
    mengetahuiSignatureDataUrl: '',
    apjNama: '',
    parafApjStrokes: [],
    parafApjDataUrl: '',
    koordinatorNama: '',
    parafKoordinatorStrokes: [],
    parafKoordinatorDataUrl: '',
  };
}

function loadInitialDelegasiState(): DelegasiCutiData {
  const defaults = createEmptyDelegasiData();
  try {
    const raw = localStorage.getItem(DELEGASI_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      if (parsed && typeof parsed === 'object') {
        const str = (key: keyof DelegasiCutiData, fallback = '') =>
          typeof parsed[key] === 'string' ? (parsed[key] as string) : fallback;

        return {
          layoutMode: '1up',
          leaveType: parsed.leaveType === 'CAP' ? 'CAP' : 'CUTI',
          pemberiNama: str('pemberiNama', defaults.pemberiNama),
          pemberiDepoUnit: str('pemberiDepoUnit', defaults.pemberiDepoUnit),
          pemberiUnitKerja: str('pemberiUnitKerja', defaults.pemberiUnitKerja),
          pemberiJabatan: str('pemberiJabatan', defaults.pemberiJabatan),
          pemberiShiftKerja: str('pemberiShiftKerja', defaults.pemberiShiftKerja),
          pemberiNip: str('pemberiNip', defaults.pemberiNip),
          pemberiStrokes: Array.isArray(parsed.pemberiStrokes)
            ? (parsed.pemberiStrokes as DelegasiCutiData['pemberiStrokes'])
            : [],
          pemberiSignatureDataUrl: str(
            'pemberiSignatureDataUrl',
            defaults.pemberiSignatureDataUrl
          ),
          penerimaNama: str('penerimaNama', defaults.penerimaNama),
          penerimaDepoUnit: str('penerimaDepoUnit', defaults.penerimaDepoUnit),
          penerimaUnitKerja: str('penerimaUnitKerja', defaults.penerimaUnitKerja),
          penerimaJabatan: str('penerimaJabatan', defaults.penerimaJabatan),
          penerimaShiftKerja: str('penerimaShiftKerja', defaults.penerimaShiftKerja),
          penerimaNip: str('penerimaNip', defaults.penerimaNip),
          penerimaStrokes: Array.isArray(parsed.penerimaStrokes)
            ? (parsed.penerimaStrokes as DelegasiCutiData['penerimaStrokes'])
            : [],
          penerimaSignatureDataUrl: str(
            'penerimaSignatureDataUrl',
            defaults.penerimaSignatureDataUrl
          ),
          terhitungTanggal: str(
            'terhitungTanggal',
            typeof parsed.tanggalMulaiCuti === 'string'
              ? parsed.tanggalMulaiCuti
              : defaults.terhitungTanggal
          ),
          sampaiTanggal: str(
            'sampaiTanggal',
            typeof parsed.tanggalSelesaiCuti === 'string'
              ? parsed.tanggalSelesaiCuti
              : defaults.sampaiTanggal
          ),
          cutiHari: str('cutiHari', defaults.cutiHari),
          sisaCutiHari: str('sisaCutiHari', defaults.sisaCutiHari),
          lokasiSurat: str('lokasiSurat', defaults.lokasiSurat),
          tanggalSurat: str('tanggalSurat', defaults.tanggalSurat),
          mengetahuiNama: str('mengetahuiNama', defaults.mengetahuiNama),
          mengetahuiNip: str('mengetahuiNip', defaults.mengetahuiNip),
          mengetahuiStrokes: [],
          mengetahuiSignatureDataUrl: '',
          apjNama: str('apjNama', defaults.apjNama),
          parafApjStrokes: Array.isArray(parsed.parafApjStrokes)
            ? (parsed.parafApjStrokes as DelegasiCutiData['parafApjStrokes'])
            : [],
          parafApjDataUrl: str('parafApjDataUrl', defaults.parafApjDataUrl),
          koordinatorNama: str('koordinatorNama', defaults.koordinatorNama),
          parafKoordinatorStrokes: Array.isArray(parsed.parafKoordinatorStrokes)
            ? (parsed.parafKoordinatorStrokes as DelegasiCutiData['parafKoordinatorStrokes'])
            : [],
          parafKoordinatorDataUrl: str(
            'parafKoordinatorDataUrl',
            defaults.parafKoordinatorDataUrl
          ),
        };
      }
    }
  } catch {
    // Ignore corrupted storage
  }
  return defaults;
}

function createEmptySupervisiData(
  mode: SupervisiMode = 'ruangan'
): SupervisiFormData {
  return {
    namaUnit: '',
    petugasMensupervisi: '',
    petugasDisupervisi: '',
    tanggalSupervisi: getTodayIsoDate(),
    items:
      mode === 'depo'
        ? createDefaultSupervisiDepoItems()
        : createDefaultSupervisiItems(),
    disupervisiStrokes: [],
    disupervisiSignatureDataUrl: '',
    mensupervisiStrokes: [],
    mensupervisiSignatureDataUrl: '',
  };
}

function loadInitialSupervisiMode(): SupervisiMode {
  try {
    const saved = localStorage.getItem(SUPERVISI_MODE_STORAGE_KEY);
    if (saved === 'depo' || saved === 'ruangan') {
      return saved;
    }
  } catch {
    // Ignore
  }
  return 'ruangan';
}

function loadInitialSupervisiState(
  mode: SupervisiMode = 'ruangan'
): SupervisiFormData {
  const defaults = createEmptySupervisiData(mode);
  const storageKey =
    mode === 'depo' ? SUPERVISI_DEPO_STORAGE_KEY : SUPERVISI_STORAGE_KEY;
  const defaultItems =
    mode === 'depo'
      ? createDefaultSupervisiDepoItems()
      : createDefaultSupervisiItems();

  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SupervisiFormData>;
      if (parsed && typeof parsed === 'object') {
        const savedById = new Map<string, Partial<SupervisiAspectItem>>();
        if (Array.isArray(parsed.items)) {
          for (const item of parsed.items) {
            if (item && typeof item.id === 'string') {
              savedById.set(item.id, item);
            }
          }
        }

        const templateIds = new Set(defaultItems.map((i) => i.id));
        const mergedTemplate = defaultItems.map((tpl) => {
          const saved = savedById.get(tpl.id);
          if (!saved) return tpl;
          const hasilValue =
            mode === 'depo'
              ? typeof saved.hasil === 'string'
                ? saved.hasil
                : ''
              : saved.hasil === 'YA' || saved.hasil === 'TIDAK'
                ? saved.hasil
                : ('' as const);
          return {
            ...tpl,
            hasil: hasilValue,
            catatan: typeof saved.catatan === 'string' ? saved.catatan : '',
            photos: Array.isArray(saved.photos) ? saved.photos : [],
          };
        });

        const validSections = new Set(defaultItems.map((i) => i.section));
        const customItems: SupervisiAspectItem[] = [];
        if (Array.isArray(parsed.items)) {
          for (const item of parsed.items) {
            if (
              item &&
              typeof item.id === 'string' &&
              !templateIds.has(item.id) &&
              item.isCustom &&
              typeof item.aspek === 'string' &&
              typeof item.section === 'string' &&
              validSections.has(item.section)
            ) {
              const hasilValue =
                mode === 'depo'
                  ? typeof item.hasil === 'string'
                    ? item.hasil
                    : ''
                  : item.hasil === 'YA' || item.hasil === 'TIDAK'
                    ? item.hasil
                    : ('' as const);
              customItems.push({
                id: item.id,
                section: item.section,
                no: typeof item.no === 'number' ? item.no : 1,
                aspek: item.aspek,
                supportsPhotoHint: true,
                isCustom: true,
                hasil: hasilValue,
                catatan: typeof item.catatan === 'string' ? item.catatan : '',
                photos: Array.isArray(item.photos) ? item.photos : [],
              });
            }
          }
        }

        return {
          ...defaults,
          namaUnit:
            typeof parsed.namaUnit === 'string'
              ? parsed.namaUnit
              : defaults.namaUnit,
          petugasMensupervisi:
            typeof parsed.petugasMensupervisi === 'string'
              ? parsed.petugasMensupervisi
              : defaults.petugasMensupervisi,
          petugasDisupervisi:
            typeof parsed.petugasDisupervisi === 'string'
              ? parsed.petugasDisupervisi
              : defaults.petugasDisupervisi,
          tanggalSupervisi:
            typeof parsed.tanggalSupervisi === 'string'
              ? parsed.tanggalSupervisi
              : defaults.tanggalSupervisi,
          items: [...mergedTemplate, ...customItems],
          disupervisiStrokes: Array.isArray(parsed.disupervisiStrokes)
            ? parsed.disupervisiStrokes
            : [],
          disupervisiSignatureDataUrl:
            typeof parsed.disupervisiSignatureDataUrl === 'string'
              ? parsed.disupervisiSignatureDataUrl
              : '',
          mensupervisiStrokes: Array.isArray(parsed.mensupervisiStrokes)
            ? parsed.mensupervisiStrokes
            : [],
          mensupervisiSignatureDataUrl:
            typeof parsed.mensupervisiSignatureDataUrl === 'string'
              ? parsed.mensupervisiSignatureDataUrl
              : '',
        };
      }
    }
  } catch {
    // Ignore corrupted storage
  }
  return defaults;
}

function loadInitialTab(): ActiveFormTab {
  try {
    const saved = localStorage.getItem(TAB_STORAGE_KEY);
    if (
      saved === 'farmasi' ||
      saved === 'ruangan' ||
      saved === 'supervisi' ||
      saved === 'suhu' ||
      saved === 'bsc' ||
      saved === 'kunci' ||
      saved === 'maintenance' ||
      saved === 'rkk' ||
      saved === 'delegasi'
    ) {
      return saved;
    }
  } catch {
    // Ignore
  }
  return 'ruangan';
}

function buildSampleRows(): FindingRow[] {
  const today = getTodayIsoDate();
  const sampleStrokes1 = [
    {
      color: '#0f172a',
      width: 3.4,
      points: [
        { x: 0.24, y: 0.68 },
        { x: 0.31, y: 0.32 },
        { x: 0.37, y: 0.64 },
        { x: 0.45, y: 0.38 },
        { x: 0.56, y: 0.58 },
        { x: 0.69, y: 0.48 },
      ],
    },
    {
      color: '#0f172a',
      width: 3.4,
      points: [
        { x: 0.22, y: 0.76 },
        { x: 0.74, y: 0.72 },
      ],
    },
  ];

  const sampleStrokes2 = [
    {
      color: '#1e3a8a',
      width: 3.4,
      points: [
        { x: 0.28, y: 0.58 },
        { x: 0.36, y: 0.28 },
        { x: 0.44, y: 0.66 },
        { x: 0.54, y: 0.42 },
        { x: 0.68, y: 0.55 },
      ],
    },
    {
      color: '#1e3a8a',
      width: 3.4,
      points: [
        { x: 0.58, y: 0.32 },
        { x: 0.62, y: 0.32 },
      ],
    },
    {
      color: '#1e3a8a',
      width: 3.4,
      points: [
        { x: 0.26, y: 0.75 },
        { x: 0.72, y: 0.75 },
      ],
    },
  ];

  return [
    {
      id: `sample-1-${Date.now()}`,
      date: today,
      roomName: 'IGD (Instalasi Gawat Darurat)',
      findings:
        '- Lampu tindakan bed 2 sedikit redup, perlu penggantian.\n- Stok handrub di pintu masuk sudah terisi penuh.',
      photos: [],
      strokes: sampleStrokes1,
      signatureDataUrl: renderStrokesToDataUrl(sampleStrokes1),
      roomHeadName: 'Ns. Hendra Wijaya, S.Kep',
    },
    {
      id: `sample-2-${Date.now() + 1}`,
      date: today,
      roomName: 'Ruang Rawat Inap Mawar',
      findings:
        '- Suhu lemari penyimpanan obat tercatat 22°C (sesuai standar).\n- Engsel pintu kamar mandi kamar 04 perlu pelumasan.',
      photos: [],
      strokes: sampleStrokes2,
      signatureDataUrl: renderStrokesToDataUrl(sampleStrokes2),
      roomHeadName: 'Ns. Siti Aminah, S.Kep',
    },
  ];
}

function buildPharmacySampleData(): {
  rows: PharmacyFindingRow[];
  meta: PharmacyLetterMeta;
} {
  const today = getTodayIsoDate();
  const sampleStrokes = [
    {
      color: '#0f172a',
      width: 3.4,
      points: [
        { x: 0.22, y: 0.62 },
        { x: 0.31, y: 0.28 },
        { x: 0.39, y: 0.68 },
        { x: 0.48, y: 0.36 },
        { x: 0.62, y: 0.56 },
        { x: 0.75, y: 0.45 },
      ],
    },
    {
      color: '#0f172a',
      width: 3.4,
      points: [
        { x: 0.2, y: 0.77 },
        { x: 0.78, y: 0.73 },
      ],
    },
  ];

  return {
    rows: [
      {
        id: `pharm-sample-1-${Date.now()}`,
        date: today,
        pharmacyUnit: 'Depo Farmasi Rawat Jalan',
        findings:
          'Ditemukan 2 dus obat dengan tanggal kedaluwarsa < 3 bulan belum diberi label penanda kuning (near-ED).',
        photos: [],
        followUpPlan:
          'Pemasangan stiker penanda near-ED serta pemisahan rak dan koordinasi retur ke Gudang Farmasi.',
        estimatedTime: '2 Hari Kerja',
        sanction: 'Teguran Lisan',
        notes: 'Dalam pemantauan ulang',
      },
      {
        id: `pharm-sample-2-${Date.now() + 1}`,
        date: today,
        pharmacyUnit: 'Depo Farmasi IGD',
        findings:
          'Pencatatan suhu kulkas vaksin/obat cold-chain shift malam belum terisi pada logsheet pukul 22.00 WIB.',
        photos: [],
        followUpPlan:
          'Briefing ulang petugas shift dan pemasangan pengingat jadwal pengecekan suhu tiap pergantian shift.',
        estimatedTime: '1 Hari Kerja',
        sanction: 'Pembinaan Administratif',
        notes: 'Suhu aktual kulkas 4,5°C (normal)',
      },
    ],
    meta: {
      ...createDefaultPharmacyMeta(),
      pharmacistName: 'apt. Rina Kartika, S.Farm',
      pharmacistStrokes: sampleStrokes,
      pharmacistSignatureDataUrl: renderStrokesToDataUrl(sampleStrokes),
    },
  };
}

function buildMaintenanceSampleData(): {
  rows: MaintenanceRow[];
  meta: MaintenanceMeta;
} {
  const today = getTodayIsoDate();
  const sampleStrokes = [
    {
      color: '#0f172a',
      width: 3.4,
      points: [
        { x: 0.24, y: 0.65 },
        { x: 0.32, y: 0.3 },
        { x: 0.4, y: 0.66 },
        { x: 0.49, y: 0.38 },
        { x: 0.62, y: 0.56 },
        { x: 0.74, y: 0.48 },
      ],
    },
    {
      color: '#0f172a',
      width: 3.4,
      points: [
        { x: 0.22, y: 0.76 },
        { x: 0.76, y: 0.72 },
      ],
    },
  ];

  return {
    rows: [
      {
        id: `maint-sample-1-${Date.now()}`,
        date: today,
        pharmacyUnit: 'Depo Farmasi Rawat Jalan',
        maintenanceReport:
          '- Pembersihan filter AC ruang penyimpanan obat dan pengecekan ulang suhu ruangan (tercatat 21,5°C).\n- Kalibrasi termohigrometer digital serta penggantian baterai cadangan.\n- Pengecekan segel pintu kulkas cold-chain berfungsi normal.',
        catatan: '',
        photos: [],
      },
    ],
    meta: {
      ...createDefaultMaintenanceMeta(),
      strokes: sampleStrokes,
      signatureDataUrl: renderStrokesToDataUrl(sampleStrokes),
      picName: 'Ahmad Fauzi, A.Md.Farm',
    },
  };
}

function buildRkkSampleData(): RkkFormData {
  return {
    role: 'APOTEKER',
    nama: '',
    noStr: '',
    tempatTanggalLahir: '',
    pendidikan: getDefaultEducationForRole('APOTEKER'),
    unitKerja: '',
    skNumber: '',
    directorName: 'TRI MUHAMMAD',
    answers: {
      'p-1': 'M',
      'p-2': 'M',
      'p-3': 'DS',
      'p-4': 'M',
      'p-5': 'M',
      'p-6': 'M',
      'p-7': 'DS',
      'p-8': 'DS',
      'p-9': 'M',
      'p-10': 'M',
      'k-1': 'M',
      'k-1a': 'M',
      'k-1b': 'M',
      'k-1c': 'DS',
      'k-2': 'M',
      'k-3': 'DS',
      'k-3a': 'DS',
      'k-3b': 'TA',
      'k-3c': 'TK',
      'k-4': 'M',
      'k-5': 'M',
      'k-6': 'M',
      'k-7': 'DS',
      'k-8': 'M',
      'k-9': 'DS',
      'k-10': 'DS',
      'k-11': 'M',
      'k-12': 'M',
      'k-13': 'M',
      'k-14': 'M',
    },
  };
}

function buildDelegasiSampleData(): DelegasiCutiData {
  const today = getTodayIsoDate();
  return {
    layoutMode: '1up',
    leaveType: 'CUTI',
    pemberiNama: 'apt. Riki Hamdan Wahyudi, S.Farm.',
    pemberiDepoUnit: 'Depo Farmasi Rawat Jalan',
    pemberiUnitKerja: 'Instalasi Farmasi RSUD Bayu Asih',
    pemberiJabatan: 'Apoteker Penanggung Jawab',
    pemberiShiftKerja: 'Pagi',
    pemberiNip: '199104122020121008',
    pemberiStrokes: [],
    pemberiSignatureDataUrl: '',
    penerimaNama: 'Gina Dwi Lukasa., S.Farm., Apt.',
    penerimaDepoUnit: 'Depo Farmasi Rawat Jalan',
    penerimaUnitKerja: 'Instalasi Farmasi RSUD Bayu Asih',
    penerimaJabatan: 'Apoteker',
    penerimaShiftKerja: 'Pagi',
    penerimaNip: '199308192022032005',
    penerimaStrokes: [],
    penerimaSignatureDataUrl: '',
    terhitungTanggal: today,
    sampaiTanggal: today,
    cutiHari: '2',
    sisaCutiHari: '10',
    lokasiSurat: 'Purwakarta',
    tanggalSurat: today,
    mengetahuiNama: 'Dian Permana Putra., S.Si., Apt.',
    mengetahuiNip: '198801082015021002',
    mengetahuiStrokes: [],
    mengetahuiSignatureDataUrl: '',
    apjNama: '',
    parafApjStrokes: [],
    parafApjDataUrl: '',
    koordinatorNama: '',
    parafKoordinatorStrokes: [],
    parafKoordinatorDataUrl: '',
  };
}

function buildSupervisiSampleData(): SupervisiFormData {
  const items = createDefaultSupervisiItems().map((item) => ({
    ...item,
    hasil: (item.id === 'pp-2' ? 'TIDAK' : 'YA') as 'YA' | 'TIDAK',
  }));
  return {
    namaUnit: 'VK',
    petugasMensupervisi: 'YOLANDA',
    petugasDisupervisi: 'Bidan Ani',
    tanggalSupervisi: '2026-08-11',
    items,
    disupervisiStrokes: [],
    disupervisiSignatureDataUrl: '',
    mensupervisiStrokes: [],
    mensupervisiSignatureDataUrl: '',
  };
}

function buildSupervisiDepoSampleData(): SupervisiFormData {
  const sampleAnswers: Record<string, string> = {
    'depo-mutu-1': 'Ya penyimpanan HAM',
    'depo-mutu-2': 'Ya',
    'depo-mutu-3': 'Ya',
    'depo-mutu-4': 'Dicatat dibuku tapi blm dientri',
    'depo-mutu-5': 'Ya',
    'depo-mutu-6': 'Ya',
    'depo-mutu-7': 'Ya',
    'depo-pf-1': 'Telaah obat disistem tidak',
    'depo-pf-2': '-',
    'depo-pf-3': '-',
    'depo-pf-4': 'Ada',
    'depo-pf-5': 'Tidak',
    'depo-pf-6': 'UDD',
    'depo-pf-7': 'Ya',
    'depo-sp-1': 'Ya',
    'depo-sp-2': 'Ya',
    'depo-sp-3': 'Tidak ada daftar inventaris',
    'depo-sp-4': 'Ya',
    'depo-sp-5': 'Ya',
    'depo-sp-6': 'Ya',
    'depo-sp-7': 'Tidak ada batang pengaduk',
    'depo-sp-8': 'Kulkas 11 des 26',
    'depo-sp-9': 'Tidak',
    'depo-pb-1':
      'Alpra 0,5 fisik 48 komp 49 lebih 1 kartu stok tidak diisi, alixia fisik 241 komp 241 kartu stok tidak diisi',
    'depo-pb-2': 'Ya',
    'depo-pb-3': 'Ya',
    'depo-pb-4': '-',
    'depo-pb-5': 'Belum ada yg baru',
  };

  const items = createDefaultSupervisiDepoItems().map((item) => ({
    ...item,
    hasil: sampleAnswers[item.id] ?? '',
  }));
  return {
    namaUnit: 'DEPO FARMASI DAHLIA',
    petugasMensupervisi: 'Gina',
    petugasDisupervisi: 'Epi',
    tanggalSupervisi: '2026-08-07',
    items,
    disupervisiStrokes: [],
    disupervisiSignatureDataUrl: '',
    mensupervisiStrokes: [],
    mensupervisiSignatureDataUrl: '',
  };
}

export default function App() {
  const initialRoom = useRef(loadInitialState());
  const initialPharm = useRef(loadInitialPharmacyState());
  const initialSupervisi = useRef(loadInitialSupervisiState('ruangan'));
  const initialSupervisiDepo = useRef(loadInitialSupervisiState('depo'));
  const initialSuhu = useRef(loadInitialSuhuState());
  const initialBsc = useRef(loadInitialBscState());
  const initialKunci = useRef(loadInitialKunciState());
  const initialMaintenance = useRef(loadInitialMaintenanceState());
  const initialRkk = useRef(loadInitialRkkState());
  const initialDelegasi = useRef(loadInitialDelegasiState());

  const [activeTab, setActiveTab] = useState<ActiveFormTab>(loadInitialTab);

  // State Tab 1: Temuan Ruangan
  const [rows, setRows] = useState<FindingRow[]>(initialRoom.current.rows);
  const [meta, setMeta] = useState<DocumentMeta>(initialRoom.current.meta);
  const [activeRowId, setActiveRowId] = useState<string | null>(
    initialRoom.current.rows[0]?.id ?? null
  );

  // State Tab 2: Temuan Depo Farmasi
  const [pharmacyRows, setPharmacyRows] = useState<PharmacyFindingRow[]>(
    initialPharm.current.rows
  );
  const [pharmacyMeta, setPharmacyMeta] = useState<PharmacyLetterMeta>(
    initialPharm.current.meta
  );
  const [activePharmacyRowId, setActivePharmacyRowId] = useState<string | null>(
    initialPharm.current.rows[0]?.id ?? null
  );

  // State Tab 3: Panel Supervisi (Apoteker Ruangan & Depo Farmasi)
  const [supervisiMode, setSupervisiMode] = useState<SupervisiMode>(
    loadInitialSupervisiMode
  );
  const [supervisiData, setSupervisiData] = useState<SupervisiFormData>(
    initialSupervisi.current
  );
  const [activeSupervisiItemId, setActiveSupervisiItemId] = useState<
    string | null
  >(initialSupervisi.current.items[0]?.id ?? null);
  const [supervisiDepoData, setSupervisiDepoData] =
    useState<SupervisiFormData>(initialSupervisiDepo.current);
  const [activeSupervisiDepoItemId, setActiveSupervisiDepoItemId] = useState<
    string | null
  >(initialSupervisiDepo.current.items[0]?.id ?? null);

  const currentSupervisiData =
    supervisiMode === 'depo' ? supervisiDepoData : supervisiData;
  const currentActiveSupervisiItemId =
    supervisiMode === 'depo'
      ? activeSupervisiDepoItemId
      : activeSupervisiItemId;
  const setCurrentActiveSupervisiItemId =
    supervisiMode === 'depo'
      ? setActiveSupervisiDepoItemId
      : setActiveSupervisiItemId;
  const [supervisiRekap, setSupervisiRekap] =
    useState<SupervisiSavedRecord[]>(loadSupervisiRekap);
  const [supervisiSaveNotice, setSupervisiSaveNotice] = useState<string | null>(
    null
  );
  const [headerSavedToast, setHeaderSavedToast] = useState(false);

  // State Tab Pemantauan Suhu
  const [suhuData, setSuhuData] = useState<SuhuFormData>(initialSuhu.current);
  const [selectedSuhuDay, setSelectedSuhuDay] = useState<number>(() =>
    new Date().getDate()
  );
  const [suhuRekap, setSuhuRekap] =
    useState<SuhuSavedRecord[]>(loadSuhuRekap);
  const [suhuSaveNotice, setSuhuSaveNotice] = useState<string | null>(null);

  // State Tab Pemantauan Tekanan BSC
  const [bscData, setBscData] = useState<BscFormData>(initialBsc.current);
  const [selectedBscDay, setSelectedBscDay] = useState<number>(() =>
    new Date().getDate()
  );
  const [bscRekap, setBscRekap] = useState<BscSavedRecord[]>(loadBscRekap);
  const [bscSaveNotice, setBscSaveNotice] = useState<string | null>(null);

  // State Tab Serah Terima Kunci Lemari Narkotika & Psikotropika
  const [kunciData, setKunciData] = useState<KunciFormData>(
    initialKunci.current
  );
  const [selectedKunciDay, setSelectedKunciDay] = useState<number>(() =>
    new Date().getDate()
  );
  const [kunciPageScope, setKunciPageScope] = useState<KunciPageScope>('week');
  const [kunciRekap, setKunciRekap] =
    useState<KunciSavedRecord[]>(loadKunciRekap);
  const [kunciSaveNotice, setKunciSaveNotice] = useState<string | null>(null);

  // State Tab 4: Panel Maintenance
  const [maintenanceRows, setMaintenanceRows] = useState<MaintenanceRow[]>(
    initialMaintenance.current.rows
  );
  const [maintenanceMeta, setMaintenanceMeta] = useState<MaintenanceMeta>(
    initialMaintenance.current.meta
  );
  const [activeMaintenanceRowId, setActiveMaintenanceRowId] = useState<
    string | null
  >(initialMaintenance.current.rows[0]?.id ?? null);

  // State Tab 5: Panel Rincian Kewenangan Klinis (RKK)
  const [rkkData, setRkkData] = useState<RkkFormData>(initialRkk.current);

  // State Tab 6: Panel Delegasi Cuti & Master Data Jatah Cuti & Rekap
  const [delegasiData, setDelegasiData] = useState<DelegasiCutiData>(
    initialDelegasi.current
  );
  const [leaveMaster, setLeaveMaster] =
    useState<LeaveQuotaMasterEntry[]>(loadLeaveMaster);
  const [delegasiRekap, setDelegasiRekap] =
    useState<DelegasiRekapRecord[]>(loadDelegasiRekap);
  const [saveRekapNotice, setSaveRekapNotice] = useState<string | null>(null);
  const [autoDeductOnExport, setAutoDeductOnExport] = useState<boolean>(() => {
    try {
      return localStorage.getItem(DELEGASI_AUTO_DEDUCT_KEY) !== 'false';
    } catch {
      return true;
    }
  });

  // Desktop view mode: split (editor + preview) or preview-only
  const [desktopMode, setDesktopMode] = useState<'split' | 'preview'>('split');
  // Mobile view tab: editor or preview
  const [mobileTab, setMobileTab] = useState<'editor' | 'preview'>('editor');
  // Left sidebar collapse state
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [zoom, setZoom] = useState<number>(0.85);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isExportingWord, setIsExportingWord] = useState(false);

  const plannedFilename =
    activeTab === 'ruangan'
      ? buildPdfFilename(rows, meta)
      : activeTab === 'farmasi'
        ? buildPharmacyPdfFilename(pharmacyRows, pharmacyMeta)
        : activeTab === 'supervisi'
          ? buildSupervisiPdfFilename(currentSupervisiData, supervisiMode)
          : activeTab === 'suhu'
            ? buildSuhuPdfFilename(suhuData)
            : activeTab === 'bsc'
              ? buildBscPdfFilename(bscData)
              : activeTab === 'kunci'
                ? buildKunciPdfFilename(kunciData)
                : activeTab === 'rkk'
                  ? buildRkkPdfFilename(rkkData)
                  : activeTab === 'delegasi'
                    ? buildDelegasiPdfFilename(delegasiData)
                    : buildMaintenancePdfFilename(
                        maintenanceRows,
                        maintenanceMeta
                      );

  const plannedWordFilename =
    activeTab === 'supervisi'
      ? buildSupervisiWordFilename(currentSupervisiData, supervisiMode)
      : activeTab === 'suhu'
        ? buildSuhuWordFilename(suhuData)
        : activeTab === 'bsc'
          ? buildBscWordFilename(bscData)
          : activeTab === 'kunci'
            ? buildKunciWordFilename(kunciData)
            : activeTab === 'rkk'
              ? buildRkkWordFilename(rkkData)
              : activeTab === 'delegasi'
                ? buildDelegasiWordFilename(delegasiData)
                : buildMaintenanceWordFilename(
                    maintenanceRows,
                    maintenanceMeta
                  );

  const previewViewportRef = useRef<HTMLDivElement>(null);

  // Auto-save active tab & form data
  useEffect(() => {
    try {
      localStorage.setItem(TAB_STORAGE_KEY, activeTab);
    } catch {
      // Ignore
    }
  }, [activeTab]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ rows, meta }));
    } catch {
      // Ignore quota errors
    }
  }, [rows, meta]);

  useEffect(() => {
    try {
      localStorage.setItem(
        PHARMACY_STORAGE_KEY,
        JSON.stringify({ rows: pharmacyRows, meta: pharmacyMeta })
      );
    } catch {
      // Ignore quota errors
    }
  }, [pharmacyRows, pharmacyMeta]);

  useEffect(() => {
    try {
      localStorage.setItem(SUPERVISI_MODE_STORAGE_KEY, supervisiMode);
    } catch {
      // Ignore
    }
  }, [supervisiMode]);

  useEffect(() => {
    try {
      localStorage.setItem(
        SUPERVISI_STORAGE_KEY,
        JSON.stringify(supervisiData)
      );
    } catch {
      // Ignore quota errors
    }
  }, [supervisiData]);

  useEffect(() => {
    try {
      localStorage.setItem(
        SUPERVISI_DEPO_STORAGE_KEY,
        JSON.stringify(supervisiDepoData)
      );
    } catch {
      // Ignore quota errors
    }
  }, [supervisiDepoData]);

  useEffect(() => {
    try {
      localStorage.setItem(
        SUPERVISI_REKAP_STORAGE_KEY,
        JSON.stringify(supervisiRekap)
      );
    } catch {
      // Ignore quota errors
    }
  }, [supervisiRekap]);

  useEffect(() => {
    try {
      localStorage.setItem(
        MAINTENANCE_STORAGE_KEY,
        JSON.stringify({ rows: maintenanceRows, meta: maintenanceMeta })
      );
    } catch {
      // Ignore quota errors
    }
  }, [maintenanceRows, maintenanceMeta]);

  useEffect(() => {
    try {
      localStorage.setItem(RKK_STORAGE_KEY, JSON.stringify(rkkData));
    } catch {
      // Ignore quota errors
    }
  }, [rkkData]);

  useEffect(() => {
    try {
      localStorage.setItem(DELEGASI_STORAGE_KEY, JSON.stringify(delegasiData));
    } catch {
      // Ignore quota errors
    }
  }, [delegasiData]);

  useEffect(() => {
    try {
      localStorage.setItem(
        LEAVE_MASTER_STORAGE_KEY,
        JSON.stringify(leaveMaster)
      );
    } catch {
      // Ignore quota errors
    }
  }, [leaveMaster]);

  useEffect(() => {
    try {
      localStorage.setItem(
        DELEGASI_AUTO_DEDUCT_KEY,
        autoDeductOnExport ? 'true' : 'false'
      );
    } catch {
      // Ignore quota errors
    }
  }, [autoDeductOnExport]);

  useEffect(() => {
    try {
      localStorage.setItem(
        REKAP_DELEGASI_STORAGE_KEY,
        JSON.stringify(delegasiRekap)
      );
    } catch {
      // Ignore quota errors
    }
  }, [delegasiRekap]);

  useEffect(() => {
    if (!saveRekapNotice) return;
    const timer = setTimeout(() => setSaveRekapNotice(null), 4000);
    return () => clearTimeout(timer);
  }, [saveRekapNotice]);

  useEffect(() => {
    try {
      localStorage.setItem(SUHU_STORAGE_KEY, JSON.stringify(suhuData));
    } catch {
      // Ignore quota errors
    }
  }, [suhuData]);

  useEffect(() => {
    try {
      localStorage.setItem(SUHU_REKAP_STORAGE_KEY, JSON.stringify(suhuRekap));
    } catch {
      // Ignore quota errors
    }
  }, [suhuRekap]);

  useEffect(() => {
    if (!suhuSaveNotice) return;
    const timer = setTimeout(() => setSuhuSaveNotice(null), 4000);
    return () => clearTimeout(timer);
  }, [suhuSaveNotice]);

  useEffect(() => {
    try {
      localStorage.setItem(BSC_STORAGE_KEY, JSON.stringify(bscData));
    } catch {
      // Ignore quota errors
    }
  }, [bscData]);

  useEffect(() => {
    try {
      localStorage.setItem(BSC_REKAP_STORAGE_KEY, JSON.stringify(bscRekap));
    } catch {
      // Ignore quota errors
    }
  }, [bscRekap]);

  useEffect(() => {
    if (!bscSaveNotice) return;
    const timer = setTimeout(() => setBscSaveNotice(null), 4000);
    return () => clearTimeout(timer);
  }, [bscSaveNotice]);

  useEffect(() => {
    try {
      localStorage.setItem(KUNCI_STORAGE_KEY, JSON.stringify(kunciData));
    } catch {
      // Ignore quota errors
    }
  }, [kunciData]);

  useEffect(() => {
    try {
      localStorage.setItem(KUNCI_REKAP_STORAGE_KEY, JSON.stringify(kunciRekap));
    } catch {
      // Ignore quota errors
    }
  }, [kunciRekap]);

  useEffect(() => {
    if (!kunciSaveNotice) return;
    const timer = setTimeout(() => setKunciSaveNotice(null), 4000);
    return () => clearTimeout(timer);
  }, [kunciSaveNotice]);

  useEffect(() => {
    try {
      localStorage.setItem(
        SIDEBAR_STORAGE_KEY,
        isSidebarCollapsed ? 'true' : 'false'
      );
    } catch {
      // Ignore
    }
  }, [isSidebarCollapsed]);

  // Adjust default zoom automatically for narrower viewports
  useEffect(() => {
    const updateFitZoom = () => {
      const el = previewViewportRef.current;
      if (!el) return;
      const availableWidth = el.clientWidth - 48;
      const paperPixelWidth =
        activeTab === 'delegasi'
          ? 559
          : activeTab === 'suhu' || activeTab === 'bsc'
            ? 1122
            : 794;
      if (availableWidth > 0 && availableWidth < paperPixelWidth) {
        const fitted = Math.max(0.42, Math.min(1, availableWidth / paperPixelWidth));
        setZoom(Number(fitted.toFixed(2)));
      }
    };

    updateFitZoom();
    window.addEventListener('resize', updateFitZoom);
    const observer = previewViewportRef.current
      ? new ResizeObserver(updateFitZoom)
      : null;
    if (previewViewportRef.current && observer) {
      observer.observe(previewViewportRef.current);
    }
    return () => {
      window.removeEventListener('resize', updateFitZoom);
      observer?.disconnect();
    };
  }, [
    desktopMode,
    mobileTab,
    activeTab,
    isSidebarCollapsed,
  ]);

  // Handlers Tab 1: Temuan Ruangan
  const handleUpdateMeta = (partial: Partial<DocumentMeta>) => {
    setMeta((prev) => ({ ...prev, ...partial }));
  };

  const handleAddRow = () => {
    const lastDate = rows[rows.length - 1]?.date || getTodayIsoDate();
    const newRow = createEmptyRow(lastDate);
    setRows((prev) => [...prev, newRow]);
    setActiveRowId(newRow.id);
  };

  const handleUpdateRow = (id: string, partial: Partial<FindingRow>) => {
    setRows((prev) =>
      prev.map((row) => (row.id === id ? { ...row, ...partial } : row))
    );
  };

  const handleDeleteRow = (id: string) => {
    setRows((prev) => {
      const next = prev.filter((r) => r.id !== id);
      if (activeRowId === id) {
        setActiveRowId(next[0]?.id ?? null);
      }
      return next;
    });
  };

  const handleDuplicateRow = (id: string) => {
    setRows((prev) => {
      const idx = prev.findIndex((r) => r.id === id);
      if (idx === -1) return prev;
      const src = prev[idx];
      const copy: FindingRow = {
        ...src,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        photos: (src.photos ?? []).map((ph) => ({
          ...ph,
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        })),
        strokes: src.strokes.map((s) => ({
          ...s,
          points: s.points.map((p) => ({ ...p })),
        })),
      };
      const next = [...prev];
      next.splice(idx + 1, 0, copy);
      setActiveRowId(copy.id);
      return next;
    });
  };

  const handleMoveRow = (index: number, direction: 'up' | 'down') => {
    setRows((prev) => {
      const targetIndex = direction === 'up' ? index - 1 : index + 1;
      if (targetIndex < 0 || targetIndex >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(targetIndex, 0, moved);
      return next;
    });
  };

  const handleCopySignatureFromPrevious = (index: number) => {
    if (index <= 0) return;
    const prevRow = rows[index - 1];
    const currentRow = rows[index];
    if (!prevRow || !currentRow || prevRow.strokes.length === 0) return;

    const copiedStrokes = prevRow.strokes.map((s) => ({
      ...s,
      points: s.points.map((p) => ({ ...p })),
    }));
    handleUpdateRow(currentRow.id, {
      strokes: copiedStrokes,
      signatureDataUrl: prevRow.signatureDataUrl,
    });
  };

  // Handlers Tab 2: Temuan Depo Farmasi
  const handleUpdatePharmacyMeta = (partial: Partial<PharmacyLetterMeta>) => {
    setPharmacyMeta((prev) => ({ ...prev, ...partial }));
  };

  const handleAddPharmacyRow = () => {
    const lastDate =
      pharmacyRows[pharmacyRows.length - 1]?.date || getTodayIsoDate();
    const newRow = createEmptyPharmacyRow(lastDate);
    setPharmacyRows((prev) => [...prev, newRow]);
    setActivePharmacyRowId(newRow.id);
  };

  const handleUpdatePharmacyRow = (
    id: string,
    partial: Partial<PharmacyFindingRow>
  ) => {
    setPharmacyRows((prev) =>
      prev.map((row) => (row.id === id ? { ...row, ...partial } : row))
    );
  };

  const handleDeletePharmacyRow = (id: string) => {
    setPharmacyRows((prev) => {
      const next = prev.filter((r) => r.id !== id);
      if (activePharmacyRowId === id) {
        setActivePharmacyRowId(next[0]?.id ?? null);
      }
      return next;
    });
  };

  const handleDuplicatePharmacyRow = (id: string) => {
    setPharmacyRows((prev) => {
      const idx = prev.findIndex((r) => r.id === id);
      if (idx === -1) return prev;
      const src = prev[idx];
      const copy: PharmacyFindingRow = {
        ...src,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        photos: (src.photos ?? []).map((ph) => ({
          ...ph,
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        })),
      };
      const next = [...prev];
      next.splice(idx + 1, 0, copy);
      setActivePharmacyRowId(copy.id);
      return next;
    });
  };

  const handleMovePharmacyRow = (index: number, direction: 'up' | 'down') => {
    setPharmacyRows((prev) => {
      const targetIndex = direction === 'up' ? index - 1 : index + 1;
      if (targetIndex < 0 || targetIndex >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(targetIndex, 0, moved);
      return next;
    });
  };

  // Handlers Panel Maintenance
  const handleUpdateMaintenanceMeta = (partial: Partial<MaintenanceMeta>) => {
    setMaintenanceMeta((prev) => ({ ...prev, ...partial }));
  };

  const handleAddMaintenanceRow = () => {
    const lastDate =
      maintenanceRows[maintenanceRows.length - 1]?.date || getTodayIsoDate();
    const newRow = createEmptyMaintenanceRow(lastDate);
    setMaintenanceRows((prev) => [...prev, newRow]);
    setActiveMaintenanceRowId(newRow.id);
  };

  const handleUpdateMaintenanceRow = (
    id: string,
    partial: Partial<MaintenanceRow>
  ) => {
    setMaintenanceRows((prev) =>
      prev.map((row) => (row.id === id ? { ...row, ...partial } : row))
    );
  };

  const handleDeleteMaintenanceRow = (id: string) => {
    setMaintenanceRows((prev) => {
      const next = prev.filter((r) => r.id !== id);
      if (activeMaintenanceRowId === id) {
        setActiveMaintenanceRowId(next[0]?.id ?? null);
      }
      return next;
    });
  };

  const handleDuplicateMaintenanceRow = (id: string) => {
    setMaintenanceRows((prev) => {
      const idx = prev.findIndex((r) => r.id === id);
      if (idx === -1) return prev;
      const src = prev[idx];
      const copy: MaintenanceRow = {
        ...src,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        photos: (src.photos ?? []).map((ph) => ({
          ...ph,
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        })),
      };
      const next = [...prev];
      next.splice(idx + 1, 0, copy);
      setActiveMaintenanceRowId(copy.id);
      return next;
    });
  };

  const handleMoveMaintenanceRow = (
    index: number,
    direction: 'up' | 'down'
  ) => {
    setMaintenanceRows((prev) => {
      const targetIndex = direction === 'up' ? index - 1 : index + 1;
      if (targetIndex < 0 || targetIndex >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(targetIndex, 0, moved);
      return next;
    });
  };

  // Handlers Panel RKK
  const handleUpdateRkkData = (partial: Partial<RkkFormData>) => {
    setRkkData((prev) => ({ ...prev, ...partial }));
  };

  const handleToggleRkkAnswer = (questionId: string, option: RkkOption) => {
    setRkkData((prev) => {
      const nextAnswers = { ...prev.answers };
      if (nextAnswers[questionId] === option) {
        delete nextAnswers[questionId];
      } else {
        nextAnswers[questionId] = option;
      }
      return { ...prev, answers: nextAnswers };
    });
  };

  const handleClearRkkAnswers = () => {
    setRkkData((prev) => ({ ...prev, answers: {} }));
  };

  // Handlers Panel Delegasi Cuti & Master Data Jatah Cuti
  const handleUpdateDelegasiData = (partial: Partial<DelegasiCutiData>) => {
    const manualSisaEdit =
      'sisaCutiHari' in partial &&
      !('pemberiNama' in partial) &&
      !('terhitungTanggal' in partial) &&
      !('sampaiTanggal' in partial) &&
      !('cutiHari' in partial) &&
      !('leaveType' in partial);

    setDelegasiData((prev) => {
      const next: DelegasiCutiData = { ...prev, ...partial };
      if ('terhitungTanggal' in partial || 'sampaiTanggal' in partial) {
        const calcDays = calculateInclusiveLeaveDays(
          next.terhitungTanggal,
          next.sampaiTanggal
        );
        if (calcDays !== null) {
          next.cutiHari = String(calcDays);
        }
      }
      return computeAutoDelegasiLeaveFields(next, leaveMaster, manualSisaEdit);
    });
  };

  const handleUpdateLeaveMaster = (
    updater: (prev: LeaveQuotaMasterEntry[]) => LeaveQuotaMasterEntry[]
  ) => {
    setLeaveMaster((prev) => {
      const nextMaster = updater(prev);
      setDelegasiData((prevDelegasi) =>
        computeAutoDelegasiLeaveFields(prevDelegasi, nextMaster, false)
      );
      return nextMaster;
    });
  };

  const handleResetLeaveMaster = () => {
    const freshMaster = createInitialLeaveMaster();
    setLeaveMaster(freshMaster);
    setDelegasiData((prevDelegasi) =>
      computeAutoDelegasiLeaveFields(prevDelegasi, freshMaster, false)
    );
  };

  const recordLeaveDeduction = (
    forceManual: boolean
  ): {
    deducted: boolean;
    alreadyRecorded?: boolean;
    remaining?: number;
  } => {
    if (delegasiData.leaveType === 'CAP') {
      const existingCap = delegasiData.pemberiNama.trim()
        ? findLeaveMasterEntryByName(leaveMaster, delegasiData.pemberiNama)
        : undefined;
      return {
        deducted: false,
        remaining: existingCap
          ? getRemainingLeaveDays(existingCap)
          : DEFAULT_ANNUAL_LEAVE_QUOTA,
      };
    }

    const staffName = delegasiData.pemberiNama.trim();
    const daysNum = parseInt(delegasiData.cutiHari.trim(), 10);
    if (!staffName || !Number.isFinite(daysNum) || daysNum <= 0) {
      return { deducted: false };
    }

    const existing = findLeaveMasterEntryByName(leaveMaster, staffName);
    if (
      existing &&
      !forceManual &&
      hasMatchingLeaveLog(
        existing,
        delegasiData.terhitungTanggal,
        delegasiData.sampaiTanggal,
        daysNum
      )
    ) {
      return {
        deducted: false,
        alreadyRecorded: true,
        remaining: getRemainingLeaveDays(existing),
      };
    }

    const newLog = {
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      terhitungTanggal: delegasiData.terhitungTanggal,
      sampaiTanggal: delegasiData.sampaiTanggal,
      days: daysNum,
      penerimaNama: delegasiData.penerimaNama.trim(),
      recordedAt: getTodayIsoDate(),
    };

    let updatedRemaining = Math.max(0, DEFAULT_ANNUAL_LEAVE_QUOTA - daysNum);

    if (existing) {
      const nextUsed = existing.cutiTerpakai + daysNum;
      updatedRemaining = Math.max(0, existing.jatahAwal - nextUsed);
      const nextMaster = leaveMaster.map((item) =>
        item.id === existing.id
          ? {
              ...item,
              cutiTerpakai: nextUsed,
              riwayat: [newLog, ...item.riwayat],
            }
          : item
      );
      setLeaveMaster(nextMaster);
      setDelegasiData((prev) => ({
        ...prev,
        sisaCutiHari: String(updatedRemaining),
      }));
    } else {
      const newEntry: LeaveQuotaMasterEntry = {
        id: `leave-custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        nama: staffName,
        role: 'APOTEKER',
        jatahAwal: DEFAULT_ANNUAL_LEAVE_QUOTA,
        cutiTerpakai: daysNum,
        riwayat: [newLog],
      };
      setLeaveMaster((prev) => [newEntry, ...prev]);
      setDelegasiData((prev) => ({
        ...prev,
        sisaCutiHari: String(updatedRemaining),
      }));
    }

    return { deducted: true, remaining: updatedRemaining };
  };

  const handleSaveDelegasiRekap = () => {
    const hasMeaningfulInput = Boolean(
      delegasiData.pemberiNama.trim() ||
        delegasiData.penerimaNama.trim() ||
        delegasiData.terhitungTanggal ||
        delegasiData.cutiHari.trim()
    );
    if (!hasMeaningfulInput) {
      setSaveRekapNotice(
        'Isi minimal nama pemberi delegasi atau tanggal cuti terlebih dahulu sebelum menyimpan.'
      );
      return;
    }

    const deductRes = recordLeaveDeduction(false);
    const finalSisa =
      typeof deductRes.remaining === 'number'
        ? String(deductRes.remaining)
        : delegasiData.sisaCutiHari;

    const snapshot: DelegasiCutiData = {
      ...delegasiData,
      sisaCutiHari: finalSisa,
    };

    const newRecord: DelegasiRekapRecord = {
      id: `rekap-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      savedAt: new Date().toISOString(),
      leaveType: snapshot.leaveType,
      pemberiNama: snapshot.pemberiNama.trim(),
      pemberiDepoUnit: snapshot.pemberiDepoUnit.trim(),
      pemberiUnitKerja: snapshot.pemberiUnitKerja.trim(),
      pemberiJabatan: snapshot.pemberiJabatan.trim(),
      pemberiShiftKerja: snapshot.pemberiShiftKerja.trim(),
      pemberiNip: snapshot.pemberiNip.trim(),
      penerimaNama: snapshot.penerimaNama.trim(),
      penerimaDepoUnit: snapshot.penerimaDepoUnit.trim(),
      penerimaJabatan: snapshot.penerimaJabatan.trim(),
      terhitungTanggal: snapshot.terhitungTanggal,
      sampaiTanggal: snapshot.sampaiTanggal,
      cutiHari: snapshot.cutiHari.trim(),
      sisaCutiHari: finalSisa,
      tanggalSurat: snapshot.tanggalSurat,
      snapshot,
    };

    const isMatch = (item: DelegasiRekapRecord) =>
      (item.leaveType ?? 'CUTI') === (newRecord.leaveType ?? 'CUTI') &&
      item.pemberiNama.toLowerCase() === newRecord.pemberiNama.toLowerCase() &&
      item.penerimaNama.toLowerCase() === newRecord.penerimaNama.toLowerCase() &&
      item.terhitungTanggal === newRecord.terhitungTanggal &&
      item.sampaiTanggal === newRecord.sampaiTanggal &&
      item.cutiHari === newRecord.cutiHari;

    const updatedExisting = delegasiRekap.some(isMatch);
    setDelegasiRekap((prev) => {
      const existingIdx = prev.findIndex(isMatch);
      if (existingIdx !== -1) {
        const copy = [...prev];
        copy[existingIdx] = { ...newRecord, id: prev[existingIdx].id };
        return copy;
      }
      return [newRecord, ...prev];
    });

    if (snapshot.leaveType === 'CAP') {
      setSaveRekapNotice(
        updatedExisting
          ? 'Pengajuan CAP di Rekap berhasil diperbarui (tidak memotong jatah cuti tahunan).'
          : 'Pengajuan CAP berhasil disimpan ke Rekap (tidak memotong jatah cuti tahunan).'
      );
    } else if (deductRes.deducted) {
      setSaveRekapNotice(
        `Data tersimpan ke Rekap & jatah cuti otomatis berkurang (sisa ${finalSisa} hari).`
      );
    } else if (updatedExisting) {
      setSaveRekapNotice('Data di Rekap berhasil diperbarui.');
    } else {
      setSaveRekapNotice('Data berhasil disimpan ke Rekap.');
    }
  };

  const handleLoadRekapRecord = (record: DelegasiRekapRecord) => {
    const resolvedLeaveType =
      record.snapshot.leaveType === 'CAP' || record.leaveType === 'CAP'
        ? 'CAP'
        : 'CUTI';
    setDelegasiData({
      ...createEmptyDelegasiData(),
      ...record.snapshot,
      leaveType: resolvedLeaveType,
      layoutMode: '1up',
      mengetahuiStrokes: [],
      mengetahuiSignatureDataUrl: '',
    });
    setSaveRekapNotice(
      `Data ${resolvedLeaveType} "${record.pemberiNama || 'Delegasi'}" dimuat kembali ke formulir.`
    );
  };

  const handleDeleteRekapRecord = (id: string) => {
    setDelegasiRekap((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearAllRekap = () => {
    setDelegasiRekap([]);
  };

  // Handlers Panel Supervisi
  const handleUpdateSupervisiData = (partial: Partial<SupervisiFormData>) => {
    const setter =
      supervisiMode === 'depo' ? setSupervisiDepoData : setSupervisiData;
    setter((prev) => ({ ...prev, ...partial }));
  };

  const handleUpdateSupervisiItem = (
    id: string,
    partial: Partial<SupervisiAspectItem>
  ) => {
    const setter =
      supervisiMode === 'depo' ? setSupervisiDepoData : setSupervisiData;
    setter((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.id === id ? { ...item, ...partial } : item
      ),
    }));
  };

  const handleSaveSupervisiRecord = () => {
    const data = currentSupervisiData;
    const answeredCount = data.items.filter(
      (i) => i.hasil.trim() !== ''
    ).length;
    const totalCount = data.items.length;

    if (!data.namaUnit.trim() && answeredCount === 0) {
      setSupervisiSaveNotice(
        'Isi minimal nama unit atau hasil penilaian terlebih dahulu sebelum menyimpan.'
      );
      return;
    }

    const snapshot: SupervisiFormData = {
      ...data,
      items: data.items.map((item) => ({
        ...item,
        photos: [...(item.photos ?? [])],
      })),
    };

    const newRecord: SupervisiSavedRecord = {
      id: `sup-${supervisiMode}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      savedAt: new Date().toISOString(),
      mode: supervisiMode,
      namaUnit: data.namaUnit.trim(),
      petugasMensupervisi: data.petugasMensupervisi.trim(),
      petugasDisupervisi: data.petugasDisupervisi.trim(),
      tanggalSupervisi: data.tanggalSupervisi,
      answeredCount,
      totalCount,
      snapshot,
    };

    const isMatch = (rec: SupervisiSavedRecord) =>
      rec.mode === newRecord.mode &&
      rec.namaUnit.toLowerCase() === newRecord.namaUnit.toLowerCase() &&
      rec.tanggalSupervisi === newRecord.tanggalSupervisi &&
      rec.petugasDisupervisi.toLowerCase() ===
        newRecord.petugasDisupervisi.toLowerCase() &&
      rec.petugasMensupervisi.toLowerCase() ===
        newRecord.petugasMensupervisi.toLowerCase();

    const alreadyExists = supervisiRekap.some(isMatch);
    setSupervisiRekap((prev) => {
      const idx = prev.findIndex(isMatch);
      if (idx !== -1) {
        const copy = [...prev];
        copy[idx] = { ...newRecord, id: prev[idx].id };
        return copy;
      }
      return [newRecord, ...prev];
    });

    const modeLabel =
      supervisiMode === 'depo'
        ? 'Supervisi Depo Farmasi'
        : 'Supervisi Apoteker Ruangan';
    setSupervisiSaveNotice(
      alreadyExists
        ? `Arsip ${modeLabel} "${newRecord.namaUnit || 'Unit'}" berhasil diperbarui.`
        : `Data ${modeLabel} "${newRecord.namaUnit || 'Unit'}" berhasil disimpan ke Tersimpan.`
    );
  };

  const handleLoadSupervisiRecord = (
    record: SupervisiSavedRecord,
    andPrint = false
  ) => {
    setSupervisiMode(record.mode);
    if (record.mode === 'depo') {
      setSupervisiDepoData(record.snapshot);
      setActiveSupervisiDepoItemId(record.snapshot.items[0]?.id ?? null);
    } else {
      setSupervisiData(record.snapshot);
      setActiveSupervisiItemId(record.snapshot.items[0]?.id ?? null);
    }
    setSupervisiSaveNotice(
      `Data "${record.namaUnit || 'Supervisi'}" dimuat kembali ke formulir.`
    );
    if (andPrint) {
      setTimeout(() => {
        window.print();
      }, 120);
    }
  };

  const handleDeleteSupervisiRecord = (id: string) => {
    setSupervisiRekap((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearAllSupervisiRekap = () => {
    setSupervisiRekap([]);
  };

  // Handlers Panel Pemantauan Suhu
  const handleUpdateSuhuData = (partial: Partial<SuhuFormData>) => {
    setSuhuData((prev) => ({ ...prev, ...partial }));
  };

  const handleUpdateSuhuShift = (
    day: number,
    shift: SuhuShiftKey,
    partial: Partial<SuhuShiftEntry>
  ) => {
    const dayKey = String(day);
    setSuhuData((prev) => {
      const schedule = getShiftScheduleStatus(
        prev.tahun,
        prev.bulan,
        day,
        shift,
        new Date()
      );
      if (!schedule.allowed) {
        return prev;
      }
      const curDay = prev.entries[dayKey] ?? {
        P: { temp: '', humidity: '', inisial: '', paraf: '', catatan: '' },
        S: { temp: '', humidity: '', inisial: '', paraf: '', catatan: '' },
        M: { temp: '', humidity: '', inisial: '', paraf: '', catatan: '' },
      };
      return {
        ...prev,
        entries: {
          ...prev.entries,
          [dayKey]: {
            ...curDay,
            [shift]: {
              ...curDay[shift],
              ...partial,
            },
          },
        },
      };
    });
  };

  const handleSaveSuhuRecord = () => {
    const filledCount = countFilledSuhuSlots(suhuData);
    if (!suhuData.namaRuangan.trim() && filledCount === 0) {
      setSuhuSaveNotice(
        'Isi minimal nama ruangan atau satu nilai suhu/kelembaban sebelum menyimpan.'
      );
      return;
    }

    const clonedEntries: SuhuFormData['entries'] = {};
    for (const [k, dayVal] of Object.entries(suhuData.entries)) {
      clonedEntries[k] = {
        P: { ...dayVal.P },
        S: { ...dayVal.S },
        M: { ...dayVal.M },
      };
    }

    const snapshot: SuhuFormData = {
      ...suhuData,
      entries: clonedEntries,
      penanggungJawabStrokes: suhuData.penanggungJawabStrokes.map((s) => ({
        ...s,
        points: s.points.map((p) => ({ ...p })),
      })),
    };

    const newRecord: SuhuSavedRecord = {
      id: `suhu-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      savedAt: new Date().toISOString(),
      namaRuangan: suhuData.namaRuangan.trim(),
      bulan: suhuData.bulan.trim(),
      tahun: suhuData.tahun.trim(),
      filledCount,
      snapshot,
    };

    const isMatch = (rec: SuhuSavedRecord) =>
      rec.namaRuangan.toLowerCase() === newRecord.namaRuangan.toLowerCase() &&
      rec.bulan.toLowerCase() === newRecord.bulan.toLowerCase() &&
      rec.tahun === newRecord.tahun;

    const alreadyExists = suhuRekap.some(isMatch);
    setSuhuRekap((prev) => {
      const idx = prev.findIndex(isMatch);
      if (idx !== -1) {
        const copy = [...prev];
        copy[idx] = { ...newRecord, id: prev[idx].id };
        return copy;
      }
      return [newRecord, ...prev];
    });

    setSuhuSaveNotice(
      alreadyExists
        ? `Arsip suhu "${newRecord.namaRuangan || 'Ruangan'}" (${newRecord.bulan} ${newRecord.tahun}) berhasil diperbarui.`
        : `Data pemantauan suhu "${newRecord.namaRuangan || 'Ruangan'}" berhasil disimpan.`
    );
  };

  const handleLoadSuhuRecord = (record: SuhuSavedRecord, andPrint = false) => {
    setSuhuData(record.snapshot);
    setSuhuSaveNotice(
      `Data suhu "${record.namaRuangan || record.bulan}" dimuat kembali ke formulir.`
    );
    if (andPrint) {
      setTimeout(() => {
        window.print();
      }, 120);
    }
  };

  const handleDeleteSuhuRecord = (id: string) => {
    setSuhuRekap((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearAllSuhuRekap = () => {
    setSuhuRekap([]);
  };

  // Handlers Panel Pemantauan Tekanan BSC
  const handleUpdateBscData = (partial: Partial<BscFormData>) => {
    setBscData((prev) => ({ ...prev, ...partial }));
  };

  const handleUpdateBscShift = (
    day: number,
    shift: BscShiftKey,
    partial: Partial<BscShiftEntry>
  ) => {
    const dayKey = String(day);
    setBscData((prev) => {
      const lockStatus = getBscDateLockStatus(
        prev.tahun,
        prev.bulan,
        day,
        new Date()
      );
      if (!lockStatus.allowed) {
        return prev;
      }
      const curDay = prev.entries[dayKey] ?? {
        P: { pressure: '', inisial: '', paraf: '', catatan: '' },
        S: { pressure: '', inisial: '', paraf: '', catatan: '' },
        M: { pressure: '', inisial: '', paraf: '', catatan: '' },
      };
      return {
        ...prev,
        entries: {
          ...prev.entries,
          [dayKey]: {
            ...curDay,
            [shift]: {
              ...curDay[shift],
              ...partial,
            },
          },
        },
      };
    });
  };

  const handleSaveBscRecord = () => {
    const filledCount = countFilledBscSlots(bscData);
    if (!bscData.ruang.trim() && filledCount === 0) {
      setBscSaveNotice(
        'Isi minimal nama ruang atau satu nilai tekanan (Pa) sebelum menyimpan.'
      );
      return;
    }

    const clonedEntries: BscFormData['entries'] = {};
    for (const [k, dayVal] of Object.entries(bscData.entries)) {
      clonedEntries[k] = {
        P: { ...dayVal.P },
        S: { ...dayVal.S },
        M: { ...dayVal.M },
      };
    }

    const snapshot: BscFormData = {
      ...bscData,
      entries: clonedEntries,
      penanggungJawabStrokes: bscData.penanggungJawabStrokes.map((s) => ({
        ...s,
        points: s.points.map((p) => ({ ...p })),
      })),
    };

    const newRecord: BscSavedRecord = {
      id: `bsc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      savedAt: new Date().toISOString(),
      ruang: bscData.ruang.trim(),
      bulan: bscData.bulan.trim(),
      tahun: bscData.tahun.trim(),
      filledCount,
      snapshot,
    };

    const isMatch = (rec: BscSavedRecord) =>
      rec.ruang.toLowerCase() === newRecord.ruang.toLowerCase() &&
      rec.bulan.toLowerCase() === newRecord.bulan.toLowerCase() &&
      rec.tahun === newRecord.tahun;

    const alreadyExists = bscRekap.some(isMatch);
    setBscRekap((prev) => {
      const idx = prev.findIndex(isMatch);
      if (idx !== -1) {
        const copy = [...prev];
        copy[idx] = { ...newRecord, id: prev[idx].id };
        return copy;
      }
      return [newRecord, ...prev];
    });

    setBscSaveNotice(
      alreadyExists
        ? `Arsip BSC "${newRecord.ruang || 'Ruang'}" (${newRecord.bulan} ${newRecord.tahun}) berhasil diperbarui.`
        : `Data pemantauan tekanan BSC "${newRecord.ruang || 'Ruang'}" berhasil disimpan.`
    );
  };

  const handleLoadBscRecord = (record: BscSavedRecord, andPrint = false) => {
    setBscData(record.snapshot);
    setBscSaveNotice(
      `Data BSC "${record.ruang || record.bulan}" dimuat kembali ke formulir.`
    );
    if (andPrint) {
      setTimeout(() => {
        window.print();
      }, 120);
    }
  };

  const handleDeleteBscRecord = (id: string) => {
    setBscRekap((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearAllBscRekap = () => {
    setBscRekap([]);
  };

  // Handlers Panel Serah Terima Kunci Narkotika
  const handleUpdateKunciData = (partial: Partial<KunciFormData>) => {
    setKunciData((prev) => ({ ...prev, ...partial }));
  };

  const handleUpdateKunciHandover = (
    day: number,
    handover: KunciHandoverKey,
    partial: Partial<KunciHandoverEntry>
  ) => {
    const dayKey = String(day);
    setKunciData((prev) => {
      const curDay = prev.entries[dayKey] ?? createEmptyKunciDayRecord();
      return {
        ...prev,
        entries: {
          ...prev.entries,
          [dayKey]: {
            ...curDay,
            [handover]: {
              ...curDay[handover],
              ...partial,
            },
          },
        },
      };
    });
  };

  const handleSaveKunciRecord = () => {
    const filledCount = countFilledKunciSlots(kunciData);
    if (!kunciData.depoFarmasi.trim() && filledCount === 0) {
      setKunciSaveNotice(
        'Isi minimal nama Depo Farmasi atau satu data serah terima sebelum menyimpan.'
      );
      return;
    }

    const snapshot = cloneKunciData(kunciData);
    const newRecord: KunciSavedRecord = {
      id: `kunci-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      savedAt: new Date().toISOString(),
      depoFarmasi: kunciData.depoFarmasi.trim(),
      bulan: kunciData.bulan.trim(),
      tahun: kunciData.tahun.trim(),
      filledCount,
      snapshot,
    };

    const isMatch = (rec: KunciSavedRecord) =>
      rec.depoFarmasi.toLowerCase() === newRecord.depoFarmasi.toLowerCase() &&
      rec.bulan.toLowerCase() === newRecord.bulan.toLowerCase() &&
      rec.tahun === newRecord.tahun;

    const alreadyExists = kunciRekap.some(isMatch);
    setKunciRekap((prev) => {
      const idx = prev.findIndex(isMatch);
      if (idx !== -1) {
        const copy = [...prev];
        copy[idx] = { ...newRecord, id: prev[idx].id };
        return copy;
      }
      return [newRecord, ...prev];
    });

    setKunciSaveNotice(
      alreadyExists
        ? `Arsip Serah Terima Kunci "${newRecord.depoFarmasi || 'Depo'}" (${newRecord.bulan} ${newRecord.tahun}) berhasil diperbarui.`
        : `Data Serah Terima Kunci "${newRecord.depoFarmasi || 'Depo'}" berhasil disimpan.`
    );
  };

  const handleLoadKunciRecord = (
    record: KunciSavedRecord,
    andPrint = false
  ) => {
    setKunciData(cloneKunciData(record.snapshot));
    setKunciSaveNotice(
      `Data Serah Terima Kunci "${record.depoFarmasi || record.bulan}" dimuat kembali ke formulir.`
    );
    if (andPrint) {
      setTimeout(() => {
        window.print();
      }, 120);
    }
  };

  const handleDeleteKunciRecord = (id: string) => {
    setKunciRekap((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearAllKunciRekap = () => {
    setKunciRekap([]);
  };

  const handleHeaderSave = () => {
    if (activeTab === 'delegasi') {
      handleSaveDelegasiRekap();
      return;
    }
    if (activeTab === 'supervisi') {
      handleSaveSupervisiRecord();
      return;
    }
    if (activeTab === 'suhu') {
      handleSaveSuhuRecord();
      return;
    }
    if (activeTab === 'bsc') {
      handleSaveBscRecord();
      return;
    }
    if (activeTab === 'kunci') {
      handleSaveKunciRecord();
      return;
    }
    try {
      if (activeTab === 'ruangan') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ rows, meta }));
      } else if (activeTab === 'farmasi') {
        localStorage.setItem(
          PHARMACY_STORAGE_KEY,
          JSON.stringify({ rows: pharmacyRows, meta: pharmacyMeta })
        );
      } else if (activeTab === 'maintenance') {
        localStorage.setItem(
          MAINTENANCE_STORAGE_KEY,
          JSON.stringify({ rows: maintenanceRows, meta: maintenanceMeta })
        );
      } else if (activeTab === 'rkk') {
        localStorage.setItem(RKK_STORAGE_KEY, JSON.stringify(rkkData));
      }
    } catch {
      // Ignore quota errors
    }
    setHeaderSavedToast(true);
    setTimeout(() => setHeaderSavedToast(false), 2200);
  };

  const handleSelectRowFromPreview = (id: string) => {
    if (activeTab === 'ruangan') {
      setActiveRowId(id);
    } else if (activeTab === 'farmasi') {
      setActivePharmacyRowId(id);
    } else if (activeTab === 'supervisi') {
      setCurrentActiveSupervisiItemId(id);
    } else if (activeTab === 'maintenance') {
      setActiveMaintenanceRowId(id);
    }
    if (desktopMode === 'preview') {
      setDesktopMode('split');
    }
    setMobileTab('editor');
    const prefix =
      activeTab === 'ruangan'
        ? 'form-row-'
        : activeTab === 'farmasi'
          ? 'pharmacy-row-'
          : activeTab === 'supervisi'
            ? 'supervisi-item-'
            : 'maintenance-row-';
    setTimeout(() => {
      const el = document.getElementById(`${prefix}${id}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  };

  const handleLoadSample = () => {
    if (activeTab === 'ruangan') {
      const sample = buildSampleRows();
      setRows(sample);
      setActiveRowId(sample[0].id);
    } else if (activeTab === 'farmasi') {
      const sample = buildPharmacySampleData();
      setPharmacyRows(sample.rows);
      setPharmacyMeta(sample.meta);
      setActivePharmacyRowId(sample.rows[0].id);
    } else if (activeTab === 'supervisi') {
      if (supervisiMode === 'depo') {
        const sample = buildSupervisiDepoSampleData();
        setSupervisiDepoData(sample);
        setActiveSupervisiDepoItemId(sample.items[0]?.id ?? null);
      } else {
        const sample = buildSupervisiSampleData();
        setSupervisiData(sample);
        setActiveSupervisiItemId(sample.items[0]?.id ?? null);
      }
    } else if (activeTab === 'suhu') {
      setSuhuData(buildSuhuSampleData());
      setSelectedSuhuDay(1);
    } else if (activeTab === 'bsc') {
      setBscData(buildBscSampleData());
      setSelectedBscDay(1);
    } else if (activeTab === 'kunci') {
      setKunciData(buildKunciSampleData());
      setSelectedKunciDay(16);
      setKunciPageScope('week');
    } else if (activeTab === 'maintenance') {
      const sample = buildMaintenanceSampleData();
      setMaintenanceRows(sample.rows);
      setMaintenanceMeta(sample.meta);
      setActiveMaintenanceRowId(sample.rows[0].id);
    } else if (activeTab === 'rkk') {
      setRkkData((prev) => ({
        ...buildRkkSampleData(),
        role: prev.role,
        pendidikan: getDefaultEducationForRole(prev.role),
      }));
    } else if (activeTab === 'delegasi') {
      setDelegasiData(
        computeAutoDelegasiLeaveFields(
          buildDelegasiSampleData(),
          leaveMaster,
          false
        )
      );
    }
  };

  const handleConfirmReset = () => {
    if (activeTab === 'ruangan') {
      const fresh = createEmptyRow();
      setRows([fresh]);
      setMeta(DEFAULT_META);
      setActiveRowId(fresh.id);
    } else if (activeTab === 'farmasi') {
      const fresh = createEmptyPharmacyRow();
      setPharmacyRows([fresh]);
      setPharmacyMeta(createDefaultPharmacyMeta());
      setActivePharmacyRowId(fresh.id);
    } else if (activeTab === 'supervisi') {
      if (supervisiMode === 'depo') {
        const fresh = createEmptySupervisiData('depo');
        setSupervisiDepoData(fresh);
        setActiveSupervisiDepoItemId(fresh.items[0]?.id ?? null);
      } else {
        const fresh = createEmptySupervisiData('ruangan');
        setSupervisiData(fresh);
        setActiveSupervisiItemId(fresh.items[0]?.id ?? null);
      }
    } else if (activeTab === 'suhu') {
      setSuhuData(createEmptySuhuData());
      setSelectedSuhuDay(1);
    } else if (activeTab === 'bsc') {
      setBscData(createEmptyBscData());
      setSelectedBscDay(1);
    } else if (activeTab === 'kunci') {
      setKunciData(createEmptyKunciData());
      setSelectedKunciDay(1);
    } else if (activeTab === 'maintenance') {
      const fresh = createEmptyMaintenanceRow();
      setMaintenanceRows([fresh]);
      setMaintenanceMeta(createDefaultMaintenanceMeta());
      setActiveMaintenanceRowId(fresh.id);
    } else if (activeTab === 'rkk') {
      setRkkData(createEmptyRkkData());
    } else if (activeTab === 'delegasi') {
      setDelegasiData(createEmptyDelegasiData());
    }
    setShowResetConfirm(false);
  };

  const handlePrint = () => {
    if (activeTab === 'delegasi' && autoDeductOnExport) {
      recordLeaveDeduction(false);
    }
    window.print();
  };

  const handleDownloadPdf = async () => {
    if (isExportingPdf) return;
    setIsExportingPdf(true);
    try {
      if (activeTab === 'ruangan') {
        await exportFormToPdf(rows, meta);
      } else if (activeTab === 'farmasi') {
        await exportPharmacyFormToPdf(pharmacyRows, pharmacyMeta);
      } else if (activeTab === 'supervisi') {
        await exportSupervisiFormToPdf(currentSupervisiData, supervisiMode);
      } else if (activeTab === 'suhu') {
        await exportSuhuFormToPdf(suhuData);
      } else if (activeTab === 'bsc') {
        await exportBscFormToPdf(bscData);
      } else if (activeTab === 'kunci') {
        await exportKunciFormToPdf(kunciData, selectedKunciDay, kunciPageScope);
      } else if (activeTab === 'maintenance') {
        await exportMaintenanceFormToPdf(maintenanceRows, maintenanceMeta);
      } else if (activeTab === 'rkk') {
        await exportRkkFormToPdf(rkkData);
      } else if (activeTab === 'delegasi') {
        if (autoDeductOnExport) {
          recordLeaveDeduction(false);
        }
        await exportDelegasiFormToPdf(delegasiData);
      }
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleDownloadWord = async () => {
    if (isExportingWord) return;
    setIsExportingWord(true);
    try {
      if (activeTab === 'supervisi') {
        await exportSupervisiFormToWord(currentSupervisiData, supervisiMode);
      } else if (activeTab === 'suhu') {
        await exportSuhuFormToWord(suhuData);
      } else if (activeTab === 'bsc') {
        await exportBscFormToWord(bscData);
      } else if (activeTab === 'kunci') {
        await exportKunciFormToWord(kunciData, selectedKunciDay, kunciPageScope);
      } else if (activeTab === 'rkk') {
        await exportRkkFormToWord(rkkData);
      } else if (activeTab === 'delegasi') {
        if (autoDeductOnExport) {
          recordLeaveDeduction(false);
        }
        await exportDelegasiFormToWord(delegasiData);
      } else {
        await exportMaintenanceFormToWord(maintenanceRows, maintenanceMeta);
      }
    } finally {
      setIsExportingWord(false);
    }
  };

  const currentRowCountLabel =
    activeTab === 'ruangan'
      ? String(rows.length)
      : activeTab === 'farmasi'
        ? String(pharmacyRows.length)
        : activeTab === 'supervisi'
          ? `${currentSupervisiData.items.filter((i) => i.hasil !== '').length}/${currentSupervisiData.items.length}`
          : activeTab === 'suhu'
            ? `${countFilledSuhuSlots(suhuData)}/93`
            : activeTab === 'bsc'
              ? `${countFilledBscSlots(bscData)}/31`
              : activeTab === 'kunci'
                ? `${countFilledKunciSlots(kunciData)}/${getTotalKunciSlots(kunciData)}`
                : activeTab === 'rkk'
                  ? `${Object.keys(rkkData.answers).length}/${RKK_TOTAL_QUESTIONS}`
                  : activeTab === 'delegasi'
                    ? '1'
                    : String(maintenanceRows.length);

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F5F7] text-slate-900">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="no-print sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 h-[57px] flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Left sidebar toggle + RSUD Bayu Asih wordmark */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(true)}
            title="Buka panel menu"
            aria-label="Buka panel menu"
            className="md:hidden p-1.5 text-slate-600 hover:text-slate-950 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => setIsSidebarCollapsed((prev) => !prev)}
            title={isSidebarCollapsed ? 'Buka panel samping' : 'Minimize panel samping'}
            aria-label={
              isSidebarCollapsed ? 'Buka panel samping' : 'Minimize panel samping'
            }
            className="hidden md:inline-flex p-1.5 text-slate-600 hover:text-slate-950 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
          >
            {isSidebarCollapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
          <span className="flex flex-col justify-center whitespace-nowrap shrink-0 font-[var(--font-display)]">
            <span className="text-[10px] sm:text-[11px] font-semibold tracking-wider text-emerald-800 leading-tight uppercase">
              INSTALASI FARMASI
            </span>
            <span className="text-sm sm:text-base font-bold tracking-tight text-slate-950 leading-tight uppercase">
              RSUD BAYU ASIH
            </span>
          </span>
        </div>

        {/* Zone 2: Clean single-line navigation / workspace links */}
        <nav
          aria-label="Navigasi tampilan formulir"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
        >
          <button
            type="button"
            onClick={() => setDesktopMode('split')}
            className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer pb-0.5 ${
              desktopMode === 'split'
                ? 'text-emerald-800 border-b-2 border-emerald-700 font-semibold'
                : 'hover:text-slate-900'
            }`}
          >
            Isi &amp; Pratinjau
          </button>
          <button
            type="button"
            onClick={() => setDesktopMode('preview')}
            className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer pb-0.5 ${
              desktopMode === 'preview'
                ? 'text-emerald-800 border-b-2 border-emerald-700 font-semibold'
                : 'hover:text-slate-900'
            }`}
          >
            Fokus Pratinjau
          </button>
          <button
            type="button"
            onClick={handleLoadSample}
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Muat Contoh
          </button>
          <button
            type="button"
            onClick={() => setShowResetConfirm(true)}
            className="hover:text-rose-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Bersihkan
          </button>
        </nav>

        {/* Zone 3: Save, Print & Download actions */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleHeaderSave}
            title={
              activeTab === 'delegasi'
                ? 'Simpan data delegasi cuti ke Rekap & kurangi jatah cuti'
                : activeTab === 'supervisi'
                  ? 'Simpan data supervisi ke daftar Tersimpan'
                  : activeTab === 'suhu'
                    ? 'Simpan data pemantauan suhu ke arsip Tersimpan'
                    : activeTab === 'bsc'
                      ? 'Simpan data pemantauan tekanan BSC ke arsip Tersimpan'
                      : activeTab === 'kunci'
                        ? 'Simpan data serah terima kunci narkotika ke arsip Tersimpan'
                        : 'Simpan data formulir di perangkat ini'
            }
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {headerSavedToast &&
            activeTab !== 'delegasi' &&
            activeTab !== 'supervisi' &&
            activeTab !== 'suhu' &&
            activeTab !== 'bsc' &&
            activeTab !== 'kunci' ? (
              <Check className="w-4 h-4 text-emerald-700" />
            ) : (
              <Save className="w-4 h-4 text-emerald-700" />
            )}
            <span>
              {activeTab === 'delegasi'
                ? `Simpan (${delegasiRekap.length})`
                : activeTab === 'supervisi'
                  ? `Simpan (${supervisiRekap.length})`
                  : activeTab === 'suhu'
                    ? `Simpan (${suhuRekap.length})`
                    : activeTab === 'bsc'
                      ? `Simpan (${bscRekap.length})`
                      : activeTab === 'kunci'
                        ? `Simpan (${kunciRekap.length})`
                        : headerSavedToast
                          ? 'Tersimpan'
                          : 'Simpan'}
            </span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            title="Cetak langsung ke printer"
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-4 h-4 text-slate-700" />
            <span className="hidden sm:inline">Cetak</span>
          </button>
          {(activeTab === 'supervisi' ||
            activeTab === 'suhu' ||
            activeTab === 'bsc' ||
            activeTab === 'kunci' ||
            activeTab === 'maintenance' ||
            activeTab === 'rkk' ||
            activeTab === 'delegasi') && (
            <button
              type="button"
              onClick={handleDownloadWord}
              disabled={isExportingWord}
              title={`Unduh sebagai ${plannedWordFilename}`}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 text-xs sm:text-sm font-semibold text-emerald-800 bg-white border border-emerald-700/60 hover:bg-emerald-50 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileDown className="w-4 h-4" />
              <span className="hidden md:inline">
                {isExportingWord ? 'Menyiapkan Word...' : 'Unduh Word'}
              </span>
              <span className="md:hidden">Word</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={isExportingPdf}
            title={`Unduh sebagai ${plannedFilename}`}
            className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span className="hidden sm:inline">
              {isExportingPdf ? 'Menyiapkan PDF...' : 'Unduh PDF'}
            </span>
            <span className="sm:hidden">PDF</span>
          </button>
        </div>
      </header>

      {/* Body Layout: Collapsible Left Panel Sidebar + Main Workspace */}
      <div className="flex-1 flex min-h-0">
        {/* Desktop Left Sidebar */}
        <aside
          aria-label="Panel Navigasi Samping"
          className={`no-print hidden md:flex flex-col shrink-0 bg-white border-r border-slate-200 transition-all duration-200 ${
            isSidebarCollapsed ? 'w-[64px]' : 'w-64'
          }`}
        >
          <div
            className={`px-3 py-3 border-b border-slate-100 flex items-center ${
              isSidebarCollapsed ? 'justify-center' : 'justify-between gap-2'
            }`}
          >
            {!isSidebarCollapsed && (
              <span className="px-1 text-xs font-semibold uppercase tracking-wider text-slate-500 whitespace-nowrap">
                Panel Menu
              </span>
            )}
            <button
              type="button"
              onClick={() => setIsSidebarCollapsed((prev) => !prev)}
              title={
                isSidebarCollapsed ? 'Perbesar panel' : 'Minimize panel'
              }
              aria-label={
                isSidebarCollapsed ? 'Perbesar panel' : 'Minimize panel'
              }
              className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors cursor-pointer shrink-0"
            >
              {isSidebarCollapsed ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>
          </div>

          <nav
            role="tablist"
            aria-orientation="vertical"
            aria-label="Pilihan Panel Aplikasi"
            className="flex-1 p-2.5 space-y-1.5 overflow-y-auto"
          >
            {PANEL_ITEMS.map((item) => {
              const Icon = item.icon;
              const isSelected = activeTab === item.id;

              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveTab(item.id)}
                  title={item.label}
                  className={`w-full flex items-center gap-3 rounded-lg transition-colors cursor-pointer ${
                    isSidebarCollapsed
                      ? 'justify-center p-2.5'
                      : 'px-3 py-2.5 text-left'
                  } ${
                    isSelected
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200/80 font-semibold'
                      : 'text-slate-600 hover:text-slate-950 hover:bg-slate-100/80 border border-transparent font-medium'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {!isSidebarCollapsed && (
                    <span className="text-xs sm:text-[13px] leading-snug">
                      {item.label}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Mobile Slide-Over Left Drawer */}
        {mobileSidebarOpen && (
          <div className="no-print fixed inset-0 z-50 flex md:hidden">
            <div
              className="fixed inset-0 bg-slate-950/40 backdrop-blur-[1px]"
              onClick={() => setMobileSidebarOpen(false)}
              aria-hidden="true"
            />
            <aside
              aria-label="Panel Navigasi Samping Mobile"
              className="relative z-10 w-72 max-w-[85vw] bg-white h-full border-r border-slate-200 shadow-xl flex flex-col"
            >
              <div className="px-4 h-[57px] border-b border-slate-200 flex items-center justify-between gap-2">
                <span className="flex flex-col justify-center whitespace-nowrap shrink-0 font-[var(--font-display)]">
                  <span className="text-[10px] font-semibold tracking-wider text-emerald-800 leading-tight uppercase">
                    INSTALASI FARMASI
                  </span>
                  <span className="text-sm font-bold tracking-tight text-slate-950 leading-tight uppercase">
                    RSUD BAYU ASIH
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => setMobileSidebarOpen(false)}
                  aria-label="Tutup panel menu"
                  className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <nav
                role="tablist"
                aria-orientation="vertical"
                aria-label="Pilihan Panel Aplikasi"
                className="flex-1 p-3 space-y-1.5 overflow-y-auto"
              >
                {PANEL_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isSelected = activeTab === item.id;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => {
                        setActiveTab(item.id);
                        setMobileSidebarOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200/80 font-semibold'
                          : 'text-slate-700 hover:bg-slate-100 border border-transparent font-medium'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="text-sm leading-snug">{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </aside>
          </div>
        )}

        {/* Right Main Content Column */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0">
          {/* Mobile Editor/Preview Switcher */}
          <div className="no-print flex lg:hidden items-center justify-between gap-2 bg-white border-b border-slate-200 px-4 py-2">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg flex-1">
              <button
                type="button"
                onClick={() => setMobileTab('editor')}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mobileTab === 'editor'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Isi Form ({currentRowCountLabel})</span>
              </button>
              <button
                type="button"
                onClick={() => setMobileTab('preview')}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mobileTab === 'preview'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Pratinjau</span>
              </button>
            </div>
            <button
              type="button"
              onClick={handleLoadSample}
              className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Contoh
            </button>
            <button
              type="button"
              onClick={() => setShowResetConfirm(true)}
              className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-rose-700 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Reset
            </button>
          </div>

          {/* Main Workspace */}
          <main className="flex-1 flex flex-col lg:flex-row min-h-0">
            {/* Left Panel: Form Editor */}
            <section
              aria-label="Panel pengisian formulir"
              className={`no-print panel-scroll lg:overflow-y-auto lg:h-[calc(100vh-57px)] ${
                desktopMode === 'preview' ? 'lg:hidden' : 'lg:w-[46%] xl:w-[44%]'
              } ${mobileTab === 'editor' ? 'block' : 'hidden lg:block'} border-r border-slate-200 bg-[#F3F5F7]`}
            >
              <div className="max-w-2xl mx-auto p-4 sm:p-6">
                {activeTab === 'ruangan' ? (
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 sm:p-6">
                    <div className="mb-5 pb-4 border-b border-slate-200">
                      <h1 className="text-xl font-bold text-slate-950 tracking-tight">
                        Formulir Catatan Temuan Ruangan
                      </h1>
                      <p className="text-xs sm:text-sm text-slate-600 mt-1">
                        Isi tanggal, nama ruangan, temuan beserta foto, dan paraf tanda tangan Kepala Ruangan. Pratinjau berkop surat diperbarui seketika.
                      </p>
                    </div>

                    <FormEditor
                      rows={rows}
                      meta={meta}
                      activeRowId={activeRowId}
                      onSelectRow={setActiveRowId}
                      onUpdateMeta={handleUpdateMeta}
                      onAddRow={handleAddRow}
                      onUpdateRow={handleUpdateRow}
                      onDeleteRow={handleDeleteRow}
                      onDuplicateRow={handleDuplicateRow}
                      onMoveRow={handleMoveRow}
                      onCopySignatureFromPrevious={handleCopySignatureFromPrevious}
                    />
                  </div>
                ) : activeTab === 'farmasi' ? (
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 sm:p-6">
                    <div className="mb-5 pb-4 border-b border-slate-200">
                      <h1 className="text-xl font-bold text-slate-950 tracking-tight">
                        Formulir Temuan Depo / Unit Farmasi
                      </h1>
                      <p className="text-xs sm:text-sm text-slate-600 mt-1">
                        Isian disusun ke bawah dengan rapi meliputi tanggal, depo/unit farmasi, temuan beserta gambar, rencana tindak lanjut, estimasi waktu, sanksi, keterangan, dan tanda tangan Apoteker Penanggung Jawab di kanan bawah.
                      </p>
                    </div>

                    <PharmacyFormEditor
                      rows={pharmacyRows}
                      meta={pharmacyMeta}
                      activeRowId={activePharmacyRowId}
                      onSelectRow={setActivePharmacyRowId}
                      onUpdateMeta={handleUpdatePharmacyMeta}
                      onAddRow={handleAddPharmacyRow}
                      onUpdateRow={handleUpdatePharmacyRow}
                      onDeleteRow={handleDeletePharmacyRow}
                      onDuplicateRow={handleDuplicatePharmacyRow}
                      onMoveRow={handleMovePharmacyRow}
                    />
                  </div>
                ) : activeTab === 'supervisi' ? (
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 sm:p-6">
                    <div className="mb-5 pb-4 border-b border-slate-200">
                      <h1 className="text-xl font-bold text-slate-950 tracking-tight">
                        {supervisiMode === 'depo'
                          ? 'Supervisi Depo Farmasi'
                          : 'Supervisi Apoteker Ruangan'}
                      </h1>
                      <p className="text-xs sm:text-sm text-slate-600 mt-1">
                        {supervisiMode === 'depo'
                          ? 'Isi identitas unit & petugas, lengkapi hasil penilaian untuk bagian Mutu, Pelayanan Farmasi, Sarana Prasarana, dan Perbekalan Farmasi (bisa pilih cepat atau ketik keterangan detail).'
                          : 'Isi identitas unit & petugas, pilih YA/TIDAK untuk aspek Troli Emergency serta Penyimpanan dan Pendistribusian, dan unggah foto dokumentasi jika diperlukan.'}
                      </p>
                    </div>

                    <SupervisiFormEditor
                      mode={supervisiMode}
                      onChangeMode={setSupervisiMode}
                      data={currentSupervisiData}
                      activeItemId={currentActiveSupervisiItemId}
                      savedRecords={supervisiRekap}
                      saveNotice={supervisiSaveNotice}
                      onSelectItem={setCurrentActiveSupervisiItemId}
                      onUpdateData={handleUpdateSupervisiData}
                      onUpdateItem={handleUpdateSupervisiItem}
                      onSaveRecord={handleSaveSupervisiRecord}
                      onLoadSavedRecord={handleLoadSupervisiRecord}
                      onDeleteSavedRecord={handleDeleteSupervisiRecord}
                      onClearAllSaved={handleClearAllSupervisiRekap}
                      onPrint={handlePrint}
                    />
                  </div>
                ) : activeTab === 'suhu' ? (
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 sm:p-6">
                    <div className="mb-5 pb-4 border-b border-slate-200">
                      <h1 className="text-xl font-bold text-slate-950 tracking-tight">
                        Check List Temperatur Ruangan dan Kelembaban
                      </h1>
                      <p className="text-xs sm:text-sm text-slate-600 mt-1">
                        Pilih tanggal dan shift (P/S/M) atau klik langsung sel pada grafik A4 Landscape untuk memberi penanda titik (●) suhu &amp; kelembaban.
                      </p>
                    </div>

                    <SuhuFormEditor
                      data={suhuData}
                      selectedDay={selectedSuhuDay}
                      savedRecords={suhuRekap}
                      saveNotice={suhuSaveNotice}
                      onSelectDay={setSelectedSuhuDay}
                      onUpdateData={handleUpdateSuhuData}
                      onUpdateShift={handleUpdateSuhuShift}
                      onSaveRecord={handleSaveSuhuRecord}
                      onLoadSavedRecord={handleLoadSuhuRecord}
                      onDeleteSavedRecord={handleDeleteSuhuRecord}
                      onClearAllSaved={handleClearAllSuhuRekap}
                      onPrint={handlePrint}
                    />
                  </div>
                ) : activeTab === 'bsc' ? (
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 sm:p-6">
                    <div className="mb-5 pb-4 border-b border-slate-200">
                      <h1 className="text-xl font-bold text-slate-950 tracking-tight">
                        Pemantauan Tekanan Udara BSC
                      </h1>
                      <p className="text-xs sm:text-sm text-slate-600 mt-1">
                        Pilih tanggal untuk Shift Pagi (P) atau klik langsung sel pada grafik A4 Landscape untuk memberi penanda titik (●) tekanan udara BSC (Pa).
                      </p>
                    </div>

                    <BscFormEditor
                      data={bscData}
                      selectedDay={selectedBscDay}
                      savedRecords={bscRekap}
                      saveNotice={bscSaveNotice}
                      onSelectDay={setSelectedBscDay}
                      onUpdateData={handleUpdateBscData}
                      onUpdateShift={handleUpdateBscShift}
                      onSaveRecord={handleSaveBscRecord}
                      onLoadSavedRecord={handleLoadBscRecord}
                      onDeleteSavedRecord={handleDeleteBscRecord}
                      onClearAllSaved={handleClearAllBscRekap}
                      onPrint={handlePrint}
                    />
                  </div>
                ) : activeTab === 'kunci' ? (
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 sm:p-6">
                    <div className="mb-5 pb-4 border-b border-slate-200">
                      <h1 className="text-xl font-bold text-slate-950 tracking-tight">
                        Serah Terima Kunci Lemari Narkotika &amp; Psikotropika
                      </h1>
                      <p className="text-xs sm:text-sm text-slate-600 mt-1">
                        Isi Depo Farmasi, bulan/tahun, tanggal, nama petugas penyerah dan penerima beserta tanda tangan/paraf untuk pergantian shift Pagi, Siang, dan Malam.
                      </p>
                    </div>

                    <KunciFormEditor
                      data={kunciData}
                      selectedDay={selectedKunciDay}
                      pageScope={kunciPageScope}
                      savedRecords={kunciRekap}
                      saveNotice={kunciSaveNotice}
                      onSelectDay={setSelectedKunciDay}
                      onChangePageScope={setKunciPageScope}
                      onUpdateData={handleUpdateKunciData}
                      onUpdateHandover={handleUpdateKunciHandover}
                      onSaveRecord={handleSaveKunciRecord}
                      onLoadSavedRecord={handleLoadKunciRecord}
                      onDeleteSavedRecord={handleDeleteKunciRecord}
                      onClearAllSaved={handleClearAllKunciRekap}
                      onPrint={handlePrint}
                    />
                  </div>
                ) : activeTab === 'maintenance' ? (
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 sm:p-6">
                    <div className="mb-5 pb-4 border-b border-slate-200">
                      <h1 className="text-xl font-bold text-slate-950 tracking-tight">
                        Panel Maintenance
                      </h1>
                      <p className="text-xs sm:text-sm text-slate-600 mt-1">
                        Isi tanggal, nama depo / unit farmasi, laporan maintenance, maksimal 2 foto dokumentasi, paraf, dan nama petugas. Dapat diunduh ke Word (.docx) maupun PDF.
                      </p>
                    </div>

                    <MaintenanceFormEditor
                      rows={maintenanceRows}
                      meta={maintenanceMeta}
                      activeRowId={activeMaintenanceRowId}
                      onSelectRow={setActiveMaintenanceRowId}
                      onUpdateMeta={handleUpdateMaintenanceMeta}
                      onAddRow={handleAddMaintenanceRow}
                      onUpdateRow={handleUpdateMaintenanceRow}
                      onDeleteRow={handleDeleteMaintenanceRow}
                      onDuplicateRow={handleDuplicateMaintenanceRow}
                      onMoveRow={handleMoveMaintenanceRow}
                    />
                  </div>
                ) : activeTab === 'rkk' ? (
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 sm:p-6">
                    <div className="mb-5 pb-4 border-b border-slate-200">
                      <h1 className="text-xl font-bold text-slate-950 tracking-tight">
                        Rincian Kewenangan Klinis (RKK)
                      </h1>
                      <p className="text-xs sm:text-sm text-slate-600 mt-1">
                        Pilih ASISTEN APOTEKER atau APOTEKER sebelum nama, isi identitas (atau kosongkan), lalu ceklis M, DS, TA, atau TK pada tabel kewenangan klinis.
                      </p>
                    </div>

                    <RkkFormEditor
                      data={rkkData}
                      onUpdateData={handleUpdateRkkData}
                      onToggleAnswer={handleToggleRkkAnswer}
                      onClearAnswers={handleClearRkkAnswers}
                    />
                  </div>
                ) : (
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 sm:p-6">
                    <div className="mb-5 pb-4 border-b border-slate-200">
                      <h1 className="text-xl font-bold text-slate-950 tracking-tight">
                        Delegasi Cuti (Surat Pendelegasian Tugas)
                      </h1>
                      <p className="text-xs sm:text-sm text-slate-600 mt-1">
                        Isi formulir pendelegasian tugas selama menjalankan cuti sesuai template resmi RSUD &ldquo;Bayu Asih&rdquo;, atau biarkan kosong untuk dicetak sebagai blanko surat.
                      </p>
                    </div>

                    <DelegasiFormEditor
                      data={delegasiData}
                      leaveMaster={leaveMaster}
                      rekapRecords={delegasiRekap}
                      saveNotice={saveRekapNotice}
                      autoDeductOnExport={autoDeductOnExport}
                      onToggleAutoDeduct={setAutoDeductOnExport}
                      onUpdateData={handleUpdateDelegasiData}
                      onUpdateLeaveMaster={handleUpdateLeaveMaster}
                      onRecordLeaveDeduction={() =>
                        recordLeaveDeduction(true)
                      }
                      onResetLeaveMaster={handleResetLeaveMaster}
                      onSaveRekap={handleSaveDelegasiRekap}
                      onLoadRekapRecord={handleLoadRekapRecord}
                      onDeleteRekapRecord={handleDeleteRekapRecord}
                      onClearAllRekap={handleClearAllRekap}
                    />
                  </div>
                )}
              </div>
            </section>

            {/* Right Panel: Live A4 Document Preview */}
            <section
              ref={previewViewportRef}
              aria-label="Panel pratinjau langsung dokumen"
              className={`panel-scroll flex-1 lg:overflow-y-auto lg:h-[calc(100vh-57px)] bg-[#E8ECEF] print:bg-white print:overflow-visible print:h-auto ${
                mobileTab === 'preview' ? 'block' : 'hidden lg:block print:block'
              }`}
            >
              {/* Preview Toolbar */}
              <div className="no-print sticky top-0 z-20 bg-[#E8ECEF]/95 backdrop-blur-xs border-b border-slate-300/70 px-4 sm:px-6 py-2.5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2 text-xs text-slate-600 min-w-0">
                  <span className="font-semibold text-slate-800 whitespace-nowrap">
                    {activeTab === 'delegasi'
                      ? 'Pratinjau A5 Portrait'
                      : activeTab === 'suhu' || activeTab === 'bsc'
                        ? 'Pratinjau A4 Landscape'
                        : 'Pratinjau A4'}
                  </span>
                  <span className="text-slate-400" aria-hidden="true">
                    ·
                  </span>
                  <span
                    className="font-mono text-[11px] text-slate-700 truncate"
                    title={plannedFilename}
                  >
                    {plannedFilename}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {desktopMode === 'preview' && (
                    <button
                      type="button"
                      onClick={() => setDesktopMode('split')}
                      className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer mr-1"
                    >
                      <Columns2 className="w-3.5 h-3.5" />
                      <span>Buka Editor</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handlePrint}
                    title="Cetak langsung ke printer"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer mr-1"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Cetak</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setZoom((z) => Math.max(0.4, Number((z - 0.1).toFixed(2))))
                    }
                    title="Perkecil pratinjau"
                    aria-label="Perkecil pratinjau"
                    className="p-1.5 text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors cursor-pointer"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoom(0.85)}
                    title="Atur ulang zoom pratinjau"
                    className="px-2.5 py-1 text-xs font-mono font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-md tabular-nums whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {Math.round(zoom * 100)}%
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setZoom((z) => Math.min(1.25, Number((z + 0.1).toFixed(2))))
                    }
                    title="Perbesar pratinjau"
                    aria-label="Perbesar pratinjau"
                    className="p-1.5 text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors cursor-pointer"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* A4 Sheet Area */}
              <div className="p-4 sm:p-6 lg:p-8 print:p-0 overflow-x-auto print:overflow-visible">
                {activeTab === 'ruangan' ? (
                  <DocumentPreview
                    rows={rows}
                    meta={meta}
                    activeRowId={activeRowId}
                    onSelectRow={handleSelectRowFromPreview}
                    zoom={zoom}
                  />
                ) : activeTab === 'farmasi' ? (
                  <PharmacyDocumentPreview
                    rows={pharmacyRows}
                    meta={pharmacyMeta}
                    activeRowId={activePharmacyRowId}
                    onSelectRow={handleSelectRowFromPreview}
                    zoom={zoom}
                  />
                ) : activeTab === 'supervisi' ? (
                  <SupervisiDocumentPreview
                    mode={supervisiMode}
                    data={currentSupervisiData}
                    activeItemId={currentActiveSupervisiItemId}
                    onSelectItem={handleSelectRowFromPreview}
                    zoom={zoom}
                  />
                ) : activeTab === 'suhu' ? (
                  <SuhuDocumentPreview
                    data={suhuData}
                    selectedDay={selectedSuhuDay}
                    zoom={zoom}
                    onSelectDay={setSelectedSuhuDay}
                    onUpdateData={handleUpdateSuhuData}
                    onUpdateShift={handleUpdateSuhuShift}
                  />
                ) : activeTab === 'bsc' ? (
                  <BscDocumentPreview
                    data={bscData}
                    selectedDay={selectedBscDay}
                    zoom={zoom}
                    onSelectDay={setSelectedBscDay}
                    onUpdateData={handleUpdateBscData}
                    onUpdateShift={handleUpdateBscShift}
                  />
                ) : activeTab === 'kunci' ? (
                  <KunciDocumentPreview
                    data={kunciData}
                    selectedDay={selectedKunciDay}
                    pageScope={kunciPageScope}
                    zoom={zoom}
                    onSelectDay={setSelectedKunciDay}
                  />
                ) : activeTab === 'maintenance' ? (
                  <MaintenanceDocumentPreview
                    rows={maintenanceRows}
                    meta={maintenanceMeta}
                    activeRowId={activeMaintenanceRowId}
                    onSelectRow={handleSelectRowFromPreview}
                    zoom={zoom}
                  />
                ) : activeTab === 'rkk' ? (
                  <RkkDocumentPreview
                    data={rkkData}
                    zoom={zoom}
                    onToggleAnswer={handleToggleRkkAnswer}
                  />
                ) : (
                  <DelegasiDocumentPreview data={delegasiData} zoom={zoom} />
                )}
              </div>
            </section>
          </main>
        </div>
      </div>

      {/* Modal Konfirmasi Reset (No window.confirm) */}
      {showResetConfirm && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[1px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-dialog-title"
        >
          <div className="w-full max-w-md bg-white rounded-xl border border-slate-200 shadow-xl p-5 space-y-4">
            <div>
              <h3
                id="reset-dialog-title"
                className="text-base font-semibold text-slate-900"
              >
                Bersihkan Isian{' '}
                {activeTab === 'ruangan'
                  ? 'Formulir Temuan Ruangan'
                  : activeTab === 'farmasi'
                    ? 'Surat Temuan Depo Farmasi'
                    : activeTab === 'supervisi'
                      ? supervisiMode === 'depo'
                        ? 'Supervisi Depo Farmasi'
                        : 'Supervisi Apoteker Ruangan'
                      : activeTab === 'suhu'
                        ? 'Check List Temperatur & Kelembaban'
                        : activeTab === 'bsc'
                          ? 'Pemantauan Tekanan Udara BSC'
                          : activeTab === 'kunci'
                            ? 'Serah Terima Kunci Narkotika'
                            : activeTab === 'rkk'
                              ? 'Rincian Kewenangan Klinis (RKK)'
                              : activeTab === 'delegasi'
                                ? 'Surat Pendelegasian Tugas'
                                : 'Laporan Maintenance'}
                ?
              </h3>
              <p className="text-sm text-slate-600 mt-1">
                {activeTab === 'rkk'
                  ? 'Semua isian identitas dan tanda ceklis M/DS/TA/TK pada formulir RKK akan dikosongkan.'
                  : activeTab === 'supervisi'
                    ? 'Semua isian unit, petugas, jawaban YA/TIDAK, catatan, foto, dan tanda tangan pada formulir Supervisi akan dikosongkan.'
                    : activeTab === 'suhu'
                      ? 'Semua nilai suhu, kelembaban, inisial, paraf, catatan, dan penanda titik (●) pada lembar pemantauan bulan ini akan dikosongkan.'
                      : activeTab === 'bsc'
                        ? 'Semua nilai tekanan udara BSC, inisial, paraf, catatan, dan penanda titik (●) pada lembar pemantauan bulan ini akan dikosongkan.'
                        : activeTab === 'kunci'
                          ? 'Semua isian Depo Farmasi, nama petugas, tanda tangan/paraf, dan keterangan serah terima kunci pada bulan ini akan dikosongkan.'
                          : activeTab === 'delegasi'
                            ? 'Semua isian dan tanda tangan pada Surat Pendelegasian Tugas akan dikosongkan kembali ke template awal.'
                            : 'Semua baris data, foto, dan tanda tangan pada tab aktif saat ini akan dihapus dan dikembalikan ke 1 baris kosong.'}
              </p>
            </div>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmReset}
                className="px-4 py-2 text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Ya, Bersihkan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

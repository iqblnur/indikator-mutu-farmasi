import { RkkRole } from '../types/form';

export interface RkkStaffMasterEntry {
  id: string;
  nama: string;
  noStr: string;
  role: RkkRole;
}

export function getDefaultEducationForRole(role: RkkRole): string {
  return role === 'ASISTEN APOTEKER' ? 'D3 Farmasi' : 'Profesi Apoteker';
}

export const DEFAULT_RKK_MASTER_STAFF: RkkStaffMasterEntry[] = [
  // APOTEKER (SIPA - 25 orang)
  {
    id: 'apt-1',
    nama: 'Gina Dwi Lukasa., S.Farm., Apt.',
    noStr: 'FJ00001376705940',
    role: 'APOTEKER',
  },
  {
    id: 'apt-2',
    nama: 'Ria Yusriani Mardja.,S.Si., Apt.',
    noStr: 'UW00001541973015',
    role: 'APOTEKER',
  },
  {
    id: 'apt-3',
    nama: 'Dera Ariani., S.Farm., Apt.',
    noStr: '13 28 7 2 2 23-90121501',
    role: 'APOTEKER',
  },
  {
    id: 'apt-4',
    nama: 'Nila Dahniar A.,S.Farm.,Apt',
    noStr: 'IM00002053056091',
    role: 'APOTEKER',
  },
  {
    id: 'apt-5',
    nama: 'Reyhan Giyannabil,S.Farm.,Apt',
    noStr: 'LY0000066782109',
    role: 'APOTEKER',
  },
  {
    id: 'apt-6',
    nama: 'Ati Maryanti,S.Far.,Apt',
    noStr: 'AR00001411594481',
    role: 'APOTEKER',
  },
  {
    id: 'apt-7',
    nama: 'Dian Permana Putra.,S.Si., Apt.',
    noStr: '13 28 7 1 2 23-90010802',
    role: 'APOTEKER',
  },
  {
    id: 'apt-8',
    nama: 'apt.Riki Hamdan Wahyudi, S.Farm.',
    noStr: 'BP00001646759801',
    role: 'APOTEKER',
  },
  {
    id: 'apt-9',
    nama: 'Sekar Ayu Kusuma W.,S.Farm.,Apt.',
    noStr: 'OU00002095104148',
    role: 'APOTEKER',
  },
  {
    id: 'apt-10',
    nama: 'Lingga Ardhana R., S.Farm., Apt',
    noStr: '13 28 7 2 1 22-99081402',
    role: 'APOTEKER',
  },
  {
    id: 'apt-11',
    nama: 'Randi Gilang, S.Farm., Apt',
    noStr: 'DX00000424227091',
    role: 'APOTEKER',
  },
  {
    id: 'apt-12',
    nama: 'Sintia Firdannisa S., S.Farm., Apt',
    noStr: 'DP00002096808315',
    role: 'APOTEKER',
  },
  {
    id: 'apt-13',
    nama: 'Riva Tiara Sabrina, S.Farm., Apt',
    noStr: '13 28 7 2 1 22-00022401',
    role: 'APOTEKER',
  },
  {
    id: 'apt-14',
    nama: 'WULAN PUSPITASARI , S.Farm., Apt',
    noStr: 'QF00001071461013',
    role: 'APOTEKER',
  },
  {
    id: 'apt-15',
    nama: 'RANI HENDIYANI S.Farm., Apt',
    noStr: 'IY00001638079399',
    role: 'APOTEKER',
  },
  {
    id: 'apt-16',
    nama: 'Erni Agustini S.Farm., Apt',
    noStr: '13 28 7 2 2 22-92080801',
    role: 'APOTEKER',
  },
  {
    id: 'apt-17',
    nama: 'Yolanda V. K, S.Farm., Apt',
    noStr: 'ZA000012282274595',
    role: 'APOTEKER',
  },
  {
    id: 'apt-18',
    nama: 'Rifa Sopiatul Huda, S.Farm., Apt',
    noStr: 'JU00001603879366',
    role: 'APOTEKER',
  },
  {
    id: 'apt-19',
    nama: 'Felia Rizka Sudrajat, S.Farm., Apt',
    noStr: 'MB00001696859425',
    role: 'APOTEKER',
  },
  {
    id: 'apt-20',
    nama: 'Noris Arya Saputra , S.Farm.,Apt',
    noStr: 'EY00001339305430',
    role: 'APOTEKER',
  },
  {
    id: 'apt-21',
    nama: 'Rifky Eka Putra., S.Farm., Apt',
    noStr: 'QF00001620837700',
    role: 'APOTEKER',
  },
  {
    id: 'apt-22',
    nama: 'Zahra Rachmawati, S.Farm., Apt',
    noStr: 'ZO00001609743033',
    role: 'APOTEKER',
  },
  {
    id: 'apt-23',
    nama: 'Ade Apriliyani , S.Farm.,Apt',
    noStr: 'YF00001192584003',
    role: 'APOTEKER',
  },
  {
    id: 'apt-24',
    nama: 'ELY NOVALUTFI S.Farm, Apt',
    noStr: 'MB00001093423229',
    role: 'APOTEKER',
  },
  {
    id: 'apt-25',
    nama: 'Sri Lisnawati Agustina S.Farm, Apt',
    noStr: 'CG00001536447009',
    role: 'APOTEKER',
  },

  // ASISTEN APOTEKER / TENAGA TEKNIS KEFARMASIAN (SIPTTK / SIPTVK - 24 orang)
  {
    id: 'aa-1',
    nama: 'R. Satrio Nurdianto., A.Md. Farm.',
    noStr: 'KV00001224587859',
    role: 'ASISTEN APOTEKER',
  },
  {
    id: 'aa-2',
    nama: 'Ela Nurlaela., A.Md.Farm.',
    noStr: '19740414/STRTTK 32/2018/114827',
    role: 'ASISTEN APOTEKER',
  },
  {
    id: 'aa-3',
    nama: 'Ika Rahmawati., A.Md. Farm.',
    noStr: 'AK00001119094478',
    role: 'ASISTEN APOTEKER',
  },
  {
    id: 'aa-4',
    nama: 'Eko Teguh Santoso., A.Md. Farm.',
    noStr: '13 33 5 1 2 23-91052902',
    role: 'ASISTEN APOTEKER',
  },
  {
    id: 'aa-5',
    nama: 'Nurlita Ekawati Putri A.md.Farm',
    noStr: '19961215/STRTTK 32/2020/113816',
    role: 'ASISTEN APOTEKER',
  },
  {
    id: 'aa-6',
    nama: 'Ferry Permana., A.Md. Farm.',
    noStr: 'MK00001210461497',
    role: 'ASISTEN APOTEKER',
  },
  {
    id: 'aa-7',
    nama: 'Egi Pratiska Jayadinata, A.Md.Farm',
    noStr: '19940729/STRTTK 32/2017/115542',
    role: 'ASISTEN APOTEKER',
  },
  {
    id: 'aa-8',
    nama: 'M. Alif Aziz, A.Md.Farm',
    noStr: 'ST00001179872522',
    role: 'ASISTEN APOTEKER',
  },
  {
    id: 'aa-9',
    nama: 'Bayu Nuswantoro, A.Md.Farm.',
    noStr: 'OQ00002063986375',
    role: 'ASISTEN APOTEKER',
  },
  {
    id: 'aa-10',
    nama: 'Ina Indiati, A.Md. Farm.',
    noStr: 'FT00002044293391',
    role: 'ASISTEN APOTEKER',
  },
  {
    id: 'aa-11',
    nama: 'Ratnawati, A.Md. Farm.',
    noStr: 'NO00000366165706',
    role: 'ASISTEN APOTEKER',
  },
  {
    id: 'aa-12',
    nama: 'Rahma Amalia, A.Md. Farm',
    noStr: '20010530/STRTTK 32/2022/114247',
    role: 'ASISTEN APOTEKER',
  },
  {
    id: 'aa-13',
    nama: 'AHMAD KHUSAERI A.Md.Farm',
    noStr: 'YA00001144621926',
    role: 'ASISTEN APOTEKER',
  },
  {
    id: 'aa-14',
    nama: 'MUHAMMAD FAJRIN R A.Md.Farm',
    noStr: 'WA00000302764169',
    role: 'ASISTEN APOTEKER',
  },
  {
    id: 'aa-15',
    nama: 'Kin Kin Kinasih A.Md.Farm',
    noStr: 'CP00001228344406',
    role: 'ASISTEN APOTEKER',
  },
  {
    id: 'aa-16',
    nama: 'Fikri Ramdani, A.Md.Farm',
    noStr: 'PQ00001345728994',
    role: 'ASISTEN APOTEKER',
  },
  {
    id: 'aa-17',
    nama: 'Asri Rahayu sumirat, A.md.farm',
    noStr: 'VU00001953355156',
    role: 'ASISTEN APOTEKER',
  },
  {
    id: 'aa-18',
    nama: 'Cica Syahida Yuliasari, A.md.farm',
    noStr: 'HH00001256283709',
    role: 'ASISTEN APOTEKER',
  },
  {
    id: 'aa-19',
    nama: 'M Iqbal Noor Moedzhieono , A.Md.Farm',
    noStr: 'UI00001570141962',
    role: 'ASISTEN APOTEKER',
  },
  {
    id: 'aa-20',
    nama: 'Yeni Erviani, A.md Farm',
    noStr: '19790930/STRTTK 32/2016/114081',
    role: 'ASISTEN APOTEKER',
  },
  {
    id: 'aa-21',
    nama: 'Epi Siti Aisyah A.md Farm',
    noStr: 'GR00001219662706',
    role: 'ASISTEN APOTEKER',
  },
  {
    id: 'aa-22',
    nama: 'Nuryanah A.md.farm',
    noStr: 'OA00001230311128',
    role: 'ASISTEN APOTEKER',
  },
  {
    id: 'aa-23',
    nama: 'Fahroji A.md.farm',
    noStr: 'XP00001219697459',
    role: 'ASISTEN APOTEKER',
  },
  {
    id: 'aa-24',
    nama: 'Vera Resy A.md.farm',
    noStr: 'LF00001192273517',
    role: 'ASISTEN APOTEKER',
  },
];

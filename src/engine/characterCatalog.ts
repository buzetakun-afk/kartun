import { BoneId, CharacterAsset, ExpressionId } from '../types/puppet';
import { Graphics } from 'pixi.js';
import { createStarterBones } from './skeleton';
import { evaluateFaceExpression } from './animations';

export type CharacterSpecies = 'human' | 'cow' | 'bird' | 'fish' | 'cat';
export type CharacterCategory = 'warga' | 'profesi' | 'hewan';

export interface BuiltinCharacterMeta {
  id: string;
  name: string;
  species: CharacterSpecies;
  category?: CharacterCategory;
  roleLabel: string;
  skin: number;
  skinShade: number;
  outfit: number;
  outfitDark: number;
  accent: number;
  secondary: number;
  hair: number;
  hairHighlight: number;
  shoe: number;
  faceOffsetY: number;
  faceScale: number;
  avatarSkin: string;
  avatarPrimary: string;
  avatarHair: string;
  avatarAccent: string;
  style:
    | 'sunny'
    | 'sari'
    | 'budi'
    | 'dewi'
    | 'raka'
    | 'darma'
    | 'sapi'
    | 'burung'
    | 'ikan'
    | 'polisi'
    | 'tentara'
    | 'dokter'
    | 'perawat'
    | 'pemadam'
    | 'satpam'
    | 'guru'
    | 'koki'
    | 'petani'
    | 'proyek'
    | 'ojol'
    | 'hakim'
    | 'pedagang'
    | 'anak_sd'
    | 'nenek'
    | 'kucing';
}

export const BUILTIN_CHARACTER_META: BuiltinCharacterMeta[] = [
  {
    id: 'starter-sunny-puppet',
    name: 'Sunny (Boneka Awal)',
    species: 'human',
    roleLabel: 'Karakter bawaan',
    skin: 0xf5c8a4,
    skinShade: 0xe4ad86,
    outfit: 0xe06a3b,
    outfitDark: 0xbd5027,
    accent: 0xf5efe6,
    secondary: 0x3b4d6e,
    hair: 0x3f2b22,
    hairHighlight: 0x62463a,
    shoe: 0xf0f2f6,
    faceOffsetY: -49,
    faceScale: 1,
    avatarSkin: '#F5C8A4',
    avatarPrimary: '#E06A3B',
    avatarHair: '#3F2B22',
    avatarAccent: '#E5A035',
    style: 'sunny',
  },
  {
    id: 'starter-sari',
    name: 'Sari (Perempuan · Ceria)',
    species: 'human',
    roleLabel: 'Manusia · Perempuan',
    skin: 0xefc09a,
    skinShade: 0xdca47a,
    outfit: 0x2f9e95,
    outfitDark: 0x1f766f,
    accent: 0xf8e7d3,
    secondary: 0x8b4a5e,
    hair: 0x281e1c,
    hairHighlight: 0x4b3833,
    shoe: 0xf2e8dc,
    faceOffsetY: -49,
    faceScale: 1,
    avatarSkin: '#EFC09A',
    avatarPrimary: '#2F9E95',
    avatarHair: '#281E1C',
    avatarAccent: '#F06A82',
    style: 'sari',
  },
  {
    id: 'starter-budi',
    name: 'Budi (Laki-laki · Petualang)',
    species: 'human',
    roleLabel: 'Manusia · Laki-laki',
    skin: 0xdca57a,
    skinShade: 0xc28a60,
    outfit: 0x5c7c48,
    outfitDark: 0x435c34,
    accent: 0xf2eadc,
    secondary: 0x6b4c35,
    hair: 0x2b211a,
    hairHighlight: 0x4b3b2f,
    shoe: 0x5b3b26,
    faceOffsetY: -49,
    faceScale: 1,
    avatarSkin: '#DCA57A',
    avatarPrimary: '#5C7C48',
    avatarHair: '#2B211A',
    avatarAccent: '#E5A035',
    style: 'budi',
  },
  {
    id: 'starter-dewi',
    name: 'Dewi (Perempuan · Anggun)',
    species: 'human',
    roleLabel: 'Manusia · Perempuan',
    skin: 0xf6d3b6,
    skinShade: 0xe6b994,
    outfit: 0x9b3b5a,
    outfitDark: 0x742841,
    accent: 0xf2c15a,
    secondary: 0x2d3247,
    hair: 0x1d1a22,
    hairHighlight: 0x3b3545,
    shoe: 0x4c2030,
    faceOffsetY: -49,
    faceScale: 1,
    avatarSkin: '#F6D3B6',
    avatarPrimary: '#9B3B5A',
    avatarHair: '#1D1A22',
    avatarAccent: '#F2C15A',
    style: 'dewi',
  },
  {
    id: 'starter-raka',
    name: 'Raka (Laki-laki · Keren)',
    species: 'human',
    roleLabel: 'Manusia · Laki-laki',
    skin: 0xecbe98,
    skinShade: 0xd9a279,
    outfit: 0x385c94,
    outfitDark: 0x27426d,
    accent: 0xf3f5f8,
    secondary: 0x2c3442,
    hair: 0x25202a,
    hairHighlight: 0x4a3f54,
    shoe: 0xe8edf5,
    faceOffsetY: -49,
    faceScale: 1,
    avatarSkin: '#ECBE98',
    avatarPrimary: '#385C94',
    avatarHair: '#25202A',
    avatarAccent: '#7BB6F0',
    style: 'raka',
  },
  {
    id: 'starter-darma',
    name: 'Pak Darma (Laki-laki · Bijak)',
    species: 'human',
    roleLabel: 'Manusia · Laki-laki',
    skin: 0xd8a67e,
    skinShade: 0xbe8b62,
    outfit: 0x2e6f5e,
    outfitDark: 0x215245,
    accent: 0xdcb463,
    secondary: 0x2a2d36,
    hair: 0xdce1e8,
    hairHighlight: 0xf2f5f9,
    shoe: 0x3a2a1e,
    faceOffsetY: -49,
    faceScale: 1,
    avatarSkin: '#D8A67E',
    avatarPrimary: '#2E6F5E',
    avatarHair: '#DCE1E8',
    avatarAccent: '#DCB463',
    style: 'darma',
  },
  {
    id: 'starter-sapi',
    name: 'Sapi Moli (Hewan)',
    species: 'cow',
    roleLabel: 'Hewan · Sapi',
    skin: 0xfaf7f2,
    skinShade: 0xe6dfd4,
    outfit: 0xf6f1ea,
    outfitDark: 0x2d2926,
    accent: 0xf2a3ad,
    secondary: 0x312b27,
    hair: 0x2d2926,
    hairHighlight: 0xe8c99b,
    shoe: 0x362f2a,
    faceOffsetY: -50,
    faceScale: 1,
    avatarSkin: '#FAF7F2',
    avatarPrimary: '#2D2926',
    avatarHair: '#E8C99B',
    avatarAccent: '#F2A3AD',
    style: 'sapi',
  },
  {
    id: 'starter-burung',
    name: 'Burung Pipit (Hewan)',
    species: 'bird',
    roleLabel: 'Hewan · Burung',
    skin: 0x4ca6e0,
    skinShade: 0x317fb4,
    outfit: 0x3c97d3,
    outfitDark: 0x266ea0,
    accent: 0xfbe5a2,
    secondary: 0xf0932b,
    hair: 0xf5b942,
    hairHighlight: 0xfce08b,
    shoe: 0xf0932b,
    faceOffsetY: -46,
    faceScale: 0.96,
    avatarSkin: '#4CA6E0',
    avatarPrimary: '#3C97D3',
    avatarHair: '#F5B942',
    avatarAccent: '#F0932B',
    style: 'burung',
  },
  {
    id: 'starter-ikan',
    name: 'Ikan Koki (Hewan)',
    species: 'fish',
    roleLabel: 'Hewan · Ikan',
    skin: 0xf47c32,
    skinShade: 0xd45d1c,
    outfit: 0xf47c32,
    outfitDark: 0xcc5519,
    accent: 0xfdf1d6,
    secondary: 0xffb347,
    hair: 0xffb347,
    hairHighlight: 0xffe29e,
    shoe: 0xffb347,
    faceOffsetY: -42,
    faceScale: 0.95,
    avatarSkin: '#F47C32',
    avatarPrimary: '#F47C32',
    avatarHair: '#FFB347',
    avatarAccent: '#FDF1D6',
    style: 'ikan',
  },
  // 16 Karakter Baru (Profesi, Warga & Hewan)
  {
    id: 'starter-polisi',
    name: 'Pak Polisi (Profesi)',
    species: 'human',
    category: 'profesi',
    roleLabel: 'Profesi · Polisi',
    skin: 0xdca77e,
    skinShade: 0xc28c63,
    outfit: 0x9c8265,
    outfitDark: 0x766048,
    accent: 0xe5a035,
    secondary: 0x3b2f24,
    hair: 0x221d1a,
    hairHighlight: 0x3f3630,
    shoe: 0x1c1e24,
    faceOffsetY: -49,
    faceScale: 1,
    avatarSkin: '#DCA77E',
    avatarPrimary: '#9C8265',
    avatarHair: '#3B2F24',
    avatarAccent: '#E5A035',
    style: 'polisi',
  },
  {
    id: 'starter-tentara',
    name: 'Tentara (Profesi)',
    species: 'human',
    category: 'profesi',
    roleLabel: 'Profesi · TNI',
    skin: 0xd8a074,
    skinShade: 0xbe865b,
    outfit: 0x4f6b3c,
    outfitDark: 0x364b29,
    accent: 0x8d7b4b,
    secondary: 0x35472b,
    hair: 0x1f1b17,
    hairHighlight: 0x3a322a,
    shoe: 0x1c1e24,
    faceOffsetY: -49,
    faceScale: 1,
    avatarSkin: '#D8A074',
    avatarPrimary: '#4F6B3C',
    avatarHair: '#364B29',
    avatarAccent: '#8D7B4B',
    style: 'tentara',
  },
  {
    id: 'starter-dokter',
    name: 'Dokter (Profesi)',
    species: 'human',
    category: 'profesi',
    roleLabel: 'Profesi · Medis',
    skin: 0xf1c7a4,
    skinShade: 0xdead86,
    outfit: 0xf5f7fa,
    outfitDark: 0xd3dae3,
    accent: 0x2d9cdb,
    secondary: 0x2c4866,
    hair: 0x231e1b,
    hairHighlight: 0x473d36,
    shoe: 0x2b313a,
    faceOffsetY: -49,
    faceScale: 1,
    avatarSkin: '#F1C7A4',
    avatarPrimary: '#F5F7FA',
    avatarHair: '#231E1B',
    avatarAccent: '#2D9CDB',
    style: 'dokter',
  },
  {
    id: 'starter-perawat',
    name: 'Perawat (Profesi)',
    species: 'human',
    category: 'profesi',
    roleLabel: 'Profesi · Medis',
    skin: 0xf4ccb0,
    skinShade: 0xe3b492,
    outfit: 0x45b3a8,
    outfitDark: 0x2d8a81,
    accent: 0xffffff,
    secondary: 0xeef6f6,
    hair: 0x261d19,
    hairHighlight: 0x4a3830,
    shoe: 0xf2f5f7,
    faceOffsetY: -49,
    faceScale: 1,
    avatarSkin: '#F4CCB0',
    avatarPrimary: '#45B3A8',
    avatarHair: '#261D19',
    avatarAccent: '#FFFFFF',
    style: 'perawat',
  },
  {
    id: 'starter-pemadam',
    name: 'Pemadam (Profesi)',
    species: 'human',
    category: 'profesi',
    roleLabel: 'Profesi · Damkar',
    skin: 0xdea97e,
    skinShade: 0xc28e64,
    outfit: 0xc93b32,
    outfitDark: 0x99261f,
    accent: 0xf5d442,
    secondary: 0x2e323c,
    hair: 0x231d19,
    hairHighlight: 0x42362e,
    shoe: 0x1a1d24,
    faceOffsetY: -49,
    faceScale: 1,
    avatarSkin: '#DEA97E',
    avatarPrimary: '#C93B32',
    avatarHair: '#C93B32',
    avatarAccent: '#F5D442',
    style: 'pemadam',
  },
  {
    id: 'starter-satpam',
    name: 'Satpam (Profesi)',
    species: 'human',
    category: 'profesi',
    roleLabel: 'Profesi · Keamanan',
    skin: 0xd9a277,
    skinShade: 0xbd875e,
    outfit: 0x263f6e,
    outfitDark: 0x1a2c4f,
    accent: 0xeef2f6,
    secondary: 0x1e2533,
    hair: 0x211c19,
    hairHighlight: 0x3e3530,
    shoe: 0x191b22,
    faceOffsetY: -49,
    faceScale: 1,
    avatarSkin: '#D9A277',
    avatarPrimary: '#263F6E',
    avatarHair: '#1A2C4F',
    avatarAccent: '#EEF2F6',
    style: 'satpam',
  },
  {
    id: 'starter-guru',
    name: 'Guru (Profesi)',
    species: 'human',
    category: 'profesi',
    roleLabel: 'Profesi · Pendidik',
    skin: 0xf0c49e,
    skinShade: 0xdba980,
    outfit: 0xb68a5c,
    outfitDark: 0x8f6941,
    accent: 0xf5efe6,
    secondary: 0x3e362e,
    hair: 0x2a201b,
    hairHighlight: 0x4d3c33,
    shoe: 0x3d2a1c,
    faceOffsetY: -49,
    faceScale: 1,
    avatarSkin: '#F0C49E',
    avatarPrimary: '#B68A5C',
    avatarHair: '#2A201B',
    avatarAccent: '#F5EFE6',
    style: 'guru',
  },
  {
    id: 'starter-koki',
    name: 'Koki (Profesi)',
    species: 'human',
    category: 'profesi',
    roleLabel: 'Profesi · Kuliner',
    skin: 0xf2c59f,
    skinShade: 0xdea97f,
    outfit: 0xf6f7f9,
    outfitDark: 0xd6dbe2,
    accent: 0xd94b4b,
    secondary: 0x2d3138,
    hair: 0x2e231c,
    hairHighlight: 0x523e31,
    shoe: 0x22252b,
    faceOffsetY: -49,
    faceScale: 1,
    avatarSkin: '#F2C59F',
    avatarPrimary: '#F6F7F9',
    avatarHair: '#FFFFFF',
    avatarAccent: '#D94B4B',
    style: 'koki',
  },
  {
    id: 'starter-petani',
    name: 'Petani (Profesi)',
    species: 'human',
    category: 'profesi',
    roleLabel: 'Profesi · Pertanian',
    skin: 0xd49b70,
    skinShade: 0xb88157,
    outfit: 0x6f8b58,
    outfitDark: 0x526940,
    accent: 0xe3c37f,
    secondary: 0x4f3d2f,
    hair: 0x241d17,
    hairHighlight: 0x44372d,
    shoe: 0x5c3e26,
    faceOffsetY: -49,
    faceScale: 1,
    avatarSkin: '#D49B70',
    avatarPrimary: '#6F8B58',
    avatarHair: '#E3C37F',
    avatarAccent: '#8C6239',
    style: 'petani',
  },
  {
    id: 'starter-proyek',
    name: 'Pekerja Proyek (Profesi)',
    species: 'human',
    category: 'profesi',
    roleLabel: 'Profesi · Konstruksi',
    skin: 0xd69f74,
    skinShade: 0xba845a,
    outfit: 0xe88b2e,
    outfitDark: 0xbf6c19,
    accent: 0xf4f7fa,
    secondary: 0x355070,
    hair: 0x241e1a,
    hairHighlight: 0x453a32,
    shoe: 0x593a22,
    faceOffsetY: -49,
    faceScale: 1,
    avatarSkin: '#D69F74',
    avatarPrimary: '#E88B2E',
    avatarHair: '#F5C93B',
    avatarAccent: '#F4F7FA',
    style: 'proyek',
  },
  {
    id: 'starter-ojol',
    name: 'Driver Ojol (Profesi)',
    species: 'human',
    category: 'profesi',
    roleLabel: 'Profesi · Ojek Online',
    skin: 0xdca77e,
    skinShade: 0xc28d64,
    outfit: 0x25a55f,
    outfitDark: 0x187c45,
    accent: 0x1c2026,
    secondary: 0x2b303a,
    hair: 0x201c1a,
    hairHighlight: 0x3c3531,
    shoe: 0x2b303a,
    faceOffsetY: -49,
    faceScale: 1,
    avatarSkin: '#DCA77E',
    avatarPrimary: '#25A55F',
    avatarHair: '#25A55F',
    avatarAccent: '#1C2026',
    style: 'ojol',
  },
  {
    id: 'starter-hakim',
    name: 'Hakim (Profesi)',
    species: 'human',
    category: 'profesi',
    roleLabel: 'Profesi · Hukum',
    skin: 0xe8bc98,
    skinShade: 0xd1a17b,
    outfit: 0x1f222a,
    outfitDark: 0x12141a,
    accent: 0xf7f8fa,
    secondary: 0x181a20,
    hair: 0x3a3d45,
    hairHighlight: 0x626773,
    shoe: 0x14161c,
    faceOffsetY: -49,
    faceScale: 1,
    avatarSkin: '#E8BC98',
    avatarPrimary: '#1F222A',
    avatarHair: '#3A3D45',
    avatarAccent: '#F7F8FA',
    style: 'hakim',
  },
  {
    id: 'starter-pedagang',
    name: 'Pedagang (Warga)',
    species: 'human',
    category: 'warga',
    roleLabel: 'Warga · Pasar',
    skin: 0xdfa97f,
    skinShade: 0xc58e64,
    outfit: 0xd46a4c,
    outfitDark: 0xab4f35,
    accent: 0xf4dfba,
    secondary: 0x4b5c6b,
    hair: 0x241d19,
    hairHighlight: 0x453730,
    shoe: 0x5c3c28,
    faceOffsetY: -49,
    faceScale: 1,
    avatarSkin: '#DFA97F',
    avatarPrimary: '#D46A4C',
    avatarHair: '#241D19',
    avatarAccent: '#F4DFBA',
    style: 'pedagang',
  },
  {
    id: 'starter-anak-sd',
    name: 'Anak SD (Warga)',
    species: 'human',
    category: 'warga',
    roleLabel: 'Warga · Pelajar',
    skin: 0xf5caa6,
    skinShade: 0xe3b189,
    outfit: 0xf7f8fa,
    outfitDark: 0xd9dee6,
    accent: 0xc93b3b,
    secondary: 0xb83030,
    hair: 0x211b18,
    hairHighlight: 0x453932,
    shoe: 0x1e222a,
    faceOffsetY: -48,
    faceScale: 1.03,
    avatarSkin: '#F5CAA6',
    avatarPrimary: '#F7F8FA',
    avatarHair: '#211B18',
    avatarAccent: '#C93B3B',
    style: 'anak_sd',
  },
  {
    id: 'starter-nenek',
    name: 'Nenek (Warga)',
    species: 'human',
    category: 'warga',
    roleLabel: 'Warga · Lansia',
    skin: 0xe6bc9b,
    skinShade: 0xd1a37f,
    outfit: 0x7b4c80,
    outfitDark: 0x5c3561,
    accent: 0xf0d6a8,
    secondary: 0x4a312c,
    hair: 0xd9dfe8,
    hairHighlight: 0xf2f5f9,
    shoe: 0x3b2a24,
    faceOffsetY: -49,
    faceScale: 1,
    avatarSkin: '#E6BC9B',
    avatarPrimary: '#7B4C80',
    avatarHair: '#D9DFE8',
    avatarAccent: '#F0D6A8',
    style: 'nenek',
  },
  {
    id: 'starter-kucing',
    name: 'Kucing Oren (Hewan)',
    species: 'cat',
    category: 'hewan',
    roleLabel: 'Hewan · Kucing',
    skin: 0xf29938,
    skinShade: 0xd4781e,
    outfit: 0xf29938,
    outfitDark: 0xc96914,
    accent: 0xfff3de,
    secondary: 0xc96914,
    hair: 0xc96914,
    hairHighlight: 0xfbc268,
    shoe: 0xfff3de,
    faceOffsetY: -46,
    faceScale: 0.98,
    avatarSkin: '#F29938',
    avatarPrimary: '#F29938',
    avatarHair: '#C96914',
    avatarAccent: '#FFF3DE',
    style: 'kucing',
  },
];

export const BUILTIN_CHARACTER_IDS = new Set(
  BUILTIN_CHARACTER_META.map((m) => m.id)
);

export function getBuiltinMeta(
  id: string,
  rigId?: string
): BuiltinCharacterMeta | undefined {
  const direct = BUILTIN_CHARACTER_META.find((m) => m.id === id);
  if (direct) return direct;
  if (rigId) {
    const clean = rigId.replace(/^rig-/, '');
    return BUILTIN_CHARACTER_META.find((m) => m.id === clean);
  }
  return undefined;
}

export function isBuiltinCharacterId(id: string): boolean {
  return BUILTIN_CHARACTER_IDS.has(id);
}

export function createBuiltinCharacters(): CharacterAsset[] {
  const now = Date.now();
  return BUILTIN_CHARACTER_META.map((meta, idx) => ({
    id: meta.id,
    name: meta.name,
    sourceType: 'starter-vector-rig',
    sourceImageDataUrl: null,
    naturalWidth: 280,
    naturalHeight: 420,
    rig: {
      id: `rig-${meta.id}`,
      name: `Rig ${meta.roleLabel} · 14 Tulang`,
      bones: createStarterBones(),
      faceOverlay: {
        enabled: true,
        offsetX: 0,
        offsetY: meta.faceOffsetY,
        scale: meta.faceScale,
      },
      referenceHeight: 380,
    },
    createdAt: now - idx * 10,
    updatedAt: now - idx * 10,
  }));
}

function drawHumanPart(
  g: Graphics,
  meta: BuiltinCharacterMeta,
  boneId: BoneId
): void {
  const ink = 0x171a21;
  const { skin, skinShade, outfit, outfitDark, accent, secondary, hair, hairHighlight, shoe, style } = meta;

  switch (boneId) {
    case 'body': {
      // Lower pants / skirt
      if (style === 'sari' || style === 'dewi' || style === 'perawat' || style === 'nenek' || style === 'hakim') {
        g.moveTo(-36, -12)
          .lineTo(36, -12)
          .lineTo(48, 32)
          .quadraticCurveTo(0, 40, -48, 32)
          .closePath()
          .fill(secondary)
          .stroke({ color: ink, width: 3 });
        // Decorative batik/gold border on skirt
        if (style !== 'hakim') {
          g.moveTo(-44, 21)
            .quadraticCurveTo(0, 29, 44, 21)
            .stroke({ color: accent, width: style === 'nenek' ? 5 : 4 });
        }
      } else {
        g.roundRect(-36, -12, 72, 34, 14)
          .fill(secondary)
          .stroke({ color: ink, width: 3 });
      }

      // Main torso jacket / blouse / batik shirt
      g.moveTo(-46, -98)
        .quadraticCurveTo(0, -108, 46, -98)
        .lineTo(40, 2)
        .quadraticCurveTo(0, 12, -40, 2)
        .closePath()
        .fill(outfit)
        .stroke({ color: ink, width: 3 });

      if (style === 'sunny' || style === 'raka') {
        // Open jacket / hoodie with inner shirt
        g.roundRect(-16, -99, 32, 102, 8)
          .fill(accent)
          .stroke({ color: ink, width: 2.2 });
        g.moveTo(-16, -99).lineTo(-16, 2).moveTo(16, -99).lineTo(16, 2).stroke({ color: outfitDark, width: 3 });
        g.moveTo(-24, -100).lineTo(-12, -82).lineTo(-4, -99).closePath().fill(outfitDark).stroke({ color: ink, width: 2 });
        g.moveTo(24, -100).lineTo(12, -82).lineTo(4, -99).closePath().fill(outfitDark).stroke({ color: ink, width: 2 });
      } else if (style === 'budi') {
        // Adventurer vest with pocket + strap
        g.roundRect(-14, -99, 28, 100, 6)
          .fill(accent)
          .stroke({ color: ink, width: 2.2 });
        g.moveTo(-34, -98).lineTo(26, 2).stroke({ color: secondary, width: 7 });
        g.roundRect(-38, -48, 18, 18, 4).fill(outfitDark).stroke({ color: ink, width: 2 });
        g.roundRect(20, -48, 18, 18, 4).fill(outfitDark).stroke({ color: ink, width: 2 });
      } else if (style === 'sari') {
        // Kebaya V-collar + ribbon bow
        g.moveTo(-16, -100)
          .lineTo(0, -64)
          .lineTo(16, -100)
          .closePath()
          .fill(accent)
          .stroke({ color: ink, width: 2.2 });
        g.circle(0, -64, 5.5).fill(0xf06a82).stroke({ color: ink, width: 1.8 });
        g.roundRect(-38, -6, 76, 11, 5).fill(0xf06a82).stroke({ color: ink, width: 2 });
      } else if (style === 'dewi') {
        // Elegant tunic with golden diagonal sash
        g.moveTo(-32, -98)
          .lineTo(36, -6)
          .lineTo(18, 2)
          .lineTo(-44, -84)
          .closePath()
          .fill(accent)
          .stroke({ color: ink, width: 2.2 });
        g.roundRect(-18, -101, 36, 12, 6).fill(outfitDark).stroke({ color: ink, width: 2 });
      } else if (style === 'darma') {
        // Traditional batik shirt with gold diamond motif + buttons
        for (const ry of [-78, -50, -22]) {
          for (const rx of [-26, 0, 26]) {
            g.moveTo(rx, ry - 7)
              .lineTo(rx + 7, ry)
              .lineTo(rx, ry + 7)
              .lineTo(rx - 7, ry)
              .closePath()
              .fill({ color: accent, alpha: 0.72 });
          }
        }
        g.moveTo(0, -98).lineTo(0, 2).stroke({ color: outfitDark, width: 3 });
        for (const by of [-82, -62, -42, -22]) {
          g.circle(0, by, 3).fill(accent).stroke({ color: ink, width: 1.2 });
        }
      } else if (style === 'polisi' || style === 'satpam') {
        // Uniform shirt placket, dual chest pockets, badge & whistle cord
        g.moveTo(0, -98).lineTo(0, 2).stroke({ color: outfitDark, width: 2.8 });
        g.roundRect(-36, -74, 22, 18, 3).fill(outfitDark).stroke({ color: ink, width: 1.8 });
        g.roundRect(14, -74, 22, 18, 3).fill(outfitDark).stroke({ color: ink, width: 1.8 });
        g.circle(-25, -80, 6).fill(accent).stroke({ color: ink, width: 1.4 });
        g.moveTo(14, -98).quadraticCurveTo(28, -76, 18, -58).stroke({ color: accent, width: 3 });
        g.moveTo(-14, -100).lineTo(0, -82).lineTo(14, -100).stroke({ color: ink, width: 2.2 });
      } else if (style === 'tentara') {
        // Camo patches + tactical harness
        g.ellipse(-24, -68, 16, 11).fill(0x2f3e24);
        g.ellipse(22, -42, 18, 12).fill(0x6c5c3e);
        g.ellipse(-10, -24, 15, 10).fill(0x354729);
        g.ellipse(20, -82, 14, 9).fill(0x7c6f46);
        g.moveTo(-26, -100).lineTo(-26, 2).moveTo(26, -100).lineTo(26, 2).stroke({ color: 0x262e1e, width: 6 });
        g.roundRect(-38, -28, 76, 10, 3).fill(0x2f3626).stroke({ color: ink, width: 1.8 });
      } else if (style === 'dokter') {
        // White doctor coat open over teal shirt + stethoscope
        g.moveTo(-16, -100).lineTo(0, -36).lineTo(16, -100).closePath().fill(accent).stroke({ color: ink, width: 2 });
        g.moveTo(-24, -98).quadraticCurveTo(-28, -54, -10, -48).stroke({ color: 0x242933, width: 4 });
        g.moveTo(24, -98).quadraticCurveTo(28, -54, 10, -48).stroke({ color: 0x242933, width: 4 });
        g.circle(0, -46, 7).fill(0xb8c2d0).stroke({ color: ink, width: 2 });
        g.roundRect(18, -42, 18, 20, 3).fill(outfitDark).stroke({ color: ink, width: 1.6 });
        g.moveTo(24, -42).lineTo(24, -52).stroke({ color: accent, width: 3 });
      } else if (style === 'perawat') {
        g.moveTo(-18, -100).lineTo(0, -72).lineTo(18, -100).closePath().fill(accent).stroke({ color: ink, width: 2 });
        g.roundRect(-34, -68, 20, 18, 3).fill(accent).stroke({ color: ink, width: 1.6 });
        g.rect(-26, -64, 4, 10).fill(0xd94b4b);
        g.rect(-29, -61, 10, 4).fill(0xd94b4b);
      } else if (style === 'pemadam') {
        // High-visibility yellow reflective stripes
        g.rect(-42, -52, 84, 10).fill(accent).stroke({ color: ink, width: 1.4 });
        g.rect(-40, -22, 80, 10).fill(accent).stroke({ color: ink, width: 1.4 });
        g.moveTo(-24, -98).lineTo(-24, 2).moveTo(24, -98).lineTo(24, 2).stroke({ color: outfitDark, width: 3 });
      } else if (style === 'guru') {
        // Warm batik/safari pocket shirt + collar + pen
        g.moveTo(-16, -100).lineTo(0, -76).lineTo(16, -100).closePath().fill(accent).stroke({ color: ink, width: 2 });
        g.moveTo(0, -76).lineTo(0, 2).stroke({ color: outfitDark, width: 2.5 });
        g.roundRect(14, -68, 20, 18, 3).fill(outfitDark).stroke({ color: ink, width: 1.8 });
        g.moveTo(20, -68).lineTo(20, -78).stroke({ color: 0x385c94, width: 3 });
        for (const ry of [-44, -22]) {
          g.circle(-22, ry, 4).fill({ color: accent, alpha: 0.65 });
          g.circle(22, ry, 4).fill({ color: accent, alpha: 0.65 });
        }
      } else if (style === 'koki') {
        // Double-breasted buttons + red neckerchief + dark apron waist
        g.moveTo(-18, -100).lineTo(0, -78).lineTo(18, -100).closePath().fill(accent).stroke({ color: ink, width: 2 });
        for (const by of [-68, -50, -32]) {
          g.circle(-12, by, 3.2).fill(0x2d3138);
          g.circle(12, by, 3.2).fill(0x2d3138);
        }
        g.roundRect(-40, -14, 80, 24, 4).fill(accent).stroke({ color: ink, width: 2 });
      } else if (style === 'petani') {
        // Plaid farming shirt + cloth sash
        for (const gx of [-22, 0, 22]) {
          g.moveTo(gx, -96).lineTo(gx, 2).stroke({ color: outfitDark, width: 3, alpha: 0.6 });
        }
        for (const gy of [-72, -46, -20]) {
          g.moveTo(-40, gy).lineTo(40, gy).stroke({ color: outfitDark, width: 3, alpha: 0.6 });
        }
        g.roundRect(-40, -12, 80, 18, 5).fill(accent).stroke({ color: ink, width: 2 });
      } else if (style === 'proyek') {
        // High-vis vest over dark tee + silver reflective strips
        g.rect(-42, -52, 84, 9).fill(accent).stroke({ color: ink, width: 1.2 });
        g.rect(-28, -98, 9, 98).fill(accent).stroke({ color: ink, width: 1.2 });
        g.rect(19, -98, 9, 98).fill(accent).stroke({ color: ink, width: 1.2 });
      } else if (style === 'ojol') {
        // Iconic green-black ride-hailing jacket
        g.roundRect(-14, -99, 28, 100, 6).fill(accent).stroke({ color: ink, width: 2 });
        g.rect(-43, -52, 86, 8).fill(0xd9f5df);
        g.moveTo(0, -99).lineTo(0, 2).stroke({ color: 0xe6f2ea, width: 2 });
      } else if (style === 'hakim') {
        // Black robe with crisp white judge collar bibs
        g.roundRect(-16, -100, 14, 34, 3).fill(accent).stroke({ color: ink, width: 1.8 });
        g.roundRect(2, -100, 14, 34, 3).fill(accent).stroke({ color: ink, width: 1.8 });
        g.roundRect(-24, -102, 48, 10, 4).fill(outfitDark).stroke({ color: ink, width: 1.8 });
      } else if (style === 'pedagang') {
        // Market apron + waist money pouch
        g.roundRect(-26, -68, 52, 74, 8).fill(accent).stroke({ color: ink, width: 2.2 });
        g.moveTo(-22, -98).lineTo(-22, -68).moveTo(22, -98).lineTo(22, -68).stroke({ color: accent, width: 5 });
        g.roundRect(-30, -14, 60, 16, 6).fill(0x6e4a2d).stroke({ color: ink, width: 2 });
      } else if (style === 'anak_sd') {
        // Red & white Indonesian elementary school uniform + tie
        g.moveTo(-18, -100).lineTo(0, -80).lineTo(18, -100).closePath().fill(0xf0f2f6).stroke({ color: ink, width: 1.8 });
        g.poly([-5, -84, 5, -84, 8, -32, 0, -20, -8, -32]).fill(accent).stroke({ color: ink, width: 1.8 });
        g.roundRect(-38, -8, 76, 18, 4).fill(secondary).stroke({ color: ink, width: 2 });
      } else if (style === 'nenek') {
        // Traditional kebaya with soft golden brooches
        g.moveTo(-16, -100).lineTo(0, -56).lineTo(16, -100).closePath().fill(accent).stroke({ color: ink, width: 2 });
        g.circle(0, -68, 5).fill(0xf2c15a).stroke({ color: ink, width: 1.4 });
        g.circle(0, -48, 5).fill(0xf2c15a).stroke({ color: ink, width: 1.4 });
        g.circle(0, -28, 5).fill(0xf2c15a).stroke({ color: ink, width: 1.4 });
      }

      // Belt & buckle
      g.roundRect(-38, -5, 76, 10, 4).fill(0x2a3347).stroke({ color: ink, width: 2 });
      g.roundRect(-9, -6, 18, 12, 3).fill(style === 'dewi' || style === 'darma' ? accent : 0xe5a035).stroke({ color: ink, width: 1.8 });
      // Neck
      g.roundRect(-12, -118, 24, 24, 8).fill(skinShade).stroke({ color: ink, width: 2.8 });
      break;
    }

    case 'head': {
      // Back hair silhouettes
      if (style === 'sari') {
        // Side ponytail + cute ribbon
        g.ellipse(54, -74, 24, 34).fill(hair).stroke({ color: ink, width: 3 });
        g.circle(46, -98, 9).fill(0xf06a82).stroke({ color: ink, width: 2.2 });
      } else if (style === 'dewi' || style === 'guru') {
        // Flowing shoulder bob
        g.roundRect(-62, -104, 124, style === 'guru' ? 68 : 96, 36).fill(hair).stroke({ color: ink, width: 3 });
      } else if (style === 'nenek') {
        // Classic white hair bun (sanggul) with golden hairpin
        g.circle(46, -98, 22).fill(hair).stroke({ color: ink, width: 3 });
        g.moveTo(26, -110).lineTo(66, -86).stroke({ color: 0xf2c15a, width: 4, cap: 'round' });
      }

      // Ears
      g.circle(-54, -48, 12).fill(skinShade).stroke({ color: ink, width: 2.8 });
      g.circle(54, -48, 12).fill(skinShade).stroke({ color: ink, width: 2.8 });

      // Back hair cap
      if (style !== 'dewi') {
        g.roundRect(-56, -108, 112, 62, 34).fill(hair).stroke({ color: ink, width: 3 });
      }

      // Face
      g.roundRect(-52, -98, 104, 98, 44).fill(skin).stroke({ color: ink, width: 3 });

      // Front hair / hat styles
      if (style === 'sunny') {
        g.moveTo(-54, -68)
          .quadraticCurveTo(-58, -118, -6, -120)
          .quadraticCurveTo(42, -122, 55, -72)
          .quadraticCurveTo(32, -86, 14, -76)
          .quadraticCurveTo(-6, -98, -30, -82)
          .quadraticCurveTo(-44, -74, -54, -68)
          .closePath()
          .fill(hair)
          .stroke({ color: ink, width: 3 });
        g.moveTo(-22, -106).quadraticCurveTo(4, -114, 24, -102).stroke({ color: hairHighlight, width: 4, cap: 'round' });
      } else if (style === 'sari') {
        g.moveTo(-55, -62)
          .quadraticCurveTo(-56, -118, 0, -120)
          .quadraticCurveTo(56, -118, 55, -62)
          .quadraticCurveTo(28, -88, 0, -82)
          .quadraticCurveTo(-28, -88, -55, -62)
          .closePath()
          .fill(hair)
          .stroke({ color: ink, width: 3 });
        g.moveTo(-22, -106).quadraticCurveTo(0, -113, 22, -105).stroke({ color: hairHighlight, width: 3.5, cap: 'round' });
      } else if (style === 'budi') {
        // Spiky hair + orange bandana
        g.moveTo(-54, -70)
          .lineTo(-48, -112)
          .lineTo(-24, -102)
          .lineTo(-8, -124)
          .lineTo(14, -105)
          .lineTo(36, -120)
          .lineTo(54, -72)
          .closePath()
          .fill(hair)
          .stroke({ color: ink, width: 3 });
        g.roundRect(-53, -84, 106, 13, 5).fill(0xe5a035).stroke({ color: ink, width: 2.2 });
      } else if (style === 'dewi') {
        // Side-parted sleek bob + golden hairpin
        g.moveTo(-56, -42)
          .quadraticCurveTo(-60, -116, 0, -118)
          .quadraticCurveTo(60, -116, 56, -42)
          .quadraticCurveTo(44, -84, 12, -88)
          .quadraticCurveTo(-18, -76, -48, -68)
          .closePath()
          .fill(hair)
          .stroke({ color: ink, width: 3 });
        g.moveTo(16, -96).lineTo(44, -86).stroke({ color: accent, width: 4.5, cap: 'round' });
        g.circle(44, -86, 5).fill(accent).stroke({ color: ink, width: 1.5 });
      } else if (style === 'raka') {
        // Swept wavy hair + cool round glasses frame (drawn around eyes cleanly)
        g.moveTo(-55, -66)
          .quadraticCurveTo(-60, -118, 6, -122)
          .quadraticCurveTo(56, -118, 56, -68)
          .quadraticCurveTo(22, -96, -10, -84)
          .quadraticCurveTo(-34, -82, -55, -66)
          .closePath()
          .fill(hair)
          .stroke({ color: ink, width: 3 });
        g.moveTo(-18, -109).quadraticCurveTo(8, -117, 30, -103).stroke({ color: hairHighlight, width: 4, cap: 'round' });
      } else if (style === 'darma') {
        // Side white hair tufts + traditional dark peci/kopiah cap
        g.roundRect(-55, -76, 16, 30, 6).fill(hair).stroke({ color: ink, width: 2.4 });
        g.roundRect(39, -76, 16, 30, 6).fill(hair).stroke({ color: ink, width: 2.4 });
        g.roundRect(-48, -122, 96, 40, 9).fill(0x20232b).stroke({ color: ink, width: 3 });
        g.roundRect(-46, -89, 92, 6, 2).fill(accent);
      } else if (style === 'polisi' || style === 'satpam') {
        // Peaked service cap with emblem
        g.roundRect(-58, -126, 116, 40, 14).fill(style === 'polisi' ? 0x3d3024 : 0x1a2c4f).stroke({ color: ink, width: 3 });
        g.roundRect(-64, -92, 128, 12, 6).fill(0x16191f).stroke({ color: ink, width: 2.4 });
        g.circle(0, -108, 9).fill(style === 'polisi' ? 0xe5a035 : 0xeef2f6).stroke({ color: ink, width: 1.8 });
      } else if (style === 'tentara') {
        // Military green beret tilted with gold pin
        g.moveTo(-54, -84).quadraticCurveTo(-50, -132, 14, -128).quadraticCurveTo(64, -124, 58, -82).closePath().fill(0x264222).stroke({ color: ink, width: 3 });
        g.roundRect(-52, -90, 104, 10, 4).fill(0x1b2419).stroke({ color: ink, width: 2 });
        g.circle(-24, -104, 6.5).fill(0xe5a035).stroke({ color: ink, width: 1.5 });
      } else if (style === 'perawat') {
        // Classic hair + crisp white nurse cap with red cross
        g.moveTo(-55, -62).quadraticCurveTo(-56, -112, 0, -114).quadraticCurveTo(56, -112, 55, -62).quadraticCurveTo(28, -88, 0, -82).quadraticCurveTo(-28, -88, -55, -62).closePath().fill(hair).stroke({ color: ink, width: 2.8 });
        g.poly([-34, -102, -26, -132, 26, -132, 34, -102]).fill(0xffffff).stroke({ color: ink, width: 2.6 });
        g.rect(-4, -126, 8, 18).fill(0xd94b4b);
        g.rect(-9, -121, 18, 8).fill(0xd94b4b);
      } else if (style === 'pemadam') {
        // Firefighter red helmet with yellow ridge & badge
        g.moveTo(-60, -76).quadraticCurveTo(-58, -134, 0, -134).quadraticCurveTo(58, -134, 60, -76).closePath().fill(outfit).stroke({ color: ink, width: 3 });
        g.roundRect(-66, -86, 132, 12, 6).fill(outfitDark).stroke({ color: ink, width: 2.4 });
        g.roundRect(-12, -132, 24, 38, 6).fill(accent).stroke({ color: ink, width: 2 });
      } else if (style === 'koki') {
        // Tall puffy white chef hat (toque)
        g.circle(-28, -128, 22).fill(0xffffff).stroke({ color: ink, width: 2.8 });
        g.circle(0, -136, 26).fill(0xffffff).stroke({ color: ink, width: 2.8 });
        g.circle(28, -128, 22).fill(0xffffff).stroke({ color: ink, width: 2.8 });
        g.roundRect(-44, -122, 88, 38, 6).fill(0xffffff).stroke({ color: ink, width: 2.8 });
      } else if (style === 'petani') {
        // Wide conical Indonesian woven bamboo caping hat
        g.poly([-84, -84, 0, -144, 84, -84]).fill(0xe3c37f).stroke({ color: ink, width: 3 });
        g.moveTo(-60, -98).lineTo(60, -98).moveTo(-36, -118).lineTo(36, -118).stroke({ color: 0xb8914b, width: 2.2 });
        g.moveTo(-54, -84).quadraticCurveTo(0, -72, 54, -84).stroke({ color: 0x8c6239, width: 3 });
      } else if (style === 'proyek') {
        // Yellow construction hard hat
        g.moveTo(-58, -80).quadraticCurveTo(-56, -132, 0, -132).quadraticCurveTo(56, -132, 58, -80).closePath().fill(0xf5c93b).stroke({ color: ink, width: 3 });
        g.roundRect(-64, -86, 128, 11, 5).fill(0xd9a818).stroke({ color: ink, width: 2.4 });
        g.roundRect(-8, -132, 16, 46, 5).fill(0xffe066).stroke({ color: ink, width: 1.8 });
      } else if (style === 'ojol') {
        // Iconic green ride-hailing helmet with clear visor rim
        g.moveTo(-58, -68).quadraticCurveTo(-60, -128, 0, -128).quadraticCurveTo(60, -128, 58, -68).quadraticCurveTo(32, -88, 0, -88).quadraticCurveTo(-32, -88, -58, -68).closePath().fill(0x25a55f).stroke({ color: ink, width: 3 });
        g.roundRect(-52, -96, 104, 18, 8).fill({ color: 0xcbeeff, alpha: 0.48 }).stroke({ color: ink, width: 2 });
        g.rect(-56, -108, 112, 8).fill(0x182026);
      } else if (style === 'dokter' || style === 'guru' || style === 'hakim' || style === 'anak_sd' || style === 'pedagang' || style === 'nenek') {
        // Neat hair / white hair for nenek
        g.moveTo(-55, -66)
          .quadraticCurveTo(-58, -118, 0, -120)
          .quadraticCurveTo(58, -118, 55, -66)
          .quadraticCurveTo(28, -90, 0, -84)
          .quadraticCurveTo(-28, -90, -55, -66)
          .closePath()
          .fill(hair)
          .stroke({ color: ink, width: 3 });
        if (style === 'pedagang') {
          g.roundRect(-54, -90, 108, 12, 5).fill(0xd94b4b).stroke({ color: ink, width: 2 });
        }
        g.moveTo(-20, -106).quadraticCurveTo(0, -114, 20, -105).stroke({ color: hairHighlight, width: 3.5, cap: 'round' });
      }

      // Cute subtle nose
      g.arc(0, -40, 5.5, -0.3, Math.PI + 0.3).stroke({ color: 0xb97c56, width: 2.4, cap: 'round' });
      break;
    }

    case 'leftUpperArm':
      g.roundRect(-14, -10, 26, 72, 13).fill(outfit).stroke({ color: ink, width: 2.8 });
      g.circle(0, 0, 10).fill(outfitDark);
      break;
    case 'rightUpperArm':
      g.roundRect(-12, -10, 26, 72, 13).fill(outfit).stroke({ color: ink, width: 2.8 });
      g.circle(0, 0, 10).fill(outfitDark);
      break;
    case 'leftForearm':
      g.roundRect(-12, -8, 23, 60, 11).fill(style === 'budi' ? skin : outfit).stroke({ color: ink, width: 2.6 });
      g.roundRect(-13, 38, 25, 13, 5).fill(accent).stroke({ color: ink, width: 2.2 });
      break;
    case 'rightForearm':
      g.roundRect(-11, -8, 23, 60, 11).fill(style === 'budi' ? skin : outfit).stroke({ color: ink, width: 2.6 });
      g.roundRect(-12, 38, 25, 13, 5).fill(accent).stroke({ color: ink, width: 2.2 });
      break;
    case 'leftHand':
      g.circle(-1, 13, 14).fill(skin).stroke({ color: ink, width: 2.6 });
      g.roundRect(6, 5, 10, 13, 5).fill(skin).stroke({ color: ink, width: 2.2 });
      break;
    case 'rightHand':
      g.circle(1, 13, 14).fill(skin).stroke({ color: ink, width: 2.6 });
      g.roundRect(-16, 5, 10, 13, 5).fill(skin).stroke({ color: ink, width: 2.2 });
      break;
    case 'leftThigh':
    case 'rightThigh':
      g.roundRect(-15, -10, 30, 76, 14).fill(secondary).stroke({ color: ink, width: 2.8 });
      break;
    case 'leftShin':
    case 'rightShin':
      g.roundRect(-11, -6, 22, 68, 10).fill(style === 'raka' || style === 'darma' ? secondary : skin).stroke({ color: ink, width: 2.6 });
      g.roundRect(-13, 40, 26, 24, 6).fill(accent).stroke({ color: ink, width: 2.4 });
      g.roundRect(-13, 44, 26, 4, 2).fill(outfit);
      break;
    case 'leftFoot':
      g.moveTo(-26, 18)
        .quadraticCurveTo(-28, -2, -4, -4)
        .lineTo(14, -4)
        .quadraticCurveTo(22, 2, 18, 20)
        .quadraticCurveTo(0, 24, -26, 18)
        .closePath()
        .fill(shoe)
        .stroke({ color: ink, width: 2.8 });
      g.roundRect(-27, 15, 46, 7, 3).fill(outfit).stroke({ color: ink, width: 2 });
      break;
    case 'rightFoot':
      g.moveTo(26, 18)
        .quadraticCurveTo(28, -2, 4, -4)
        .lineTo(-14, -4)
        .quadraticCurveTo(-22, 2, -18, 20)
        .quadraticCurveTo(0, 24, 26, 18)
        .closePath()
        .fill(shoe)
        .stroke({ color: ink, width: 2.8 });
      g.roundRect(-19, 15, 46, 7, 3).fill(outfit).stroke({ color: ink, width: 2 });
      break;
  }
}

function drawCowPart(g: Graphics, boneId: BoneId): void {
  const ink = 0x171a21;
  const white = 0xfaf7f2;
  const spot = 0x2d2926;
  const pink = 0xf2a3ad;
  const horn = 0xe8c99b;
  const bell = 0xe5a035;
  const hoof = 0x3b322c;

  switch (boneId) {
    case 'body': {
      // Cute swinging tail behind body
      g.moveTo(36, 4)
        .quadraticCurveTo(68, 12, 62, 42)
        .stroke({ color: white, width: 9, cap: 'round' });
      g.moveTo(36, 4)
        .quadraticCurveTo(68, 12, 62, 42)
        .stroke({ color: ink, width: 2.4, cap: 'round' });
      g.ellipse(62, 46, 9, 13).fill(spot).stroke({ color: ink, width: 2.4 });

      // Plump cow belly torso
      g.roundRect(-52, -102, 104, 124, 48).fill(white).stroke({ color: ink, width: 3.2 });
      // Characteristic black cow patches
      g.ellipse(-26, -54, 22, 26).fill(spot);
      g.ellipse(28, -22, 20, 18).fill(spot);
      g.ellipse(16, -80, 16, 12).fill(spot);
      // Soft pink belly patch
      g.ellipse(0, -14, 24, 18).fill(pink).stroke({ color: ink, width: 2 });
      // Red collar & golden cowbell
      g.roundRect(-38, -108, 76, 14, 7).fill(0xd94b4b).stroke({ color: ink, width: 2.4 });
      g.circle(0, -88, 11).fill(bell).stroke({ color: ink, width: 2.4 });
      g.circle(0, -85, 3).fill(0x5c3c11);
      break;
    }
    case 'head': {
      // Cute curved horns
      g.moveTo(-36, -98).quadraticCurveTo(-58, -124, -44, -134).quadraticCurveTo(-30, -124, -22, -102).closePath().fill(horn).stroke({ color: ink, width: 2.8 });
      g.moveTo(36, -98).quadraticCurveTo(58, -124, 44, -134).quadraticCurveTo(30, -124, 22, -102).closePath().fill(horn).stroke({ color: ink, width: 2.8 });
      // Floppy ears
      g.ellipse(-62, -74, 20, 12).fill(white).stroke({ color: ink, width: 2.8 });
      g.ellipse(-62, -74, 12, 6).fill(pink);
      g.ellipse(62, -74, 20, 12).fill(white).stroke({ color: ink, width: 2.8 });
      g.ellipse(62, -74, 12, 6).fill(pink);
      // Rounded cow head
      g.roundRect(-54, -104, 108, 104, 42).fill(white).stroke({ color: ink, width: 3.2 });
      // Black eye patch spot
      g.ellipse(-26, -64, 24, 28).fill(spot);
      // Big friendly pink snout base
      g.roundRect(-42, -40, 84, 42, 22).fill(pink).stroke({ color: ink, width: 2.8 });
      // Nostrils
      g.ellipse(-16, -24, 5.5, 4).fill(0x6e3a42);
      g.ellipse(16, -24, 5.5, 4).fill(0x6e3a42);
      break;
    }
    case 'leftUpperArm':
    case 'rightUpperArm':
      g.roundRect(-14, -10, 28, 70, 14).fill(white).stroke({ color: ink, width: 2.8 });
      g.ellipse(0, 22, 10, 14).fill(spot);
      break;
    case 'leftForearm':
    case 'rightForearm':
      g.roundRect(-12, -8, 24, 58, 12).fill(white).stroke({ color: ink, width: 2.6 });
      break;
    case 'leftHand':
    case 'rightHand':
      g.roundRect(-14, 0, 28, 24, 8).fill(hoof).stroke({ color: ink, width: 2.8 });
      g.moveTo(0, 6).lineTo(0, 24).stroke({ color: ink, width: 2.4 });
      break;
    case 'leftThigh':
    case 'rightThigh':
      g.roundRect(-16, -10, 32, 74, 14).fill(white).stroke({ color: ink, width: 2.8 });
      g.ellipse(2, 20, 12, 16).fill(spot);
      break;
    case 'leftShin':
    case 'rightShin':
      g.roundRect(-13, -6, 26, 66, 11).fill(white).stroke({ color: ink, width: 2.6 });
      break;
    case 'leftFoot':
    case 'rightFoot':
      g.roundRect(-22, -2, 44, 24, 9).fill(hoof).stroke({ color: ink, width: 2.8 });
      g.moveTo(0, 4).lineTo(0, 22).stroke({ color: ink, width: 2.4 });
      break;
  }
}

function drawBirdPart(g: Graphics, boneId: BoneId): void {
  const ink = 0x171a21;
  const blue = 0x4ca6e0;
  const blueDark = 0x2a76aa;
  const belly = 0xfbe5a2;
  const orange = 0xf0932b;
  const crest = 0xf5b942;

  switch (boneId) {
    case 'body': {
      // Decorative fanned tail feathers behind
      g.moveTo(-22, -4)
        .lineTo(-56, 36)
        .lineTo(-34, 48)
        .lineTo(-10, 14)
        .closePath()
        .fill(blueDark)
        .stroke({ color: ink, width: 2.6 });
      g.moveTo(22, -4)
        .lineTo(56, 36)
        .lineTo(34, 48)
        .lineTo(10, 14)
        .closePath()
        .fill(blueDark)
        .stroke({ color: ink, width: 2.6 });

      // Plump teardrop bird torso
      g.ellipse(0, -44, 52, 66).fill(blue).stroke({ color: ink, width: 3.2 });
      // Cream chest feathers
      g.ellipse(0, -34, 34, 48).fill(belly).stroke({ color: ink, width: 2.2 });
      // Soft feather arcs on chest
      g.arc(-10, -28, 7, 0.2, Math.PI - 0.2).stroke({ color: 0xd9bb6f, width: 2 });
      g.arc(10, -28, 7, 0.2, Math.PI - 0.2).stroke({ color: 0xd9bb6f, width: 2 });
      g.arc(0, -12, 7, 0.2, Math.PI - 0.2).stroke({ color: 0xd9bb6f, width: 2 });
      break;
    }
    case 'head': {
      // Cute golden crest feathers
      g.moveTo(-10, -96)
        .quadraticCurveTo(-24, -128, -2, -124)
        .quadraticCurveTo(6, -138, 16, -118)
        .quadraticCurveTo(28, -126, 20, -94)
        .closePath()
        .fill(crest)
        .stroke({ color: ink, width: 2.8 });
      // Rounded bird head
      g.circle(0, -52, 50).fill(blue).stroke({ color: ink, width: 3.2 });
      // Cheek light circle behind eyes
      g.ellipse(0, -42, 36, 28).fill({ color: belly, alpha: 0.45 });
      break;
    }
    case 'leftUpperArm':
      g.moveTo(6, -12)
        .quadraticCurveTo(-28, 0, -24, 56)
        .quadraticCurveTo(-4, 68, 10, 42)
        .closePath()
        .fill(blueDark)
        .stroke({ color: ink, width: 2.8 });
      break;
    case 'rightUpperArm':
      g.moveTo(-6, -12)
        .quadraticCurveTo(28, 0, 24, 56)
        .quadraticCurveTo(4, 68, -10, 42)
        .closePath()
        .fill(blueDark)
        .stroke({ color: ink, width: 2.8 });
      break;
    case 'leftForearm':
      g.moveTo(4, -6)
        .quadraticCurveTo(-26, 12, -20, 58)
        .quadraticCurveTo(0, 62, 12, 30)
        .closePath()
        .fill(blue)
        .stroke({ color: ink, width: 2.6 });
      break;
    case 'rightForearm':
      g.moveTo(-4, -6)
        .quadraticCurveTo(26, 12, 20, 58)
        .quadraticCurveTo(0, 62, -12, 30)
        .closePath()
        .fill(blue)
        .stroke({ color: ink, width: 2.6 });
      break;
    case 'leftHand':
      g.moveTo(2, -4)
        .quadraticCurveTo(-18, 10, -14, 34)
        .quadraticCurveTo(2, 28, 8, 8)
        .closePath()
        .fill(crest)
        .stroke({ color: ink, width: 2.4 });
      break;
    case 'rightHand':
      g.moveTo(-2, -4)
        .quadraticCurveTo(18, 10, 14, 34)
        .quadraticCurveTo(-2, 28, -8, 8)
        .closePath()
        .fill(crest)
        .stroke({ color: ink, width: 2.4 });
      break;
    case 'leftThigh':
    case 'rightThigh':
      g.roundRect(-8, -8, 16, 66, 8).fill(orange).stroke({ color: ink, width: 2.4 });
      break;
    case 'leftShin':
    case 'rightShin':
      g.roundRect(-6, -6, 12, 62, 6).fill(orange).stroke({ color: ink, width: 2.2 });
      break;
    case 'leftFoot':
    case 'rightFoot':
      // Cute 3-toed bird foot
      g.moveTo(0, -2)
        .lineTo(-22, 16)
        .moveTo(0, -2)
        .lineTo(0, 20)
        .moveTo(0, -2)
        .lineTo(22, 16)
        .stroke({ color: orange, width: 9, cap: 'round' });
      g.moveTo(0, -2)
        .lineTo(-22, 16)
        .moveTo(0, -2)
        .lineTo(0, 20)
        .moveTo(0, -2)
        .lineTo(22, 16)
        .stroke({ color: ink, width: 2.2, cap: 'round' });
      break;
  }
}

function drawFishPart(g: Graphics, boneId: BoneId): void {
  const ink = 0x171a21;
  const orange = 0xf47c32;
  const gold = 0xffb84d;
  const cream = 0xfdf1d6;
  const deep = 0xd25517;

  switch (boneId) {
    case 'body': {
      // Sweeping dorsal fin top back
      g.moveTo(-18, -98)
        .quadraticCurveTo(0, -138, 22, -96)
        .closePath()
        .fill(gold)
        .stroke({ color: ink, width: 2.6 });

      // Plump teardrop goldfish body
      g.ellipse(0, -42, 56, 68).fill(orange).stroke({ color: ink, width: 3.2 });
      // Cream koi patches & belly shine
      g.ellipse(0, -26, 36, 44).fill(cream);
      g.ellipse(-26, -64, 16, 12).fill(deep);
      g.ellipse(28, -50, 14, 18).fill(cream);
      // Decorative fish scale arcs
      for (const [sx, sy] of [
        [-14, -46],
        [14, -46],
        [0, -28],
        [-16, -12],
        [16, -12],
      ]) {
        g.arc(sx, sy, 9, 0.2, Math.PI - 0.2).stroke({ color: 0xdf9b55, width: 2.2 });
      }
      break;
    }
    case 'head': {
      // Cute top fin crown
      g.moveTo(-26, -90)
        .quadraticCurveTo(0, -128, 26, -90)
        .closePath()
        .fill(gold)
        .stroke({ color: ink, width: 2.8 });
      // Rounded big cartoon fish head
      g.ellipse(0, -46, 56, 50).fill(orange).stroke({ color: ink, width: 3.2 });
      // Shiny cream highlight on forehead
      g.ellipse(-18, -74, 18, 10).fill({ color: cream, alpha: 0.72 });
      // Subtle cute gill curves
      g.arc(-40, -34, 14, -0.7, 0.7).stroke({ color: deep, width: 3, cap: 'round' });
      g.arc(40, -34, 14, Math.PI - 0.7, Math.PI + 0.7).stroke({ color: deep, width: 3, cap: 'round' });
      break;
    }
    case 'leftUpperArm':
      g.moveTo(4, -6)
        .quadraticCurveTo(-36, 0, -34, 48)
        .quadraticCurveTo(-6, 56, 10, 26)
        .closePath()
        .fill(gold)
        .stroke({ color: ink, width: 2.6 });
      break;
    case 'rightUpperArm':
      g.moveTo(-4, -6)
        .quadraticCurveTo(36, 0, 34, 48)
        .quadraticCurveTo(6, 56, -10, 26)
        .closePath()
        .fill(gold)
        .stroke({ color: ink, width: 2.6 });
      break;
    case 'leftForearm':
    case 'rightForearm':
      g.ellipse(0, 22, 16, 26).fill(cream).stroke({ color: ink, width: 2.2 });
      break;
    case 'leftHand':
    case 'rightHand':
      g.ellipse(0, 10, 12, 18).fill(gold).stroke({ color: ink, width: 2.2 });
      break;
    case 'leftThigh':
      // Left caudal flowing tail fin
      g.moveTo(8, -10)
        .quadraticCurveTo(-34, 24, -28, 70)
        .quadraticCurveTo(-2, 74, 12, 34)
        .closePath()
        .fill(gold)
        .stroke({ color: ink, width: 2.6 });
      break;
    case 'rightThigh':
      g.moveTo(-8, -10)
        .quadraticCurveTo(34, 24, 28, 70)
        .quadraticCurveTo(2, 74, -12, 34)
        .closePath()
        .fill(gold)
        .stroke({ color: ink, width: 2.6 });
      break;
    case 'leftShin':
      g.moveTo(4, -6)
        .quadraticCurveTo(-32, 26, -24, 64)
        .quadraticCurveTo(-2, 54, 8, 22)
        .closePath()
        .fill(orange)
        .stroke({ color: ink, width: 2.4 });
      break;
    case 'rightShin':
      g.moveTo(-4, -6)
        .quadraticCurveTo(32, 26, 24, 64)
        .quadraticCurveTo(2, 54, -8, 22)
        .closePath()
        .fill(orange)
        .stroke({ color: ink, width: 2.4 });
      break;
    case 'leftFoot':
    case 'rightFoot':
      g.ellipse(0, 8, 18, 10).fill(cream).stroke({ color: ink, width: 2.2 });
      break;
  }
}

function drawCatPart(g: Graphics, boneId: BoneId): void {
  const ink = 0x171a21;
  const orange = 0xf29938;
  const stripe = 0xc96914;
  const cream = 0xfff3de;
  const pink = 0xf2a3ad;
  const bell = 0xe5a035;

  switch (boneId) {
    case 'body': {
      // Cute curled orange tabby tail
      g.moveTo(30, 0)
        .bezierCurveTo(78, 8, 86, -48, 56, -72)
        .stroke({ color: orange, width: 16, cap: 'round' });
      g.moveTo(30, 0)
        .bezierCurveTo(78, 8, 86, -48, 56, -72)
        .stroke({ color: ink, width: 2.8, cap: 'round' });
      g.circle(56, -72, 6).fill(cream);

      // Plump cat torso
      g.roundRect(-48, -100, 96, 120, 44).fill(orange).stroke({ color: ink, width: 3.2 });
      // Cream chest/belly patch
      g.ellipse(0, -34, 28, 42).fill(cream);
      // Tabby stripes on flanks
      g.roundRect(-46, -66, 20, 8, 4).fill(stripe);
      g.roundRect(-46, -48, 16, 8, 4).fill(stripe);
      g.roundRect(26, -66, 20, 8, 4).fill(stripe);
      g.roundRect(30, -48, 16, 8, 4).fill(stripe);
      // Cute red collar + tiny gold bell
      g.roundRect(-36, -104, 72, 13, 6).fill(0xd94b4b).stroke({ color: ink, width: 2.2 });
      g.circle(0, -86, 9).fill(bell).stroke({ color: ink, width: 2 });
      g.circle(0, -84, 2.4).fill(0x5c3c11);
      break;
    }
    case 'head': {
      // Pointy cat ears
      g.poly([-50, -78, -46, -132, -12, -98]).fill(orange).stroke({ color: ink, width: 3 });
      g.poly([-42, -90, -40, -118, -22, -98]).fill(pink);
      g.poly([50, -78, 46, -132, 12, -98]).fill(orange).stroke({ color: ink, width: 3 });
      g.poly([42, -90, 40, -118, 22, -98]).fill(pink);
      // Fluffy rounded cat head
      g.roundRect(-56, -102, 112, 98, 44).fill(orange).stroke({ color: ink, width: 3.2 });
      // Cream muzzle cheeks
      g.ellipse(0, -28, 34, 22).fill(cream);
      // Forehead tabby M stripes
      g.roundRect(-4, -98, 8, 22, 4).fill(stripe);
      g.roundRect(-20, -94, 7, 16, 3.5).fill(stripe);
      g.roundRect(13, -94, 7, 16, 3.5).fill(stripe);
      // Cute pink triangle nose
      g.poly([-7, -34, 7, -34, 0, -26]).fill(pink).stroke({ color: ink, width: 1.6 });
      // Adorable whiskers
      g.moveTo(-34, -30).lineTo(-64, -36).moveTo(-34, -22).lineTo(-62, -20).stroke({ color: ink, width: 2.2, cap: 'round' });
      g.moveTo(34, -30).lineTo(64, -36).moveTo(34, -22).lineTo(62, -20).stroke({ color: ink, width: 2.2, cap: 'round' });
      break;
    }
    case 'leftUpperArm':
    case 'rightUpperArm':
    case 'leftThigh':
    case 'rightThigh':
      g.roundRect(-14, -10, 28, 72, 14).fill(orange).stroke({ color: ink, width: 2.8 });
      g.roundRect(-13, 18, 12, 7, 3).fill(stripe);
      break;
    case 'leftForearm':
    case 'rightForearm':
    case 'leftShin':
    case 'rightShin':
      g.roundRect(-12, -8, 24, 58, 12).fill(orange).stroke({ color: ink, width: 2.6 });
      g.roundRect(-12, 34, 24, 16, 8).fill(cream);
      break;
    case 'leftHand':
    case 'rightHand':
      g.circle(0, 12, 14).fill(cream).stroke({ color: ink, width: 2.6 });
      g.circle(0, 14, 5).fill(pink);
      break;
    case 'leftFoot':
    case 'rightFoot':
      g.roundRect(-20, -2, 40, 22, 11).fill(cream).stroke({ color: ink, width: 2.6 });
      break;
  }
}

function applyCharacter25DVolume(
  g: Graphics,
  boneId: BoneId,
  species: CharacterSpecies
): void {
  const shade = 0x0b0f18;
  const shine = 0xfff8e6;

  switch (boneId) {
    case 'body': {
      const rx = species === 'fish' || species === 'bird' ? 50 : species === 'cow' ? 48 : 40;
      // Soft top-left key-light sheen
      g.ellipse(-rx * 0.42, -62, rx * 0.34, 30).fill({ color: shine, alpha: 0.14 });
      // Soft bottom-right core occlusion for plump 2.5D volume
      g.roundRect(rx * 0.18, -86, rx * 0.72, 90, 22).fill({ color: shade, alpha: 0.11 });
      g.ellipse(0, -2, rx * 0.85, 11).fill({ color: shade, alpha: 0.12 });
      break;
    }
    case 'head': {
      // Soft rounded cheek/forehead specular highlight
      g.ellipse(-26, -74, 18, 12).fill({ color: shine, alpha: 0.18 });
      g.ellipse(-34, -56, 7, 5).fill({ color: shine, alpha: 0.22 });
      // Subtle lower-right jaw shading arc
      g.arc(6, -42, 42, -0.35, 1.35).stroke({ color: shade, width: 10, alpha: 0.09, cap: 'round' });
      break;
    }
    case 'leftUpperArm':
    case 'rightUpperArm':
    case 'leftThigh':
    case 'rightThigh': {
      g.roundRect(-8, 0, 8, 52, 4).fill({ color: shine, alpha: 0.12 });
      g.roundRect(4, 2, 8, 58, 4).fill({ color: shade, alpha: 0.1 });
      break;
    }
    case 'leftForearm':
    case 'rightForearm':
    case 'leftShin':
    case 'rightShin': {
      g.roundRect(-7, 2, 6, 42, 3).fill({ color: shine, alpha: 0.12 });
      g.roundRect(4, 4, 6, 46, 3).fill({ color: shade, alpha: 0.1 });
      break;
    }
    case 'leftFoot':
    case 'rightFoot': {
      g.ellipse(0, 14, 18, 4).fill({ color: shade, alpha: 0.14 });
      g.ellipse(-6, 4, 10, 4).fill({ color: shine, alpha: 0.18 });
      break;
    }
    case 'leftHand':
    case 'rightHand': {
      g.ellipse(-4, 8, 5, 4).fill({ color: shine, alpha: 0.18 });
      break;
    }
  }
}

export function buildBuiltinPartGraphics(
  characterId: string,
  boneId: BoneId,
  rigId?: string
): Graphics {
  const g = new Graphics();
  const meta = getBuiltinMeta(characterId, rigId) ?? BUILTIN_CHARACTER_META[0];

  if (meta.species === 'cow') {
    drawCowPart(g, boneId);
  } else if (meta.species === 'bird') {
    drawBirdPart(g, boneId);
  } else if (meta.species === 'fish') {
    drawFishPart(g, boneId);
  } else if (meta.species === 'cat') {
    drawCatPart(g, boneId);
  } else {
    drawHumanPart(g, meta, boneId);
  }
  applyCharacter25DVolume(g, boneId, meta.species);
  return g;
}

export function drawBuiltinFaceOverlay(
  g: Graphics,
  expression: ExpressionId,
  elapsedTime: number,
  characterId: string,
  rigId?: string,
  isTalking = false
): void {
  g.clear();
  const meta = getBuiltinMeta(characterId, rigId) ?? BUILTIN_CHARACTER_META[0];
  const face = evaluateFaceExpression(expression, elapsedTime, isTalking);
  const ink = 0x171a21;

  if (face.showBlush && meta.species !== 'cow') {
    g.ellipse(-28, 12, 10, 5.5).fill({ color: 0xea7a7a, alpha: 0.42 });
    g.ellipse(28, 12, 10, 5.5).fill({ color: 0xea7a7a, alpha: 0.42 });
  }

  // Eyes
  const eyePositions = [
    { x: -19, open: face.leftEyeOpen },
    { x: 19, open: face.rightEyeOpen },
  ];
  const eyeY = meta.species === 'cow' ? -14 : meta.species === 'fish' ? -6 : -4;
  const eyeW = meta.species === 'fish' ? 12.5 : 10.5;

  for (const eye of eyePositions) {
    const h = Math.max(2, (meta.species === 'fish' ? 13 : 11.5) * eye.open);
    if (eye.open <= 0.14) {
      g.moveTo(eye.x - 10, eyeY + 2)
        .quadraticCurveTo(eye.x, eyeY + 8, eye.x + 10, eyeY + 2)
        .stroke({ color: ink, width: 3.2, cap: 'round' });
    } else {
      g.ellipse(eye.x, eyeY, eyeW, h)
        .fill(0xffffff)
        .stroke({ color: ink, width: 2.4 });
      const pr = (meta.species === 'fish' ? 6.2 : 5.4) * face.pupilScale;
      g.circle(eye.x, eyeY + 0.5, Math.max(0.8, Math.min(pr, h - 0.8))).fill(ink);
      if (h > 5) {
        g.circle(eye.x - 2, eyeY - 2.5, 2.2).fill(0xffffff);
      }
    }
  }

  // Glasses for Raka, Guru & Nenek
  if (meta.style === 'raka' || meta.style === 'guru' || meta.style === 'nenek') {
    const gc = meta.style === 'guru' ? 0x4b3526 : meta.style === 'nenek' ? 0x9c6e2c : 0x1b2029;
    g.circle(-19, -4, 15).stroke({ color: gc, width: 2.6 });
    g.circle(19, -4, 15).stroke({ color: gc, width: 2.6 });
    g.moveTo(-4, -4).lineTo(4, -4).stroke({ color: gc, width: 2.6 });
  }

  // Eyebrows
  const drawBrow = (cx: number, tilt: number) => {
    const y = (meta.species === 'cow' ? -30 : -22) + face.browOffsetY;
    const dx = Math.cos(tilt) * 11;
    const dy = Math.sin(tilt) * 11;
    const browColor =
      meta.species === 'human' ? meta.hair : meta.species === 'cow' ? 0x2d2926 : meta.species === 'cat' ? 0x8a450e : 0x5c3614;
    g.moveTo(cx - dx, y - dy)
      .lineTo(cx + dx, y + dy)
      .stroke({ color: browColor, width: meta.style === 'darma' ? 5 : 4.2, cap: 'round' });
  };
  drawBrow(-19, face.browLeftTilt);
  drawBrow(19, face.browRightTilt);

  // Pak Darma's warm white mustache
  if (meta.style === 'darma') {
    g.moveTo(-18, 13)
      .quadraticCurveTo(-8, 6, 0, 12)
      .quadraticCurveTo(8, 6, 18, 13)
      .quadraticCurveTo(8, 18, 0, 15)
      .quadraticCurveTo(-8, 18, -18, 13)
      .closePath()
      .fill(0xe4e8ef)
      .stroke({ color: ink, width: 1.8 });
  }

  // Mouth / Beak / Snout expression
  if (meta.species === 'bird') {
    // Expressive animated orange beak
    const open = Math.max(0.04, face.mouthOpen);
    const beakY = 12;
    const upperDrop = open * 6;
    const lowerDrop = open * 13;
    // Upper beak
    g.moveTo(-15, beakY - 2)
      .lineTo(0, beakY - 12 - upperDrop * 0.25)
      .lineTo(15, beakY - 2)
      .lineTo(0, beakY + 6 - upperDrop * 0.2)
      .closePath()
      .fill(0xf59e2d)
      .stroke({ color: ink, width: 2.4 });
    // Lower beak
    g.moveTo(-11, beakY + 2)
      .lineTo(0, beakY + 12 + lowerDrop)
      .lineTo(11, beakY + 2)
      .closePath()
      .fill(open > 0.25 ? 0xd96b27 : 0xe5861e)
      .stroke({ color: ink, width: 2.2 });
    return;
  }

  if (meta.species === 'fish') {
    // Cute plump kissing/bubbly fish lips
    const open = Math.max(0.1, face.mouthOpen);
    const my = 18;
    const rx = 10 + open * 3;
    const ry = 5 + open * 8;
    g.ellipse(0, my, rx, ry).fill(0x7a2323).stroke({ color: 0xffd2a6, width: 3.4 });
    g.ellipse(0, my, rx + 1.5, ry + 1.5).stroke({ color: ink, width: 2 });
    return;
  }

  // Human & Cow expressive mouth
  const my = meta.species === 'cow' ? 30 : 22;
  const mw = (meta.species === 'cow' ? 14 : 17) * face.mouthWidth;
  if (face.mouthOpen > 0.25 && Math.abs(face.mouthCurve) < 0.25) {
    g.ellipse(0, my + 2, 10 * face.mouthWidth + 2, 10 * face.mouthOpen + 2)
      .fill(0x4b1d24)
      .stroke({ color: ink, width: 2.6 });
  } else if (face.mouthOpen > 0.22) {
    const dir = face.mouthCurve >= 0 ? 1 : -1;
    const openH = 14 * face.mouthOpen;
    g.moveTo(-mw, my - dir * 2)
      .quadraticCurveTo(0, my - dir * 6 + openH * 1.45, mw, my - dir * 2)
      .quadraticCurveTo(0, my - dir * 2 - 2 + (dir < 0 ? 6 : 0), -mw, my - dir * 2)
      .closePath()
      .fill(0x521d24)
      .stroke({ color: ink, width: 2.6 });
    if (dir > 0 && openH > 5) {
      g.ellipse(0, my + openH * 0.56, mw * 0.45, Math.max(3, openH * 0.28)).fill(0xe4747e);
    }
  } else {
    const curveY = my + face.mouthCurve * 15;
    g.moveTo(-mw, my)
      .quadraticCurveTo(0, curveY, mw, my)
      .stroke({ color: ink, width: 3.2, cap: 'round' });
  }
}

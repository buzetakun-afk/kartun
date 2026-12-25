import type { Graphics } from 'pixi.js';
import type { BackgroundPresetId } from '../types/puppet';

export type BackgroundCategory = 'all' | 'rumah' | 'kota' | 'alam' | 'klasik';

export interface BackgroundPresetMeta {
  id: Exclude<BackgroundPresetId, 'custom'>;
  label: string;
  category: Exclude<BackgroundCategory, 'all'>;
  preview: string;
  baseColor: number;
  lightGrid?: boolean;
}

export const BACKGROUND_CATEGORIES: ReadonlyArray<{ id: BackgroundCategory; label: string }> = [
  { id: 'all', label: 'Semua' },
  { id: 'rumah', label: 'Rumah' },
  { id: 'kota', label: 'Kota' },
  { id: 'alam', label: 'Alam' },
  { id: 'klasik', label: 'Klasik' },
];

export const BACKGROUND_PRESETS: BackgroundPresetMeta[] = [
  // Rumah & Interior
  {
    id: 'depan_rumah',
    label: 'Depan Rumah',
    category: 'rumah',
    preview:
      'linear-gradient(180deg, #74C0F5 0%, #BFE7FF 42%, #D95E45 42%, #D95E45 55%, #F2E4C8 55%, #F2E4C8 76%, #68A84D 76%, #4F883A 100%)',
    baseColor: 0x74c0f5,
    lightGrid: true,
  },
  {
    id: 'dalam_rumah',
    label: 'Dalam Rumah',
    category: 'rumah',
    preview:
      'linear-gradient(180deg, #ECE0CA 0%, #DED0B4 72%, #8F613E 72%, #6E482C 100%)',
    baseColor: 0xece0ca,
    lightGrid: true,
  },
  {
    id: 'ruang_tamu',
    label: 'Ruang Tamu',
    category: 'rumah',
    preview:
      'linear-gradient(180deg, #EFE5D3 0%, #E2D2BA 58%, #4F7FA3 58%, #4F7FA3 72%, #9A6C48 72%, #754E31 100%)',
    baseColor: 0xefe5d3,
    lightGrid: true,
  },
  {
    id: 'room',
    label: 'Kamar Tidur',
    category: 'rumah',
    preview:
      'linear-gradient(180deg, #DDD3C2 0%, #C7B9A3 72%, #7D5538 72%, #5B3C26 100%)',
    baseColor: 0xd9cfbe,
    lightGrid: true,
  },
  {
    id: 'dapur',
    label: 'Dapur',
    category: 'rumah',
    preview:
      'linear-gradient(180deg, #F5EFE3 0%, #CFE1DF 50%, #D9B98B 50%, #B98F5D 74%, #E6DDD0 74%, #CFC4B4 100%)',
    baseColor: 0xf5efe3,
    lightGrid: true,
  },
  {
    id: 'kantor',
    label: 'Ruang Kerja',
    category: 'rumah',
    preview:
      'linear-gradient(180deg, #8AC2EB 0%, #DCE6EE 48%, #C4CDD6 72%, #7A5C43 72%, #5C432F 100%)',
    baseColor: 0xdce6ee,
    lightGrid: true,
  },

  // Jalan & Kota
  {
    id: 'pinggir_jalan',
    label: 'Pinggir Jalan',
    category: 'kota',
    preview:
      'linear-gradient(180deg, #6BB7EE 0%, #BEE5FF 50%, #C9C3B8 50%, #B0AAA0 66%, #454A52 66%, #2F3338 100%)',
    baseColor: 0x6bb7ee,
    lightGrid: true,
  },
  {
    id: 'pasar',
    label: 'Pasar',
    category: 'kota',
    preview:
      'linear-gradient(180deg, #87CAF6 0%, #D9EFFC 38%, #D65345 38%, #F2B544 50%, #E7D6BE 50%, #C3B09A 74%, #9B8B78 74%, #7E7060 100%)',
    baseColor: 0x87caf6,
    lightGrid: true,
  },
  {
    id: 'warung',
    label: 'Warung Makan',
    category: 'kota',
    preview:
      'linear-gradient(180deg, #2D3561 0%, #6A4E77 45%, #E36B3B 45%, #F2D29B 56%, #8C5835 56%, #593822 76%, #3D3834 76%, #2A2624 100%)',
    baseColor: 0x2d3561,
    lightGrid: false,
  },
  {
    id: 'kelas',
    label: 'Kelas Sekolah',
    category: 'kota',
    preview:
      'linear-gradient(180deg, #EAE3CF 0%, #2B6244 22%, #2B6244 58%, #E6DEC8 58%, #E6DEC8 74%, #A8845B 74%, #82613F 100%)',
    baseColor: 0xeae3cf,
    lightGrid: true,
  },
  {
    id: 'halaman_sekolah',
    label: 'Halaman Sekolah',
    category: 'kota',
    preview:
      'linear-gradient(180deg, #62B4F0 0%, #BBE5FF 44%, #C94D3D 44%, #F2E8D5 54%, #F2E8D5 74%, #BFC5CC 74%, #99A1AA 100%)',
    baseColor: 0x62b4f0,
    lightGrid: true,
  },

  // Alam & Luar
  {
    id: 'taman_kota',
    label: 'Taman Kota',
    category: 'alam',
    preview:
      'linear-gradient(180deg, #6AC0F2 0%, #C6EBFF 52%, #5CA64A 52%, #72BD5B 74%, #D2C5AE 74%, #B8AA92 100%)',
    baseColor: 0x6ac0f2,
    lightGrid: true,
  },
  {
    id: 'sawah',
    label: 'Sawah & Desa',
    category: 'alam',
    preview:
      'linear-gradient(180deg, #74C2F0 0%, #FCE6B8 46%, #5B89A6 46%, #4E7A96 54%, #7DBE4A 54%, #4D9634 78%, #A67E4E 78%, #856137 100%)',
    baseColor: 0x74c2f0,
    lightGrid: true,
  },
  {
    id: 'pantai',
    label: 'Pantai',
    category: 'alam',
    preview:
      'linear-gradient(180deg, #5EBDF2 0%, #C4ECFF 50%, #2496C7 50%, #44B8DC 68%, #F2D89B 68%, #DFBE77 100%)',
    baseColor: 0x5ebdf2,
    lightGrid: true,
  },
  {
    id: 'hutan',
    label: 'Hutan Tropis',
    category: 'alam',
    preview:
      'linear-gradient(180deg, #2D5C3B 0%, #4D8753 50%, #31613B 74%, #6D5236 74%, #4D3823 100%)',
    baseColor: 0x2d5c3b,
    lightGrid: false,
  },

  // Klasik
  {
    id: 'kelir',
    label: 'Kelir Wayang',
    category: 'klasik',
    preview:
      'linear-gradient(180deg, #F6E3B4 0%, #D9B46A 75%, #4A321F 75%, #2D1D11 100%)',
    baseColor: 0xecd59e,
    lightGrid: true,
  },
  {
    id: 'sky',
    label: 'Langit Siang',
    category: 'klasik',
    preview:
      'linear-gradient(180deg, #5AA9E6 0%, #B8E2FC 68%, #6AA84F 68%, #4F8537 100%)',
    baseColor: 0x88c9f2,
    lightGrid: true,
  },
  {
    id: 'night',
    label: 'Malam',
    category: 'klasik',
    preview:
      'linear-gradient(180deg, #161E3A 0%, #2B3969 68%, #1C2738 68%, #121822 100%)',
    baseColor: 0x161f3b,
    lightGrid: false,
  },
  {
    id: 'studio',
    label: 'Studio Gelap',
    category: 'klasik',
    preview: 'linear-gradient(180deg, #1C2029 0%, #121418 100%)',
    baseColor: 0x121418,
    lightGrid: false,
  },
];

export const BACKGROUND_BASE_COLORS: Record<string, number> = Object.fromEntries(
  BACKGROUND_PRESETS.map((p) => [p.id, p.baseColor])
);
BACKGROUND_BASE_COLORS.custom = 0x121418;

export function isLightBackground(preset: BackgroundPresetId): boolean {
  return BACKGROUND_PRESETS.some((p) => p.id === preset && p.lightGrid);
}

const LEFT = -4200;
const WIDTH = 8400;
const TOP = -3000;
const SKY_HEIGHT = 3192;
const FLOOR_Y = 192;
const FLOOR_HEIGHT = 2800;

function drawCloud(g: Graphics, cx: number, cy: number, s = 1, alpha = 0.9): void {
  g.circle(cx, cy, 30 * s).fill({ color: 0xffffff, alpha });
  g.circle(cx - 28 * s, cy + 8 * s, 22 * s).fill({ color: 0xffffff, alpha });
  g.circle(cx + 30 * s, cy + 6 * s, 24 * s).fill({ color: 0xffffff, alpha });
  g.roundRect(cx - 42 * s, cy + 6 * s, 84 * s, 20 * s, 10 * s).fill({ color: 0xffffff, alpha });
}

function drawTree(
  g: Graphics,
  x: number,
  groundY: number,
  scale = 1,
  leafA = 0x4e9442,
  leafB = 0x62ab52,
  trunk = 0x6e4a2d
): void {
  g.rect(x - 10 * scale, groundY - 95 * scale, 20 * scale, 98 * scale).fill(trunk);
  g.circle(x - 32 * scale, groundY - 115 * scale, 38 * scale).fill(leafA);
  g.circle(x + 32 * scale, groundY - 112 * scale, 36 * scale).fill(leafA);
  g.circle(x, groundY - 148 * scale, 48 * scale).fill(leafB);
  g.circle(x - 14 * scale, groundY - 122 * scale, 32 * scale).fill(leafB);
}

function drawPalm(g: Graphics, x: number, groundY: number, dir = 1, scale = 1): void {
  g.moveTo(x - 9 * scale, groundY)
    .quadraticCurveTo(x + 18 * dir * scale, groundY - 140 * scale, x + 52 * dir * scale, groundY - 255 * scale)
    .lineTo(x + 38 * dir * scale, groundY - 255 * scale)
    .quadraticCurveTo(x + 4 * dir * scale, groundY - 140 * scale, x + 10 * scale, groundY)
    .closePath()
    .fill(0x8a623c);
  const topX = x + 45 * dir * scale;
  const topY = groundY - 252 * scale;
  const fronds: Array<[number, number]> = [
    [-85, 16],
    [-65, -36],
    [-10, -58],
    [60, -40],
    [92, 10],
    [68, 45],
    [-55, 50],
  ];
  for (const [fx, fy] of fronds) {
    g.moveTo(topX, topY)
      .quadraticCurveTo(topX + fx * 0.55 * scale, topY + (fy - 22) * scale, topX + fx * scale, topY + fy * scale)
      .quadraticCurveTo(topX + fx * 0.45 * scale, topY + (fy + 12) * scale, topX, topY)
      .fill(fy < 0 ? 0x5aa343 : 0x438732);
  }
  g.circle(topX - 8 * scale, topY + 12 * scale, 8 * scale).fill(0x5d4126);
  g.circle(topX + 8 * scale, topY + 14 * scale, 8 * scale).fill(0x5d4126);
}

function drawPottedPlant(g: Graphics, x: number, groundY: number, scale = 1): void {
  g.poly([
    x - 16 * scale, groundY - 34 * scale,
    x + 16 * scale, groundY - 34 * scale,
    x + 12 * scale, groundY,
    x - 12 * scale, groundY,
  ]).fill(0xb96844);
  g.rect(x - 19 * scale, groundY - 40 * scale, 38 * scale, 8 * scale).fill(0xcf7852);
  g.ellipse(x - 14 * scale, groundY - 58 * scale, 12 * scale, 22 * scale).fill(0x4c9442);
  g.ellipse(x + 14 * scale, groundY - 56 * scale, 12 * scale, 20 * scale).fill(0x3f8236);
  g.ellipse(x, groundY - 72 * scale, 13 * scale, 28 * scale).fill(0x5ca84f);
}

function drawWindow(
  g: Graphics,
  x: number,
  y: number,
  w: number,
  h: number,
  glassColor = 0xaedbf7,
  frameColor = 0xf7f2e8,
  curtainColor?: number
): void {
  g.roundRect(x, y, w, h, 5).fill(glassColor).stroke({ color: frameColor, width: 8 });
  g.moveTo(x + w / 2, y).lineTo(x + w / 2, y + h).moveTo(x, y + h / 2).lineTo(x + w, y + h / 2).stroke({ color: frameColor, width: 5 });
  if (curtainColor !== undefined) {
    g.roundRect(x - 20, y - 6, 36, h + 28, 6).fill(curtainColor);
    g.roundRect(x + w - 16, y - 6, 36, h + 28, 6).fill(curtainColor);
    g.rect(x - 28, y - 12, w + 56, 7).fill(0x7c573a);
  }
}

function drawFence(g: Graphics, startX: number, endX: number, groundY: number, color = 0xf5efe6): void {
  const h = 68;
  g.rect(startX, groundY - h + 16, endX - startX, 8).fill(color);
  g.rect(startX, groundY - 22, endX - startX, 8).fill(color);
  for (let x = startX; x <= endX; x += 28) {
    g.poly([
      x, groundY - h,
      x + 9, groundY - h - 10,
      x + 18, groundY - h,
      x + 18, groundY,
      x, groundY,
    ]).fill(color);
  }
}

function drawWoodFloor(g: Graphics, floorY = FLOOR_Y, main = 0x8a5e3c, line = 0x6e472c, trim = 0xefe8dc): void {
  g.rect(LEFT, floorY - 20, WIDTH, 18).fill(trim);
  g.rect(LEFT, floorY - 2, WIDTH, FLOOR_HEIGHT).fill(main);
  for (let fy = floorY + 28; fy < floorY + 520; fy += 34) {
    g.moveTo(LEFT, fy).lineTo(LEFT + WIDTH, fy).stroke({ color: line, width: 2 });
  }
}

function drawFlag(g: Graphics, poleX: number, groundY: number, poleH = 310): void {
  g.rect(poleX - 18, groundY - 26, 36, 26).fill(0xd0d4da);
  g.rect(poleX - 4, groundY - poleH, 8, poleH - 22).fill(0xe4e8ed);
  g.circle(poleX, groundY - poleH - 3, 7).fill(0xe5a035);
  const fy = groundY - poleH + 10;
  g.rect(poleX + 4, fy, 84, 24).fill(0xd93838);
  g.rect(poleX + 4, fy + 24, 84, 24).fill(0xffffff);
  g.rect(poleX + 4, fy, 84, 48).stroke({ color: 0xb7bdc7, width: 1.5 });
}

export function drawBackgroundScene(g: Graphics, preset: BackgroundPresetId): void {
  switch (preset) {
    case 'kelir': {
      g.rect(LEFT, TOP, WIDTH, SKY_HEIGHT + FLOOR_HEIGHT).fill(0xecd59e);
      g.circle(0, -60, 560).fill({ color: 0xfdf2cf, alpha: 0.65 });
      g.circle(0, -60, 320).fill({ color: 0xffffff, alpha: 0.36 });
      g.rect(LEFT, FLOOR_Y - 8, WIDTH, FLOOR_HEIGHT).fill(0x4b311e);
      g.rect(LEFT, FLOOR_Y - 8, WIDTH, 10).fill(0x6e472b);
      g.rect(LEFT, FLOOR_Y + 26, WIDTH, FLOOR_HEIGHT).fill(0x362114);
      break;
    }

    case 'sky': {
      g.rect(LEFT, TOP, WIDTH, SKY_HEIGHT + FLOOR_HEIGHT).fill(0x88c9f2);
      g.rect(LEFT, -180, WIDTH, 380).fill(0xc4e8fd);
      g.circle(340, -240, 52).fill({ color: 0xfff3b0, alpha: 0.92 });
      drawCloud(g, -360, -220, 1.15);
      drawCloud(g, 120, -270, 0.9);
      drawCloud(g, 620, -200, 1.05);
      drawCloud(g, -780, -250, 0.95);
      g.ellipse(-420, FLOOR_Y + 6, 620, 120).fill(0x6eb056);
      g.ellipse(380, FLOOR_Y + 12, 720, 138).fill(0x5fa148);
      g.ellipse(-1100, FLOOR_Y + 16, 680, 110).fill(0x5fa148);
      g.ellipse(1150, FLOOR_Y + 14, 700, 118).fill(0x6eb056);
      g.rect(LEFT, FLOOR_Y - 6, WIDTH, FLOOR_HEIGHT).fill(0x4c8a38);
      break;
    }

    case 'room': {
      // Kamar Tidur
      g.rect(LEFT, TOP, WIDTH, SKY_HEIGHT).fill(0xd9cfbe);
      g.rect(LEFT, -360, WIDTH, 18).fill(0xc7b9a2);
      drawWindow(g, -330, -260, 160, 175, 0xaedbf7, 0xf7f2e8, 0x8ea7bf);
      // Tempat tidur di sisi kanan belakang
      g.roundRect(140, FLOOR_Y - 95, 250, 95, 8).fill(0x6d4a32);
      g.roundRect(150, FLOOR_Y - 64, 230, 52, 6).fill(0xf7f3ec);
      g.roundRect(225, FLOOR_Y - 64, 155, 52, 6).fill(0x5a8cb5);
      g.roundRect(160, FLOOR_Y - 82, 60, 22, 8).fill(0xeef2f7);
      // Bingkai lukisan kecil
      g.roundRect(-70, -220, 130, 88, 4).fill(0xc6dcf0).stroke({ color: 0x7c573a, width: 7 });
      g.ellipse(-10, -148, 48, 22).fill(0x6ea65e);
      drawWoodFloor(g, FLOOR_Y, 0x8a5e3c, 0x6e472c, 0xefe8dc);
      break;
    }

    case 'depan_rumah': {
      // Langit & awan
      g.rect(LEFT, TOP, WIDTH, SKY_HEIGHT).fill(0x74c0f5);
      g.rect(LEFT, -160, WIDTH, 360).fill(0xbfe7ff);
      g.circle(380, -250, 44).fill({ color: 0xfff3b0, alpha: 0.94 });
      drawCloud(g, -330, -240, 1.05);
      drawCloud(g, 130, -265, 0.85);
      drawCloud(g, 650, -210, 1);

      // Pagar & pohon samping
      drawTree(g, -430, FLOOR_Y - 30, 1.05, 0x458b3d, 0x5ba34f);
      drawTree(g, 430, FLOOR_Y - 30, 0.95, 0x458b3d, 0x5ba34f);
      drawFence(g, -1100, -310, FLOOR_Y - 26);
      drawFence(g, 310, 1100, FLOOR_Y - 26);

      // Rumah utama di tengah
      g.rect(-290, -120, 580, 286).fill(0xf2e4c8).stroke({ color: 0xd5c19e, width: 3 });
      // Teras kecil & tiang
      g.rect(-105, 136, 210, 34).fill(0xcfc6b5);
      g.rect(-290, 146, 580, 22).fill(0xbdb3a1);
      // Atap genteng segitiga / limas
      g.poly([-340, -114, -190, -250, 190, -250, 340, -114]).fill(0xc7513b);
      g.poly([-340, -114, -190, -250, 0, -250, -40, -114]).fill(0xd95e45);
      g.rect(-340, -118, 680, 14).fill(0x9a3d2d);
      // Pintu kayu
      g.roundRect(-50, -20, 100, 158, 6).fill(0x7c4e2d).stroke({ color: 0x52321b, width: 5 });
      g.circle(32, 62, 6).fill(0xe5a035);
      // Jendela kiri & kanan
      drawWindow(g, -230, -30, 115, 108, 0x9cd1f2, 0xfaf6ee);
      drawWindow(g, 115, -30, 115, 108, 0x9cd1f2, 0xfaf6ee);
      // Kanopi teras
      g.poly([-125, -44, 125, -44, 145, -18, -145, -18]).fill(0xc7513b);
      // Pot bunga depan
      drawPottedPlant(g, -110, 166, 0.9);
      drawPottedPlant(g, 110, 166, 0.9);

      // Halaman rumput & jalan setapak
      g.rect(LEFT, FLOOR_Y - 26, WIDTH, FLOOR_HEIGHT).fill(0x63a349);
      g.poly([-70, 166, 70, 166, 150, FLOOR_Y + 260, -150, FLOOR_Y + 260]).fill(0xcfc4ae);
      g.rect(LEFT, FLOOR_Y + 90, WIDTH, FLOOR_HEIGHT).fill(0x4f883a);
      g.poly([-98, FLOOR_Y + 90, 98, FLOOR_Y + 90, 150, FLOOR_Y + 260, -150, FLOOR_Y + 260]).fill(0xb9ad95);
      break;
    }

    case 'dalam_rumah': {
      // Dinding ruang dalam hangat
      g.rect(LEFT, TOP, WIDTH, SKY_HEIGHT).fill(0xece0ca);
      g.rect(LEFT, -360, WIDTH, 16).fill(0xd6c6a8);
      // Panel dinding bawah (wainscoting)
      g.rect(LEFT, 48, WIDTH, 126).fill(0xdfcfb2);
      g.rect(LEFT, 44, WIDTH, 8).fill(0xcab693);
      // Lengkungan pintu lorong
      g.roundRect(-90, -82, 180, 260, 18).fill(0xd2c0a1).stroke({ color: 0xf7f2e8, width: 10 });
      g.rect(-62, -46, 124, 224).fill(0xbfa987);
      // Jendela kanan
      drawWindow(g, 200, -190, 150, 160, 0xafe0fa, 0xf7f2e8, 0xb88b68);
      // Lukisan kiri
      g.roundRect(-340, -165, 130, 92, 4).fill(0xe8d9be).stroke({ color: 0x7c573a, width: 8 });
      g.circle(-275, -120, 22).fill(0xe5a035);
      g.ellipse(-275, -90, 48, 18).fill(0x6c9c59);
      // Lampu gantung
      g.rect(-2, -360, 4, 140).fill(0x4b4f58);
      g.poly([-42, -196, 42, -196, 26, -226, -26, -226]).fill(0xe5a035);
      g.circle(0, -194, 11).fill({ color: 0xfff5c0, alpha: 0.95 });
      // Tanaman hias
      drawPottedPlant(g, -155, FLOOR_Y - 10, 1.15);
      drawWoodFloor(g, FLOOR_Y, 0x946542, 0x734b2f, 0xf5efe3);
      break;
    }

    case 'ruang_tamu': {
      // Dinding ruang tamu
      g.rect(LEFT, TOP, WIDTH, SKY_HEIGHT).fill(0xefe5d3);
      g.rect(LEFT, -360, WIDTH, 14).fill(0xd8cbb2);
      // Jendela besar berkorden
      drawWindow(g, -350, -210, 200, 185, 0xaee0fb, 0xffffff, 0xc79263);
      // Pigura foto di atas sofa
      g.roundRect(-55, -215, 110, 76, 4).fill(0xdde8f2).stroke({ color: 0x6f4d34, width: 7 });
      g.roundRect(75, -205, 86, 66, 4).fill(0xf3dfd1).stroke({ color: 0x6f4d34, width: 6 });
      // Sofa biru empuk
      g.roundRect(-120, 16, 330, 96, 16).fill(0x457396);
      g.roundRect(-142, 54, 34, 108, 12).fill(0x3a6484);
      g.roundRect(198, 54, 34, 108, 12).fill(0x3a6484);
      g.roundRect(-114, 86, 318, 56, 10).fill(0x558ab2);
      g.rect(-114, 140, 318, 22).fill(0x365b78);
      // Bantal sofa
      g.roundRect(-92, 50, 48, 44, 10).fill(0xe5a035);
      g.roundRect(136, 52, 46, 42, 10).fill(0xe07a5f);
      // Lampu lantai
      g.rect(318, -140, 6, 305).fill(0x5b4636);
      g.ellipse(321, 168, 28, 7).fill(0x4b382a);
      g.poly([286, -135, 356, -135, 340, -195, 302, -195]).fill(0xf7d794);
      // Meja kopi depan
      g.rect(-55, 140, 190, 14).fill(0x7c5335);
      g.rect(-40, 154, 12, 34).fill(0x5d3c25);
      g.rect(108, 154, 12, 34).fill(0x5d3c25);
      // Lantai kayu + karpet
      drawWoodFloor(g, FLOOR_Y, 0x9a6c48, 0x7a5234, 0xf7f2e8);
      g.ellipse(45, FLOOR_Y + 46, 320, 38).fill(0xd9c2a3).stroke({ color: 0xc2a27c, width: 4 });
      break;
    }

    case 'dapur': {
      // Dinding dapur & keramik
      g.rect(LEFT, TOP, WIDTH, SKY_HEIGHT).fill(0xf5efe3);
      g.rect(LEFT, -85, WIDTH, 145).fill(0xcfe1df);
      for (let tx = -1200; tx < 1200; tx += 48) {
        g.moveTo(tx, -85).lineTo(tx, 60).stroke({ color: 0xb7cecb, width: 1.5 });
      }
      for (let ty = -85; ty <= 60; ty += 36) {
        g.moveTo(LEFT, ty).lineTo(LEFT + WIDTH, ty).stroke({ color: 0xb7cecb, width: 1.5 });
      }
      // Lemari gantung atas
      g.roundRect(-410, -235, 220, 118, 6).fill(0xc8a376).stroke({ color: 0x96724b, width: 4 });
      g.moveTo(-300, -235).lineTo(-300, -117).stroke({ color: 0x96724b, width: 4 });
      g.roundRect(190, -235, 220, 118, 6).fill(0xc8a376).stroke({ color: 0x96724b, width: 4 });
      g.moveTo(300, -235).lineTo(300, -117).stroke({ color: 0x96724b, width: 4 });
      // Jendela tengah
      drawWindow(g, -90, -225, 180, 132, 0xaee0fb, 0xffffff);
      // Meja dapur & kabinet bawah
      g.rect(-460, 56, 920, 134).fill(0xd9b98b).stroke({ color: 0x9e784f, width: 3 });
      g.rect(-472, 46, 944, 18).fill(0xebe5da);
      // Kompor & panci
      g.rect(-60, 34, 120, 14).fill(0x3a404a);
      g.roundRect(-42, -2, 46, 36, 6).fill(0xc24f42);
      g.rect(18, 6, 34, 28).fill(0x8892a0);
      // Pintu lemari bawah
      for (let cx = -430; cx <= 310; cx += 148) {
        g.roundRect(cx, 74, 128, 96, 4).stroke({ color: 0xa68055, width: 3 });
      }
      // Lantai keramik kotak-kotak lembut
      g.rect(LEFT, FLOOR_Y - 6, WIDTH, FLOOR_HEIGHT).fill(0xe6ddd0);
      for (let gx = -2000; gx < 2000; gx += 96) {
        g.rect(gx, FLOOR_Y - 6, 48, 42).fill(0xd4c9b8);
        g.rect(gx + 48, FLOOR_Y + 36, 48, 42).fill(0xd4c9b8);
        g.rect(gx, FLOOR_Y + 78, 48, 42).fill(0xd4c9b8);
      }
      break;
    }

    case 'kantor': {
      g.rect(LEFT, TOP, WIDTH, SKY_HEIGHT).fill(0xdce6ee);
      // Jendela besar kota
      g.rect(-360, -250, 420, 290).fill(0x9acbed).stroke({ color: 0x4f5b6a, width: 10 });
      // Gedung siluet luar
      g.rect(-330, -90, 62, 130).fill(0x7ca6c9);
      g.rect(-255, -150, 74, 190).fill(0x6994b8);
      g.rect(-168, -60, 56, 100).fill(0x84add0);
      g.rect(-102, -135, 70, 175).fill(0x5e88ac);
      g.rect(-16, -98, 62, 138).fill(0x79a2c4);
      // Palang jendela
      g.moveTo(-150, -250).lineTo(-150, 40).stroke({ color: 0x4f5b6a, width: 6 });
      // Rak buku kanan
      g.roundRect(145, -210, 225, 378, 4).fill(0x876346).stroke({ color: 0x5d422d, width: 6 });
      const bookColors = [0x4a90d9, 0xe5a035, 0xc75446, 0x5fa16d, 0x7b6ea8];
      for (let row = 0; row < 4; row++) {
        const sy = -152 + row * 82;
        g.rect(152, sy, 211, 8).fill(0x5d422d);
        for (let b = 0; b < 7; b++) {
          const bh = 38 + ((row * 13 + b * 7) % 18);
          g.rect(164 + b * 27, sy - bh, 20, bh).fill(bookColors[(row + b) % bookColors.length]);
        }
      }
      // Meja kerja + monitor
      g.rect(-310, 76, 330, 14).fill(0xb9936a);
      g.rect(-294, 90, 14, 100).fill(0x545d69);
      g.rect(-2, 90, 14, 100).fill(0x545d69);
      g.roundRect(-200, -14, 118, 74, 5).fill(0x2a313b).stroke({ color: 0x161a20, width: 4 });
      g.rect(-150, 60, 18, 16).fill(0x414a56);
      drawPottedPlant(g, 82, FLOOR_Y - 4, 0.95);
      drawWoodFloor(g, FLOOR_Y, 0x7a5c43, 0x5e4430, 0xc8d2dc);
      break;
    }

    case 'pinggir_jalan': {
      // Langit & awan
      g.rect(LEFT, TOP, WIDTH, SKY_HEIGHT).fill(0x6bb7ee);
      g.rect(LEFT, -140, WIDTH, 340).fill(0xbee5ff);
      drawCloud(g, -300, -230, 1.1);
      drawCloud(g, 220, -255, 0.95);
      drawCloud(g, 690, -210, 1.0);

      // Bangunan ruko di latar belakang
      const shops: Array<[number, number, number, number]> = [
        [-640, 210, 250, 0xe8d5bc],
        [-420, 185, 290, 0xd8e2ea],
        [-225, 215, 235, 0xf2dfc2],
        [0, 195, 275, 0xcfdcd6],
        [205, 225, 240, 0xe6d4d0],
        [440, 190, 285, 0xdfe4ee],
      ];
      for (const [sx, sw, sh, color] of shops) {
        g.rect(sx, 118 - sh, sw, sh).fill(color).stroke({ color: 0xadb2ba, width: 2 });
        for (let wy = 118 - sh + 34; wy < 65; wy += 52) {
          for (let wx = sx + 22; wx < sx + sw - 38; wx += 52) {
            g.rect(wx, wy, 30, 32).fill(0x88b8d9);
          }
        }
      }
      // Pohon tepi & tiang lampu jalan
      drawTree(g, -330, 128, 0.92);
      drawTree(g, 330, 128, 0.98);
      for (const lx of [-180, 195]) {
        g.rect(lx - 4, -140, 8, 270).fill(0x4b535e);
        g.rect(lx - 4, -140, 42, 7).fill(0x4b535e);
        g.ellipse(lx + 32, -130, 14, 7).fill(0xfdf2b6);
      }
      // Trotoar (tempat karakter berdiri)
      g.rect(LEFT, 120, WIDTH, 90).fill(0xc9c3b8);
      for (let bx = -2000; bx < 2000; bx += 84) {
        g.moveTo(bx, 120).lineTo(bx, 210).stroke({ color: 0xa69f93, width: 2 });
      }
      // Kereb hitam-putih
      for (let kx = -2000; kx < 2000; kx += 76) {
        g.rect(kx, 204, 38, 16).fill(0x2a2d33);
        g.rect(kx + 38, 204, 38, 16).fill(0xf2f0eb);
      }
      // Jalan aspal + marka putus-putus
      g.rect(LEFT, 220, WIDTH, FLOOR_HEIGHT).fill(0x424750);
      for (let rx = -2000; rx < 2000; rx += 140) {
        g.rect(rx, 290, 74, 12).fill(0xf5e8a4);
      }
      break;
    }

    case 'pasar': {
      g.rect(LEFT, TOP, WIDTH, SKY_HEIGHT).fill(0x87caf6);
      g.rect(LEFT, -120, WIDTH, 320).fill(0xd9effc);
      drawCloud(g, -260, -250, 0.9);
      drawCloud(g, 290, -230, 1.0);
      // Bendera hias segitiga di atas
      g.moveTo(-600, -170).quadraticCurveTo(0, -110, 600, -170).stroke({ color: 0x5d534a, width: 3 });
      const bunting = [0xd65345, 0xf2b544, 0x3f9b82, 0x4a90d9];
      for (let i = 0; i < 16; i++) {
        const bx = -420 + i * 56;
        const by = -158 + Math.sin((i / 15) * Math.PI) * 28;
        g.poly([bx, by, bx + 28, by, bx + 14, by + 30]).fill(bunting[i % bunting.length]);
      }
      // Kios pasar warna-warni
      const stalls: Array<[number, number, number]> = [
        [-410, 240, 0xd65345],
        [-130, 260, 0xf2b544],
        [170, 245, 0x3f9b82],
      ];
      for (const [sx, sw, awning] of stalls) {
        // Tiang & dinding kios
        g.rect(sx + 12, -20, 12, 200).fill(0x7c5433);
        g.rect(sx + sw - 24, -20, 12, 200).fill(0x7c5433);
        g.rect(sx + 16, 48, sw - 32, 130).fill(0xe7d6be);
        // Meja dagangan & buah
        g.rect(sx + 4, 102, sw - 8, 76).fill(0xa3744b).stroke({ color: 0x704d2e, width: 3 });
        for (let fx = sx + 26; fx < sx + sw - 32; fx += 34) {
          g.circle(fx, 96, 11).fill(fx % 2 === 0 ? 0xe0583c : 0xf2a93b);
          g.circle(fx + 12, 92, 9).fill(0x63a84a);
        }
        // Kanopi garis-garis
        for (let ax = 0; ax < sw; ax += 32) {
          g.rect(sx + ax, -54, Math.min(32, sw - ax), 44).fill((ax / 32) % 2 === 0 ? awning : 0xfbf7f0);
        }
      }
      // Lantai paving pasar
      g.rect(LEFT, FLOOR_Y - 12, WIDTH, FLOOR_HEIGHT).fill(0xb9a892);
      for (let py = FLOOR_Y - 12; py < FLOOR_Y + 300; py += 36) {
        g.moveTo(LEFT, py).lineTo(LEFT + WIDTH, py).stroke({ color: 0x998974, width: 2 });
      }
      break;
    }

    case 'warung': {
      // Langit senja hangat
      g.rect(LEFT, TOP, WIDTH, SKY_HEIGHT).fill(0x2d3561);
      g.rect(LEFT, -110, WIDTH, 310).fill(0x6a4e77);
      g.rect(LEFT, 30, WIDTH, 165).fill(0xbe6d58);
      g.circle(-280, -210, 26).fill(0xfae8a2);
      // Warung utama
      g.rect(-295, -52, 590, 240).fill(0x8c5835).stroke({ color: 0x5c371f, width: 4 });
      g.rect(-275, -18, 550, 128).fill(0xf2d29b);
      // Menu papan tulis
      g.roundRect(140, 0, 118, 86, 4).fill(0x2a332d).stroke({ color: 0x593822, width: 5 });
      g.rect(156, 18, 72, 6).fill(0xebe6dc);
      g.rect(156, 36, 58, 5).fill(0xebe6dc);
      g.rect(156, 52, 66, 5).fill(0xebe6dc);
      // Kanopi belang
      for (let ax = -325; ax < 325; ax += 44) {
        g.rect(ax, -96, 44, 48).fill(Math.floor((ax + 325) / 44) % 2 === 0 ? 0xe36b3b : 0xfbf4e4);
      }
      // Lampu gantung hangat
      for (const lx of [-180, -20, 140]) {
        g.rect(lx - 1, -48, 2, 24).fill(0x3a2a1e);
        g.circle(lx, -18, 12).fill(0xfff1a6);
        g.circle(lx, -18, 36).fill({ color: 0xffd166, alpha: 0.22 });
      }
      // Meja counter depan & bangku
      g.rect(-305, 108, 610, 16).fill(0xb87b4a);
      g.rect(-295, 124, 590, 66).fill(0x6e4327);
      for (const bx of [-160, -20, 120]) {
        g.rect(bx - 22, 152, 44, 10).fill(0xd96b43);
        g.rect(bx - 16, 162, 6, 30).fill(0x4a2e1a);
        g.rect(bx + 10, 162, 6, 30).fill(0x4a2e1a);
      }
      // Jalan malam depan warung
      g.rect(LEFT, FLOOR_Y - 2, WIDTH, FLOOR_HEIGHT).fill(0x363230);
      break;
    }

    case 'kelas': {
      // Dinding kelas krem
      g.rect(LEFT, TOP, WIDTH, SKY_HEIGHT).fill(0xeae3cf);
      // Papan tulis hijau besar
      g.roundRect(-245, -185, 490, 210, 6).fill(0x2b6244).stroke({ color: 0x8b623c, width: 14 });
      g.rect(-245, 22, 490, 12).fill(0x6e4a2d);
      g.rect(-190, -140, 120, 6).fill({ color: 0xffffff, alpha: 0.35 });
      g.rect(-190, -118, 185, 5).fill({ color: 0xffffff, alpha: 0.25 });
      g.rect(-190, -98, 145, 5).fill({ color: 0xffffff, alpha: 0.25 });
      // Jam dinding bulat
      g.circle(0, -238, 28).fill(0xffffff).stroke({ color: 0x5f6875, width: 5 });
      g.moveTo(0, -238).lineTo(0, -254).moveTo(0, -238).lineTo(12, -232).stroke({ color: 0x22262e, width: 3 });
      // Jendela kiri
      drawWindow(g, -430, -175, 130, 185, 0xaee0fb, 0xffffff);
      // Pojok bendera
      drawFlag(g, 330, 186, 290);
      drawWoodFloor(g, FLOOR_Y, 0xa8845b, 0x866541, 0xf2ebdc);
      break;
    }

    case 'halaman_sekolah': {
      g.rect(LEFT, TOP, WIDTH, SKY_HEIGHT).fill(0x62b4f0);
      g.rect(LEFT, -140, WIDTH, 340).fill(0xbbe5ff);
      drawCloud(g, -300, -245, 1.0);
      drawCloud(g, 240, -260, 0.9);
      // Gedung sekolah panjang
      g.rect(-460, -86, 920, 232).fill(0xf2e8d5).stroke({ color: 0xd4c7ad, width: 3 });
      g.poly([-490, -86, -420, -162, 420, -162, 490, -86]).fill(0xc94d3d);
      // Pintu utama & jendela berjajar
      g.rect(-44, 42, 88, 104).fill(0x7c5132);
      for (const wx of [-380, -260, -150, 90, 200, 310]) {
        drawWindow(g, wx, -30, 74, 80, 0x9cd2f5, 0xffffff);
      }
      // Tiang bendera Merah Putih
      drawFlag(g, -18, 174, 340);
      // Pohon tepi halaman
      drawTree(g, -410, 168, 0.95);
      drawTree(g, 410, 168, 1.0);
      // Lapangan paving
      g.rect(LEFT, 146, WIDTH, FLOOR_HEIGHT).fill(0xbfc5cc);
      for (let gx = -2000; gx < 2000; gx += 120) {
        g.moveTo(gx, 146).lineTo(gx, 460).stroke({ color: 0xa2a9b2, width: 2 });
      }
      g.rect(LEFT, FLOOR_Y + 90, WIDTH, FLOOR_HEIGHT).fill(0x9aa2ab);
      break;
    }

    case 'taman_kota': {
      g.rect(LEFT, TOP, WIDTH, SKY_HEIGHT).fill(0x6ac0f2);
      g.rect(LEFT, -140, WIDTH, 340).fill(0xc6ebff);
      g.circle(320, -245, 44).fill({ color: 0xfff3b0, alpha: 0.92 });
      drawCloud(g, -340, -235, 1.1);
      drawCloud(g, 110, -265, 0.85);
      // Bukit semak lembut
      g.ellipse(-340, 168, 560, 105).fill(0x5fa84e);
      g.ellipse(380, 170, 580, 110).fill(0x549844);
      // Pohon-pohon rindang
      drawTree(g, -360, 152, 1.2, 0x458e3b, 0x5da94f);
      drawTree(g, 340, 156, 1.12, 0x458e3b, 0x5da94f);
      // Air mancur taman di tengah belakang
      g.ellipse(0, 148, 110, 26).fill(0xc4c9cf);
      g.ellipse(0, 142, 92, 18).fill(0x5fc2e8);
      g.rect(-14, 90, 28, 52).fill(0xb9c0c7);
      g.ellipse(0, 92, 42, 10).fill(0xc8cfd6);
      g.circle(-18, 72, 14).fill({ color: 0xdff7ff, alpha: 0.72 });
      g.circle(18, 72, 14).fill({ color: 0xdff7ff, alpha: 0.72 });
      g.circle(0, 56, 18).fill({ color: 0xeafbff, alpha: 0.85 });
      // Bangku taman kiri
      g.rect(-235, 112, 130, 14).fill(0x8a5b35);
      g.rect(-235, 132, 130, 12).fill(0x754b2b);
      g.rect(-225, 112, 10, 54).fill(0x3a3f47);
      g.rect(-125, 112, 10, 54).fill(0x3a3f47);
      // Lampu taman kanan
      g.rect(196, -12, 8, 174).fill(0x3a404a);
      g.circle(200, -24, 18).fill(0xfdf2b6);
      // Jalur setapak taman + rumput
      g.rect(LEFT, 150, WIDTH, FLOOR_HEIGHT).fill(0x69b052);
      g.rect(LEFT, FLOOR_Y - 12, WIDTH, 96).fill(0xd6c9b2);
      // Bunga kecil
      for (const [fx, fc] of [
        [-300, 0xf2798f],
        [-272, 0xf5c84b],
        [248, 0xf2798f],
        [285, 0xf5c84b],
      ] as const) {
        g.circle(fx, FLOOR_Y - 22, 6).fill(fc);
        g.circle(fx + 14, FLOOR_Y - 16, 5).fill(0xffffff);
      }
      break;
    }

    case 'sawah': {
      g.rect(LEFT, TOP, WIDTH, SKY_HEIGHT).fill(0x74c2f0);
      g.rect(LEFT, -120, WIDTH, 310).fill(0xfce6b8);
      g.circle(-280, -200, 48).fill({ color: 0xfff3b8, alpha: 0.92 });
      drawCloud(g, 190, -250, 1.0);
      drawCloud(g, -90, -220, 0.8);
      // Gunung biru di kejauhan
      g.poly([-560, 110, -200, -170, 160, 110]).fill(0x5b89a6);
      g.poly([40, 110, 320, -130, 620, 110]).fill(0x4e7a96);
      // Terasering sawah hijau bertingkat
      g.ellipse(-260, 148, 720, 96).fill(0x7dbe4a);
      g.ellipse(260, 166, 760, 102).fill(0x68a83e);
      g.ellipse(0, 196, 860, 92).fill(0x539434);
      // Garis pematang sawah
      g.moveTo(-800, 118).quadraticCurveTo(0, 94, 800, 128).stroke({ color: 0x99cc62, width: 5 });
      g.moveTo(-800, 152).quadraticCurveTo(0, 134, 800, 160).stroke({ color: 0x8bc252, width: 5 });
      // Saung kayu kecil di sawah
      g.rect(180, 48, 120, 74).fill(0x8c6239);
      g.rect(192, 66, 96, 46).fill(0x4f351e);
      g.poly([158, 52, 240, -6, 322, 52]).fill(0xb9914b);
      // Pohon kelapa
      drawPalm(g, -350, 142, 1, 0.88);
      drawPalm(g, 370, 146, -1, 0.82);
      // Pematang tanah tempat karakter berdiri
      g.rect(LEFT, FLOOR_Y - 12, WIDTH, FLOOR_HEIGHT).fill(0xa67e4e);
      g.rect(LEFT, FLOOR_Y - 12, WIDTH, 14).fill(0x5ea33c);
      break;
    }

    case 'pantai': {
      g.rect(LEFT, TOP, WIDTH, SKY_HEIGHT).fill(0x5ebdf2);
      g.rect(LEFT, -140, WIDTH, 340).fill(0xc4ecff);
      g.circle(270, -230, 50).fill({ color: 0xfff3a8, alpha: 0.96 });
      drawCloud(g, -300, -230, 1.05);
      drawCloud(g, 40, -255, 0.82);
      // Laut biru + buih ombak
      g.rect(LEFT, 58, WIDTH, 130).fill(0x2496c7);
      g.rect(LEFT, 96, WIDTH, 78).fill(0x3baad6);
      g.moveTo(LEFT, 154).quadraticCurveTo(-220, 140, 0, 156).quadraticCurveTo(220, 170, 480, 152).lineTo(LEFT + WIDTH, 154).lineTo(LEFT + WIDTH, 176).lineTo(LEFT, 176).fill({ color: 0xf4fcff, alpha: 0.85 });
      // Perahu layar kecil di cakrawala
      g.poly([-110, 82, -46, 82, -58, 96, -98, 96]).fill(0x7c4e2d);
      g.poly([-78, 80, -78, 28, -48, 76]).fill(0xffffff);
      // Pasir pantai keemasan
      g.rect(LEFT, 168, WIDTH, FLOOR_HEIGHT).fill(0xf2d89b);
      g.rect(LEFT, FLOOR_Y + 60, WIDTH, FLOOR_HEIGHT).fill(0xdfbe77);
      // Pohon kelapa miring
      drawPalm(g, -330, FLOOR_Y + 2, 1, 1.05);
      // Payung pantai belang
      g.rect(226, 36, 8, 156).fill(0xe4e8ed);
      g.poly([138, 56, 230, -2, 322, 56]).fill(0xe05843);
      g.poly([184, 56, 230, -2, 276, 56]).fill(0xffffff);
      g.poly([214, 56, 230, -2, 246, 56]).fill(0xe05843);
      break;
    }

    case 'hutan': {
      g.rect(LEFT, TOP, WIDTH, SKY_HEIGHT + FLOOR_HEIGHT).fill(0x2d5c3b);
      // Sinar matahari menembus kanopi
      g.poly([-300, -340, -140, -340, 20, 192, -160, 192]).fill({ color: 0xdff5aa, alpha: 0.14 });
      g.poly([60, -340, 180, -340, 320, 192, 170, 192]).fill({ color: 0xdff5aa, alpha: 0.12 });
      // Batang pohon belakang
      const backTrunks = [-430, -240, -60, 140, 330];
      for (const tx of backTrunks) {
        g.rect(tx - 16, -340, 32, 540).fill(0x4a3b2a);
      }
      // Kanopi daun berlapis
      for (let cx = -560; cx <= 560; cx += 160) {
        g.circle(cx, -250, 130).fill(0x3a7344);
        g.circle(cx + 80, -290, 120).fill(0x4d8c52);
      }
      // Batang pohon besar sisi kiri & kanan
      g.rect(-460, -340, 62, 540).fill(0x5d442b);
      g.rect(395, -340, 68, 540).fill(0x5d442b);
      // Semak pakis depan belakang
      g.ellipse(-260, 168, 170, 58).fill(0x478a4a);
      g.ellipse(260, 168, 185, 62).fill(0x3d7b41);
      g.ellipse(0, 178, 220, 46).fill(0x4e944e);
      // Tanah hutan berlumut + jamur merah kecil
      g.rect(LEFT, FLOOR_Y - 12, WIDTH, FLOOR_HEIGHT).fill(0x4b6b3a);
      g.rect(LEFT, FLOOR_Y + 34, WIDTH, FLOOR_HEIGHT).fill(0x5c4329);
      for (const mx of [-240, 210]) {
        g.rect(mx - 4, FLOOR_Y - 22, 8, 16).fill(0xf3ebd8);
        g.ellipse(mx, FLOOR_Y - 24, 14, 9).fill(0xd94b4b);
        g.circle(mx - 4, FLOOR_Y - 26, 2.2).fill(0xffffff);
        g.circle(mx + 5, FLOOR_Y - 24, 1.8).fill(0xffffff);
      }
      break;
    }

    case 'night': {
      g.rect(LEFT, TOP, WIDTH, SKY_HEIGHT + FLOOR_HEIGHT).fill(0x161f3b);
      g.circle(0, -40, 620).fill({ color: 0x263561, alpha: 0.55 });
      for (let i = 0; i < 64; i++) {
        const sx = -1200 + ((i * 211 + 41) % 2400);
        const sy = -700 + ((i * 97 + 17) % 720);
        const sr = i % 3 === 0 ? 2.6 : 1.6;
        g.circle(sx, sy, sr).fill({ color: 0xfcf6dc, alpha: 0.8 });
      }
      g.circle(320, -240, 38).fill(0xfae8a2);
      g.circle(332, -248, 33).fill(0x1a2444);
      g.ellipse(-380, FLOOR_Y + 8, 660, 115).fill(0x1c2840);
      g.ellipse(420, FLOOR_Y + 14, 720, 128).fill(0x141d30);
      g.rect(LEFT, FLOOR_Y - 4, WIDTH, FLOOR_HEIGHT).fill(0x111827);
      break;
    }

    case 'studio':
    default: {
      g.rect(LEFT, TOP, WIDTH, SKY_HEIGHT + FLOOR_HEIGHT).fill(0x121418);
      g.circle(0, -60, 520).fill({ color: 0x1d222c, alpha: 0.55 });
      break;
    }
  }
}

import type {
  ActionId,
  BackgroundId,
  ExpressionId,
  JointPose,
  PuppetCharacter,
  StudioProject,
} from '../types';

export interface BackgroundMeta {
  id: BackgroundId;
  label: string;
  skyTop: string;
  skyBottom: string;
  horizon: string;
  ground: string;
  accent: string;
  isNight?: boolean;
  propType: 'market' | 'house' | 'office' | 'night' | 'field' | 'school' | 'clinic' | 'stage' | 'river';
}

export const DEFAULT_POSE: JointPose = {
  headRot: 0,
  torsoRot: 0,
  leftArmRot: 0.2,
  rightArmRot: -0.2,
  leftLegRot: 0,
  rightLegRot: 0,
};

export const EXPRESSION_LIST: { id: ExpressionId; label: string }[] = [
  { id: 'normal', label: 'Normal' },
  { id: 'senang', label: 'Senang' },
  { id: 'tertawa', label: 'Tertawa' },
  { id: 'marah', label: 'Marah' },
  { id: 'terkejut', label: 'Terkejut' },
  { id: 'sedih', label: 'Sedih' },
  { id: 'bingung', label: 'Bingung' },
  { id: 'berpikir', label: 'Berpikir' },
  { id: 'takut', label: 'Takut' },
  { id: 'bangga', label: 'Bangga' },
  { id: 'malu', label: 'Malu' },
];

export const ACTION_LIST: { id: ActionId; label: string }[] = [
  { id: 'diam', label: 'Diam' },
  { id: 'melambai', label: 'Melambai' },
  { id: 'berjalan', label: 'Berjalan' },
  { id: 'menunjuk', label: 'Menunjuk' },
  { id: 'tepuk_tangan', label: 'Tepuk Tangan' },
  { id: 'melompat', label: 'Melompat' },
  { id: 'duduk', label: 'Duduk' },
  { id: 'mengangguk', label: 'Mengangguk' },
  { id: 'menggeleng', label: 'Menggeleng' },
  { id: 'gemetar', label: 'Gemetar' },
  { id: 'bersorak', label: 'Bersorak' },
];

export const GEMINI_VOICES: { id: 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr'; label: string }[] = [
  { id: 'Puck', label: 'Puck (Pria Ceria)' },
  { id: 'Charon', label: 'Charon (Pria Berat)' },
  { id: 'Fenrir', label: 'Fenrir (Pria Tegas)' },
  { id: 'Kore', label: 'Kore (Wanita Lembut)' },
  { id: 'Zephyr', label: 'Zephyr (Wanita Ringan)' },
];

export const BACKGROUNDS: BackgroundMeta[] = [
  { id: 'ruang_tamu', label: 'Ruang Tamu', skyTop: '#f1e4cf', skyBottom: '#e5d1b2', horizon: '#b89468', ground: '#8c6b48', accent: '#c95c3c', propType: 'house' },
  { id: 'depan_rumah', label: 'Depan Rumah', skyTop: '#6ec0f5', skyBottom: '#cbe9fb', horizon: '#8bbf6a', ground: '#789b55', accent: '#d96b43', propType: 'house' },
  { id: 'teras_rumah', label: 'Teras Rumah', skyTop: '#7cc7f7', skyBottom: '#d9f0fc', horizon: '#a68d6c', ground: '#8b7355', accent: '#d98a3c', propType: 'house' },
  { id: 'pasar', label: 'Pasar', skyTop: '#78c3f2', skyBottom: '#e4f0d8', horizon: '#d6a45c', ground: '#7b746a', accent: '#e04f3e', propType: 'market' },
  { id: 'minimarket', label: 'Depan Minimarket', skyTop: '#79c2f4', skyBottom: '#e8f3fc', horizon: '#cfd7e0', ground: '#5c6370', accent: '#e24646', propType: 'market' },
  { id: 'warteg', label: 'Warteg', skyTop: '#f5dc9d', skyBottom: '#e8c47a', horizon: '#b97e48', ground: '#7d5a3b', accent: '#2f9c73', propType: 'market' },
  { id: 'warung_kopi_malam', label: 'Warung Kopi Malam', skyTop: '#161b2f', skyBottom: '#2b3554', horizon: '#3f3224', ground: '#2a241f', accent: '#f5a623', isNight: true, propType: 'night' },
  { id: 'pos_ronda_malam', label: 'Pos Ronda Malam', skyTop: '#0f1626', skyBottom: '#22314a', horizon: '#24332a', ground: '#262b26', accent: '#f3b744', isNight: true, propType: 'night' },
  { id: 'kuburan_malam', label: 'Kuburan Malam', skyTop: '#0c1020', skyBottom: '#20263a', horizon: '#1e2c26', ground: '#1a241e', accent: '#9bb5d6', isNight: true, propType: 'night' },
  { id: 'jalan_kampung', label: 'Jalan Kampung', skyTop: '#76c6f5', skyBottom: '#d7f1ff', horizon: '#7bb55c', ground: '#6d706a', accent: '#e69f43', propType: 'house' },
  { id: 'sawah', label: 'Sawah & Gubuk', skyTop: '#64bcf2', skyBottom: '#d4f2db', horizon: '#6eb84e', ground: '#82bf4d', accent: '#b8834b', propType: 'field' },
  { id: 'dapur', label: 'Dapur', skyTop: '#e7edf0', skyBottom: '#d4dfe6', horizon: '#8ca1b0', ground: '#7b8791', accent: '#e3774c', propType: 'house' },
  { id: 'kamar_tidur', label: 'Kamar Tidur', skyTop: '#d7d2ef', skyBottom: '#ebe6f7', horizon: '#9385b8', ground: '#8c6e55', accent: '#6b8bd6', propType: 'house' },
  { id: 'kantor', label: 'Kantor', skyTop: '#dbe7f3', skyBottom: '#edf3f8', horizon: '#90a4b8', ground: '#5e6b78', accent: '#3d79c4', propType: 'office' },
  { id: 'kantor_kelurahan', label: 'Kantor Kelurahan', skyTop: '#cde6dc', skyBottom: '#e7f4ee', horizon: '#6c9d89', ground: '#6f7975', accent: '#d6a03b', propType: 'office' },
  { id: 'bengkel', label: 'Bengkel Motor', skyTop: '#d9d4cb', skyBottom: '#c0b8ac', horizon: '#6b675e', ground: '#4e4f52', accent: '#e0533c', propType: 'market' },
  { id: 'depan_sekolah', label: 'Depan Sekolah', skyTop: '#6cc0f5', skyBottom: '#daf2ff', horizon: '#e6d8a2', ground: '#8c9487', accent: '#d9534f', propType: 'school' },
  { id: 'dalam_kelas', label: 'Dalam Kelas', skyTop: '#f3ebd8', skyBottom: '#e6dac0', horizon: '#5b7d5e', ground: '#9c7853', accent: '#3c6e47', propType: 'school' },
  { id: 'puskesmas', label: 'Puskesmas', skyTop: '#d9f2ee', skyBottom: '#eefaf8', horizon: '#65b5a8', ground: '#7f9995', accent: '#2c9d8f', propType: 'clinic' },
  { id: 'apotek', label: 'Apotek', skyTop: '#e0f0fa', skyBottom: '#f2f9fd', horizon: '#6aa4c9', ground: '#889aa8', accent: '#26a66a', propType: 'clinic' },
  { id: 'tenda_nikahan', label: 'Tenda Nikahan', skyTop: '#f9e3ea', skyBottom: '#f7d4df', horizon: '#e2a3b6', ground: '#9e7c85', accent: '#d9486b', propType: 'stage' },
  { id: 'panggung_dangdut', label: 'Panggung Dangdut', skyTop: '#24143a', skyBottom: '#4e1d63', horizon: '#d94299', ground: '#2a1d33', accent: '#f7c948', isNight: true, propType: 'stage' },
  { id: 'sungai', label: 'Sungai', skyTop: '#6bc4f7', skyBottom: '#cfeeff', horizon: '#5aa656', ground: '#4e9bd9', accent: '#488844', propType: 'river' },
  { id: 'halaman_musholla', label: 'Halaman Musholla', skyTop: '#75c4f0', skyBottom: '#d7f2e7', horizon: '#6eab70', ground: '#8f9b86', accent: '#299c6b', propType: 'school' },
  { id: 'lapangan', label: 'Lapangan Kampung', skyTop: '#65b9f2', skyBottom: '#d2f0ff', horizon: '#64a84c', ground: '#5e9f48', accent: '#f0b93b', propType: 'field' },
];

export const BACKGROUND_MAP = new Map<BackgroundId, BackgroundMeta>(BACKGROUNDS.map((b) => [b.id, b]));

export const DEFAULT_CHARACTER_TEMPLATES: Omit<PuppetCharacter, 'pose' | 'expression' | 'action' | 'visible' | 'x' | 'y' | 'scale' | 'flipX'>[] = [
  { id: 'budi', name: 'Budi', role: 'Warga', voice: 'Puck', accent: 'betawi', skinColor: '#f2c19c', outfitColor: '#3b82f6', pantsColor: '#334155', accentColor: '#f59e0b', hairColor: '#231f20', styleTag: 'default' },
  { id: 'sari', name: 'Sari', role: 'Warga', voice: 'Kore', accent: 'sunda', skinColor: '#f5cbb0', outfitColor: '#ec4899', pantsColor: '#475569', accentColor: '#fde047', hairColor: '#2c1e1a', styleTag: 'hijab' },
  { id: 'pak_darma', name: 'Pak Darma', role: 'Pak RT', voice: 'Charon', accent: 'jawa', skinColor: '#e2ae88', outfitColor: '#a16207', pantsColor: '#1f2937', accentColor: '#f8fafc', hairColor: '#4b5563', styleTag: 'peci' },
  { id: 'dokter', name: 'Dokter', role: 'Medis', voice: 'Zephyr', accent: 'neutral', skinColor: '#f3c6a5', outfitColor: '#f1f5f9', pantsColor: '#334155', accentColor: '#14b8a6', hairColor: '#1e293b', styleTag: 'doctor' },
  { id: 'ojol', name: 'Driver Ojol', role: 'Ojol', voice: 'Puck', accent: 'betawi', skinColor: '#e8b38a', outfitColor: '#16a34a', pantsColor: '#1f2937', accentColor: '#facc15', hairColor: '#1f2937', styleTag: 'cap' },
  { id: 'polisi', name: 'Polisi', role: 'Aparat', voice: 'Fenrir', accent: 'batak', skinColor: '#e5b18c', outfitColor: '#854d0e', pantsColor: '#451a03', accentColor: '#facc15', hairColor: '#1c1917', styleTag: 'police' },
  { id: 'koki', name: 'Koki', role: 'Koki', voice: 'Puck', accent: 'minang', skinColor: '#efbe9a', outfitColor: '#f8fafc', pantsColor: '#1e293b', accentColor: '#ef4444', hairColor: '#262626', styleTag: 'chef' },
  { id: 'pocong', name: 'Pocong', role: 'Horor Lucu', voice: 'Charon', accent: 'jawa', skinColor: '#d1fae5', outfitColor: '#e2e8f0', pantsColor: '#cbd5e1', accentColor: '#94a3b8', hairColor: '#0f172a', styleTag: 'ghost' },
  { id: 'dewi', name: 'Dewi', role: 'Warga', voice: 'Kore', accent: 'bali', skinColor: '#f6ceb2', outfitColor: '#8b5cf6', pantsColor: '#334155', accentColor: '#f472b6', hairColor: '#1e1b2e', styleTag: 'default' },
  { id: 'raka', name: 'Raka', role: 'Anak Muda', voice: 'Puck', accent: 'makassar', skinColor: '#e8b48e', outfitColor: '#f97316', pantsColor: '#1e3a8a', accentColor: '#38bdf8', hairColor: '#18181b', styleTag: 'cap' },
  { id: 'tukang_bakso', name: 'Tukang Bakso', role: 'Pedagang', voice: 'Charon', accent: 'madura', skinColor: '#e1ab82', outfitColor: '#dc2626', pantsColor: '#374151', accentColor: '#fef08a', hairColor: '#27272a', styleTag: 'cap' },
  { id: 'sunny', name: 'Sunny', role: 'Maskot', voice: 'Zephyr', accent: 'papua', skinColor: '#f8d2b0', outfitColor: '#eab308', pantsColor: '#0ea5e9', accentColor: '#f97316', hairColor: '#78350f', styleTag: 'default' },
];

export function createCharacterInstance(
  templateId: string,
  overrides: Partial<PuppetCharacter> = {},
): PuppetCharacter {
  const tpl =
    DEFAULT_CHARACTER_TEMPLATES.find((c) => c.id === templateId) ?? DEFAULT_CHARACTER_TEMPLATES[0];
  return {
    ...tpl,
    id: overrides.id ?? `${tpl.id}-${Math.random().toString(36).slice(2, 6)}`,
    x: 0.5,
    y: 0.62,
    scale: 1,
    flipX: false,
    pose: { ...DEFAULT_POSE },
    expression: 'normal',
    action: 'diam',
    visible: true,
    ...overrides,
  };
}

export const INITIAL_SCRIPT_TEXT = `latar: warung kopi malam
shot: wide
Budi: "Pak Darma, katanya harga kopi naik gara-gara wifi lambat?"
Sari: "Lah, hubungannya apa coba, Bud?"
shot: closeup
Pak Darma: "Begini ya, kalau wifi lambat yang minum kopi makin lama duduknya!"
kartu tips: Logika Warung Kopi | Pesan secukupnya, ngobrol seperlunya, jangan lupa bayar bon.
Budi: "Pantesan tagihan saya panjang banget, Pak!"
kartu: tutup`;

export function createDefaultProject(): StudioProject {
  return {
    id: 'default-studio-project',
    title: 'Episode Perdana Warung Kopi',
    aspectRatio: '16:9',
    backgroundId: 'warung_kopi_malam',
    shot: 'wide',
    showSubtitles: true,
    showJoints: true,
    characters: [
      createCharacterInstance('budi', { id: 'budi', x: 0.28, y: 0.65, expression: 'bingung', action: 'menunjuk' }),
      createCharacterInstance('sari', { id: 'sari', x: 0.52, y: 0.65, flipX: true, expression: 'senang', action: 'melambai' }),
      createCharacterInstance('pak_darma', { id: 'pak_darma', x: 0.74, y: 0.64, flipX: true, expression: 'bangga', action: 'berpikir' as never }),
    ].map((c) => (c.action === ('berpikir' as never) ? { ...c, action: 'mengangguk' } : c)),
    scenes: [],
    lines: [],
    scriptText: INITIAL_SCRIPT_TEXT,
    updatedAt: Date.now(),
  };
}

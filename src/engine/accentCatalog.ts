export type AccentId =
  | 'neutral'
  | 'jawa'
  | 'sunda'
  | 'betawi'
  | 'batak'
  | 'minang'
  | 'bali'
  | 'makassar'
  | 'papua'
  | 'madura';

export interface AccentMeta {
  id: AccentId;
  label: string;
  shortLabel: string;
  region: string;
  description: string;
  geminiStylePrompt: string;
  edgeRateOffset: number;
  edgePitchOffset: number;
}

export const ACCENT_CATALOG: AccentMeta[] = [
  {
    id: 'neutral',
    label: 'Indonesia Natural (Netral)',
    shortLabel: 'Netral',
    region: 'Nasional',
    description: 'Tempo percakapan santai Bahasa Indonesia sehari-hari.',
    geminiStylePrompt: 'Natural relaxed conversational Indonesian accent',
    edgeRateOffset: -4,
    edgePitchOffset: 0,
  },
  {
    id: 'jawa',
    label: 'Logat Jawa (Medok Halus)',
    shortLabel: 'Jawa',
    region: 'Jawa Tengah / DIY / Jatim',
    description: 'Intonasi hangat, kalem, dan penekanan medok khas Jawa.',
    geminiStylePrompt: 'Warm Javanese-accented Indonesian (medok), relaxed pacing',
    edgeRateOffset: -8,
    edgePitchOffset: -2,
  },
  {
    id: 'sunda',
    label: 'Logat Sunda (Ceria & Halus)',
    shortLabel: 'Sunda',
    region: 'Jawa Barat',
    description: 'Ayunan nada lembut dan melodi akhir kalimat yang ramah.',
    geminiStylePrompt: 'Soft melodic Sundanese-accented Indonesian, friendly tone',
    edgeRateOffset: -5,
    edgePitchOffset: 4,
  },
  {
    id: 'betawi',
    label: 'Logat Betawi (Ceplas-Ceplos)',
    shortLabel: 'Betawi',
    region: 'Jakarta',
    description: 'Gaya santai, ekspresif, dan akrab seperti obrolan kampung.',
    geminiStylePrompt: 'Lively expressive Betawi Jakarta-accented Indonesian',
    edgeRateOffset: 4,
    edgePitchOffset: 2,
  },
  {
    id: 'batak',
    label: 'Logat Batak (Tegas & Lantang)',
    shortLabel: 'Batak',
    region: 'Sumatera Utara',
    description: 'Artikulasi mantap, bersemangat, dan penekanan vokal tegas.',
    geminiStylePrompt: 'Bold energetic Batak-accented Indonesian, crisp articulation',
    edgeRateOffset: 5,
    edgePitchOffset: -3,
  },
  {
    id: 'minang',
    label: 'Logat Minang (Dinamis)',
    shortLabel: 'Minang',
    region: 'Sumatera Barat',
    description: 'Irama kalimat mengalir cepat dengan penekanan akhir.',
    geminiStylePrompt: 'Expressive rhythmic Minang-accented Indonesian',
    edgeRateOffset: 2,
    edgePitchOffset: 2,
  },
  {
    id: 'bali',
    label: 'Logat Bali (Renya & Ritmis)',
    shortLabel: 'Bali',
    region: 'Bali',
    description: 'Pelafalan t/d tegas dan nada ringan yang bersahabat.',
    geminiStylePrompt: 'Friendly rhythmic Balinese-accented Indonesian',
    edgeRateOffset: -2,
    edgePitchOffset: 3,
  },
  {
    id: 'makassar',
    label: 'Logat Makassar (Cepat & Ramah)',
    shortLabel: 'Makassar',
    region: 'Sulawesi Selatan',
    description: 'Tempo agak cepat dengan tekanan konsonan yang hidup.',
    geminiStylePrompt: 'Warm brisk Makassar-accented Indonesian',
    edgeRateOffset: 6,
    edgePitchOffset: 1,
  },
  {
    id: 'papua',
    label: 'Logat Papua (Hangat & Jujur)',
    shortLabel: 'Papua',
    region: 'Papua',
    description: 'Nada lepas, ceria, dan ritme bicara yang santai.',
    geminiStylePrompt: 'Cheerful warm Papuan-accented Indonesian, natural pace',
    edgeRateOffset: -3,
    edgePitchOffset: 2,
  },
  {
    id: 'madura',
    label: 'Logat Madura (Mantap)',
    shortLabel: 'Madura',
    region: 'Madura / Jatim',
    description: 'Intonasi tegas dan ritme khas untuk karakter komedi.',
    geminiStylePrompt: 'Distinctive sturdy Madurese-accented Indonesian',
    edgeRateOffset: -2,
    edgePitchOffset: -3,
  },
];

const ACCENT_MAP = new Map<AccentId, AccentMeta>(ACCENT_CATALOG.map((item) => [item.id, item]));

export function normalizeAccentId(input: unknown): AccentId {
  if (typeof input !== 'string') return 'neutral';
  const cleaned = input.trim().toLowerCase() as AccentId;
  return ACCENT_MAP.has(cleaned) ? cleaned : 'neutral';
}

export function getAccentMeta(input: unknown): AccentMeta {
  const id = normalizeAccentId(input);
  return ACCENT_MAP.get(id) ?? ACCENT_CATALOG[0];
}

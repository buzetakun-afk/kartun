import type { AccentId } from './engine/accentCatalog';

export type AspectRatio = '16:9' | '9:16';

export type ExpressionId =
  | 'normal'
  | 'senang'
  | 'tertawa'
  | 'marah'
  | 'terkejut'
  | 'sedih'
  | 'bingung'
  | 'berpikir'
  | 'takut'
  | 'bangga'
  | 'malu';

export type ActionId =
  | 'diam'
  | 'melambai'
  | 'berjalan'
  | 'menunjuk'
  | 'tepuk_tangan'
  | 'melompat'
  | 'duduk'
  | 'mengangguk'
  | 'menggeleng'
  | 'gemetar'
  | 'bersorak';

export type ShotId = 'auto' | 'wide' | 'medium' | 'closeup' | 'samping' | 'atas';

export type GeminiVoice = 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr';

export type BackgroundId =
  | 'pasar'
  | 'minimarket'
  | 'depan_rumah'
  | 'ruang_tamu'
  | 'kamar_tidur'
  | 'kantor'
  | 'kantor_kelurahan'
  | 'warung_kopi_malam'
  | 'pos_ronda_malam'
  | 'jalan_kampung'
  | 'sawah'
  | 'dapur'
  | 'teras_rumah'
  | 'warteg'
  | 'bengkel'
  | 'depan_sekolah'
  | 'dalam_kelas'
  | 'puskesmas'
  | 'apotek'
  | 'kuburan_malam'
  | 'tenda_nikahan'
  | 'panggung_dangdut'
  | 'sungai'
  | 'halaman_musholla'
  | 'lapangan';

export interface JointPose {
  headRot: number;
  torsoRot: number;
  leftArmRot: number;
  rightArmRot: number;
  leftLegRot: number;
  rightLegRot: number;
}

export interface PuppetSliceRegion {
  part: 'head' | 'torso' | 'leftArm' | 'rightArm' | 'leftLeg' | 'rightLeg';
  x: number; // normalized 0..1
  y: number;
  w: number;
  h: number;
}

export interface PuppetCharacter {
  id: string;
  name: string;
  role: string;
  voice: GeminiVoice;
  accent: AccentId;
  skinColor: string;
  outfitColor: string;
  pantsColor: string;
  accentColor: string;
  hairColor: string;
  styleTag?: 'hijab' | 'peci' | 'cap' | 'police' | 'doctor' | 'chef' | 'ghost' | 'animal' | 'default';
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  scale: number;
  flipX: boolean;
  pose: JointPose;
  expression: ExpressionId;
  action: ActionId;
  visible: boolean;
  customPngDataUrl?: string;
  slices?: PuppetSliceRegion[];
}

export interface InfoCardState {
  category: string;
  title: string;
  body: string;
}

export interface StoryLineItem {
  id: string;
  sceneId: string;
  kind: 'dialogue' | 'action' | 'card' | 'bg' | 'shot';
  speaker?: string;
  text: string;
  subtitle?: string;
  expression?: ExpressionId;
  action?: ActionId;
  durationSec: number;
  audioDataUrl?: string;
  audioMimeType?: string;
  backgroundId?: BackgroundId;
  shot?: ShotId;
  card?: InfoCardState | null;
}

export interface SceneGroup {
  id: string;
  title: string;
  backgroundId: BackgroundId;
  shot: ShotId;
  durationSec: number;
}

export interface IdeaItem {
  id: string;
  title: string;
  premise: string;
  formula: string;
  background: BackgroundId;
  tone: string;
}

export interface AudioDirectorSegment {
  id: string;
  start: number;
  end: number;
  kind: 'dialogue' | 'music' | 'sfx' | 'silence';
  speaker: string;
  text: string;
  event: string;
  emotion: string;
  visual: string;
}

export interface AudioDirectorResult {
  summary: string;
  durationSec: number;
  segments: AudioDirectorSegment[];
  scriptText: string;
  notes: string[];
}

export interface StudioProject {
  id: string;
  title: string;
  aspectRatio: AspectRatio;
  backgroundId: BackgroundId;
  shot: ShotId;
  showSubtitles: boolean;
  showJoints: boolean;
  characters: PuppetCharacter[];
  scenes: SceneGroup[];
  lines: StoryLineItem[];
  scriptText: string;
  updatedAt: number;
}

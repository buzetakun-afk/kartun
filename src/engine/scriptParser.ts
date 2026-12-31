import { BACKGROUNDS } from './catalog';
import type { ActionId, BackgroundId, ExpressionId, SceneGroup, ShotId, StoryLineItem } from '../types';

const BG_ALIASES: Record<string, BackgroundId> = {
  'pasar': 'pasar',
  'minimarket': 'minimarket',
  'depan minimarket': 'minimarket',
  'depan rumah': 'depan_rumah',
  'ruang tamu': 'ruang_tamu',
  'kamar tidur': 'kamar_tidur',
  'kantor': 'kantor',
  'kantor kelurahan': 'kantor_kelurahan',
  'warung kopi malam': 'warung_kopi_malam',
  'pos ronda malam': 'pos_ronda_malam',
  'jalan kampung': 'jalan_kampung',
  'sawah': 'sawah',
  'sawah dan gubuk': 'sawah',
  'dapur': 'dapur',
  'teras rumah': 'teras_rumah',
  'warteg': 'warteg',
  'bengkel': 'bengkel',
  'bengkel motor': 'bengkel',
  'depan sekolah': 'depan_sekolah',
  'dalam kelas': 'dalam_kelas',
  'puskesmas': 'puskesmas',
  'apotek': 'apotek',
  'kuburan malam': 'kuburan_malam',
  'tenda nikahan': 'tenda_nikahan',
  'panggung dangdut': 'panggung_dangdut',
  'sungai': 'sungai',
  'halaman musholla': 'halaman_musholla',
  'lapangan': 'lapangan',
  'lapangan kampung': 'lapangan',
};

const VALID_SHOTS = new Set<ShotId>(['auto', 'wide', 'medium', 'closeup', 'samping', 'atas']);

function matchBackground(raw: string): BackgroundId {
  const key = raw.toLowerCase().trim().replace(/_/g, ' ');
  if (BG_ALIASES[key]) return BG_ALIASES[key];
  const exact = BACKGROUNDS.find((b) => b.id === raw.toLowerCase().trim() || b.label.toLowerCase() === key);
  if (exact) return exact.id;
  const fuzzy = BACKGROUNDS.find((b) => key.includes(b.label.toLowerCase()) || b.id.replace(/_/g, ' ').includes(key));
  return fuzzy ? fuzzy.id : 'ruang_tamu';
}

function inferExpression(text: string): ExpressionId {
  const lower = text.toLowerCase();
  if (/haha|wkwk|hehe|lucu|ngakak/.test(lower)) return 'tertawa';
  if (/marah|kesal|awas|nyebelin|!{2,}/.test(lower)) return 'marah';
  if (/kaget|hah|astaga|waduh|kok bisa/.test(lower)) return 'terkejut';
  if (/sedih|maaf|nangis|capek/.test(lower)) return 'sedih';
  if (/bingung|apa ya|gimana|lah/.test(lower)) return 'bingung';
  if (/takut|hantu|serem|pocong/.test(lower)) return 'takut';
  if (/hebat|mantap|keren|siap|betul/.test(lower)) return 'bangga';
  if (/\?/.test(lower)) return 'berpikir';
  return 'senang';
}

function inferAction(text: string): ActionId {
  const lower = text.toLowerCase();
  if (/halo|hai|selamat|dadah/.test(lower)) return 'melambai';
  if (/tunjuk|lihat|itu|sana/.test(lower)) return 'menunjuk';
  if (/jalan|pergi|berangkat|datang/.test(lower)) return 'berjalan';
  if (/tepuk|hebat|mantap/.test(lower)) return 'tepuk_tangan';
  if (/lompat|hore|yeay|seru/.test(lower)) return 'melompat';
  if (/takut|gemetar|dingin/.test(lower)) return 'gemetar';
  if (/tidak|jangan|bukan|enggak/.test(lower)) return 'menggeleng';
  return 'mengangguk';
}

export function estimateDurationSec(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(2.2, Math.min(12, Number((1.4 + words * 0.42).toFixed(1))));
}

export function parseScriptToStoryboard(
  scriptText: string,
  previousLines: StoryLineItem[] = [],
): { scenes: SceneGroup[]; lines: StoryLineItem[] } {
  const prevAudioByKey = new Map<string, { audioDataUrl?: string; audioMimeType?: string }>();
  for (const l of previousLines) {
    if (l.audioDataUrl) {
      prevAudioByKey.set(`${(l.speaker || '').toLowerCase()}|${l.text.trim()}`, {
        audioDataUrl: l.audioDataUrl,
        audioMimeType: l.audioMimeType,
      });
    }
  }

  const rawLines = scriptText
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  const scenes: SceneGroup[] = [];
  const lines: StoryLineItem[] = [];
  let currentBg: BackgroundId = 'ruang_tamu';
  let currentShot: ShotId = 'wide';

  const ensureScene = (title?: string): SceneGroup => {
    if (scenes.length === 0) {
      const bgLabel = BACKGROUNDS.find((b) => b.id === currentBg)?.label ?? currentBg;
      const sc: SceneGroup = {
        id: `scene-1`,
        title: title || `Adegan 1: ${bgLabel}`,
        backgroundId: currentBg,
        shot: currentShot,
        durationSec: 0,
      };
      scenes.push(sc);
    }
    return scenes[scenes.length - 1];
  };

  rawLines.forEach((raw, idx) => {
    const id = `line-${idx + 1}`;
    const bgMatch = raw.match(/^latar\s*:\s*(.+)$/i);
    if (bgMatch) {
      currentBg = matchBackground(bgMatch[1]);
      const bgLabel = BACKGROUNDS.find((b) => b.id === currentBg)?.label ?? currentBg;
      scenes.push({
        id: `scene-${scenes.length + 1}`,
        title: `Adegan ${scenes.length + 1}: ${bgLabel}`,
        backgroundId: currentBg,
        shot: currentShot,
        durationSec: 0,
      });
      return;
    }

    const shotMatch = raw.match(/^shot\s*:\s*([a-zA-Z]+)$/i);
    if (shotMatch) {
      const s = shotMatch[1].toLowerCase() as ShotId;
      currentShot = VALID_SHOTS.has(s) ? s : 'wide';
      const sc = ensureScene();
      sc.shot = currentShot;
      lines.push({
        id,
        sceneId: sc.id,
        kind: 'shot',
        text: `Kamera: ${currentShot}`,
        shot: currentShot,
        durationSec: 0.4,
      });
      return;
    }

    const closeCardMatch = raw.match(/^kartu\s*:\s*tutup$/i);
    if (closeCardMatch) {
      const sc = ensureScene();
      lines.push({
        id,
        sceneId: sc.id,
        kind: 'card',
        text: 'Tutup kartu penjelasan',
        card: null,
        durationSec: 0.5,
      });
      return;
    }

    const cardMatch = raw.match(/^kartu\s+([^:]+):\s*([^|]+)(?:\|\s*(.+))?$/i);
    if (cardMatch) {
      const sc = ensureScene();
      const category = cardMatch[1].trim();
      const title = cardMatch[2].trim();
      const body = (cardMatch[3] || '').trim();
      const dur = estimateDurationSec(`${title} ${body}`);
      lines.push({
        id,
        sceneId: sc.id,
        kind: 'card',
        text: `${title}${body ? ` — ${body}` : ''}`,
        card: { category, title, body },
        durationSec: dur,
      });
      sc.durationSec = Number((sc.durationSec + dur).toFixed(1));
      return;
    }

    const dialogueMatch = raw.match(/^([^:]{1,36}):\s*["“]?(.+?)["”]?$/);
    if (dialogueMatch) {
      const sc = ensureScene();
      const speaker = dialogueMatch[1].trim();
      const text = dialogueMatch[2].trim();
      const cached = prevAudioByKey.get(`${speaker.toLowerCase()}|${text}`);
      const dur = estimateDurationSec(text);
      lines.push({
        id,
        sceneId: sc.id,
        kind: 'dialogue',
        speaker,
        text,
        subtitle: text,
        expression: inferExpression(text),
        action: inferAction(text),
        durationSec: dur,
        audioDataUrl: cached?.audioDataUrl,
        audioMimeType: cached?.audioMimeType,
      });
      sc.durationSec = Number((sc.durationSec + dur).toFixed(1));
      return;
    }

    const sc = ensureScene();
    const dur = 1.8;
    lines.push({
      id,
      sceneId: sc.id,
      kind: 'action',
      text: raw,
      action: inferAction(raw),
      durationSec: dur,
    });
    sc.durationSec = Number((sc.durationSec + dur).toFixed(1));
  });

  if (scenes.length === 0) {
    ensureScene();
  }
  return { scenes, lines };
}

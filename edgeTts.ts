import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import { getAccentMeta, normalizeAccentId } from './src/engine/accentCatalog.ts';

export interface EdgeTtsResult {
  audioDataUrl: string;
  mimeType: string;
}

const MALE_VOICES = new Set(['Puck', 'Charon', 'Fenrir']);

function pickEdgeVoice(geminiVoice: string, characterId: string): string {
  const id = characterId.toLowerCase();
  const femaleHint = /(sari|dewi|sunny|perawat|dokter|nenek|kuntilanak|ibu|emak|biduan|jamu|pipit)/.test(id);
  const maleHint = /(budi|raka|darma|polisi|tentara|pemadam|satpam|koki|petani|ojol|hakim|kakek|hansip|parkir|kiyai|bakso|bapak|bang|juragan|pengamen|pocong|tuyul)/.test(id);

  if (femaleHint && !maleHint) return 'id-ID-GadisNeural';
  if (maleHint && !femaleHint) return 'id-ID-ArdiNeural';
  return MALE_VOICES.has(geminiVoice) ? 'id-ID-ArdiNeural' : 'id-ID-GadisNeural';
}

function resolveProsody(expression: string, accentId: string): { rate: string; pitch: string } {
  const expr = expression.toLowerCase().trim();
  const accent = getAccentMeta(accentId);
  let rateOffset = accent.edgeRateOffset ?? 0;
  let pitchOffset = accent.edgePitchOffset ?? 0;

  if (/marah|teriak|kaget|terkejut|panik/.test(expr)) {
    rateOffset += 12;
    pitchOffset += 6;
  } else if (/senang|tertawa|bangga|bersorak/.test(expr)) {
    rateOffset += 6;
    pitchOffset += 5;
  } else if (/sedih|malu|lemah|lelah/.test(expr)) {
    rateOffset -= 10;
    pitchOffset -= 4;
  } else if (/takut|gemetar|horor/.test(expr)) {
    rateOffset += 4;
    pitchOffset += 8;
  } else if (/bingung|berpikir/.test(expr)) {
    rateOffset -= 6;
    pitchOffset += 1;
  }

  const fmt = (n: number, unit: string) => (n >= 0 ? `+${Math.round(n)}${unit}` : `${Math.round(n)}${unit}`);
  return {
    rate: fmt(rateOffset, '%'),
    pitch: fmt(pitchOffset, 'Hz'),
  };
}

function collectStreamBuffer(stream: NodeJS.ReadableStream): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    stream.on('data', (chunk: Buffer | Uint8Array | string) => {
      chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : Buffer.from(chunk));
    });
    stream.on('end', () => resolve(Buffer.concat(chunks)));
    stream.on('error', reject);
  });
}

export async function synthesizeEdge(
  text: string,
  voice = 'Puck',
  characterId = '',
  expression = '',
  accentInput: unknown = 'neutral',
): Promise<EdgeTtsResult> {
  const trimmed = text.trim();
  if (!trimmed) {
    throw new Error('Teks dialog kosong.');
  }

  const accent = normalizeAccentId(accentInput);
  const edgeVoice = pickEdgeVoice(voice, characterId);
  const prosody = resolveProsody(expression, accent);

  const tts = new MsEdgeTTS({ connectionTimeoutMs: 10_000, synthesisTimeoutMs: 25_000 });
  try {
    await tts.setMetadata(edgeVoice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
    const { audioStream } = tts.toStream(trimmed, {
      rate: prosody.rate,
      pitch: prosody.pitch,
    });
    const buffer = await collectStreamBuffer(audioStream);
    if (buffer.length === 0) {
      throw new Error('Edge TTS mengembalikan audio kosong.');
    }
    const mimeType = 'audio/mpeg';
    return {
      audioDataUrl: `data:${mimeType};base64,${buffer.toString('base64')}`,
      mimeType,
    };
  } finally {
    try {
      tts.close();
    } catch {
      // Ignore socket close error during cleanup
    }
  }
}

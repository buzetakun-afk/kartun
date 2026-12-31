import 'dotenv/config';
import dotenv from 'dotenv';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { synthesizeEdge } from './edgeTts.ts';
import { getAccentMeta, normalizeAccentId } from './src/engine/accentCatalog.ts';

dotenv.config({ path: '.env.local', override: false });

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const ALLOWED_VOICES = new Set(['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr']);
const ALLOWED_LANGUAGES = new Set(['id-ID', 'en-US']);
const MAX_TEXT_LENGTH = 600;
const MAX_STYLE_LENGTH = 480;

const MISSING_KEY_ERROR =
  'GEMINI_API_KEY belum terbaca di server. Jika menjalankan di localhost, pastikan file .env (bukan .env.txt) ada di folder proyek berisi GEMINI_API_KEY=kunci_anda lalu restart server/JALANKAN-APLIKASI.bat. Jika di AI Studio, tambahkan di Settings > Secrets.';
const INVALID_KEY_ERROR =
  'GEMINI_API_KEY tidak valid atau ditolak. Periksa kembali isi .env lokal (lalu restart server) atau Settings > Secrets di AI Studio.';

const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const textAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const ALLOWED_IDEA_BACKGROUNDS = new Set([
  'pasar', 'minimarket', 'depan_rumah', 'ruang_tamu', 'kamar_tidur',
  'kantor', 'kantor_kelurahan', 'warung_kopi_malam', 'pos_ronda_malam',
  'jalan_kampung', 'sawah', 'dapur', 'teras_rumah', 'warteg', 'bengkel',
  'depan_sekolah', 'dalam_kelas', 'puskesmas', 'apotek', 'kuburan_malam',
  'tenda_nikahan', 'panggung_dangdut', 'sungai', 'halaman_musholla', 'lapangan',
]);
const ALLOWED_IDEA_FORMULAS = new Set([
  'edukasi_shorts', 'edukasi_mitos', 'edukasi_keselamatan', 'edukasi_tanya',
  'ngeles', 'horor_apes', 'salah_paham', 'transformasi', 'pelit_modus',
]);
const ALLOWED_IDEA_TONES = new Set([
  'edukasi_umum', 'edukasi_anak', 'lucu', 'horor_lucu', 'edukasi', 'drama', 'petualangan', 'bebas',
]);

function getStatusCode(err: unknown): number | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const record = err as Record<string, unknown>;
  if (typeof record.status === 'number') return record.status;
  if (typeof record.statusCode === 'number') return record.statusCode;
  if (typeof record.code === 'number') return record.code;
  const nested = record.error;
  if (nested && typeof nested === 'object') {
    const code = (nested as Record<string, unknown>).code;
    if (typeof code === 'number') return code;
  }
  return undefined;
}

function getErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  return String(err ?? '');
}

async function generateTtsWithRetry(params: {
  text: string;
  voice: string;
  language: string;
  style: string;
}) {
  const inputItem: {
    type: 'text';
    text: string;
    annotations?: Array<{ type: 'speech_metadata'; style: string }>;
  } = {
    type: 'text',
    text: params.text,
  };
  if (params.style) {
    inputItem.annotations = [{ type: 'speech_metadata', style: params.style }];
  }

  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return await audioAi.interactions.create({
        model: 'gemini-3.8-flash-lite-tts',
        input: [inputItem],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [{ language: params.language, voice: params.voice }],
        },
        store: false,
      });
    } catch (err) {
      lastError = err;
      const status = getStatusCode(err);
      const isTransient = status === 502 || status === 503 || status === 504;
      if (!isTransient || attempt === 1) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 600));
    }
  }
  throw lastError;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');

  app.post('/api/audio-director', express.json({ limit: '18mb' }), async (req: Request, res: Response) => {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      res.status(503).json({ error: MISSING_KEY_ERROR });
      return;
    }
    const body = req.body && typeof req.body === 'object' ? req.body as Record<string, unknown> : {};
    const audioBase64 = typeof body.audioBase64 === 'string' ? body.audioBase64.trim() : '';
    if (!audioBase64 || audioBase64.length > 17_000_000 || !/^[A-Za-z0-9+/=]+$/.test(audioBase64)) {
      res.status(400).json({ error: 'Data audio kosong, tidak valid, atau terlalu besar. Gunakan audio sekitar 60 detik.' });
      return;
    }
    const rawMime = typeof body.mimeType === 'string' ? body.mimeType.trim().toLowerCase() : 'audio/wav';
    const ALLOWED_AUDIO_MIMES = new Set([
      'audio/wav', 'audio/x-wav', 'audio/mpeg', 'audio/mp3', 'audio/webm', 'audio/ogg', 'audio/mp4', 'audio/m4a',
    ]);
    const mimeType = ALLOWED_AUDIO_MIMES.has(rawMime) ? rawMime : 'audio/wav';

    const requestedDuration =
      typeof body.durationSec === 'number' && Number.isFinite(body.durationSec) && body.durationSec > 0
        ? Math.min(600, body.durationSec)
        : 0;

    const rawUserPrompt = typeof body.userPrompt === 'string' ? body.userPrompt : '';
    const userPrompt = rawUserPrompt
      .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, ' ')
      .trim()
      .slice(0, 4000);

    const rawCharNames = Array.isArray(body.characterNames)
      ? body.characterNames
          .filter((n): n is string => typeof n === 'string')
          .map((n) => n.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 40))
          .filter(Boolean)
          .slice(0, 35)
      : [];

    const officialCharacters =
      rawCharNames.length > 0
        ? rawCharNames.join(', ')
        : 'Sunny, Sari, Budi, Dewi, Raka, Pak Darma, Sapi Moli, Burung Pipit, Ikan Koki, Polisi, Tentara, Dokter, Perawat, Pemadam, Satpam, Guru, Koki, Petani, Pekerja Proyek, Driver Ojol, Hakim, Pedagang, Anak SD, Nenek, Kucing Oren, Pocong, Kuntilanak, Tuyul, Ibu Komplek, Ibu Berkerudung, Bapak Sarung, Biduan Dangdut, Bang Kekar, Anak Muda Gaul, Emak Daster, Pak Hansip, Pengamen, Juragan Kaya, Mbak Jamu, Kakek Kopi, Pak RT, Tukang Parkir, Debt Collector, Kiyai, Tukang Bakso';

    const promptLines = [
      'Analisis audio berbahasa Indonesia ini sebagai sutradara animasi 2D/2.5D dan editor subtitle presisi.',
      requestedDuration > 0
        ? `Durasi audio tepat: ${requestedDuration.toFixed(2)} detik. Semua timestamp start dan end HARUS dalam rentang 0 sampai ${requestedDuration.toFixed(2)} detik.`
        : 'Semua timestamp start dan end dalam detik (gunakan ketelitian 0.1 detik, misalnya 1.2, 4.7).',
      'Dengarkan seluruh audio dari detik 0 sampai selesai. Jangan mengarang dialog yang tidak terdengar.',
      'Pisahkan setiap segmen secara kronologis dan beri field "kind" tepat salah satu dari: "dialogue", "music", "sfx", "silence".',
      '- Gunakan "dialogue" untuk ucapan/percakapan (isi "speaker" dan "text" persis seperti ucapan).',
      '- Gunakan "music" untuk intro musik, bumper, atau musik latar dominan (isi "event" singkat seperti "Musik intro gitar").',
      '- Gunakan "sfx" untuk efek suara penting seperti tepuk tangan, tawa kelas, telepon berdering, pintu, gebrakan, dll (isi "event" singkat).',
      '- Gunakan "silence" hanya untuk jeda dramatis/berpikir yang panjang (>= 0.8 detik) sebelum punchline atau transisi.',
      'Jangan memotong satu kalimat pendek menjadi terlalu banyak potongan kecil. Pastikan start dan end serapat mungkin dengan suara sebenarnya.',
      `Jika nama pembicara tidak jelas gunakan "Pembicara 1", "Pembicara 2", dst. Jika jelas perannya, boleh petakan ke karakter resmi berikut: ${officialCharacters}.`,
      'Latar resmi: pasar, depan minimarket, depan rumah, ruang tamu, kamar tidur, kantor, kantor kelurahan, warung kopi malam, pos ronda malam, jalan kampung, sawah dan gubuk, dapur, teras rumah, warteg, bengkel motor, depan sekolah, dalam kelas, puskesmas, apotek, kuburan malam, tenda nikahan, panggung dangdut, sungai, halaman musholla, lapangan kampung.',
      'emotion: satu kata singkat Bahasa Indonesia (contoh: normal, senang, tertawa, marah, terkejut, sedih, bingung, berpikir, takut, bangga, malu).',
      'visual: arahan gerakan singkat Bahasa Indonesia (contoh: diam, melambai, berjalan, menunjuk, tepuk tangan, melompat, duduk, mengangguk, menggeleng, gemetar, bersorak).',
      'scriptText: naskah parser polos satu baris per adegan, mulai dengan satu baris "latar: <latar resmi>", lalu dialog "Nama: \\"...\\"" dan aksi singkat tanpa timestamp.',
    ];

    if (userPrompt) {
      promptLines.push(
        `PANDUAN PENGGUNA (sesuaikan teks/pembicara/konsep adegan dari pengguna ke timestamp audio asli, tetap prioritaskan apa yang benar-benar terdengar di audio):\n"""${userPrompt}"""`
      );
    }

    promptLines.push('Kembalikan JSON valid saja sesuai skema.');

    try {
      const interaction = await audioAi.interactions.create({
        model: 'gemini-helium',
        input: [
          {
            type: 'audio',
            mime_type: mimeType,
            data: audioBase64,
          },
          {
            type: 'text',
            text: promptLines.join('\n'),
          },
        ],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              summary: { type: 'string' },
              durationSec: { type: 'number' },
              segments: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    start: { type: 'number' },
                    end: { type: 'number' },
                    kind: { type: 'string', enum: ['dialogue', 'music', 'sfx', 'silence'] },
                    speaker: { type: 'string' },
                    text: { type: 'string' },
                    event: { type: 'string' },
                    emotion: { type: 'string' },
                    visual: { type: 'string' },
                  },
                  required: ['start', 'end', 'kind'],
                },
              },
              scriptText: { type: 'string' },
              notes: {
                type: 'array',
                items: { type: 'string' },
              },
            },
            required: ['summary', 'durationSec', 'segments', 'scriptText', 'notes'],
          },
        },
        store: false,
      });
      const raw = interaction.output_text || '';
      const cleaned = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
      const parsed = JSON.parse(cleaned) as Record<string, unknown>;
      if (!parsed || !Array.isArray(parsed.segments)) throw new Error('Format analisis tidak lengkap.');

      const ALLOWED_KINDS = new Set(['dialogue', 'music', 'sfx', 'silence']);
      const maxDur = requestedDuration > 0
        ? requestedDuration
        : typeof parsed.durationSec === 'number' && Number.isFinite(parsed.durationSec) && parsed.durationSec > 0
        ? parsed.durationSec
        : 600;

      const segments = parsed.segments
        .map((item, idx) => {
          if (!item || typeof item !== 'object') return null;
          const seg = item as Record<string, unknown>;
          const startRaw = Number(seg.start);
          const endRaw = Number(seg.end);
          if (!Number.isFinite(startRaw) || !Number.isFinite(endRaw)) return null;
          const start = Math.max(0, Math.min(maxDur, Number(startRaw.toFixed(2))));
          const end = Math.max(start + 0.1, Math.min(maxDur, Number(endRaw.toFixed(2))));
          const kindRaw = typeof seg.kind === 'string' ? seg.kind.toLowerCase().trim() : '';
          const text = typeof seg.text === 'string' ? seg.text.trim().slice(0, 400) : '';
          const event = typeof seg.event === 'string' ? seg.event.trim().slice(0, 140) : '';
          const kind = ALLOWED_KINDS.has(kindRaw)
            ? kindRaw
            : text
            ? 'dialogue'
            : event
            ? 'sfx'
            : 'silence';
          return {
            id: `seg-${idx + 1}-${Math.round(start * 10)}`,
            start,
            end,
            kind,
            speaker: typeof seg.speaker === 'string' ? seg.speaker.trim().slice(0, 60) : '',
            text,
            event,
            emotion: typeof seg.emotion === 'string' ? seg.emotion.trim().slice(0, 40) : '',
            visual: typeof seg.visual === 'string' ? seg.visual.trim().slice(0, 120) : '',
          };
        })
        .filter((s): s is NonNullable<typeof s> => s !== null)
        .sort((a, b) => a.start - b.start);

      res.json({
        summary: typeof parsed.summary === 'string' ? parsed.summary.trim().slice(0, 600) : '',
        durationSec: requestedDuration > 0 ? Number(requestedDuration.toFixed(2)) : Number(maxDur.toFixed(2)),
        segments,
        scriptText: typeof parsed.scriptText === 'string' ? parsed.scriptText.trim().slice(0, 8000) : '',
        notes: Array.isArray(parsed.notes)
          ? parsed.notes.filter((n): n is string => typeof n === 'string').map((n) => n.trim().slice(0, 240)).slice(0, 12)
          : [],
      });
    } catch (err) {
      console.error('[Audio Director error]', getErrorMessage(err));
      const status = getStatusCode(err);
      if (status === 429) res.status(429).json({ error: 'Kuota Gemini sedang penuh. Tunggu sebentar lalu coba lagi.' });
      else if (status === 401 || status === 403) res.status(403).json({ error: INVALID_KEY_ERROR });
      else if (status === 404) res.status(404).json({ error: 'Model analisis audio tidak ditemukan pada konfigurasi API saat ini.' });
      else res.status(502).json({ error: 'Gemini gagal menganalisis audio. Coba lagi atau gunakan Deteksi Cepat (Lokal).' });
    }
  });

  app.post('/api/generate-ideas', express.json({ limit: '64kb' }), async (req: Request, res: Response) => {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      res.status(503).json({ error: MISSING_KEY_ERROR });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
    const rawChars = Array.isArray(body.characters) ? body.characters : [];
    const characters = rawChars
      .map((item) => {
        if (!item || typeof item !== 'object') return null;
        const rec = item as Record<string, unknown>;
        const name = typeof rec.name === 'string'
          ? rec.name.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 40)
          : '';
        const role = typeof rec.role === 'string'
          ? rec.role.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 40)
          : '';
        if (!name) return null;
        return role ? `${name} (${role})` : name;
      })
      .filter((x): x is string => x !== null)
      .slice(0, 8);

    if (characters.length === 0) {
      res.status(400).json({ error: 'Pilih minimal 1 karakter terlebih dahulu.' });
      return;
    }

    const requestedTone =
      typeof body.tone === 'string' && ALLOWED_IDEA_TONES.has(body.tone)
        ? body.tone
        : 'lucu';
    const requestedFormula =
      typeof body.formula === 'string' && (body.formula === 'auto' || ALLOWED_IDEA_FORMULAS.has(body.formula))
        ? body.formula
        : 'auto';
    const customHint = typeof body.hint === 'string'
      ? body.hint.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 120)
      : '';
    const excludeTitles = Array.isArray(body.excludeTitles)
      ? body.excludeTitles
          .filter((t): t is string => typeof t === 'string')
          .map((t) => t.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 80))
          .filter(Boolean)
          .slice(-24)
      : [];
    const nonce = typeof body.nonce === 'number' && Number.isFinite(body.nonce)
      ? Math.floor(Math.abs(body.nonce))
      : Math.floor(Math.random() * 100000);

    const explainerName = typeof body.explainerName === 'string'
      ? body.explainerName.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 40)
      : '';
    const isEdukasiIdea =
      requestedTone === 'edukasi_umum' ||
      requestedTone === 'edukasi_anak' ||
      requestedTone === 'edukasi' ||
      requestedFormula.startsWith('edukasi_');

    const systemInstruction = isEdukasiIdea
      ? [
          `Kamu adalah penulis premis Kartun Edukasi Indonesia 2–3 menit (target: ${requestedTone === 'edukasi_anak' ? 'Anak PAUD/SD' : 'Umum/Dewasa'}) untuk Personal 2D/2.5D Puppet Studio.`,
          'Tugasmu: hasilkan TEPAT 4 ide premis edukasi yang RELEVAN, menyentuh isu nyata, dan enak diikuti.',
          `Setiap ide WAJIB mengikuti alur 3 babak: [Awal konflik/keresahan/isu] -> [Pertengahan perdebatan/kebingungan antar warga] -> [${explainerName || 'Tokoh Penjelas'} datang menjelaskan pakai Kartu Teks Penjelasan (hukum/obat/dalil/peringatan/tips)].`,
          'ATURAN KERAS:',
          '- Semua nama karakter yang diberikan harus berperan logis sesuai profesinya.',
          '- Hindari topik klise atau mengarang nomor pasal/ayat/dosis spesifik di dalam premis.',
          '- Ke-4 ide HARUS beda topik, beda situasi, dan kalau cocok beda latar.',
          '- Jika ada daftar judul yang sudah pernah dipakai, JANGAN ulangi.',
          '- "title": 2–5 kata Bahasa Indonesia yang jelas dan menarik.',
          '- "premise": 1 kalimat padat (20–36 kata) siap dijadikan topik naskah.',
          '- "formula": tepat salah satu dari: edukasi_shorts, edukasi_mitos, edukasi_keselamatan, edukasi_tanya.',
          '- "background": tepat salah satu dari: pasar, minimarket, depan_rumah, ruang_tamu, kamar_tidur, kantor, kantor_kelurahan, warung_kopi_malam, pos_ronda_malam, jalan_kampung, sawah, dapur, teras_rumah, warteg, bengkel, depan_sekolah, dalam_kelas, puskesmas, apotek, kuburan_malam, tenda_nikahan, panggung_dangdut, sungai, halaman_musholla, lapangan.',
          `- "tone": tepat "${requestedTone}".`,
          '- Kembalikan JSON valid sesuai skema.',
        ].join('\n')
      : [
          'Kamu adalah penulis premis sketsa komedi pendek Indonesia (ala Sketsa TransTV / TikTok / YouTube Shorts).',
          'Tugasmu: hasilkan TEPAT 4 ide premis cerita yang BENAR-BENAR BARU, segar, receh-nyambung, dan BIKIN NGAKAK berdasarkan karakter yang dipilih.',
          'Setiap ide WAJIB mengikuti rumus: [Tokoh A & masalah konkret] -> [Eskalasi/ngeles konyol] -> [Twist/callback tajam yang masih 1 topik!].',
          'ATURAN KERAS:',
          '- Semua nama karakter yang diberikan HARUS berperan aktif & logis sesuai profesinya/wujudnya (misal Perawat=tensi/surat sakit/obat, Ojol=orderan/rating/ongkir, Pocong=lompat/tali kafan, Tukang Bakso=kuah/bon).',
          '- DILARANG premis umum/garing seperti "lagi beli kopi", "ketemu hantu seram", "makan bareng", atau twist random (alien, mimpi, agen rahasia).',
          '- Ke-4 ide HARUS beda sudut konflik, beda benda jangkar, dan kalau cocok beda latar juga!',
          '- Jika ada daftar judul yang sudah pernah dipakai, JANGAN ulangi judul, benda jangkar, atau konflik yang mirip.',
          '- "title": 2–5 kata Bahasa Indonesia yang catchy.',
          '- "premise": 1 kalimat padat alami (18–34 kata) langsung siap ditempel jadi topik naskah.',
          '- "formula": tepat salah satu dari: ngeles, horor_apes, salah_paham, transformasi, pelit_modus.',
          '- "background": tepat salah satu dari: pasar, minimarket, depan_rumah, ruang_tamu, kamar_tidur, kantor, kantor_kelurahan, warung_kopi_malam, pos_ronda_malam, jalan_kampung, sawah, dapur, teras_rumah, warteg, bengkel, depan_sekolah, dalam_kelas, puskesmas, apotek, kuburan_malam, tenda_nikahan, panggung_dangdut, sungai, halaman_musholla, lapangan.',
          '- "tone": tepat salah satu dari: lucu, horor_lucu, edukasi, drama, petualangan, bebas (pakai horor_lucu jika formula horor_apes).',
          '- Kembalikan JSON valid sesuai skema.',
        ].join('\n');

    const userLines = [
      `Karakter wajib dipakai: ${characters.join(', ')}`,
      explainerName && isEdukasiIdea ? `Tokoh Penjelas / Ahli utama: ${explainerName}` : '',
      `Preferensi gaya: ${requestedTone}`,
      requestedFormula !== 'auto'
        ? `Prioritaskan formula: ${requestedFormula}`
        : isEdukasiIdea
        ? 'Formula: bebas pilih yang paling cocok (mitos/keselamatan/tanya).'
        : 'Formula: bebas pilih yang paling lucu dan cocok dengan karakter.',
      `Variasi sesi: #${nonce}`,
    ].filter(Boolean);
    if (customHint) {
      userLines.push(`Kata kunci tambahan dari pengguna: "${customHint}"`);
    }
    if (excludeTitles.length > 0) {
      userLines.push(
        `JANGAN ulangi atau bikin yang mirip dengan ide-ide ini: ${excludeTitles.join(' | ')}`
      );
    }

    try {
      const interaction = await textAi.interactions.create({
        model: 'gemini-helium',
        system_instruction: systemInstruction,
        input: userLines.join('\n'),
        generation_config: {
          thinking_level: 'low',
          seed: nonce,
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              ideas: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    title: { type: 'string' },
                    premise: { type: 'string' },
                    formula: {
                      type: 'string',
                      enum: isEdukasiIdea
                        ? ['edukasi_shorts', 'edukasi_mitos', 'edukasi_keselamatan', 'edukasi_tanya']
                        : ['ngeles', 'horor_apes', 'salah_paham', 'transformasi', 'pelit_modus'],
                    },
                    background: { type: 'string' },
                    tone: {
                      type: 'string',
                      enum: ['edukasi_umum', 'edukasi_anak', 'lucu', 'horor_lucu', 'edukasi', 'drama', 'petualangan', 'bebas'],
                    },
                  },
                  required: ['title', 'premise', 'formula', 'background', 'tone'],
                },
              },
            },
            required: ['ideas'],
          },
        },
        store: false,
      });

      const raw = interaction.output_text || '';
      const cleaned = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
      const parsed = JSON.parse(cleaned) as { ideas?: unknown[] };
      if (!parsed || !Array.isArray(parsed.ideas)) {
        throw new Error('Format saran ide AI tidak lengkap.');
      }

      const ideas = parsed.ideas
        .map((item, idx) => {
          if (!item || typeof item !== 'object') return null;
          const rec = item as Record<string, unknown>;
          const title = typeof rec.title === 'string' ? rec.title.trim().slice(0, 64) : '';
          const premise = typeof rec.premise === 'string' ? rec.premise.trim().slice(0, 280) : '';
          if (!title || !premise) return null;
          const formulaRaw = typeof rec.formula === 'string' ? rec.formula.trim() : 'ngeles';
          const formula = ALLOWED_IDEA_FORMULAS.has(formulaRaw) ? formulaRaw : 'ngeles';
          const bgRaw = typeof rec.background === 'string' ? rec.background.trim().toLowerCase() : 'ruang_tamu';
          const background = ALLOWED_IDEA_BACKGROUNDS.has(bgRaw) ? bgRaw : 'ruang_tamu';
          const toneRaw = typeof rec.tone === 'string' ? rec.tone.trim() : 'lucu';
          const tone = ALLOWED_IDEA_TONES.has(toneRaw)
            ? toneRaw
            : formula === 'horor_apes'
            ? 'horor_lucu'
            : 'lucu';
          return {
            id: `ai-${nonce}-${idx + 1}`,
            title,
            premise,
            formula,
            background,
            tone,
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null)
        .slice(0, 4);

      if (ideas.length === 0) {
        throw new Error('AI tidak mengembalikan saran ide.');
      }

      res.json({ ideas });
    } catch (err) {
      console.error('[Generate Ideas error]', getErrorMessage(err));
      const status = getStatusCode(err);
      if (status === 429) {
        res.status(429).json({
          error: 'Kuota Gemini sedang penuh. Tunggu sebentar lalu coba lagi atau gunakan ide cepat.',
        });
      } else if (status === 401 || status === 403) {
        res.status(403).json({ error: INVALID_KEY_ERROR });
      } else if (status === 404) {
        res.status(404).json({
          error: 'Model pembuat ide tidak ditemukan pada konfigurasi API saat ini.',
        });
      } else {
        res.status(502).json({
          error: 'Gagal meracik ide baru dari AI saat ini. Coba klik sekali lagi.',
        });
      }
    }
  });

  app.post('/api/generate-script', express.json({ limit: '160kb' }), async (req: Request, res: Response) => {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      res.status(503).json({ error: MISSING_KEY_ERROR });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
    const rawPrompt = typeof body.promptText === 'string' ? body.promptText.trim() : '';
    if (!rawPrompt) {
      res.status(400).json({ error: 'Prompt naskah tidak boleh kosong.' });
      return;
    }
    if (rawPrompt.length > 65_000) {
      res.status(400).json({ error: 'Prompt naskah terlalu panjang. Kurangi jumlah karakter atau catatan.' });
      return;
    }

    const targetLines =
      typeof body.targetLines === 'number' && Number.isFinite(body.targetLines)
        ? Math.max(8, Math.min(90, Math.round(body.targetLines)))
        : 45;

    const systemInstruction = [
      'Kamu adalah penulis skenario kartun edukasi & sketsa Indonesia sekaligus generator naskah untuk Personal 2D/2.5D Puppet Studio.',
      'Patuhi 100% semua aturan format, karakter resmi, latar resmi, ekspresi resmi, gerakan resmi, kamera hard-cut (shot: closeup/samping/atas/wide/medium/auto), kartu teks penjelasan (kartu hukum/obat/dalil/peringatan/tips: Judul | Isi dan kartu: tutup), cuaca, musik, dan penjaga akurasi di dalam prompt pengguna.',
      'ATURAN KELUARAN MUTLAK:',
      '- Kembalikan HANYA isi naskah polos yang siap langsung diparsing aplikasi (baris pertama WAJIB dimulai dengan "latar: ...").',
      '- TANPA blok kode markdown (```), TANPA judul, TANPA kata pengantar, TANPA penutup, TANPA penomoran, TANPA bullet.',
      '- 1 baris = 1 perintah/dialog.',
      `- Target panjang sekitar ${targetLines} baris padat dan tuntas.`,
    ].join('\n');

    try {
      const interaction = await textAi.interactions.create({
        model: 'gemini-helium',
        system_instruction: systemInstruction,
        input: rawPrompt,
        generation_config: {
          thinking_level: 'medium',
        },
        store: false,
      });

      const rawOutput = (interaction.output_text || '').trim();
      if (!rawOutput) {
        throw new Error('AI tidak mengembalikan isi naskah.');
      }

      // Clean accidental code fences or leading chatter before the first "latar:" line
      let cleaned = rawOutput
        .replace(/^```[a-zA-Z]*\s*/gm, '')
        .replace(/^```\s*$/gm, '')
        .trim();

      const lines = cleaned
        .split('\n')
        .map((line) => line.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, '').trim())
        .filter((line) => line.length > 0);

      const firstBgIdx = lines.findIndex((line) => /^latar\s*:/i.test(line));
      const finalLines = firstBgIdx > 0 ? lines.slice(firstBgIdx) : lines;
      const scriptText = finalLines.join('\n').trim();

      if (!scriptText) {
        throw new Error('Hasil naskah AI kosong setelah dirapikan.');
      }

      res.json({ scriptText, lineCount: finalLines.length });
    } catch (err) {
      console.error('[Generate Script error]', getErrorMessage(err));
      const status = getStatusCode(err);
      if (status === 429) {
        res.status(429).json({
          error: 'Kuota Gemini sedang penuh. Tunggu sebentar lalu coba lagi, atau salin Prompt Master ke AI lain.',
        });
      } else if (status === 401 || status === 403) {
        res.status(403).json({ error: INVALID_KEY_ERROR });
      } else if (status === 404) {
        res.status(404).json({
          error: 'Model pembuat naskah tidak ditemukan pada konfigurasi API saat ini.',
        });
      } else {
        res.status(502).json({
          error: 'Gagal membuat naskah AI saat ini. Coba klik Buat Ulang atau salin Prompt Master.',
        });
      }
    }
  });

  const MAX_TTS_CACHE_ENTRIES = 40;
  const ttsCache = new Map<string, { audioDataUrl: string; mimeType: string }>();

  function parseRetryHint(message: string): { label?: string; seconds?: number } {
    const minSec = message.match(/retry in\s+(?:(\d+)\s*m)?\s*(\d+(?:\.\d+)?)\s*s/i);
    if (minSec) {
      const mins = Number(minSec[1] || 0);
      const secs = Math.ceil(Number(minSec[2] || 0));
      const total = mins * 60 + secs;
      if (total > 0) {
        const label = mins > 0 ? `${mins} menit ${secs} detik` : `${secs} detik`;
        return { label, seconds: total };
      }
    }
    const minsOnly = message.match(/retry in\s+(\d+)\s*m/i);
    if (minsOnly) {
      const mins = Number(minsOnly[1] || 0);
      if (mins > 0) return { label: `${mins} menit`, seconds: mins * 60 };
    }
    return {};
  }

  app.post('/api/tts', express.json({ limit: '16kb' }), async (req: Request, res: Response) => {
    // Bawaan: Edge TTS. Isi TTS_PROVIDER=gemini di .env untuk kembali ke suara Google.
    const useGemini = process.env.TTS_PROVIDER?.trim().toLowerCase() === 'gemini';
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (useGemini && !apiKey) {
      res.status(503).json({ error: MISSING_KEY_ERROR });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
    const rawText = typeof body.text === 'string' ? body.text.trim() : '';
    if (!rawText) {
      res.status(400).json({ error: 'Teks dialog tidak boleh kosong.' });
      return;
    }
    if (rawText.length > MAX_TEXT_LENGTH) {
      res.status(400).json({
        error: `Teks dialog terlalu panjang (maksimal ${MAX_TEXT_LENGTH} karakter).`,
      });
      return;
    }

    const requestedVoice = typeof body.voice === 'string' ? body.voice.trim() : 'Puck';
    const voice = ALLOWED_VOICES.has(requestedVoice) ? requestedVoice : 'Puck';

    const requestedLang = typeof body.language === 'string' ? body.language.trim() : 'id-ID';
    const language = ALLOWED_LANGUAGES.has(requestedLang) ? requestedLang : 'id-ID';

    const accent = normalizeAccentId(body.accent);
    const accentMeta = getAccentMeta(accent);

    const rawStyle = typeof body.style === 'string' ? body.style : '';
    const cleanedStyle = rawStyle
      .replace(/[\u0000-\u001f\u007f]/g, ' ')
      .trim()
      .slice(0, MAX_STYLE_LENGTH);

    if (!useGemini) {
      try {
        const characterId = typeof body.characterId === 'string' ? body.characterId.slice(0, 80) : '';
        const expression = typeof body.expression === 'string' ? body.expression.slice(0, 32) : '';
        res.json(await synthesizeEdge(rawText, voice, characterId, expression, accent));
      } catch (err) {
        console.error('[Edge TTS]', getErrorMessage(err));
        res.status(502).json({ error: `Gagal membuat suara Edge TTS: ${getErrorMessage(err)}` });
      }
      return;
    }

    const effectiveStyle =
      accent !== 'neutral' &&
      accentMeta.geminiStylePrompt &&
      !cleanedStyle.toLowerCase().includes(accentMeta.shortLabel.toLowerCase())
        ? `${accentMeta.geminiStylePrompt}${cleanedStyle ? `, ${cleanedStyle}` : ''}`.slice(0, MAX_STYLE_LENGTH)
        : cleanedStyle;

    // Cache berdasarkan kombinasi teks + suara + bahasa + logat + gaya agar kuota Free Tier tidak terbuang.
    const characterId = typeof body.characterId === 'string' ? body.characterId.slice(0, 80) : '';
    const cacheKey = `${characterId}|${voice}|${language}|${accent}|${effectiveStyle}|${rawText}`;
    const cached = ttsCache.get(cacheKey);
    if (cached) {
      res.json(cached);
      return;
    }

    try {
      const interaction = await generateTtsWithRetry({
        text: rawText,
        voice,
        language,
        style: effectiveStyle,
      });

      const outputAudio = (interaction as unknown as {
        output_audio?: { data?: string; mime_type?: string };
        outputs?: Array<{ type?: string; data?: string; mime_type?: string }>;
      });

      let audioBase64 = outputAudio.output_audio?.data;
      let mimeType = outputAudio.output_audio?.mime_type || 'audio/wav';

      if (!audioBase64 && Array.isArray(outputAudio.outputs)) {
        const audioPart = outputAudio.outputs.find((o) => o.type === 'audio' && typeof o.data === 'string');
        if (audioPart) {
          audioBase64 = audioPart.data;
          mimeType = audioPart.mime_type || mimeType;
        }
      }

      if (!audioBase64) {
        res.status(502).json({
          error: 'Server suara AI tidak mengembalikan data audio. Silakan coba lagi.',
        });
        return;
      }

      const safeMime = /^audio\/[a-z0-9.+-]+$/i.test(mimeType) ? mimeType : 'audio/wav';
      const result = {
        audioDataUrl: `data:${safeMime};base64,${audioBase64}`,
        mimeType: safeMime,
      };
      if (ttsCache.size >= MAX_TTS_CACHE_ENTRIES) {
        const oldestKey = ttsCache.keys().next().value;
        if (oldestKey) ttsCache.delete(oldestKey);
      }
      ttsCache.set(cacheKey, result);
      res.json(result);
    } catch (err) {
      const status = getStatusCode(err);
      const rawMsg = getErrorMessage(err);
      const msg = rawMsg.toLowerCase();

      if (status === 429 || msg.includes('quota') || msg.includes('rate limit')) {
        const retry = parseRetryHint(rawMsg);
        console.warn('[TTS quota]', retry.label ?? 'rate limited');
        if (retry.seconds) {
          res.setHeader('Retry-After', String(retry.seconds));
        }
        const waitPart = retry.label ? ` Coba lagi dalam ${retry.label}` : ' Coba lagi nanti';
        res.status(429).json({
          error: `Kuota suara AI Free Tier habis (batas 10 permintaan/hari).${waitPart}, rekam lewat Mic / upload audio, atau gunakan API key berbayar di Settings > Secrets.`,
          retryAfterSec: retry.seconds,
          code: 'RATE_LIMITED',
        });
        return;
      }

      console.error('[TTS error]', status, rawMsg);

      if (status === 401 || status === 403 || msg.includes('api key') || msg.includes('api_key_invalid')) {
        res.status(403).json({
          error: INVALID_KEY_ERROR,
          code: 'AUTH_ERROR',
        });
        return;
      }
      if (status === 400) {
        res.status(400).json({
          error: 'Permintaan suara AI ditolak. Coba persingkat atau ubah kalimat dialog.',
        });
        return;
      }
      res.status(502).json({
        error: 'Gagal membuat suara AI saat ini. Silakan coba lagi beberapa saat lagi.',
      });
    }
  });

  if (IS_PROD) {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const httpServer = app.listen(PORT, '0.0.0.0', () => {
    const keyStatus = process.env.GEMINI_API_KEY?.trim() ? 'terbaca' : 'belum diatur';
    console.log(`Server listening on http://0.0.0.0:${PORT} (GEMINI_API_KEY: ${keyStatus})`);
  });
  httpServer.on('error', (err) => {
    console.error('[Server listen error]', err);
    process.exit(1);
  });
}

process.on('unhandledRejection', (reason) => {
  console.error('[Unhandled rejection]', reason);
});

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

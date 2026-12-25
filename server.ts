import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const ALLOWED_VOICES = new Set(['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr']);
const ALLOWED_LANGUAGES = new Set(['id-ID', 'en-US']);
const MAX_TEXT_LENGTH = 600;
const MAX_STYLE_LENGTH = 120;

const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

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

  app.post('/api/tts', express.json({ limit: '16kb' }), async (req: Request, res: Response) => {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      res.status(503).json({
        error: 'GEMINI_API_KEY belum diatur di server. Tambahkan kunci di Settings > Secrets.',
      });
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

    const rawStyle = typeof body.style === 'string' ? body.style : '';
    const style = rawStyle
      .replace(/[\u0000-\u001f\u007f]/g, ' ')
      .trim()
      .slice(0, MAX_STYLE_LENGTH);

    try {
      const interaction = await generateTtsWithRetry({
        text: rawText,
        voice,
        language,
        style,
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
      res.json({
        audioDataUrl: `data:${safeMime};base64,${audioBase64}`,
        mimeType: safeMime,
      });
    } catch (err) {
      const status = getStatusCode(err);
      const msg = getErrorMessage(err).toLowerCase();
      console.error('[TTS error]', status, getErrorMessage(err));

      if (status === 429 || msg.includes('quota') || msg.includes('rate limit')) {
        res.status(429).json({
          error: 'Batas permintaan suara AI tercapai. Tunggu sebentar lalu coba lagi.',
        });
        return;
      }
      if (status === 401 || status === 403 || msg.includes('api key') || msg.includes('api_key_invalid')) {
        res.status(403).json({
          error: 'Kunci API suara AI tidak valid atau ditolak. Periksa GEMINI_API_KEY di Settings > Secrets.',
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

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

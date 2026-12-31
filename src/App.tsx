import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Clapperboard,
  Download,
  Eye,
  EyeOff,
  FileAudio,
  Film,
  FlipHorizontal2,
  ImagePlus,
  Layers,
  Mic,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Square,
  Subtitles,
  Trash2,
  Upload,
  Users,
  Video,
  Volume2,
  Wand2,
} from 'lucide-react';
import { PuppetStage, type PuppetStageHandle } from './components/PuppetStage';
import { PngSlicerModal } from './components/PngSlicerModal';
import { ACCENT_CATALOG, type AccentId } from './engine/accentCatalog';
import {
  ACTION_LIST,
  BACKGROUNDS,
  createCharacterInstance,
  createDefaultProject,
  DEFAULT_CHARACTER_TEMPLATES,
  DEFAULT_POSE,
  EXPRESSION_LIST,
  GEMINI_VOICES,
} from './engine/catalog';
import { blobToDataUrl, convertAudioFileToWav16kBase64, measureAudioDuration } from './engine/audioUtils';
import { loadProjectFromDb, saveProjectToDb } from './engine/db';
import { parseScriptToStoryboard } from './engine/scriptParser';
import type {
  ActionId,
  AudioDirectorResult,
  BackgroundId,
  ExpressionId,
  GeminiVoice,
  IdeaItem,
  InfoCardState,
  JointPose,
  PuppetCharacter,
  PuppetSliceRegion,
  ShotId,
  StoryLineItem,
  StudioProject,
} from './types';

type RightTab = 'script' | 'storyboard' | 'director';

const SHOT_OPTIONS: { id: ShotId; label: string }[] = [
  { id: 'wide', label: 'Wide' },
  { id: 'medium', label: 'Medium' },
  { id: 'closeup', label: 'Close-Up' },
  { id: 'samping', label: 'Samping' },
  { id: 'atas', label: 'Atas' },
  { id: 'auto', label: 'Auto' },
];

export function App() {
  const stageRef = useRef<PuppetStageHandle | null>(null);
  const playbackAbortRef = useRef(false);
  const micRecorderRef = useRef<MediaRecorder | null>(null);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);

  const [project, setProject] = useState<StudioProject>(() => {
    const initial = createDefaultProject();
    const parsed = parseScriptToStoryboard(initial.scriptText);
    return { ...initial, scenes: parsed.scenes, lines: parsed.lines };
  });
  const [hydrated, setHydrated] = useState(false);

  const [selectedCharId, setSelectedCharId] = useState<string | null>('budi');
  const [rightTab, setRightTab] = useState<RightTab>('storyboard');
  const [activeLineId, setActiveLineId] = useState<string | null>(null);
  const [activeSpeakerName, setActiveSpeakerName] = useState<string | null>(null);
  const [subtitleText, setSubtitleText] = useState<string | null>(null);
  const [infoCard, setInfoCard] = useState<InfoCardState | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isRecordingVideo, setIsRecordingVideo] = useState(false);

  // Per-line audio states
  const [ttsBusyId, setTtsBusyId] = useState<string | null>(null);
  const [recordingLineId, setRecordingLineId] = useState<string | null>(null);

  // AI Idea & Script Generator states
  const [ideaHint, setIdeaHint] = useState('');
  const [ideaTone, setIdeaTone] = useState('lucu');
  const [ideas, setIdeas] = useState<IdeaItem[]>([]);
  const [ideaLoading, setIdeaLoading] = useState(false);
  const [scriptLoading, setScriptLoading] = useState(false);

  // AI Audio Director states
  const [directorPrompt, setDirectorPrompt] = useState('');
  const [directorLoading, setDirectorLoading] = useState(false);
  const [directorResult, setDirectorResult] = useState<AudioDirectorResult | null>(null);

  // PNG Slicer modal state
  const [slicerState, setSlicerState] = useState<{
    charId: string;
    name: string;
    dataUrl: string;
  } | null>(null);

  // Inline banner message
  const [notice, setNotice] = useState<{ kind: 'info' | 'error'; text: string } | null>(null);
  const showNotice = useCallback((kind: 'info' | 'error', text: string) => {
    setNotice({ kind, text });
  }, []);

  // Load saved project from IndexedDB
  useEffect(() => {
    let alive = true;
    loadProjectFromDb().then((saved) => {
      if (!alive) return;
      if (saved && Array.isArray(saved.characters) && saved.characters.length > 0) {
        setProject(saved);
        setSelectedCharId(saved.characters[0]?.id ?? null);
      }
      setHydrated(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  // Persist to IndexedDB whenever project updates
  useEffect(() => {
    if (!hydrated) return;
    const timer = window.setTimeout(() => {
      void saveProjectToDb(project);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [project, hydrated]);

  const selectedChar = useMemo(
    () => project.characters.find((c) => c.id === selectedCharId) ?? null,
    [project.characters, selectedCharId],
  );

  const updateChar = useCallback((id: string, patch: Partial<PuppetCharacter>) => {
    setProject((prev) => ({
      ...prev,
      characters: prev.characters.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  }, []);

  const updateCharPose = useCallback((id: string, patch: Partial<JointPose>) => {
    setProject((prev) => ({
      ...prev,
      characters: prev.characters.map((c) =>
        c.id === id ? { ...c, pose: { ...c.pose, ...patch } } : c,
      ),
    }));
  }, []);

  const moveChar = useCallback((id: string, x: number, y: number) => {
    setProject((prev) => ({
      ...prev,
      characters: prev.characters.map((c) => (c.id === id ? { ...c, x, y } : c)),
    }));
  }, []);

  const addCharacter = (templateId: string) => {
    const offset = 0.25 + ((project.characters.length * 0.17) % 0.55);
    const created = createCharacterInstance(templateId, { x: Number(offset.toFixed(2)), y: 0.65 });
    setProject((prev) => ({ ...prev, characters: [...prev.characters, created] }));
    setSelectedCharId(created.id);
  };

  const removeCharacter = (id: string) => {
    setProject((prev) => {
      const next = prev.characters.filter((c) => c.id !== id);
      if (selectedCharId === id) setSelectedCharId(next[0]?.id ?? null);
      return { ...prev, characters: next };
    });
  };

  const handlePngUpload = async (file: File | undefined) => {
    if (!file) return;
    const dataUrl = await blobToDataUrl(file);
    const target = selectedChar;
    if (target) {
      setSlicerState({ charId: target.id, name: target.name, dataUrl });
    } else {
      const created = createCharacterInstance('budi', {
        name: file.name.replace(/\.[^.]+$/, '').slice(0, 24) || 'Karakter PNG',
        x: 0.5,
        y: 0.64,
        customPngDataUrl: dataUrl,
      });
      setProject((prev) => ({ ...prev, characters: [...prev.characters, created] }));
      setSelectedCharId(created.id);
      setSlicerState({ charId: created.id, name: created.name, dataUrl });
    }
  };

  const applySlicesToChar = (slices: PuppetSliceRegion[] | undefined) => {
    if (!slicerState) return;
    updateChar(slicerState.charId, {
      customPngDataUrl: slicerState.dataUrl,
      slices,
    });
    setSlicerState(null);
    showNotice('info', 'Karakter PNG berhasil dipasang ke panggung.');
  };

  const handleParseScript = (text = project.scriptText) => {
    const parsed = parseScriptToStoryboard(text, project.lines);
    const firstScene = parsed.scenes[0];
    setProject((prev) => ({
      ...prev,
      scriptText: text,
      scenes: parsed.scenes,
      lines: parsed.lines,
      backgroundId: firstScene?.backgroundId ?? prev.backgroundId,
      shot: firstScene?.shot ?? prev.shot,
    }));
    showNotice('info', `Naskah diparsing: ${parsed.scenes.length} adegan, ${parsed.lines.length} baris.`);
  };

  const findCharacterBySpeaker = useCallback(
    (speaker?: string) => {
      if (!speaker) return null;
      const lower = speaker.toLowerCase().trim();
      return (
        project.characters.find((c) => c.name.toLowerCase() === lower) ??
        project.characters.find((c) => lower.includes(c.name.toLowerCase()) || c.name.toLowerCase().includes(lower)) ??
        null
      );
    },
    [project.characters],
  );

  const generateLineTts = async (line: StoryLineItem): Promise<string | null> => {
    if (line.kind !== 'dialogue' || !line.text.trim()) return null;
    setTtsBusyId(line.id);
    try {
      const char = findCharacterBySpeaker(line.speaker);
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: line.text,
          voice: char?.voice ?? 'Puck',
          language: 'id-ID',
          accent: char?.accent ?? 'neutral',
          characterId: char?.name ?? line.speaker ?? '',
          expression: line.expression ?? 'normal',
          style: line.expression ? `Ekspresi ${line.expression}` : '',
        }),
      });
      const data = (await res.json()) as { audioDataUrl?: string; mimeType?: string; error?: string };
      if (!res.ok || !data.audioDataUrl) {
        throw new Error(data.error || 'Gagal membuat suara TTS.');
      }
      const dur = await measureAudioDuration(data.audioDataUrl);
      setProject((prev) => ({
        ...prev,
        lines: prev.lines.map((l) =>
          l.id === line.id
            ? {
                ...l,
                audioDataUrl: data.audioDataUrl,
                audioMimeType: data.mimeType || 'audio/mpeg',
                durationSec: Number(Math.max(1.2, dur).toFixed(1)),
              }
            : l,
        ),
      }));
      return data.audioDataUrl;
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Gagal membuat TTS.');
      return null;
    } finally {
      setTtsBusyId(null);
    }
  };

  const toggleMicRecord = async (line: StoryLineItem) => {
    if (recordingLineId === line.id && micRecorderRef.current) {
      micRecorderRef.current.stop();
      setRecordingLineId(null);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
        const dataUrl = await blobToDataUrl(blob);
        const dur = await measureAudioDuration(dataUrl);
        setProject((prev) => ({
          ...prev,
          lines: prev.lines.map((l) =>
            l.id === line.id
              ? { ...l, audioDataUrl: dataUrl, audioMimeType: blob.type, durationSec: Number(dur.toFixed(1)) }
              : l,
          ),
        }));
        showNotice('info', 'Rekaman mikrofon disimpan ke dialog.');
      };
      micRecorderRef.current = recorder;
      recorder.start();
      setRecordingLineId(line.id);
    } catch {
      showNotice('error', 'Izin mikrofon ditolak atau tidak tersedia.');
    }
  };

  const handleUploadLineAudio = async (lineId: string, file: File | undefined) => {
    if (!file) return;
    const dataUrl = await blobToDataUrl(file);
    const dur = await measureAudioDuration(dataUrl);
    setProject((prev) => ({
      ...prev,
      lines: prev.lines.map((l) =>
        l.id === lineId
          ? { ...l, audioDataUrl: dataUrl, audioMimeType: file.type, durationSec: Number(dur.toFixed(1)) }
          : l,
      ),
    }));
  };

  const playSingleAudio = (dataUrl: string) => {
    if (activeAudioRef.current) {
      activeAudioRef.current.pause();
    }
    const audio = new Audio(dataUrl);
    activeAudioRef.current = audio;
    void audio.play();
  };

  const stopPlayback = useCallback(() => {
    playbackAbortRef.current = true;
    if (activeAudioRef.current) {
      activeAudioRef.current.pause();
      activeAudioRef.current = null;
    }
    setIsPlaying(false);
    setIsSpeaking(false);
    setActiveLineId(null);
    setActiveSpeakerName(null);
    setSubtitleText(null);
  }, []);

  const runStoryboard = async (recordVideo: boolean) => {
    if (isPlaying || isRecordingVideo) {
      stopPlayback();
      return;
    }
    const linesToPlay = project.lines.length > 0 ? project.lines : parseScriptToStoryboard(project.scriptText).lines;
    if (linesToPlay.length === 0) {
      showNotice('error', 'Storyboard kosong. Isi naskah lalu tekan Parse.');
      return;
    }

    playbackAbortRef.current = false;
    setIsPlaying(true);

    let mediaRecorder: MediaRecorder | null = null;
    let audioCtx: AudioContext | null = null;
    let audioDest: MediaStreamAudioDestinationNode | null = null;
    const recordedChunks: Blob[] = [];

    if (recordVideo) {
      const canvas = stageRef.current?.getCanvas();
      if (!canvas || typeof canvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
        showNotice('error', 'Browser ini tidak mendukung ekspor video MediaRecorder.');
        setIsPlaying(false);
        return;
      }
      setIsRecordingVideo(true);
      const canvasStream = canvas.captureStream(30);
      audioCtx = new AudioContext();
      audioDest = audioCtx.createMediaStreamDestination();
      const combined = new MediaStream([
        ...canvasStream.getVideoTracks(),
        ...audioDest.stream.getAudioTracks(),
      ]);
      const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
        ? 'video/webm;codecs=vp9,opus'
        : 'video/webm';
      mediaRecorder = new MediaRecorder(combined, { mimeType: mime });
      mediaRecorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) recordedChunks.push(ev.data);
      };
      mediaRecorder.start();
    }

    try {
      for (const line of linesToPlay) {
        if (playbackAbortRef.current) break;

        const scene = project.scenes.find((s) => s.id === line.sceneId);
        if (scene) {
          setProject((prev) => ({
            ...prev,
            backgroundId: scene.backgroundId,
          }));
        }
        setActiveLineId(line.id);

        if (line.kind === 'shot' && line.shot) {
          setProject((prev) => ({ ...prev, shot: line.shot! }));
          await new Promise((r) => setTimeout(r, 350));
          continue;
        }

        if (line.kind === 'card') {
          setInfoCard(line.card ?? null);
          await new Promise((r) => setTimeout(r, Math.max(400, (line.card ? line.durationSec : 0.4) * 1000)));
          continue;
        }

        if (line.kind === 'action') {
          setSubtitleText(null);
          setActiveSpeakerName(null);
          setIsSpeaking(false);
          await new Promise((r) => setTimeout(r, line.durationSec * 1000));
          continue;
        }

        // Dialogue line
        const char = findCharacterBySpeaker(line.speaker);
        if (char) {
          setProject((prev) => ({
            ...prev,
            characters: prev.characters.map((c) =>
              c.id === char.id
                ? {
                    ...c,
                    expression: line.expression ?? c.expression,
                    action: line.action ?? c.action,
                  }
                : c,
            ),
          }));
        }
        setActiveSpeakerName(char?.name ?? line.speaker ?? null);
        setSubtitleText(line.subtitle || line.text);
        setIsSpeaking(true);

        let audioUrl = line.audioDataUrl;
        if (recordVideo && !audioUrl) {
          // Try synthesizing audio via /api/tts before recording this line
          audioUrl = (await generateLineTts(line)) ?? undefined;
        }

        if (audioUrl) {
          if (recordVideo && audioCtx && audioDest) {
            try {
              const resp = await fetch(audioUrl);
              const arr = await resp.arrayBuffer();
              const buf = await audioCtx.decodeAudioData(arr);
              const src = audioCtx.createBufferSource();
              src.buffer = buf;
              src.connect(audioDest);
              src.connect(audioCtx.destination);
              await new Promise<void>((resolve) => {
                src.onended = () => resolve();
                src.start();
                const guard = window.setTimeout(resolve, Math.max(1500, buf.duration * 1000 + 400));
                if (playbackAbortRef.current) {
                  window.clearTimeout(guard);
                  resolve();
                }
              });
            } catch {
              await new Promise((r) => setTimeout(r, line.durationSec * 1000));
            }
          } else {
            await new Promise<void>((resolve) => {
              const audio = new Audio(audioUrl);
              activeAudioRef.current = audio;
              audio.onended = () => resolve();
              audio.onerror = () => resolve();
              void audio.play().catch(() => resolve());
            });
          }
        } else {
          await new Promise((r) => setTimeout(r, line.durationSec * 1000));
        }

        setIsSpeaking(false);
        await new Promise((r) => setTimeout(r, 180));
      }
    } finally {
      setIsPlaying(false);
      setIsSpeaking(false);
      setActiveLineId(null);
      setActiveSpeakerName(null);
      setSubtitleText(null);
      setInfoCard(null);

      if (mediaRecorder && mediaRecorder.state !== 'inactive') {
        await new Promise<void>((resolve) => {
          mediaRecorder!.onstop = () => resolve();
          mediaRecorder!.stop();
        });
        const blob = new Blob(recordedChunks, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${project.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'puppet-video'}.webm`;
        a.click();
        URL.revokeObjectURL(url);
        showNotice('info', 'Video WebM berhasil diekspor.');
      }
      if (audioCtx) {
        await audioCtx.close().catch(() => {});
      }
      setIsRecordingVideo(false);
    }
  };

  const handleGenerateIdeas = async () => {
    setIdeaLoading(true);
    try {
      const res = await fetch('/api/generate-ideas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          characters: project.characters.map((c) => ({ name: c.name, role: c.role })),
          tone: ideaTone,
          hint: ideaHint,
          excludeTitles: ideas.map((i) => i.title),
          nonce: Math.floor(Math.random() * 100000),
        }),
      });
      const data = (await res.json()) as { ideas?: IdeaItem[]; error?: string };
      if (!res.ok || !data.ideas) throw new Error(data.error || 'Gagal membuat ide.');
      setIdeas(data.ideas);
      showNotice('info', `${data.ideas.length} ide premis berhasil dibuat.`);
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Gagal membuat ide.');
    } finally {
      setIdeaLoading(false);
    }
  };

  const handleGenerateScript = async (premise?: string) => {
    setScriptLoading(true);
    try {
      const charList = project.characters.map((c) => c.name).join(', ');
      const promptText = [
        `Buat naskah kartun pendek Bahasa Indonesia untuk karakter: ${charList}.`,
        premise ? `Premis utama: ${premise}` : ideaHint ? `Topik: ${ideaHint}` : 'Tema: komedi sehari-hari di warung kampung.',
        'Format wajib: mulai dengan baris "latar: <nama latar>", gunakan "shot: wide/closeup/medium", dialog "Nama: \\"...\\"", dan akhiri dengan punchline.',
        'Tambahkan 1 baris "kartu tips: Judul | Isi" dan tutup dengan "kartu: tutup".',
      ].join('\n');

      const res = await fetch('/api/generate-script', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ promptText, targetLines: 22 }),
      });
      const data = (await res.json()) as { scriptText?: string; error?: string };
      if (!res.ok || !data.scriptText) throw new Error(data.error || 'Gagal membuat naskah.');
      handleParseScript(data.scriptText);
      setRightTab('script');
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Gagal membuat naskah.');
    } finally {
      setScriptLoading(false);
    }
  };

  const handleAudioDirectorUpload = async (file: File | undefined) => {
    if (!file) return;
    setDirectorLoading(true);
    try {
      const wav = await convertAudioFileToWav16kBase64(file);
      const res = await fetch('/api/audio-director', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioBase64: wav.audioBase64,
          mimeType: wav.mimeType,
          durationSec: wav.durationSec,
          userPrompt: directorPrompt,
          characterNames: project.characters.map((c) => c.name),
        }),
      });
      const data = (await res.json()) as AudioDirectorResult & { error?: string };
      if (!res.ok) throw new Error(data.error || 'Analisis audio gagal.');
      setDirectorResult(data);
      showNotice('info', 'Analisis audio selesai.');
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Gagal menganalisis audio.');
    } finally {
      setDirectorLoading(false);
    }
  };

  const exportBackupJson = () => {
    const blob = new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `puppet-studio-backup.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importBackupJson = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as StudioProject;
      if (!Array.isArray(parsed.characters)) throw new Error('Format JSON tidak valid.');
      setProject(parsed);
      setSelectedCharId(parsed.characters[0]?.id ?? null);
      showNotice('info', 'Cadangan proyek berhasil dimuat.');
    } catch {
      showNotice('error', 'File cadangan JSON tidak valid.');
    }
  };

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#111318] text-[#eceef2]">
      {/* Top Studio Header */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[#232836] bg-[#151821] px-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#e86343] text-white">
            <Clapperboard className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <input
              value={project.title}
              onChange={(e) => setProject((p) => ({ ...p, title: e.target.value }))}
              className="w-48 truncate bg-transparent text-sm font-semibold text-white outline-none focus:underline sm:w-64"
            />
            <div className="text-[11px] text-[#8d96a8]">Personal 2D Cartoon Puppet Studio</div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden items-center rounded-lg border border-[#2a3040] bg-[#111318] p-0.5 sm:flex">
            {(['16:9', '9:16'] as const).map((ratio) => (
              <button
                key={ratio}
                type="button"
                onClick={() => setProject((p) => ({ ...p, aspectRatio: ratio }))}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                  project.aspectRatio === ratio
                    ? 'bg-[#e86343] text-white'
                    : 'text-[#9ca3af] hover:text-white'
                }`}
              >
                {ratio}
              </button>
            ))}
          </div>

          <button
            type="button"
            title="Tampilkan / Sembunyikan Subtitle"
            onClick={() => setProject((p) => ({ ...p, showSubtitles: !p.showSubtitles }))}
            className={`rounded-lg border p-2 transition ${
              project.showSubtitles
                ? 'border-[#e86343]/60 bg-[#e86343]/15 text-[#ffad99]'
                : 'border-[#2a3040] bg-[#1a1e29] text-[#8d96a8] hover:text-white'
            }`}
          >
            <Subtitles className="h-4 w-4" />
          </button>

          <button
            type="button"
            title="Tampilkan / Sembunyikan Sendi Drag"
            onClick={() => setProject((p) => ({ ...p, showJoints: !p.showJoints }))}
            className={`rounded-lg border p-2 transition ${
              project.showJoints
                ? 'border-[#38bdf8]/60 bg-[#38bdf8]/15 text-[#7dd3fc]'
                : 'border-[#2a3040] bg-[#1a1e29] text-[#8d96a8] hover:text-white'
            }`}
          >
            <Layers className="h-4 w-4" />
          </button>

          <button
            type="button"
            title="Unduh Cadangan JSON"
            onClick={exportBackupJson}
            className="hidden rounded-lg border border-[#2a3040] bg-[#1a1e29] p-2 text-[#9ca3af] transition hover:text-white md:inline-flex"
          >
            <Download className="h-4 w-4" />
          </button>
          <label
            title="Muat Cadangan JSON"
            className="hidden cursor-pointer rounded-lg border border-[#2a3040] bg-[#1a1e29] p-2 text-[#9ca3af] transition hover:text-white md:inline-flex"
          >
            <Upload className="h-4 w-4" />
            <input
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(e) => void importBackupJson(e.target.files?.[0])}
            />
          </label>

          <button
            type="button"
            onClick={() => void runStoryboard(false)}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              isPlaying && !isRecordingVideo
                ? 'bg-amber-500 text-[#111318]'
                : 'border border-[#333a4c] bg-[#202533] text-white hover:bg-[#2a3142]'
            }`}
          >
            {isPlaying && !isRecordingVideo ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            <span>{isPlaying && !isRecordingVideo ? 'Berhenti' : 'Putar'}</span>
          </button>

          <button
            type="button"
            onClick={() => void runStoryboard(true)}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white transition ${
              isRecordingVideo ? 'bg-red-600 animate-pulse' : 'bg-[#e86343] hover:bg-[#d85435]'
            }`}
          >
            <Video className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{isRecordingVideo ? 'Merekam...' : 'Ekspor Video'}</span>
          </button>
        </div>
      </header>

      {notice && (
        <div
          className={`flex shrink-0 items-center justify-between border-b px-4 py-1.5 text-xs ${
            notice.kind === 'error'
              ? 'border-red-500/30 bg-red-950/60 text-red-200'
              : 'border-emerald-500/30 bg-emerald-950/50 text-emerald-200'
          }`}
        >
          <span>{notice.text}</span>
          <button type="button" onClick={() => setNotice(null)} className="font-semibold opacity-80 hover:opacity-100">
            Tutup
          </button>
        </div>
      )}

      {/* Main 3-Pane Studio Workspace */}
      <main className="grid flex-1 grid-cols-1 gap-0 overflow-hidden lg:grid-cols-[270px_1fr_340px]">
        {/* Left Sidebar: Characters & Rig */}
        <aside className="hidden flex-col overflow-hidden border-r border-[#232836] bg-[#141720] lg:flex">
          <div className="flex items-center justify-between border-b border-[#232836] px-3.5 py-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#a3acbe]">
              <Users className="h-3.5 w-3.5" />
              Karakter & Rig
            </div>
            <label className="flex cursor-pointer items-center gap-1 rounded-md border border-[#303748] bg-[#1d222e] px-2 py-1 text-[11px] font-medium text-[#d1d5db] transition hover:border-[#e86343]">
              <ImagePlus className="h-3 w-3" />
              PNG
              <input
                type="file"
                accept="image/png,image/webp,image/jpeg"
                className="hidden"
                onChange={(e) => void handlePngUpload(e.target.files?.[0])}
              />
            </label>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-3">
            {/* Active Puppets List */}
            <div className="space-y-1.5">
              {project.characters.map((char) => (
                <div
                  key={char.id}
                  onClick={() => setSelectedCharId(char.id)}
                  className={`flex cursor-pointer items-center justify-between rounded-lg border px-2.5 py-2 transition ${
                    selectedCharId === char.id
                      ? 'border-[#e86343] bg-[#e86343]/12'
                      : 'border-[#252b3b] bg-[#1a1e29] hover:border-[#394156]'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      style={{ backgroundColor: char.outfitColor }}
                      className="h-3 w-3 shrink-0 rounded-full border border-black/40"
                    />
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-white">{char.name}</div>
                      <div className="truncate text-[10px] text-[#8d96a8]">{char.role}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        updateChar(char.id, { visible: !char.visible });
                      }}
                      className="rounded p-1 text-[#9ca3af] hover:bg-[#2a3142] hover:text-white"
                    >
                      {char.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeCharacter(char.id);
                      }}
                      className="rounded p-1 text-[#9ca3af] hover:bg-red-950/60 hover:text-red-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Selected Character Inspector */}
            {selectedChar && (
              <div className="space-y-2.5 rounded-xl border border-[#262d3d] bg-[#11141c] p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-white">Inspektor: {selectedChar.name}</span>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      title="Balik Arah"
                      onClick={() => updateChar(selectedChar.id, { flipX: !selectedChar.flipX })}
                      className="rounded border border-[#2d3547] bg-[#1b202c] p-1 text-[#cbd5e1] hover:text-white"
                    >
                      <FlipHorizontal2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Reset Pose"
                      onClick={() => updateCharPose(selectedChar.id, { ...DEFAULT_POSE })}
                      className="rounded border border-[#2d3547] bg-[#1b202c] p-1 text-[#cbd5e1] hover:text-white"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <label className="block space-y-1">
                  <span className="text-[11px] text-[#8d96a8]">Ekspresi</span>
                  <select
                    value={selectedChar.expression}
                    onChange={(e) => updateChar(selectedChar.id, { expression: e.target.value as ExpressionId })}
                    className="w-full rounded-lg border border-[#2d3547] bg-[#181c26] px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#e86343]"
                  >
                    {EXPRESSION_LIST.map((item) => (
                      <option key={item.id} value={item.id}>{item.label}</option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-[11px] text-[#8d96a8]">Gerakan</span>
                  <select
                    value={selectedChar.action}
                    onChange={(e) => updateChar(selectedChar.id, { action: e.target.value as ActionId })}
                    className="w-full rounded-lg border border-[#2d3547] bg-[#181c26] px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#e86343]"
                  >
                    {ACTION_LIST.map((item) => (
                      <option key={item.id} value={item.id}>{item.label}</option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] text-[#8d96a8]">
                    <span>Skala</span>
                    <span className="font-mono text-[#e5e7eb]">{selectedChar.scale.toFixed(2)}x</span>
                  </div>
                  <input
                    type="range"
                    min={0.55}
                    max={1.5}
                    step={0.05}
                    value={selectedChar.scale}
                    onChange={(e) => updateChar(selectedChar.id, { scale: Number(e.target.value) })}
                    className="w-full accent-[#e86343]"
                  />
                </label>

                <div className="grid grid-cols-2 gap-2">
                  <label className="block space-y-1">
                    <span className="text-[11px] text-[#8d96a8]">Suara</span>
                    <select
                      value={selectedChar.voice}
                      onChange={(e) => updateChar(selectedChar.id, { voice: e.target.value as GeminiVoice })}
                      className="w-full rounded-lg border border-[#2d3547] bg-[#181c26] px-2 py-1 text-[11px] text-white outline-none"
                    >
                      {GEMINI_VOICES.map((v) => (
                        <option key={v.id} value={v.id}>{v.id}</option>
                      ))}
                    </select>
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[11px] text-[#8d96a8]">Logat</span>
                    <select
                      value={selectedChar.accent}
                      onChange={(e) => updateChar(selectedChar.id, { accent: e.target.value as AccentId })}
                      className="w-full rounded-lg border border-[#2d3547] bg-[#181c26] px-2 py-1 text-[11px] text-white outline-none"
                    >
                      {ACCENT_CATALOG.map((a) => (
                        <option key={a.id} value={a.id}>{a.shortLabel}</option>
                      ))}
                    </select>
                  </label>
                </div>
              </div>
            )}

            {/* Add Character Template Grid */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-medium text-[#8d96a8]">Tambah Karakter</div>
              <div className="grid grid-cols-2 gap-1.5">
                {DEFAULT_CHARACTER_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => addCharacter(tpl.id)}
                    className="flex items-center gap-1.5 rounded-md border border-[#252b3b] bg-[#1a1e29] px-2 py-1.5 text-left text-[11px] text-[#cbd5e1] transition hover:border-[#e86343] hover:text-white"
                  >
                    <Plus className="h-3 w-3 shrink-0 text-[#e86343]" />
                    <span className="truncate">{tpl.name}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </aside>

        {/* Center Stage Viewport */}
        <section className="flex flex-col overflow-hidden bg-[#0e1015] p-3 sm:p-4">
          <div className="flex min-h-0 flex-1 items-center justify-center">
            <div
              className={`flex h-full max-h-full w-full items-center justify-center ${
                project.aspectRatio === '9:16' ? 'aspect-[9/16] max-w-[380px]' : 'aspect-video max-w-[920px]'
              }`}
            >
              <PuppetStage
                ref={stageRef}
                aspectRatio={project.aspectRatio}
                backgroundId={project.backgroundId}
                shot={project.shot}
                characters={project.characters}
                selectedCharId={selectedCharId}
                activeSpeakerName={activeSpeakerName}
                isSpeaking={isSpeaking}
                subtitleText={subtitleText}
                showSubtitles={project.showSubtitles}
                showJoints={project.showJoints}
                isRecording={isRecordingVideo}
                infoCard={infoCard}
                onSelectChar={setSelectedCharId}
                onMoveChar={moveChar}
                onUpdatePose={updateCharPose}
              />
            </div>
          </div>

          {/* Stage Footer Bar: Background & Camera Shot */}
          <div className="mt-3 flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-xl border border-[#232836] bg-[#151821] px-3 py-2">
            <div className="flex items-center gap-2">
              <Film className="h-3.5 w-3.5 text-[#8d96a8]" />
              <select
                value={project.backgroundId}
                onChange={(e) => setProject((p) => ({ ...p, backgroundId: e.target.value as BackgroundId }))}
                className="rounded-md border border-[#2d3547] bg-[#1b202c] px-2 py-1 text-xs text-white outline-none focus:border-[#e86343]"
              >
                {BACKGROUNDS.map((bg) => (
                  <option key={bg.id} value={bg.id}>{bg.label}</option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <Camera className="h-3.5 w-3.5 text-[#8d96a8]" />
              {SHOT_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setProject((p) => ({ ...p, shot: opt.id }))}
                  className={`rounded-md px-2 py-1 text-[11px] font-medium transition ${
                    project.shot === opt.id
                      ? 'bg-[#e86343] text-white'
                      : 'bg-[#1d222e] text-[#9ca3af] hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Right Panel: Script / Storyboard / Audio Director */}
        <aside className="flex flex-col overflow-hidden border-l border-[#232836] bg-[#141720]">
          <div className="grid shrink-0 grid-cols-3 border-b border-[#232836] bg-[#11141c]">
            {[
              { id: 'storyboard', label: 'Storyboard', icon: Film },
              { id: 'script', label: 'Naskah', icon: Sparkles },
              { id: 'director', label: 'Audio AI', icon: FileAudio },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setRightTab(tab.id as RightTab)}
                  className={`flex items-center justify-center gap-1.5 border-b-2 py-2.5 text-xs font-semibold transition ${
                    rightTab === tab.id
                      ? 'border-[#e86343] bg-[#191d28] text-white'
                      : 'border-transparent text-[#8d96a8] hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex-1 overflow-y-auto p-3">
            {rightTab === 'storyboard' && (
              <div className="space-y-2.5">
                {project.lines.map((line) => {
                  const isActive = activeLineId === line.id;
                  return (
                    <div
                      key={line.id}
                      className={`rounded-xl border p-2.5 transition ${
                        isActive
                          ? 'border-[#e86343] bg-[#e86343]/10'
                          : 'border-[#252b3b] bg-[#1a1e29]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-[11px] font-semibold text-[#e86343]">
                          {line.kind === 'dialogue'
                            ? line.speaker
                            : line.kind === 'card'
                            ? 'KARTU INFO'
                            : line.kind === 'shot'
                            ? 'KAMERA'
                            : 'AKSI'}
                        </span>
                        <span className="font-mono text-[10px] text-[#8d96a8]">
                          {line.durationSec.toFixed(1)}d
                        </span>
                      </div>

                      {line.kind === 'dialogue' ? (
                        <>
                          <textarea
                            rows={2}
                            value={line.text}
                            onChange={(e) =>
                              setProject((prev) => ({
                                ...prev,
                                lines: prev.lines.map((l) =>
                                  l.id === line.id
                                    ? { ...l, text: e.target.value, subtitle: e.target.value }
                                    : l,
                                ),
                              }))
                            }
                            className="mt-1.5 w-full resize-none rounded-md border border-[#2d3547] bg-[#12151d] px-2 py-1 text-xs text-white outline-none focus:border-[#e86343]"
                          />
                          <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              disabled={ttsBusyId === line.id}
                              onClick={() => void generateLineTts(line)}
                              className="flex items-center gap-1 rounded-md border border-[#323a4e] bg-[#222838] px-2 py-1 text-[10px] font-medium text-white transition hover:border-[#e86343] disabled:opacity-50"
                            >
                              <Volume2 className="h-3 w-3" />
                              {ttsBusyId === line.id ? 'Membuat...' : 'TTS'}
                            </button>

                            <button
                              type="button"
                              onClick={() => void toggleMicRecord(line)}
                              className={`flex items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-medium transition ${
                                recordingLineId === line.id
                                  ? 'border-red-500 bg-red-600 text-white'
                                  : 'border-[#323a4e] bg-[#222838] text-[#d1d5db] hover:border-[#e86343]'
                              }`}
                            >
                              <Mic className="h-3 w-3" />
                              {recordingLineId === line.id ? 'Stop' : 'Mic'}
                            </button>

                            <label className="flex cursor-pointer items-center gap-1 rounded-md border border-[#323a4e] bg-[#222838] px-2 py-1 text-[10px] font-medium text-[#d1d5db] hover:border-[#e86343]">
                              <Upload className="h-3 w-3" />
                              Audio
                              <input
                                type="file"
                                accept="audio/*"
                                className="hidden"
                                onChange={(e) => void handleUploadLineAudio(line.id, e.target.files?.[0])}
                              />
                            </label>

                            {line.audioDataUrl && (
                              <button
                                type="button"
                                onClick={() => playSingleAudio(line.audioDataUrl!)}
                                className="ml-auto flex items-center gap-1 rounded-md bg-emerald-600/20 px-2 py-1 text-[10px] font-semibold text-emerald-300"
                              >
                                <Play className="h-2.5 w-2.5" />
                                Audio
                              </button>
                            )}
                          </div>
                        </>
                      ) : (
                        <div className="mt-1 text-xs text-[#cbd5e1]">{line.text}</div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {rightTab === 'script' && (
              <div className="space-y-3">
                <div className="space-y-2 rounded-xl border border-[#252b3b] bg-[#1a1e29] p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-white">Generator Ide & Naskah AI</span>
                    <select
                      value={ideaTone}
                      onChange={(e) => setIdeaTone(e.target.value)}
                      className="rounded border border-[#2d3547] bg-[#12151d] px-1.5 py-0.5 text-[10px] text-white"
                    >
                      <option value="lucu">Lucu</option>
                      <option value="horor_lucu">Horor Lucu</option>
                      <option value="edukasi_umum">Edukasi</option>
                      <option value="edukasi_anak">Edukasi Anak</option>
                    </select>
                  </div>
                  <input
                    value={ideaHint}
                    onChange={(e) => setIdeaHint(e.target.value)}
                    placeholder="Kata kunci topik (opsional)..."
                    className="w-full rounded-lg border border-[#2d3547] bg-[#12151d] px-2.5 py-1.5 text-xs text-white placeholder-[#6b7280] outline-none focus:border-[#e86343]"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={ideaLoading}
                      onClick={() => void handleGenerateIdeas()}
                      className="flex items-center justify-center gap-1.5 rounded-lg border border-[#323a4e] bg-[#222838] px-2.5 py-1.5 text-xs font-medium text-white hover:border-[#e86343] disabled:opacity-50"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-[#f59e0b]" />
                      {ideaLoading ? 'Meracik...' : 'Cari Ide'}
                    </button>
                    <button
                      type="button"
                      disabled={scriptLoading}
                      onClick={() => void handleGenerateScript()}
                      className="flex items-center justify-center gap-1.5 rounded-lg bg-[#e86343] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#d85435] disabled:opacity-50"
                    >
                      <Wand2 className="h-3.5 w-3.5" />
                      {scriptLoading ? 'Menulis...' : 'Buat Naskah'}
                    </button>
                  </div>

                  {ideas.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      {ideas.map((idea) => (
                        <button
                          key={idea.id}
                          type="button"
                          onClick={() => void handleGenerateScript(idea.premise)}
                          className="w-full rounded-lg border border-[#2a3142] bg-[#12151d] p-2 text-left transition hover:border-[#e86343]"
                        >
                          <div className="text-xs font-semibold text-white">{idea.title}</div>
                          <div className="mt-0.5 text-[11px] text-[#9ca3af]">{idea.premise}</div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#cbd5e1]">Editor Naskah</span>
                    <button
                      type="button"
                      onClick={() => handleParseScript()}
                      className="rounded-md bg-[#252c3e] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#e86343]"
                    >
                      Terapkan ke Storyboard
                    </button>
                  </div>
                  <textarea
                    rows={12}
                    value={project.scriptText}
                    onChange={(e) => setProject((p) => ({ ...p, scriptText: e.target.value }))}
                    className="w-full rounded-xl border border-[#2d3547] bg-[#10131a] p-2.5 font-mono text-[11px] leading-relaxed text-[#e5e7eb] outline-none focus:border-[#e86343]"
                  />
                </div>
              </div>
            )}

            {rightTab === 'director' && (
              <div className="space-y-3">
                <div className="space-y-2 rounded-xl border border-[#252b3b] bg-[#1a1e29] p-3">
                  <div className="text-xs font-semibold text-white">AI Audio Director</div>
                  <p className="text-[11px] leading-relaxed text-[#9ca3af]">
                    Unggah audio MP3/WAV untuk dianalisis menjadi segmen dialog bertimestamp dan draf naskah. Memerlukan <code className="font-mono text-[#e5e7eb]">GEMINI_API_KEY</code> di server.
                  </p>
                  <textarea
                    rows={2}
                    value={directorPrompt}
                    onChange={(e) => setDirectorPrompt(e.target.value)}
                    placeholder="Panduan pembicara/adegan (opsional)..."
                    className="w-full rounded-lg border border-[#2d3547] bg-[#12151d] px-2.5 py-1.5 text-xs text-white placeholder-[#6b7280] outline-none focus:border-[#e86343]"
                  />
                  <label className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#e86343] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#d85435]">
                    <Upload className="h-3.5 w-3.5" />
                    {directorLoading ? 'Menganalisis audio...' : 'Unggah & Analisis Audio'}
                    <input
                      type="file"
                      accept="audio/*"
                      disabled={directorLoading}
                      className="hidden"
                      onChange={(e) => void handleAudioDirectorUpload(e.target.files?.[0])}
                    />
                  </label>
                </div>

                {directorResult && (
                  <div className="space-y-2.5 rounded-xl border border-[#252b3b] bg-[#1a1e29] p-3">
                    <div className="text-xs font-semibold text-white">Hasil Analisis</div>
                    <p className="text-[11px] text-[#cbd5e1]">{directorResult.summary}</p>
                    <div className="max-h-48 space-y-1 overflow-y-auto">
                      {directorResult.segments.map((seg) => (
                        <div key={seg.id} className="rounded-md border border-[#2a3142] bg-[#12151d] p-2 text-[11px]">
                          <div className="flex justify-between text-[#e86343]">
                            <span className="font-semibold">{seg.speaker || seg.kind}</span>
                            <span className="font-mono text-[10px] text-[#8d96a8]">
                              {seg.start.toFixed(1)}s – {seg.end.toFixed(1)}s
                            </span>
                          </div>
                          <div className="mt-0.5 text-[#e5e7eb]">{seg.text || seg.event}</div>
                        </div>
                      ))}
                    </div>
                    {directorResult.scriptText && (
                      <button
                        type="button"
                        onClick={() => {
                          handleParseScript(directorResult.scriptText);
                          setRightTab('script');
                        }}
                        className="w-full rounded-lg border border-[#323a4e] bg-[#222838] px-3 py-1.5 text-xs font-semibold text-white hover:border-[#e86343]"
                      >
                        Salin Draf Naskah ke Editor
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </aside>
      </main>

      {slicerState && (
        <PngSlicerModal
          imageDataUrl={slicerState.dataUrl}
          characterName={slicerState.name}
          onClose={() => setSlicerState(null)}
          onApplySlices={(slices) => applySlicesToChar(slices)}
          onUseWholeImage={() => applySlicesToChar(undefined)}
        />
      )}
    </div>
  );
}

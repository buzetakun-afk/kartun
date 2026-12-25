import type { TtsVoiceId } from '../types/puppet';
import { stopClip } from './voiceAudio';

export interface CharacterVoiceProfile {
  pitch: number;
  rate: number;
}

const TTS_VOICE_PROFILE: Record<TtsVoiceId, CharacterVoiceProfile> = {
  Puck: { pitch: 1.08, rate: 1.04 },
  Charon: { pitch: 0.68, rate: 0.9 },
  Kore: { pitch: 1.28, rate: 1.02 },
  Fenrir: { pitch: 0.82, rate: 0.98 },
  Zephyr: { pitch: 1.2, rate: 1.06 },
};

export function getVoiceProfileForCharacter(
  characterId: string,
  characterName: string,
  ttsVoice?: TtsVoiceId
): CharacterVoiceProfile {
  if (ttsVoice && TTS_VOICE_PROFILE[ttsVoice]) {
    return TTS_VOICE_PROFILE[ttsVoice];
  }
  const key = `${characterId} ${characterName}`.toLowerCase();
  if (key.includes('sapi') || key.includes('moli')) return { pitch: 0.65, rate: 0.9 };
  if (key.includes('burung') || key.includes('pipit')) return { pitch: 1.55, rate: 1.15 };
  if (key.includes('ikan')) return { pitch: 1.38, rate: 1.06 };
  if (key.includes('kucing')) return { pitch: 1.48, rate: 1.12 };
  if (key.includes('anak') || key.includes('sd')) return { pitch: 1.35, rate: 1.1 };
  if (key.includes('nenek')) return { pitch: 1.12, rate: 0.88 };
  if (key.includes('darma') || key.includes('hakim')) return { pitch: 0.72, rate: 0.92 };
  if (key.includes('polisi') || key.includes('tentara') || key.includes('pemadam') || key.includes('satpam')) {
    return { pitch: 0.78, rate: 0.98 };
  }
  if (key.includes('perawat')) return { pitch: 1.28, rate: 1.04 };
  if (key.includes('dokter') || key.includes('guru')) return { pitch: 1.06, rate: 0.96 };
  if (key.includes('raka')) return { pitch: 0.88, rate: 1.0 };
  if (key.includes('sari')) return { pitch: 1.24, rate: 1.02 };
  if (key.includes('dewi')) return { pitch: 1.32, rate: 1.04 };
  if (key.includes('sunny')) return { pitch: 1.18, rate: 1.05 };
  return { pitch: 1.02, rate: 1.03 };
}

function pickIndonesianVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (voices.length === 0) return null;
  const exactId = voices.find((v) => v.lang.toLowerCase() === 'id-id');
  if (exactId) return exactId;
  const anyId = voices.find((v) => v.lang.toLowerCase().startsWith('id'));
  if (anyId) return anyId;
  const indoName = voices.find((v) => v.name.toLowerCase().includes('indonesia'));
  if (indoName) return indoName;
  return null;
}

export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function stopCharacterSpeech(): void {
  stopClip();
  if (!isSpeechSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore browser speech synthesis cancel edge cases
  }
}

export function speakCharacterLine(
  text: string,
  characterId: string,
  characterName: string,
  enabled: boolean,
  onEnd?: () => void,
  ttsVoice?: TtsVoiceId,
  speed = 1
): void {
  if (!enabled) return;
  const clean = text.trim();
  if (!clean) return;
  if (!isSpeechSupported()) return;

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(clean);
    const profile = getVoiceProfileForCharacter(characterId, characterName, ttsVoice);
    const safeSpeed = Number.isFinite(speed) ? Math.max(0.5, Math.min(2.2, speed)) : 1;
    utterance.lang = 'id-ID';
    utterance.pitch = profile.pitch;
    utterance.rate = Math.max(0.5, Math.min(2.2, profile.rate * safeSpeed));
    utterance.volume = 1;
    const indoVoice = pickIndonesianVoice();
    if (indoVoice) utterance.voice = indoVoice;
    if (onEnd) {
      let called = false;
      const done = () => {
        if (called) return;
        called = true;
        onEnd();
      };
      utterance.onend = done;
      utterance.onerror = done;
    }
    window.speechSynthesis.speak(utterance);
  } catch {
    onEnd?.();
  }
}

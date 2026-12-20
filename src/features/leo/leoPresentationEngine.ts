/**
 * Leo Presentation Voice Engine (Ported & streamlined from ReFourX voiceEngine.ts + voiceFeedback.ts)
 * - 100% pure browser Web SpeechRecognition (id-ID) + Web SpeechSynthesis
 * - Zero music/Capacitor dependencies
 * - Built-in Echo Guard + 1400ms post-TTS cooldown so classroom speakers never self-trigger Leo
 */

import {
  loadLeoVoiceGender,
  prepareNaturalTtsText,
  resolveLeoVoicePitch,
  selectPreferredLeoVoice,
  type VoiceCommandLanguage,
} from './leoVoiceProfile';
import {
  MAX_VOICE_STT_ALTERNATIVES,
  parsePresentationIntent,
  selectBestPresentationAlternative,
  type ParsedPresentationIntent,
} from './presentationIntentParser';

export type LeoStatus = 'off' | 'standby' | 'listening' | 'speaking' | 'error';

export const LEO_ECHO_COOLDOWN_MS = 1400;

export const LEO_GREETING_SCRIPT =
  'Halo semuanya! Saya Leo, asisten suara lokal dari proyek ReFourX. Hari ini saya yang bakal bantu membalik halaman presentasi kelompok ini. Cukup bilang Leo next kapan saja!';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence?: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export function isSpeechRecognitionSupported(): boolean {
  return getSpeechRecognitionCtor() !== null;
}

export function stopLeoSpeech(): void {
  if (typeof window === 'undefined' || !window.speechSynthesis) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore
  }
}

export function speakLeoNatural(
  rawText: string,
  lang: VoiceCommandLanguage = 'id-ID',
  hooks?: { onStart?: () => void; onEnd?: () => void }
): Promise<void> {
  const spokenText = prepareNaturalTtsText(rawText, lang);
  if (
    !spokenText ||
    typeof window === 'undefined' ||
    !window.speechSynthesis ||
    typeof SpeechSynthesisUtterance === 'undefined'
  ) {
    hooks?.onEnd?.();
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      hooks?.onEnd?.();
      resolve();
    };

    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(spokenText);
      utterance.lang = lang;
      utterance.rate = 1.06;
      utterance.volume = 1.0;

      const gender = loadLeoVoiceGender();
      const voices = window.speechSynthesis.getVoices() || [];
      const { voice, matchedGender } = selectPreferredLeoVoice(voices, lang, gender);
      if (voice) utterance.voice = voice;
      utterance.pitch = resolveLeoVoicePitch(gender, matchedGender, 1.01);

      const maxMs = Math.min(18000, Math.max(2600, spokenText.length * 95));
      const guard = window.setTimeout(done, maxMs);

      utterance.onstart = () => {
        hooks?.onStart?.();
      };
      utterance.onend = () => {
        window.clearTimeout(guard);
        done();
      };
      utterance.onerror = () => {
        window.clearTimeout(guard);
        done();
      };

      hooks?.onStart?.();
      window.speechSynthesis.speak(utterance);
    } catch {
      done();
    }
  });
}

export interface LeoEngineCallbacks {
  onStatusChange: (status: LeoStatus) => void;
  onTranscript: (text: string, isFinal: boolean) => void;
  onIntent: (intent: ParsedPresentationIntent) => void;
  onError: (msg: string) => void;
}

export interface LeoPresentationController {
  startListening: () => void;
  stopListening: () => void;
  toggleListening: () => boolean;
  speakWithEchoGuard: (text: string) => Promise<void>;
  submitTextCommand: (text: string) => void;
  isEnabled: () => boolean;
  dispose: () => void;
}

export function createLeoPresentationController(
  callbacks: LeoEngineCallbacks
): LeoPresentationController {
  let recognition: SpeechRecognitionLike | null = null;
  let enabled = false;
  let disposed = false;
  let isSpeaking = false;
  let echoBlockedUntilMs = 0;
  let lastDispatchedKey = '';
  let lastDispatchedAtMs = 0;
  let restartTimer: number | null = null;
  let settleTimer: number | null = null;
  let consecutiveErrors = 0;

  // Prime browser voices early
  if (typeof window !== 'undefined' && window.speechSynthesis) {
    try {
      window.speechSynthesis.getVoices();
    } catch {
      // Ignore
    }
  }

  const clearTimers = () => {
    if (restartTimer !== null) {
      window.clearTimeout(restartTimer);
      restartTimer = null;
    }
    if (settleTimer !== null) {
      window.clearTimeout(settleTimer);
      settleTimer = null;
    }
  };

  const stopRecSafe = () => {
    if (!recognition) return;
    const inst = recognition;
    recognition = null;
    inst.onstart = null;
    inst.onresult = null;
    inst.onerror = null;
    inst.onend = null;
    try {
      inst.abort();
    } catch {
      try {
        inst.stop();
      } catch {
        // Ignore
      }
    }
  };

  const scheduleRestart = (customDelayMs?: number) => {
    if (disposed || !enabled || isSpeaking) return;
    if (restartTimer !== null) window.clearTimeout(restartTimer);
    const delayMs =
      customDelayMs ?? Math.min(3200, 280 * Math.pow(1.5, Math.min(consecutiveErrors, 5)));
    restartTimer = window.setTimeout(() => {
      if (!disposed && enabled && !isSpeaking) {
        launchContinuousRecognition();
      }
    }, delayMs);
  };

  const dispatchIntentDeduped = (intent: ParsedPresentationIntent, transcript: string) => {
    const now = Date.now();
    if (isSpeaking || now < echoBlockedUntilMs) return;

    const dedupeKey = `${intent.type}:${intent.targetSpread ?? ''}:${intent.flapAction ?? ''}`;
    if (dedupeKey === lastDispatchedKey && now - lastDispatchedAtMs < 1350) {
      return;
    }
    lastDispatchedKey = dedupeKey;
    lastDispatchedAtMs = now;

    callbacks.onTranscript(transcript, true);
    callbacks.onIntent(intent);
  };

  const launchContinuousRecognition = () => {
    if (disposed || !enabled || isSpeaking) return;
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      enabled = false;
      callbacks.onStatusChange('error');
      callbacks.onError('Browser belum mendukung Web Speech API. Gunakan tombol/ketik perintah Leo.');
      return;
    }

    stopRecSafe();
    const rec = new Ctor();
    recognition = rec;
    rec.lang = 'id-ID';
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = MAX_VOICE_STT_ALTERNATIVES;

    rec.onstart = () => {
      consecutiveErrors = 0;
      if (!isSpeaking && enabled) {
        callbacks.onStatusChange('standby');
      }
    };

    rec.onresult = (ev) => {
      if (isSpeaking || Date.now() < echoBlockedUntilMs) return;

      let isFinal = false;
      let maxAltCount = 1;
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const res = ev.results[i];
        if (res.isFinal) isFinal = true;
        if (res.length > maxAltCount) {
          maxAltCount = Math.min(MAX_VOICE_STT_ALTERNATIVES, res.length);
        }
      }

      const candidates: string[] = [];
      const seen = new Set<string>();
      for (let altIdx = 0; altIdx < maxAltCount; altIdx++) {
        let joined = '';
        for (let i = ev.resultIndex; i < ev.results.length; i++) {
          const res = ev.results[i];
          joined += res[altIdx]?.transcript || res[0]?.transcript || '';
        }
        const normalized = joined.trim();
        if (normalized && !seen.has(normalized.toLowerCase())) {
          seen.add(normalized.toLowerCase());
          candidates.push(normalized);
        }
      }

      if (candidates.length === 0) return;

      const best = selectBestPresentationAlternative(candidates, true);
      if (!best) return;

      callbacks.onStatusChange('listening');
      callbacks.onTranscript(best.transcript, isFinal);

      if (settleTimer !== null) {
        window.clearTimeout(settleTimer);
        settleTimer = null;
      }

      if (best.intent.type !== 'unknown') {
        const execute = () => {
          dispatchIntentDeduped(best.intent, best.transcript);
          if (!isSpeaking && enabled) {
            // Brief restart clears the continuous recognition buffer so old wake-words don't re-trigger
            stopRecSafe();
            scheduleRestart(220);
          }
        };

        if (isFinal) {
          execute();
        } else {
          // Fast zero-latency settle (360ms) so live class feels instantaneous!
          settleTimer = window.setTimeout(execute, 360);
        }
      } else if (isFinal) {
        if (!isSpeaking && enabled) {
          callbacks.onStatusChange('standby');
        }
      }
    };

    rec.onerror = (ev) => {
      const code = ev?.error || 'unknown';
      if (code === 'not-allowed' || code === 'service-not-allowed') {
        enabled = false;
        clearTimers();
        stopRecSafe();
        callbacks.onStatusChange('error');
        callbacks.onError('Izin mikrofon ditolak. Aktifkan izin mic atau pakai tombol demo Leo.');
        return;
      }
      if (code === 'no-speech' || code === 'aborted') {
        return;
      }
      consecutiveErrors += 1;
    };

    rec.onend = () => {
      if (recognition === rec) {
        recognition = null;
      }
      if (!disposed && enabled && !isSpeaking) {
        scheduleRestart();
      }
    };

    try {
      rec.start();
    } catch {
      consecutiveErrors += 1;
      scheduleRestart();
    }
  };

  return {
    startListening() {
      if (disposed) return;
      enabled = true;
      consecutiveErrors = 0;
      if (!isSpeaking) {
        launchContinuousRecognition();
      }
    },

    stopListening() {
      enabled = false;
      clearTimers();
      stopRecSafe();
      if (!isSpeaking) {
        callbacks.onStatusChange('off');
      }
    },

    toggleListening() {
      if (enabled) {
        this.stopListening();
        return false;
      }
      this.startListening();
      return true;
    },

    async speakWithEchoGuard(text: string) {
      if (disposed) return;
      const wasEnabled = enabled;
      isSpeaking = true;
      clearTimers();
      // Immediately pause mic capture during TTS so speakers cannot feedback into mic
      stopRecSafe();
      callbacks.onStatusChange('speaking');

      await speakLeoNatural(text, 'id-ID');

      isSpeaking = false;
      // Enforce 1400ms post-speech echo cooldown
      echoBlockedUntilMs = Date.now() + LEO_ECHO_COOLDOWN_MS;

      if (disposed) return;
      if (wasEnabled && enabled) {
        callbacks.onStatusChange('standby');
        scheduleRestart(LEO_ECHO_COOLDOWN_MS);
      } else {
        callbacks.onStatusChange('off');
      }
    },

    submitTextCommand(text: string) {
      const clean = (text || '').trim();
      if (!clean || disposed) return;
      const parsed = parsePresentationIntent(clean, false);
      callbacks.onTranscript(clean, true);
      callbacks.onIntent(parsed);
    },

    isEnabled() {
      return enabled;
    },

    dispose() {
      disposed = true;
      enabled = false;
      isSpeaking = false;
      clearTimers();
      stopRecSafe();
      stopLeoSpeech();
    },
  };
}

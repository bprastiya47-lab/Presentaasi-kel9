/**
 * Leo Presentation Voice Engine (Fixed & Hardened for Live Chrome/Edge Web Speech API)
 * - Supports BOTH one-breath ("Leo next", "Leo buka") AND two-step ("Leo" -> "Ya, siap!" -> "lanjut")!
 * - Opens a 10-second Active Listening window immediately when mic turns ON or when "Leo" is called.
 * - Echo Guard + 1400ms post-TTS cooldown prevents speaker feedback loops.
 * - Fixes Chrome Windows SpeechSynthesis silent-utterance bug (resume + GC retention).
 * - Surfaces real mic/network errors clearly instead of failing silently.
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
export const LEO_ACTIVE_WINDOW_MS = 10000;

export const LEO_GREETING_SCRIPT =
  'Halo semuanya! Saya Leo, asisten suara lokal dari proyek ReFourX. Hari ini saya bantu membalik halaman presentasi kelompok sembilan. Bilang saja Leo lanjut kapan pun dibutuhkan!';

export const LEO_WAKE_ACK_SCRIPT = 'Ya, siap! Mau ke mana?';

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

// Prevent Chromium GC from dropping active SpeechSynthesisUtterance before onend fires
let activeUtteranceRef: SpeechSynthesisUtterance | null = null;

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
  activeUtteranceRef = null;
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
      activeUtteranceRef = null;
      hooks?.onEnd?.();
      resolve();
    };

    try {
      const synth = window.speechSynthesis;
      synth.cancel();
      try {
        synth.resume();
      } catch {
        // Ignore
      }

      const utterance = new SpeechSynthesisUtterance(spokenText);
      activeUtteranceRef = utterance;
      utterance.lang = lang;
      utterance.rate = 1.06;
      utterance.volume = 1.0;

      const gender = loadLeoVoiceGender();
      const voices = synth.getVoices() || [];
      const { voice, matchedGender } = selectPreferredLeoVoice(voices, lang, gender);
      if (voice) utterance.voice = voice;
      utterance.pitch = resolveLeoVoicePitch(gender, matchedGender, 1.01);

      const maxMs = Math.min(18000, Math.max(2800, spokenText.length * 100));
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
      // Small 45ms defer after cancel() avoids Chrome Windows silently dropping the new utterance
      window.setTimeout(() => {
        if (settled) return;
        try {
          synth.resume();
          synth.speak(utterance);
        } catch {
          window.clearTimeout(guard);
          done();
        }
      }, 45);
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
  openActiveWindow: (durationMs?: number) => void;
  speakWithEchoGuard: (text: string, reopenActiveAfter?: boolean) => Promise<void>;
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
  let activeWindowUntilMs = 0;
  let lastDispatchedKey = '';
  let lastDispatchedAtMs = 0;
  let restartTimer: number | null = null;
  let settleTimer: number | null = null;
  let activeWindowTimer: number | null = null;
  let consecutiveErrors = 0;

  // Prime browser voices early & listen for async voice list load
  if (typeof window !== 'undefined' && window.speechSynthesis) {
    try {
      window.speechSynthesis.getVoices();
      window.speechSynthesis.onvoiceschanged = () => {
        try {
          window.speechSynthesis.getVoices();
        } catch {
          // Ignore
        }
      };
    } catch {
      // Ignore
    }
  }

  const isActiveWindowOpen = () => Date.now() < activeWindowUntilMs;

  const setActiveWindow = (durationMs = LEO_ACTIVE_WINDOW_MS) => {
    activeWindowUntilMs = Date.now() + durationMs;
    if (activeWindowTimer !== null) {
      window.clearTimeout(activeWindowTimer);
    }
    if (enabled && !isSpeaking) {
      callbacks.onStatusChange('listening');
    }
    activeWindowTimer = window.setTimeout(() => {
      activeWindowTimer = null;
      if (!disposed && enabled && !isSpeaking && !isActiveWindowOpen()) {
        callbacks.onStatusChange('standby');
      }
    }, durationMs + 50);
  };

  const clearTimers = () => {
    if (restartTimer !== null) {
      window.clearTimeout(restartTimer);
      restartTimer = null;
    }
    if (settleTimer !== null) {
      window.clearTimeout(settleTimer);
      settleTimer = null;
    }
    if (activeWindowTimer !== null) {
      window.clearTimeout(activeWindowTimer);
      activeWindowTimer = null;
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
      customDelayMs ?? Math.min(2800, 220 * Math.pow(1.45, Math.min(consecutiveErrors, 5)));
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
    if (dedupeKey === lastDispatchedKey && now - lastDispatchedAtMs < 1100) {
      return;
    }
    lastDispatchedKey = dedupeKey;
    lastDispatchedAtMs = now;

    // Extend active listening window smoothly after any valid command so presenter can chain naturally
    if (intent.type !== 'close_book') {
      setActiveWindow(8000);
    }

    callbacks.onTranscript(transcript, true);
    callbacks.onIntent(intent);
  };

  const launchContinuousRecognition = () => {
    if (disposed || !enabled || isSpeaking) return;
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      enabled = false;
      callbacks.onStatusChange('error');
      callbacks.onError('Browser ini belum mendukung SpeechRecognition. Pakai Chrome/Edge atau ketik perintah Leo.');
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
        callbacks.onStatusChange(isActiveWindowOpen() ? 'listening' : 'standby');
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

      const requireWake = !isActiveWindowOpen();
      const best = selectBestPresentationAlternative(candidates, requireWake);

      // Show live transcript immediately while in Active Listening so user sees mic is hearing them!
      if (!best) {
        if (!requireWake) {
          callbacks.onTranscript(candidates[0], isFinal);
        }
        return;
      }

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
            // Brief restart clears the continuous transcript buffer cleanly
            stopRecSafe();
            scheduleRestart(180);
          }
        };

        if (isFinal) {
          execute();
        } else {
          // Wait slightly longer (600ms) for standalone "Leo" in case user continues "... next" in one breath!
          const settleMs = best.intent.type === 'wake_ack' ? 680 : 320;
          settleTimer = window.setTimeout(execute, settleMs);
        }
      } else if (isFinal) {
        if (!isSpeaking && enabled && !isActiveWindowOpen()) {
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
        callbacks.onError('Izin mikrofon ditolak browser. Klik ikon gembok di address bar lalu Allow Microphone.');
        return;
      }
      if (code === 'audio-capture') {
        enabled = false;
        clearTimers();
        stopRecSafe();
        callbacks.onStatusChange('error');
        callbacks.onError('Mikrofon tidak terdeteksi. Cek perangkat mic Windows atau pakai tombol demo Leo.');
        return;
      }
      if (code === 'network') {
        consecutiveErrors += 1;
        if (consecutiveErrors >= 2) {
          callbacks.onError(
            'Speech API browser butuh koneksi internet (Chrome/Edge). Pakai laci perintah Leo di kanan bawah.'
          );
        }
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
      // Immediately open a 10-second active listening window when mic is turned on
      // so user can speak commands right away ("buka", "lanjut", "Leo next", etc.)!
      setActiveWindow(LEO_ACTIVE_WINDOW_MS);
      if (!isSpeaking) {
        launchContinuousRecognition();
      }
    },

    stopListening() {
      enabled = false;
      activeWindowUntilMs = 0;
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

    openActiveWindow(durationMs = LEO_ACTIVE_WINDOW_MS) {
      if (disposed || !enabled) return;
      setActiveWindow(durationMs);
    },

    async speakWithEchoGuard(text: string, reopenActiveAfter = false) {
      if (disposed) return;
      const wasEnabled = enabled;
      isSpeaking = true;
      clearTimers();
      // Pause mic while Leo speaks so room speaker doesn't trigger echo loop
      stopRecSafe();
      callbacks.onStatusChange('speaking');

      await speakLeoNatural(text, 'id-ID');

      isSpeaking = false;
      echoBlockedUntilMs = Date.now() + LEO_ECHO_COOLDOWN_MS;

      if (disposed) return;
      if (wasEnabled && enabled) {
        if (reopenActiveAfter) {
          setActiveWindow(LEO_ACTIVE_WINDOW_MS + LEO_ECHO_COOLDOWN_MS);
        } else {
          callbacks.onStatusChange('standby');
        }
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
      activeWindowUntilMs = 0;
      clearTimers();
      stopRecSafe();
      stopLeoSpeech();
    },
  };
}

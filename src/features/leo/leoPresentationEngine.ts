/**
 * Leo Presentation Voice Engine v2 — Far-Field 5–10m, Zero-Latency Streaming Cursor & Anti-Freeze Watchdog
 * - Keeps SpeechRecognition continuously alive across back-to-back commands via word-offset cursor (0 dead-zone!).
 * - Lightning interim execution (75ms) for unambiguous navigation/view intents; 340ms settle for standalone "Leo".
 * - Integrated Far-Field Web Audio AGC Pre-Warmer & Live Signal Monitor + Silent-Freeze Watchdog (25s / 1.2s voice).
 * - Distance presets: 'classroom_far' (default, 25s active window + direct far-field phrases) vs 'desk' (12s window).
 * - Fast-Ack mode ('fast_chime' default) keeps mic unlocked with instant chime; TTS echo cooldown reduced to 480ms (0ms when muted).
 * - Instant Barge-In (`interruptSpeech`) cancels TTS and restores listening in 60ms.
 */

import {
  createFarFieldMicMonitor,
  loadSelectedMicDeviceId,
  type MicSignalSnapshot,
} from './farFieldMicMonitor';
import {
  LEO_DEFAULT_TTS_PITCH,
  LEO_DEFAULT_TTS_RATE,
  loadLeoVoiceGender,
  prepareNaturalTtsText,
  resolveLeoVoicePitch,
  selectPreferredLeoVoice,
  type VoiceCommandLanguage,
} from './leoVoiceProfile';
import {
  endsWithPendingConnector,
  MAX_VOICE_STT_ALTERNATIVES,
  parsePresentationIntentChain,
  selectBestPresentationAlternative,
  type ParsedPresentationIntent,
} from './presentationIntentParser';
import { readSafeStorage, writeSafeStorage } from './safeStorage';

export type LeoStatus = 'off' | 'standby' | 'listening' | 'speaking' | 'error';
export type LeoDistancePreset = 'desk' | 'classroom_far';
export type LeoResponseMode = 'fast_chime' | 'voice_chime';

export interface ActiveWindowSnapshot {
  active: boolean;
  remainingMs: number;
  totalMs: number;
  progress: number; // 0..1
}

export const LEO_ECHO_COOLDOWN_MS = 480;
export const LEO_DESK_ACTIVE_WINDOW_MS = 12000;
export const LEO_CLASSROOM_ACTIVE_WINDOW_MS = 25000;
export const LEO_FAST_INTERIM_SETTLE_MS = 75;
export const LEO_CONNECTOR_INTERIM_SETTLE_MS = 240;
export const LEO_WAKE_ONLY_SETTLE_MS = 340;
export const LEO_SPEECH_INTENT_SETTLE_MS = 210;
export const LEO_FREEZE_IDLE_THRESHOLD_MS = 25000;
export const LEO_FREEZE_VOICE_THRESHOLD_MS = 1200;

const LEO_PRESET_STORAGE_KEY = 'passport_leo_distance_preset_v2';
const LEO_RESPONSE_MODE_STORAGE_KEY = 'passport_leo_response_mode_v2';

export const LEO_GREETING_SCRIPT =
  'Halo semuanya! Saya Leo, asisten suara lokal untuk presentasi Kelompok 9. Hari ini saya bantu membalik halaman dan merangkum materi kapan pun dibutuhkan. Bilang saja Leo lanjut!';

export const LEO_WAKE_ACK_SCRIPT = 'Ya, siap! Mau ke mana?';

export function loadLeoDistancePreset(): LeoDistancePreset {
  const raw = readSafeStorage(LEO_PRESET_STORAGE_KEY);
  if (raw === 'desk' || raw === 'classroom_far') return raw;
  return 'classroom_far';
}

export function saveLeoDistancePreset(preset: LeoDistancePreset): void {
  writeSafeStorage(LEO_PRESET_STORAGE_KEY, preset);
}

export function loadLeoResponseMode(): LeoResponseMode {
  const raw = readSafeStorage(LEO_RESPONSE_MODE_STORAGE_KEY);
  if (raw === 'fast_chime' || raw === 'voice_chime') return raw;
  return 'fast_chime';
}

export function saveLeoResponseMode(mode: LeoResponseMode): void {
  writeSafeStorage(LEO_RESPONSE_MODE_STORAGE_KEY, mode);
}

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
  onaudiostart?: (() => void) | null;
  onsoundstart?: (() => void) | null;
  onspeechstart?: (() => void) | null;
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
      utterance.rate = LEO_DEFAULT_TTS_RATE;
      utterance.volume = 1.0;

      const gender = loadLeoVoiceGender();
      const voices = synth.getVoices() || [];
      const { voice, matchedGender } = selectPreferredLeoVoice(voices, lang, gender);
      if (voice) utterance.voice = voice;
      utterance.pitch = resolveLeoVoicePitch(gender, matchedGender, LEO_DEFAULT_TTS_PITCH);

      const maxMs = Math.min(24000, Math.max(3000, spokenText.length * 95));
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
      // Small 40ms defer after cancel() avoids Chrome Windows silently dropping the new utterance
      window.setTimeout(() => {
        if (settled) return;
        try {
          synth.resume();
          synth.speak(utterance);
        } catch {
          window.clearTimeout(guard);
          done();
        }
      }, 40);
    } catch {
      done();
    }
  });
}

function splitWords(text: string): string[] {
  return text.trim().split(/\s+/).filter(Boolean);
}

export interface LeoEngineCallbacks {
  onStatusChange: (status: LeoStatus) => void;
  onTranscript: (text: string, isFinal: boolean) => void;
  onIntents: (intents: ParsedPresentationIntent[]) => void;
  onError: (msg: string) => void;
  onActiveWindowExpired?: () => void;
  onWatchdogRecovered?: () => void;
}

export interface LeoPresentationController {
  startListening: () => void;
  stopListening: () => void;
  toggleListening: () => boolean;
  openActiveWindow: (durationMs?: number) => void;
  speakWithEchoGuard: (
    text: string,
    reopenActiveAfter?: boolean,
    options?: { skipEchoCooldown?: boolean }
  ) => Promise<void>;
  interruptSpeech: () => void;
  submitTextCommand: (text: string) => void;
  setDistancePreset: (preset: LeoDistancePreset) => void;
  getDistancePreset: () => LeoDistancePreset;
  setMicDevice: (deviceId: string) => Promise<boolean>;
  getSelectedMicDeviceId: () => string;
  subscribeMicSignal: (listener: (snapshot: MicSignalSnapshot) => void) => () => void;
  subscribeActiveWindow: (listener: (snapshot: ActiveWindowSnapshot) => void) => () => void;
  isEnabled: () => boolean;
  isSpeaking: () => boolean;
  dispose: () => void;
}

export function createLeoPresentationController(
  callbacks: LeoEngineCallbacks
): LeoPresentationController {
  let recognition: SpeechRecognitionLike | null = null;
  let enabled = false;
  let disposed = false;
  let speaking = false;
  let echoBlockedUntilMs = 0;
  let activeWindowUntilMs = 0;
  let activeWindowTotalMs = LEO_CLASSROOM_ACTIVE_WINDOW_MS;
  let distancePreset: LeoDistancePreset = loadLeoDistancePreset();
  let selectedMicDeviceId = loadSelectedMicDeviceId();

  // Streaming cursor state (keeps SpeechRecognition alive across consecutive commands!)
  let consumedResultIndex = 0;
  let consumedWordCount = 0;
  let lastDispatchedSignature = '';
  let lastDispatchedAtMs = 0;

  // Watchdog state
  let lastRecActivityAtMs = Date.now();
  let lastWatchdogRestartAtMs = 0;

  let restartTimer: number | null = null;
  let settleTimer: number | null = null;
  let activeWindowTimer: number | null = null;
  let countdownTicker: number | null = null;
  let watchdogTimer: number | null = null;
  let consecutiveErrors = 0;

  const micMonitor = createFarFieldMicMonitor();
  const activeWindowListeners = new Set<(snap: ActiveWindowSnapshot) => void>();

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

  const getPresetActiveWindowMs = () =>
    distancePreset === 'classroom_far' ? LEO_CLASSROOM_ACTIVE_WINDOW_MS : LEO_DESK_ACTIVE_WINDOW_MS;

  const isActiveWindowOpen = () => Date.now() < activeWindowUntilMs;

  const emitActiveWindowSnapshot = () => {
    const now = Date.now();
    const remainingMs = Math.max(0, activeWindowUntilMs - now);
    const active = enabled && !speaking && remainingMs > 0;
    const totalMs = Math.max(1, activeWindowTotalMs);
    const snap: ActiveWindowSnapshot = {
      active,
      remainingMs,
      totalMs,
      progress: active ? Math.max(0, Math.min(1, remainingMs / totalMs)) : 0,
    };
    activeWindowListeners.forEach((fn) => {
      try {
        fn(snap);
      } catch {
        // Ignore
      }
    });
  };

  const stopCountdownTicker = () => {
    if (countdownTicker !== null) {
      window.clearInterval(countdownTicker);
      countdownTicker = null;
    }
  };

  const startCountdownTicker = () => {
    stopCountdownTicker();
    emitActiveWindowSnapshot();
    countdownTicker = window.setInterval(() => {
      if (disposed || !enabled || speaking || !isActiveWindowOpen()) {
        stopCountdownTicker();
        emitActiveWindowSnapshot();
        return;
      }
      emitActiveWindowSnapshot();
    }, 120);
  };

  const resetStreamCursor = () => {
    consumedResultIndex = 0;
    consumedWordCount = 0;
  };

  const setActiveWindow = (durationMs = getPresetActiveWindowMs()) => {
    activeWindowTotalMs = durationMs;
    activeWindowUntilMs = Date.now() + durationMs;
    if (activeWindowTimer !== null) {
      window.clearTimeout(activeWindowTimer);
    }
    if (enabled && !speaking) {
      callbacks.onStatusChange('listening');
      startCountdownTicker();
    }
    activeWindowTimer = window.setTimeout(() => {
      activeWindowTimer = null;
      stopCountdownTicker();
      emitActiveWindowSnapshot();
      if (!disposed && enabled && !speaking && !isActiveWindowOpen()) {
        callbacks.onStatusChange('standby');
        callbacks.onActiveWindowExpired?.();
      }
    }, durationMs + 60);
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
    stopCountdownTicker();
  };

  const stopWatchdog = () => {
    if (watchdogTimer !== null) {
      window.clearInterval(watchdogTimer);
      watchdogTimer = null;
    }
  };

  const stopRecSafe = () => {
    if (!recognition) return;
    const inst = recognition;
    recognition = null;
    inst.onstart = null;
    if ('onaudiostart' in inst) inst.onaudiostart = null;
    if ('onsoundstart' in inst) inst.onsoundstart = null;
    if ('onspeechstart' in inst) inst.onspeechstart = null;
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
    if (disposed || !enabled || speaking) return;
    if (restartTimer !== null) window.clearTimeout(restartTimer);
    const delayMs =
      customDelayMs ?? Math.min(2400, 140 * Math.pow(1.45, Math.min(consecutiveErrors, 5)));
    restartTimer = window.setTimeout(() => {
      restartTimer = null;
      if (!disposed && enabled && !speaking) {
        launchContinuousRecognition();
      }
    }, delayMs);
  };

  const startWatchdog = () => {
    stopWatchdog();
    watchdogTimer = window.setInterval(() => {
      if (disposed || !enabled || speaking) return;
      const now = Date.now();
      const idleMs = now - lastRecActivityAtMs;
      const voiceSustainedMs = micMonitor.getVoiceSustainedMs();

      // Chrome webkitSpeechRecognition silent-freeze detection:
      // No recognition callbacks for >25s while real human voice is sustained >1.2s above noise floor!
      if (
        idleMs > LEO_FREEZE_IDLE_THRESHOLD_MS &&
        voiceSustainedMs >= LEO_FREEZE_VOICE_THRESHOLD_MS &&
        now - lastWatchdogRestartAtMs > 8000
      ) {
        lastWatchdogRestartAtMs = now;
        lastRecActivityAtMs = now;
        stopRecSafe();
        resetStreamCursor();
        scheduleRestart(120);
        callbacks.onWatchdogRecovered?.();
      }
    }, 1500);
  };

  const dispatchIntentsDeduped = (
    intents: ParsedPresentationIntent[],
    transcript: string,
    slotKey: string
  ) => {
    const now = Date.now();
    if (speaking || now < echoBlockedUntilMs) return;
    if (intents.length === 0) return;

    const primary = intents[0];
    const intentKey = intents
      .map((i) => `${i.type}:${i.targetSpread ?? ''}:${i.flapAction ?? ''}:${i.fontAction ?? ''}`)
      .join('|');
    const signature = `${slotKey}::${intentKey}`;

    // Same streaming slot duplicate -> block within 1400ms; different slot (e.g., "lanjut ... lanjut") -> allow after 220ms!
    if (signature === lastDispatchedSignature && now - lastDispatchedAtMs < 1400) {
      return;
    }
    if (now - lastDispatchedAtMs < 200 && intentKey === lastDispatchedSignature.split('::')[1]) {
      return;
    }

    lastDispatchedSignature = signature;
    lastDispatchedAtMs = now;

    // Extend active listening window smoothly after any valid command so presenter stays hands-free
    if (primary.type !== 'close_book') {
      setActiveWindow(getPresetActiveWindowMs());
    }

    callbacks.onTranscript(transcript, true);
    callbacks.onIntents(intents);
  };

  const launchContinuousRecognition = () => {
    if (disposed || !enabled || speaking) return;
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      enabled = false;
      stopWatchdog();
      micMonitor.stop();
      callbacks.onStatusChange('error');
      callbacks.onError(
        'Browser ini belum mendukung SpeechRecognition. Pakai Chrome/Edge atau ketik perintah Leo.'
      );
      return;
    }

    stopRecSafe();
    resetStreamCursor();

    const rec = new Ctor();
    recognition = rec;
    rec.lang = 'id-ID';
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = MAX_VOICE_STT_ALTERNATIVES;

    const markActivity = () => {
      lastRecActivityAtMs = Date.now();
    };

    rec.onstart = () => {
      markActivity();
      consecutiveErrors = 0;
      if (!speaking && enabled) {
        callbacks.onStatusChange(isActiveWindowOpen() ? 'listening' : 'standby');
      }
    };

    rec.onaudiostart = markActivity;
    rec.onsoundstart = markActivity;
    rec.onspeechstart = markActivity;

    rec.onresult = (ev) => {
      markActivity();
      if (speaking || Date.now() < echoBlockedUntilMs) return;

      const startIdx = Math.max(ev.resultIndex, consumedResultIndex);
      if (startIdx >= ev.results.length) return;

      // Reset word cursor whenever recognition moves into a brand-new result chunk
      if (startIdx > consumedResultIndex) {
        consumedResultIndex = startIdx;
        consumedWordCount = 0;
      }

      let isFinal = true;
      let maxAltCount = 1;
      for (let i = startIdx; i < ev.results.length; i++) {
        const res = ev.results[i];
        if (!res.isFinal) isFinal = false;
        if (res.length > maxAltCount) {
          maxAltCount = Math.min(MAX_VOICE_STT_ALTERNATIVES, res.length);
        }
      }

      // Build unconsumed delta candidates by slicing off already-executed leading words from consumedResultIndex
      const candidates: string[] = [];
      const seen = new Set<string>();
      let primaryRawWordCount = 0;

      for (let altIdx = 0; altIdx < maxAltCount; altIdx++) {
        const parts: string[] = [];
        for (let i = startIdx; i < ev.results.length; i++) {
          const res = ev.results[i];
          const rawChunk = (res[altIdx]?.transcript || res[0]?.transcript || '').trim();
          if (!rawChunk) continue;

          if (i === consumedResultIndex && consumedWordCount > 0) {
            const words = splitWords(rawChunk);
            if (altIdx === 0) primaryRawWordCount = words.length;
            if (words.length <= consumedWordCount) {
              continue;
            }
            parts.push(words.slice(consumedWordCount).join(' '));
          } else {
            if (altIdx === 0 && i === startIdx) {
              primaryRawWordCount = splitWords(rawChunk).length;
            }
            parts.push(rawChunk);
          }
        }

        const joined = parts.join(' ').trim();
        if (joined && !seen.has(joined.toLowerCase())) {
          seen.add(joined.toLowerCase());
          candidates.push(joined);
        }
      }

      const lastResultIdx = ev.results.length - 1;
      const lastResultRawWords = splitWords(ev.results[lastResultIdx]?.[0]?.transcript || '').length;

      if (candidates.length === 0) {
        if (isFinal) {
          consumedResultIndex = ev.results.length;
          consumedWordCount = 0;
        }
        return;
      }

      const requireWake = !isActiveWindowOpen();
      const allowDirectFarFieldTriggers = distancePreset === 'classroom_far';
      const best = selectBestPresentationAlternative(
        candidates,
        requireWake,
        allowDirectFarFieldTriggers
      );

      // Show live interim transcript in Active Window so presenter sees Leo hearing them in real time
      if (!best) {
        if (!requireWake) {
          callbacks.onTranscript(candidates[0], isFinal);
        }
        if (isFinal) {
          consumedResultIndex = ev.results.length;
          consumedWordCount = 0;
          // Gently recycle very long sessions during silence to prevent memory accumulation
          if (ev.results.length >= 65 && !speaking && enabled) {
            stopRecSafe();
            resetStreamCursor();
            scheduleRestart(80);
          }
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
        const snapshotLastIdx = lastResultIdx;
        const snapshotLastWords = lastResultRawWords;
        const snapshotFinal = isFinal;
        const snapshotSlotKey = `${startIdx}:${consumedWordCount}:${primaryRawWordCount}`;

        const execute = () => {
          settleTimer = null;
          // Advance streaming cursor WITHOUT restarting SpeechRecognition!
          if (snapshotFinal) {
            consumedResultIndex = snapshotLastIdx + 1;
            consumedWordCount = 0;
          } else {
            consumedResultIndex = snapshotLastIdx;
            consumedWordCount = snapshotLastWords;
          }
          dispatchIntentsDeduped(best.intents, best.transcript, snapshotSlotKey);
        };

        if (isFinal) {
          execute();
        } else {
          let settleMs: number;
          if (best.intent.type === 'wake_ack') {
            settleMs = LEO_WAKE_ONLY_SETTLE_MS; // 340ms to catch one-breath "Leo... next"
          } else if (endsWithPendingConnector(best.transcript)) {
            settleMs = LEO_CONNECTOR_INTERIM_SETTLE_MS; // 240ms when waiting for chained clause
          } else if (best.intent.isFastExecutable) {
            settleMs = LEO_FAST_INTERIM_SETTLE_MS; // 75ms ultra-fast execution!
          } else {
            settleMs = LEO_SPEECH_INTENT_SETTLE_MS; // 210ms for questions / explain
          }
          settleTimer = window.setTimeout(execute, settleMs);
        }
      } else if (isFinal) {
        consumedResultIndex = ev.results.length;
        consumedWordCount = 0;
        if (!speaking && enabled && !isActiveWindowOpen()) {
          callbacks.onStatusChange('standby');
        }
      }
    };

    rec.onerror = (ev) => {
      const code = ev?.error || 'unknown';
      if (code === 'not-allowed' || code === 'service-not-allowed') {
        enabled = false;
        clearTimers();
        stopWatchdog();
        stopRecSafe();
        micMonitor.stop();
        callbacks.onStatusChange('error');
        callbacks.onError(
          'Izin mikrofon ditolak browser. Klik ikon gembok di address bar lalu Allow Microphone.'
        );
        return;
      }
      if (code === 'audio-capture') {
        enabled = false;
        clearTimers();
        stopWatchdog();
        stopRecSafe();
        micMonitor.stop();
        callbacks.onStatusChange('error');
        callbacks.onError(
          'Mikrofon tidak terdeteksi. Cek perangkat mic sistem atau pilih mic di panel Leo.'
        );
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
      if (!disposed && enabled && !speaking) {
        scheduleRestart(120);
      }
    };

    try {
      rec.start();
    } catch {
      consecutiveErrors += 1;
      scheduleRestart(180);
    }
  };

  return {
    startListening() {
      if (disposed) return;
      enabled = true;
      consecutiveErrors = 0;
      lastRecActivityAtMs = Date.now();

      // Start far-field Web Audio pre-warmer & live signal monitor asynchronously (never blocks SpeechRecognition!)
      void micMonitor.start(selectedMicDeviceId || undefined);
      startWatchdog();

      setActiveWindow(getPresetActiveWindowMs());
      if (!speaking) {
        launchContinuousRecognition();
      }
    },

    stopListening() {
      enabled = false;
      activeWindowUntilMs = 0;
      clearTimers();
      stopWatchdog();
      stopRecSafe();
      micMonitor.stop();
      emitActiveWindowSnapshot();
      if (!speaking) {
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

    openActiveWindow(durationMs = getPresetActiveWindowMs()) {
      if (disposed || !enabled) return;
      setActiveWindow(durationMs);
    },

    async speakWithEchoGuard(text: string, reopenActiveAfter = false, options) {
      if (disposed) return;
      const wasEnabled = enabled;
      speaking = true;
      clearTimers();
      // Pause SpeechRecognition during TTS so classroom speakers never create an echo loop
      stopRecSafe();
      emitActiveWindowSnapshot();
      callbacks.onStatusChange('speaking');

      await speakLeoNatural(text, 'id-ID');

      // If interruptSpeech() already took over while speaking, don't override its recovery
      if (disposed || !speaking) return;

      speaking = false;
      const cooldownMs = options?.skipEchoCooldown ? 0 : LEO_ECHO_COOLDOWN_MS;
      echoBlockedUntilMs = Date.now() + cooldownMs;

      if (wasEnabled && enabled) {
        if (reopenActiveAfter) {
          setActiveWindow(getPresetActiveWindowMs() + cooldownMs);
        } else {
          callbacks.onStatusChange('standby');
        }
        scheduleRestart(cooldownMs);
      } else {
        callbacks.onStatusChange('off');
      }
    },

    interruptSpeech() {
      if (disposed) return;
      const wasSpeaking = speaking;
      speaking = false;
      echoBlockedUntilMs = 0;
      stopLeoSpeech();
      clearTimers();

      if (enabled) {
        setActiveWindow(getPresetActiveWindowMs());
        scheduleRestart(60);
      } else if (wasSpeaking) {
        callbacks.onStatusChange('off');
      }
    },

    submitTextCommand(text: string) {
      const clean = (text || '').trim();
      if (!clean || disposed) return;
      const intents = parsePresentationIntentChain(clean, {
        requireWakeWord: false,
        allowDirectFarFieldTriggers: true,
      });
      if (intents.length === 0) return;
      callbacks.onTranscript(clean, true);
      callbacks.onIntents(intents);
    },

    setDistancePreset(preset: LeoDistancePreset) {
      distancePreset = preset;
      saveLeoDistancePreset(preset);
      if (enabled && !speaking && isActiveWindowOpen()) {
        setActiveWindow(getPresetActiveWindowMs());
      }
    },

    getDistancePreset() {
      return distancePreset;
    },

    async setMicDevice(deviceId: string) {
      selectedMicDeviceId = deviceId;
      return micMonitor.setDevice(deviceId);
    },

    getSelectedMicDeviceId() {
      return selectedMicDeviceId;
    },

    subscribeMicSignal(listener) {
      return micMonitor.subscribe(listener);
    },

    subscribeActiveWindow(listener) {
      activeWindowListeners.add(listener);
      emitActiveWindowSnapshot();
      return () => {
        activeWindowListeners.delete(listener);
      };
    },

    isEnabled() {
      return enabled;
    },

    isSpeaking() {
      return speaking;
    },

    dispose() {
      disposed = true;
      enabled = false;
      speaking = false;
      activeWindowUntilMs = 0;
      clearTimers();
      stopWatchdog();
      stopRecSafe();
      stopLeoSpeech();
      micMonitor.dispose();
      activeWindowListeners.clear();
    },
  };
}

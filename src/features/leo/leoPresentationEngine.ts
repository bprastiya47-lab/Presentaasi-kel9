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
export const LEO_DESK_ACTIVE_WINDOW_MS = 15000;
export const LEO_CLASSROOM_ACTIVE_WINDOW_MS = 45000;
export const LEO_FAST_INTERIM_SETTLE_MS = 65;
export const LEO_CONNECTOR_INTERIM_SETTLE_MS = 210;
export const LEO_WAKE_ONLY_SETTLE_MS = 220;
export const LEO_SPEECH_INTENT_SETTLE_MS = 190;
export const LEO_FREEZE_IDLE_THRESHOLD_MS = 6500;
export const LEO_FREEZE_VOICE_THRESHOLD_MS = 750;
export const LEO_SILENCE_VAD_REFRESH_MS = 22000;

const LEO_PRESET_STORAGE_KEY = 'passport_leo_distance_preset_v2';
const LEO_RESPONSE_MODE_STORAGE_KEY = 'passport_leo_response_mode_v2';
const LEO_ALWAYS_LISTEN_STORAGE_KEY = 'passport_leo_always_listen_v1';

export const LEO_GREETING_SCRIPT =
  'Halo Pak Ziyadi dan teman-teman semuanya! Saya Leo, asisten suara lokal untuk presentasi Kelompok 9. Hari ini saya bantu membalik halaman dan merangkum materi kapan pun dibutuhkan. Bilang saja Leo lanjut!';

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

export function loadLeoAlwaysListen(): boolean {
  return readSafeStorage(LEO_ALWAYS_LISTEN_STORAGE_KEY) === '1';
}

export function saveLeoAlwaysListen(alwaysListen: boolean): void {
  writeSafeStorage(LEO_ALWAYS_LISTEN_STORAGE_KEY, alwaysListen ? '1' : '0');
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
  onRawHeard?: (text: string) => void;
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
  setAlwaysListen: (always: boolean) => void;
  getAlwaysListen: () => boolean;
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
  let alwaysListen: boolean = loadLeoAlwaysListen();
  let selectedMicDeviceId = loadSelectedMicDeviceId();

  // Collapse-safe flat-stream cursor state:
  // `finalizedCursorIdx` ONLY advances over `isFinal === true` slots so Chrome collapsing
  // multiple interim slots (e.g. "buka" + "ringkasan" -> "buka ringkasan") can NEVER swallow the next command!
  let finalizedCursorIdx = 0;
  let consumedPrefixWords: string[] = [];
  let lastDispatchedSignature = '';
  let lastDispatchedIntentType = '';
  let lastDispatchedAtMs = 0;

  // Non-starving interim settle tracking (prevents room echo from pushing settleTimer back forever!)
  let pendingIntentKey = '';
  let pendingIntentFirstSeenMs = 0;

  // Watchdog & hardware-conflict resilience state
  let lastRecActivityAtMs = Date.now();
  let lastResultAtMs = Date.now();
  let lastWatchdogRestartAtMs = 0;
  let micMonitorBlockedByHardware = false;
  let audioCaptureRetryCount = 0;
  let micMonitorDelayTimer: number | null = null;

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
    finalizedCursorIdx = 0;
    consumedPrefixWords = [];
    pendingIntentKey = '';
    pendingIntentFirstSeenMs = 0;
  };

  const normalizeWord = (w: string): string => w.toLowerCase().replace(/[^a-z0-9]/g, '');

  const isSimilarNormWord = (a: string, b: string): boolean => {
    if (!a || !b) return false;
    if (a === b) return true;
    if (a.length >= 3 && b.length >= 3) {
      if (a.startsWith(b) || b.startsWith(a)) return true;
      if (a.length >= 4 && b.length >= 4 && Math.abs(a.length - b.length) <= 2 && a.slice(0, 3) === b.slice(0, 3)) {
        return true;
      }
    }
    return false;
  };

  /**
   * Computes how many leading words of `streamNorm` match `consumed` (already-executed interim words).
   * Resilient to Chrome prepending 1-2 words (e.g. "buka ringkasan" -> "leo buka ringkasan") or slight word tweaks,
   * AND returns 0 (never blindly slicing!) when a brand-new utterance arrives (e.g. "next").
   */
  const computeConsumedWordCount = (streamNorm: string[], consumed: string[]): number => {
    const cLen = consumed.length;
    if (cLen === 0 || streamNorm.length === 0) return 0;

    // 1. Direct & +1/+2 prepended-word prefix alignment
    const maxOffset = Math.min(2, Math.max(0, streamNorm.length - cLen));
    for (let offset = 0; offset <= maxOffset; offset++) {
      if (offset + cLen > streamNorm.length) break;
      let matches = 0;
      for (let k = 0; k < cLen; k++) {
        if (isSimilarNormWord(streamNorm[offset + k], consumed[k])) {
          matches += 1;
        }
      }
      if (offset === 0) {
        if (matches >= Math.ceil(cLen * 0.6)) {
          return cLen;
        }
      } else {
        const lastMatches = isSimilarNormWord(
          streamNorm[offset + cLen - 1],
          consumed[cLen - 1]
        );
        if (lastMatches && matches >= Math.ceil(cLen * 0.8)) {
          return offset + cLen;
        }
      }
    }

    // 2. Tail-anchor fallback if Chrome dropped 1-2 earlier words from a long interim buffer
    const tailLen = Math.min(2, cLen);
    if (streamNorm.length >= tailLen) {
      const tail = consumed.slice(-tailLen);
      const maxStart = Math.min(streamNorm.length - tailLen, cLen);
      for (let start = maxStart; start >= 0; start--) {
        let allMatched = true;
        for (let k = 0; k < tailLen; k++) {
          if (!isSimilarNormWord(streamNorm[start + k], tail[k])) {
            allMatched = false;
            break;
          }
        }
        if (allMatched) {
          return start + tailLen;
        }
      }
    }

    // 3. No match at all -> brand-new phrase (NEVER blindly swallow new words!)
    return 0;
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
      if (!disposed && enabled && !speaking && !isActiveWindowOpen() && !alwaysListen) {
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
    pendingIntentKey = '';
    pendingIntentFirstSeenMs = 0;
    if (activeWindowTimer !== null) {
      window.clearTimeout(activeWindowTimer);
      activeWindowTimer = null;
    }
    if (micMonitorDelayTimer !== null) {
      window.clearTimeout(micMonitorDelayTimer);
      micMonitorDelayTimer = null;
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

  const scheduleMicMonitorStart = (delayMs = 260) => {
    if (disposed || !enabled || micMonitorBlockedByHardware) return;
    if (micMonitor.getSnapshot().active) return;
    if (micMonitorDelayTimer !== null) {
      window.clearTimeout(micMonitorDelayTimer);
    }
    micMonitorDelayTimer = window.setTimeout(() => {
      micMonitorDelayTimer = null;
      if (!disposed && enabled && !micMonitorBlockedByHardware && !micMonitor.getSnapshot().active) {
        void micMonitor.start(selectedMicDeviceId || undefined, distancePreset === 'classroom_far');
      }
    }, delayMs);
  };

  const startWatchdog = () => {
    stopWatchdog();
    watchdogTimer = window.setInterval(() => {
      if (disposed || !enabled || speaking) return;
      const now = Date.now();
      const idleResultMs = now - lastResultAtMs;
      const idleAnyMs = now - lastRecActivityAtMs;
      const voiceSustainedMs = micMonitor.getVoiceSustainedMs();

      // 1. Fast anti-deafness recovery: presenter is speaking clearly (>750ms) but Chrome emitted no onresult for >6.5s!
      if (
        idleResultMs > LEO_FREEZE_IDLE_THRESHOLD_MS &&
        voiceSustainedMs >= LEO_FREEZE_VOICE_THRESHOLD_MS &&
        now - lastWatchdogRestartAtMs > 5500
      ) {
        lastWatchdogRestartAtMs = now;
        lastRecActivityAtMs = now;
        lastResultAtMs = now;
        stopRecSafe();
        resetStreamCursor();
        scheduleRestart(80);
        callbacks.onWatchdogRecovered?.();
        return;
      }

      // 2. Proactive silence VAD refresh: after 22s of total silence, recycle Chrome STT cleanly
      // so Chrome's internal noise gate never adapts deaf to softer far-field voices!
      if (
        idleAnyMs > LEO_SILENCE_VAD_REFRESH_MS &&
        voiceSustainedMs === 0 &&
        settleTimer === null &&
        now - lastWatchdogRestartAtMs > 18000
      ) {
        lastWatchdogRestartAtMs = now;
        lastRecActivityAtMs = now;
        lastResultAtMs = now;
        stopRecSafe();
        resetStreamCursor();
        scheduleRestart(90);
      }
    }, 1200);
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

    // Guard against interim bounce firing toggle_flap twice while still allowing quick open->close with "ringkasan"
    if (
      primary.type === 'toggle_flap' &&
      lastDispatchedIntentType === 'toggle_flap' &&
      now - lastDispatchedAtMs < 650
    ) {
      return;
    }

    if (signature === lastDispatchedSignature && now - lastDispatchedAtMs < 1400) {
      return;
    }
    if (now - lastDispatchedAtMs < 220 && intentKey === lastDispatchedSignature.split('::')[1]) {
      return;
    }

    lastDispatchedSignature = signature;
    lastDispatchedIntentType = primary.type;
    lastDispatchedAtMs = now;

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
      lastResultAtMs = Date.now();
      consecutiveErrors = 0;
      audioCaptureRetryCount = 0;
      if (!speaking && enabled) {
        callbacks.onStatusChange(alwaysListen || isActiveWindowOpen() ? 'listening' : 'standby');
        // Stagger Web Audio monitor start AFTER SpeechRecognition successfully owns the mic
        scheduleMicMonitorStart(280);
      }
    };

    rec.onaudiostart = markActivity;
    rec.onsoundstart = markActivity;
    rec.onspeechstart = markActivity;

    rec.onresult = (ev) => {
      markActivity();
      lastResultAtMs = Date.now();
      if (speaking || Date.now() < echoBlockedUntilMs) return;

      // Clamp finalizedCursorIdx if Chrome collapsed/reset its results array
      if (finalizedCursorIdx > ev.results.length) {
        finalizedCursorIdx = ev.results.length;
        consumedPrefixWords = [];
      }

      // Build primary (alt 0) chunks from finalizedCursorIdx..end
      const primaryChunks: Array<{
        idx: number;
        isFinal: boolean;
        rawWords: string[];
        normWords: string[];
      }> = [];
      const allPrimaryNorm: string[] = [];
      let maxAltCount = 1;

      for (let i = finalizedCursorIdx; i < ev.results.length; i++) {
        const res = ev.results[i];
        if (res.length > maxAltCount) {
          maxAltCount = Math.min(MAX_VOICE_STT_ALTERNATIVES, res.length);
        }
        const rawChunk = (res[0]?.transcript || '').trim();
        const rawWords = splitWords(rawChunk);
        const normWords = rawWords.map(normalizeWord).filter(Boolean);
        primaryChunks.push({ idx: i, isFinal: res.isFinal, rawWords, normWords });
        for (const nw of normWords) allPrimaryNorm.push(nw);
      }

      // Compute how many leading words were already executed inside the active utterance
      let consumedCount = computeConsumedWordCount(allPrimaryNorm, consumedPrefixWords);
      if (consumedPrefixWords.length > 0 && consumedCount === 0) {
        // Stale prefix no longer matches the active buffer -> clear immediately so new commands execute!
        consumedPrefixWords = [];
      }

      // Retire any LEADING isFinal results that are completely covered by consumedCount
      while (
        primaryChunks.length > 0 &&
        primaryChunks[0].isFinal &&
        primaryChunks[0].normWords.length <= consumedCount
      ) {
        const retired = primaryChunks.shift()!;
        finalizedCursorIdx = retired.idx + 1;
        const retiredLen = retired.normWords.length;
        consumedCount -= retiredLen;
        if (retiredLen > 0) {
          consumedPrefixWords = consumedPrefixWords.slice(
            Math.min(retiredLen, consumedPrefixWords.length)
          );
        }
      }

      if (primaryChunks.length === 0) {
        if (ev.results.length >= 65 && !speaking && enabled) {
          stopRecSafe();
          resetStreamCursor();
          scheduleRestart(80);
        }
        return;
      }

      const activeCursorIdx = finalizedCursorIdx;
      const activeResultsLen = ev.results.length;
      const isFinal = primaryChunks.every((c) => c.isFinal);

      // Rebuild remaining normalized primary words after retiring consumed leading finals
      const remainingPrimaryNorm: string[] = [];
      for (const c of primaryChunks) {
        for (const nw of c.normWords) remainingPrimaryNorm.push(nw);
      }

      // Build candidate unconsumed transcripts across all STT alternatives
      const candidates: string[] = [];
      const seen = new Set<string>();

      for (let altIdx = 0; altIdx < maxAltCount; altIdx++) {
        const altRawWords: string[] = [];
        for (const c of primaryChunks) {
          const res = ev.results[c.idx];
          const chunk = (res[altIdx]?.transcript || res[0]?.transcript || '').trim();
          if (!chunk) continue;
          const words = splitWords(chunk);
          for (const w of words) altRawWords.push(w);
        }

        if (altRawWords.length === 0) continue;

        let sliceIdx = 0;
        if (consumedCount > 0) {
          if (altIdx === 0) {
            sliceIdx = consumedCount;
          } else {
            const altNorm = altRawWords.map(normalizeWord).filter(Boolean);
            const altMatch = computeConsumedWordCount(altNorm, consumedPrefixWords);
            // Never allow altIdx > 0 to re-emit already-consumed prefix words
            sliceIdx = Math.max(consumedCount, altMatch);
          }
        }

        if (altRawWords.length <= sliceIdx) continue;
        const joined = altRawWords.slice(sliceIdx).join(' ').trim();
        if (joined && !seen.has(joined.toLowerCase())) {
          seen.add(joined.toLowerCase());
          candidates.push(joined);
        }
      }

      if (candidates.length === 0) {
        if (isFinal) {
          finalizedCursorIdx = activeResultsLen;
          consumedPrefixWords = [];
          if (ev.results.length >= 65 && !speaking && enabled) {
            stopRecSafe();
            resetStreamCursor();
            scheduleRestart(80);
          }
        }
        return;
      }

      // Always report raw heard phrase to drawer monitor so presenter can see what Chrome hears
      callbacks.onRawHeard?.(candidates[0]);

      const requireWake = !alwaysListen && !isActiveWindowOpen();
      const allowDirectFarFieldTriggers = distancePreset === 'classroom_far';
      const best = selectBestPresentationAlternative(
        candidates,
        requireWake,
        allowDirectFarFieldTriggers
      );

      if (!best) {
        if (!requireWake) {
          callbacks.onTranscript(candidates[0], isFinal);
        }
        if (isFinal) {
          finalizedCursorIdx = activeResultsLen;
          consumedPrefixWords = [];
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

      if (best.intent.type !== 'unknown') {
        const snapshotFinal = isFinal;
        const snapshotCursorIdx = activeCursorIdx;
        const snapshotResultsLen = activeResultsLen;
        const snapshotConsumedNorm = remainingPrimaryNorm.slice();
        const snapshotSlotKey = `${activeCursorIdx}:${consumedCount}:${remainingPrimaryNorm.length}`;
        const currentPendingKey = `${best.intent.type}:${best.intent.targetSpread ?? ''}:${best.intent.flapAction ?? ''}`;

        const execute = () => {
          if (settleTimer !== null) {
            window.clearTimeout(settleTimer);
            settleTimer = null;
          }
          pendingIntentKey = '';
          pendingIntentFirstSeenMs = 0;

          if (snapshotFinal) {
            if (finalizedCursorIdx < snapshotResultsLen) {
              finalizedCursorIdx = snapshotResultsLen;
              consumedPrefixWords = [];
            }
          } else if (finalizedCursorIdx === snapshotCursorIdx) {
            consumedPrefixWords = snapshotConsumedNorm;
          }

          dispatchIntentsDeduped(best.intents, best.transcript, snapshotSlotKey);
        };

        if (isFinal) {
          execute();
        } else {
          let targetSettleMs: number;
          if (best.intent.type === 'wake_ack') {
            targetSettleMs = LEO_WAKE_ONLY_SETTLE_MS;
          } else if (endsWithPendingConnector(best.transcript)) {
            targetSettleMs = LEO_CONNECTOR_INTERIM_SETTLE_MS;
          } else if (best.intent.isFastExecutable) {
            targetSettleMs = LEO_FAST_INTERIM_SETTLE_MS;
          } else {
            targetSettleMs = LEO_SPEECH_INTENT_SETTLE_MS;
          }

          const now = Date.now();
          if (currentPendingKey !== pendingIntentKey) {
            pendingIntentKey = currentPendingKey;
            pendingIntentFirstSeenMs = now;
          }

          // Non-starving settle delay: repeated interim echoes for the same intent NEVER delay execution past targetSettleMs!
          const elapsed = now - pendingIntentFirstSeenMs;
          const remainingMs = Math.max(0, targetSettleMs - elapsed);

          if (settleTimer !== null) {
            window.clearTimeout(settleTimer);
            settleTimer = null;
          }

          if (remainingMs === 0) {
            execute();
          } else {
            settleTimer = window.setTimeout(execute, remainingMs);
          }
        }
      } else if (isFinal) {
        if (settleTimer !== null) {
          window.clearTimeout(settleTimer);
          settleTimer = null;
        }
        pendingIntentKey = '';
        pendingIntentFirstSeenMs = 0;
        finalizedCursorIdx = activeResultsLen;
        consumedPrefixWords = [];
        if (!speaking && enabled && !alwaysListen && !isActiveWindowOpen()) {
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
          'Izin mikrofon diblokir browser/iframe. Buka app di tab baru atau izinkan Microphone di ikon gembok address bar.'
        );
        return;
      }
      if (code === 'audio-capture') {
        // Auto-recover from exclusive Windows/Bluetooth mic lock between getUserMedia & SpeechRecognition!
        if (audioCaptureRetryCount < 2) {
          audioCaptureRetryCount += 1;
          micMonitorBlockedByHardware = true;
          if (micMonitorDelayTimer !== null) {
            window.clearTimeout(micMonitorDelayTimer);
            micMonitorDelayTimer = null;
          }
          micMonitor.stop();
          stopRecSafe();
          scheduleRestart(240);
          return;
        }
        enabled = false;
        clearTimers();
        stopWatchdog();
        stopRecSafe();
        micMonitor.stop();
        callbacks.onStatusChange('error');
        callbacks.onError(
          'Mikrofon sedang dipakai aplikasi lain atau tidak terdeteksi. Cek mic sistem atau klik lagi tombol Leo.'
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
      audioCaptureRetryCount = 0;
      micMonitorBlockedByHardware = false;
      lastRecActivityAtMs = Date.now();
      lastResultAtMs = Date.now();

      // Synchronously unlock AudioContext inside user gesture before SpeechRecognition / getUserMedia start
      micMonitor.primeAudioContext();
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
        } else if (alwaysListen) {
          callbacks.onStatusChange('listening');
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
      void micMonitor.setFarFieldRaw(preset === 'classroom_far');
      if (enabled && !speaking && isActiveWindowOpen()) {
        setActiveWindow(getPresetActiveWindowMs());
      }
    },

    getDistancePreset() {
      return distancePreset;
    },

    setAlwaysListen(always: boolean) {
      alwaysListen = always;
      saveLeoAlwaysListen(always);
      if (enabled && !speaking) {
        if (always) {
          callbacks.onStatusChange('listening');
        } else if (!isActiveWindowOpen()) {
          callbacks.onStatusChange('standby');
        }
      }
    },

    getAlwaysListen() {
      return alwaysListen;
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

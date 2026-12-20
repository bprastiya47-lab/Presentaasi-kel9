/**
 * Far-Field 5–10m Web Audio Microphone Pre-Warmer, Hardware AGC & Real-Time Signal Monitor.
 * - Pre-creates & resumes AudioContext synchronously on user gesture before awaiting getUserMedia
 *   so Chrome never leaves AnalyserNode stuck in 'suspended' (0% silence) state.
 * - Uses progressive getUserMedia constraint fallback (full far-field DSP -> standard DSP -> { audio: true })
 *   so USB/Bluetooth/stereo-only mics never fail with OverconstrainedError.
 * - Never blocks SpeechRecognition if getUserMedia fails or conflicts with exclusive audio drivers.
 * - Cleans up MediaStreamTrack & AudioContext strictly on stop()/dispose().
 */

import { readSafeStorage, writeSafeStorage } from './safeStorage';

export const LEO_MIC_DEVICE_STORAGE_KEY = 'passport_leo_mic_device_v1';

export type MicRangeStatus = 'clear' | 'weak' | 'silent';

export interface MicDeviceInfo {
  deviceId: string;
  label: string;
}

export interface MicSignalSnapshot {
  active: boolean;
  level: number; // 0..100 calibrated perceptual voice level
  noiseFloor: number; // 0..100 adaptive room noise floor
  bands: [number, number, number, number]; // 4 live equalizer bar heights (0..1)
  rangeStatus: MicRangeStatus;
  rangeLabel: 'Jelas' | 'Agak Pelan / Jauh' | 'Hening / Cek Mic';
  voiceActive: boolean;
  voiceSustainedMs: number;
  deviceLabel: string;
  error: string | null;
}

export const INITIAL_MIC_SIGNAL: MicSignalSnapshot = {
  active: false,
  level: 0,
  noiseFloor: 6,
  bands: [0.15, 0.15, 0.15, 0.15],
  rangeStatus: 'silent',
  rangeLabel: 'Hening / Cek Mic',
  voiceActive: false,
  voiceSustainedMs: 0,
  deviceLabel: 'Default Mic',
  error: null,
};

export function loadSelectedMicDeviceId(): string {
  return readSafeStorage(LEO_MIC_DEVICE_STORAGE_KEY) ?? '';
}

export function saveSelectedMicDeviceId(deviceId: string): void {
  writeSafeStorage(LEO_MIC_DEVICE_STORAGE_KEY, deviceId);
}

export async function listAudioInputDevices(): Promise<MicDeviceInfo[]> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.mediaDevices ||
    typeof navigator.mediaDevices.enumerateDevices !== 'function'
  ) {
    return [];
  }
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    const inputs = devices.filter((d) => d.kind === 'audioinput');
    return inputs.map((d, idx) => ({
      deviceId: d.deviceId,
      label:
        d.label?.trim() ||
        (d.deviceId === 'default' ? 'Mikrofon Default Sistem' : `Mikrofon ${idx + 1}`),
    }));
  } catch {
    return [];
  }
}

export interface FarFieldMicMonitor {
  primeAudioContext: () => void;
  start: (deviceId?: string, farFieldRaw?: boolean) => Promise<boolean>;
  stop: () => void;
  setDevice: (deviceId: string) => Promise<boolean>;
  setFarFieldRaw: (farFieldRaw: boolean) => Promise<boolean>;
  getSnapshot: () => MicSignalSnapshot;
  getVoiceSustainedMs: () => number;
  subscribe: (listener: (snapshot: MicSignalSnapshot) => void) => () => void;
  dispose: () => void;
}

export function createFarFieldMicMonitor(): FarFieldMicMonitor {
  let stream: MediaStream | null = null;
  let audioCtx: AudioContext | null = null;
  let primedCtx: AudioContext | null = null;
  let sourceNode: MediaStreamAudioSourceNode | null = null;
  let analyser: AnalyserNode | null = null;
  let sampleTimer: number | null = null;
  let disposed = false;
  let active = false;
  let startSeq = 0;
  let currentDeviceId = loadSelectedMicDeviceId();
  let currentFarFieldRaw = true;

  let noiseFloor = 7;
  let smoothedLevel = 0;
  let voiceStartMs = 0;
  let lastVoiceSeenMs = 0;
  let peakRecentLevel = 0;
  let peakRecentAtMs = 0;

  let snapshot: MicSignalSnapshot = { ...INITIAL_MIC_SIGNAL };
  const listeners = new Set<(snap: MicSignalSnapshot) => void>();

  const getAudioCtxCtor = (): (typeof AudioContext) | null => {
    if (typeof window === 'undefined') return null;
    return (
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext ||
      null
    );
  };

  const emit = () => {
    const copy: MicSignalSnapshot = {
      ...snapshot,
      bands: [...snapshot.bands] as [number, number, number, number],
    };
    listeners.forEach((fn) => {
      try {
        fn(copy);
      } catch {
        // Ignore listener errors
      }
    });
  };

  const closeCtxSafe = (ctx: AudioContext | null) => {
    if (!ctx) return;
    try {
      if (ctx.state !== 'closed') {
        void ctx.close().catch(() => {});
      }
    } catch {
      // Ignore
    }
  };

  const cleanupAudioNodes = () => {
    active = false;
    if (sampleTimer !== null) {
      window.clearInterval(sampleTimer);
      sampleTimer = null;
    }
    if (sourceNode) {
      try {
        sourceNode.disconnect();
      } catch {
        // Ignore
      }
      sourceNode = null;
    }
    if (analyser) {
      try {
        analyser.disconnect();
      } catch {
        // Ignore
      }
      analyser = null;
    }
    if (stream) {
      stream.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // Ignore
        }
      });
      stream = null;
    }
    if (audioCtx) {
      const ctxToClose = audioCtx;
      audioCtx = null;
      closeCtxSafe(ctxToClose);
    }
    smoothedLevel = 0;
    voiceStartMs = 0;
    lastVoiceSeenMs = 0;
  };

  /**
   * Call synchronously inside user click / keypress handler so Chrome unlocks AudioContext
   * before any async getUserMedia() delay.
   */
  const primeAudioContext = () => {
    if (disposed) return;
    const Ctx = getAudioCtxCtor();
    if (!Ctx) return;
    if (audioCtx && audioCtx.state === 'suspended') {
      void audioCtx.resume().catch(() => {});
      return;
    }
    if (!primedCtx || primedCtx.state === 'closed') {
      try {
        primedCtx = new Ctx();
      } catch {
        primedCtx = null;
      }
    }
    if (primedCtx && primedCtx.state === 'suspended') {
      void primedCtx.resume().catch(() => {});
    }
  };

  const acquireStream = async (
    deviceId?: string,
    farFieldRaw = true
  ): Promise<{ stream: MediaStream | null; error: string | null }> => {
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function'
    ) {
      return { stream: null, error: 'Browser tidak mendukung monitor audio Web Audio.' };
    }

    // In far-field 5–10m mode, disabling noiseSuppression & echoCancellation prevents
    // Windows/macOS close-talk beamforming APOs from canceling distant presenter voices!
    const dspBase: MediaTrackConstraints = farFieldRaw
      ? {
          autoGainControl: true,
          noiseSuppression: false,
          echoCancellation: false,
          channelCount: { ideal: 1 },
        }
      : {
          autoGainControl: true,
          noiseSuppression: true,
          echoCancellation: true,
          channelCount: { ideal: 1 },
        };

    const attempts: MediaStreamConstraints[] = [];

    if (deviceId && deviceId !== 'default') {
      attempts.push({
        audio: {
          deviceId: { ideal: deviceId },
          ...dspBase,
        },
        video: false,
      });
    }

    attempts.push({
      audio: dspBase,
      video: false,
    });

    attempts.push({
      audio: true,
      video: false,
    });

    let lastErr: unknown = null;
    for (const constraints of attempts) {
      try {
        const mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
        return { stream: mediaStream, error: null };
      } catch (err) {
        lastErr = err;
        const errName = err instanceof DOMException ? err.name : '';
        if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
          break;
        }
      }
    }

    const message =
      lastErr instanceof Error ? lastErr.message : 'Monitor sinyal mic tidak tersedia';
    return { stream: null, error: message };
  };

  const start = async (deviceId?: string, farFieldRaw?: boolean): Promise<boolean> => {
    if (disposed) return false;
    if (deviceId !== undefined) {
      currentDeviceId = deviceId;
    }
    if (farFieldRaw !== undefined) {
      currentFarFieldRaw = farFieldRaw;
    }

    const seq = ++startSeq;
    primeAudioContext();
    cleanupAudioNodes();

    const { stream: mediaStream, error } = await acquireStream(
      currentDeviceId || undefined,
      currentFarFieldRaw
    );

    // Abort if stopped, disposed, or superseded by a newer start() call while awaiting getUserMedia
    if (disposed || seq !== startSeq) {
      if (mediaStream) {
        mediaStream.getTracks().forEach((t) => t.stop());
      }
      return false;
    }

    if (!mediaStream) {
      snapshot = {
        ...INITIAL_MIC_SIGNAL,
        error,
      };
      emit();
      return false;
    }

    const Ctx = getAudioCtxCtor();
    if (!Ctx) {
      mediaStream.getTracks().forEach((t) => t.stop());
      return false;
    }

    try {
      const ctx = primedCtx && primedCtx.state !== 'closed' ? primedCtx : new Ctx();
      primedCtx = null;
      if (ctx.state === 'suspended') {
        void ctx.resume().catch(() => {});
      }

      const src = ctx.createMediaStreamSource(mediaStream);
      const node = ctx.createAnalyser();
      node.fftSize = 512;
      node.smoothingTimeConstant = 0.62;
      src.connect(node);

      stream = mediaStream;
      audioCtx = ctx;
      sourceNode = src;
      analyser = node;
      active = true;
      noiseFloor = 7;
      smoothedLevel = 0;
      voiceStartMs = 0;
      lastVoiceSeenMs = 0;

      const audioTrack = mediaStream.getAudioTracks()[0];
      const trackLabel = audioTrack?.label?.trim() || 'Mikrofon Aktif';
      const timeDomain = new Uint8Array(node.fftSize);
      const freqData = new Uint8Array(node.frequencyBinCount);

      sampleTimer = window.setInterval(() => {
        if (!active || !analyser || disposed) return;

        // Auto-recover if browser suspended AudioContext between gestures
        if (audioCtx && audioCtx.state === 'suspended') {
          void audioCtx.resume().catch(() => {});
        }

        analyser.getByteTimeDomainData(timeDomain);
        analyser.getByteFrequencyData(freqData);

        let sumSq = 0;
        for (let i = 0; i < timeDomain.length; i++) {
          const normalized = (timeDomain[i] - 128) / 128;
          sumSq += normalized * normalized;
        }
        const rms = Math.sqrt(sumSq / timeDomain.length);

        const db = 20 * Math.log10(Math.max(rms, 0.0001));
        const rawPct = Math.max(0, Math.min(100, ((db + 58) / 48) * 100));

        smoothedLevel =
          rawPct > smoothedLevel
            ? smoothedLevel * 0.35 + rawPct * 0.65
            : smoothedLevel * 0.72 + rawPct * 0.28;

        if (smoothedLevel < noiseFloor + 12) {
          noiseFloor = Math.max(3, Math.min(45, noiseFloor * 0.96 + smoothedLevel * 0.04));
        } else {
          noiseFloor = Math.max(3, Math.min(45, noiseFloor * 0.996 + smoothedLevel * 0.004));
        }

        const binRanges: [number, number][] = [
          [2, 6],
          [6, 14],
          [14, 26],
          [26, 44],
        ];
        const bands = binRanges.map(([startBin, endBin]) => {
          let sum = 0;
          const end = Math.min(freqData.length, endBin);
          for (let b = startBin; b < end; b++) {
            sum += freqData[b];
          }
          const avg = sum / Math.max(1, end - startBin);
          const scaled = Math.pow(avg / 255, 0.78) * 1.45;
          return Math.max(0.14, Math.min(1, scaled));
        }) as [number, number, number, number];

        const now = Date.now();
        const snrMargin = smoothedLevel - noiseFloor;
        const isVoiceNow = smoothedLevel >= 12 && snrMargin >= 7;

        if (isVoiceNow) {
          if (voiceStartMs === 0) {
            voiceStartMs = now;
          }
          lastVoiceSeenMs = now;
        } else if (voiceStartMs > 0 && now - lastVoiceSeenMs > 420) {
          voiceStartMs = 0;
        }

        const voiceSustainedMs = voiceStartMs > 0 ? now - voiceStartMs : 0;

        if (smoothedLevel > peakRecentLevel || now - peakRecentAtMs > 2800) {
          peakRecentLevel = smoothedLevel;
          peakRecentAtMs = now;
        }

        const evalLevel = Math.max(smoothedLevel, peakRecentLevel * 0.85);
        let rangeStatus: MicRangeStatus;
        let rangeLabel: MicSignalSnapshot['rangeLabel'];
        if (evalLevel >= 34 && evalLevel - noiseFloor >= 12) {
          rangeStatus = 'clear';
          rangeLabel = 'Jelas';
        } else if (evalLevel >= 14 && evalLevel - noiseFloor >= 5) {
          rangeStatus = 'weak';
          rangeLabel = 'Agak Pelan / Jauh';
        } else {
          rangeStatus = 'silent';
          rangeLabel = 'Hening / Cek Mic';
        }

        snapshot = {
          active: true,
          level: Math.round(smoothedLevel),
          noiseFloor: Math.round(noiseFloor),
          bands,
          rangeStatus,
          rangeLabel,
          voiceActive: isVoiceNow,
          voiceSustainedMs,
          deviceLabel: trackLabel,
          error: null,
        };
        emit();
      }, 62);

      snapshot = {
        ...INITIAL_MIC_SIGNAL,
        active: true,
        deviceLabel: trackLabel,
      };
      emit();
      return true;
    } catch (err) {
      mediaStream.getTracks().forEach((t) => t.stop());
      cleanupAudioNodes();
      snapshot = {
        ...INITIAL_MIC_SIGNAL,
        error: err instanceof Error ? err.message : 'Gagal inisialisasi monitor mic',
      };
      emit();
      return false;
    }
  };

  const stop = () => {
    startSeq += 1;
    cleanupAudioNodes();
    snapshot = { ...INITIAL_MIC_SIGNAL };
    emit();
  };

  return {
    primeAudioContext,
    start,
    stop,
    async setDevice(deviceId: string) {
      currentDeviceId = deviceId;
      saveSelectedMicDeviceId(deviceId);
      if (active) {
        return start(deviceId, currentFarFieldRaw);
      }
      return true;
    },
    async setFarFieldRaw(farFieldRaw: boolean) {
      currentFarFieldRaw = farFieldRaw;
      if (active) {
        return start(currentDeviceId || undefined, farFieldRaw);
      }
      return true;
    },
    getSnapshot() {
      return snapshot;
    },
    getVoiceSustainedMs() {
      return snapshot.voiceSustainedMs;
    },
    subscribe(listener) {
      listeners.add(listener);
      listener(snapshot);
      return () => {
        listeners.delete(listener);
      };
    },
    dispose() {
      disposed = true;
      startSeq += 1;
      cleanupAudioNodes();
      closeCtxSafe(primedCtx);
      primedCtx = null;
      listeners.clear();
    },
  };
}

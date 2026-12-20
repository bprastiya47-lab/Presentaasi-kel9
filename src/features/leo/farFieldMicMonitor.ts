/**
 * Far-Field 5–10m Web Audio Microphone Pre-Warmer, Hardware AGC & Real-Time Signal Monitor.
 * - Requests getUserMedia with far-field DSP constraints (AGC + Noise Suppression + Echo Cancellation, mono).
 * - Uses AnalyserNode (fftSize = 512) to measure live level (0–100%), 4-band equalizer, adaptive room noise floor,
 *   and sustained human voice duration (used by the Silent-Freeze Watchdog).
 * - Never blocks SpeechRecognition if getUserMedia fails or is denied.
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
      label: d.label?.trim() || (d.deviceId === 'default' ? 'Mikrofon Default Sistem' : `Mikrofon ${idx + 1}`),
    }));
  } catch {
    return [];
  }
}

export interface FarFieldMicMonitor {
  start: (deviceId?: string) => Promise<boolean>;
  stop: () => void;
  setDevice: (deviceId: string) => Promise<boolean>;
  getSnapshot: () => MicSignalSnapshot;
  getVoiceSustainedMs: () => number;
  subscribe: (listener: (snapshot: MicSignalSnapshot) => void) => () => void;
  dispose: () => void;
}

export function createFarFieldMicMonitor(): FarFieldMicMonitor {
  let stream: MediaStream | null = null;
  let audioCtx: AudioContext | null = null;
  let sourceNode: MediaStreamAudioSourceNode | null = null;
  let analyser: AnalyserNode | null = null;
  let sampleTimer: number | null = null;
  let disposed = false;
  let active = false;
  let currentDeviceId = loadSelectedMicDeviceId();

  let noiseFloor = 7;
  let smoothedLevel = 0;
  let voiceStartMs = 0;
  let lastVoiceSeenMs = 0;
  let peakRecentLevel = 0;
  let peakRecentAtMs = 0;

  let snapshot: MicSignalSnapshot = { ...INITIAL_MIC_SIGNAL };
  const listeners = new Set<(snap: MicSignalSnapshot) => void>();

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
      try {
        void ctxToClose.close().catch(() => {});
      } catch {
        // Ignore
      }
    }
    smoothedLevel = 0;
    voiceStartMs = 0;
    lastVoiceSeenMs = 0;
  };

  const buildAudioConstraints = (deviceId?: string): MediaTrackConstraints => {
    const base: MediaTrackConstraints = {
      autoGainControl: true,
      noiseSuppression: true,
      echoCancellation: true,
      channelCount: 1,
    };
    if (deviceId && deviceId !== 'default') {
      base.deviceId = { exact: deviceId };
    }
    return base;
  };

  const acquireStream = async (deviceId?: string): Promise<MediaStream | null> => {
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function'
    ) {
      return null;
    }
    try {
      return await navigator.mediaDevices.getUserMedia({
        audio: buildAudioConstraints(deviceId),
        video: false,
      });
    } catch (err) {
      // If specific saved device is unplugged, transparently fallback to default mic
      if (deviceId) {
        try {
          return await navigator.mediaDevices.getUserMedia({
            audio: buildAudioConstraints(undefined),
            video: false,
          });
        } catch {
          // Propagate graceful failure below
        }
      }
      const message = err instanceof Error ? err.message : 'Monitor audio tidak tersedia';
      snapshot = {
        ...INITIAL_MIC_SIGNAL,
        error: message,
      };
      emit();
      return null;
    }
  };

  const start = async (deviceId?: string): Promise<boolean> => {
    if (disposed) return false;
    if (deviceId !== undefined) {
      currentDeviceId = deviceId;
    }

    cleanupAudioNodes();

    const mediaStream = await acquireStream(currentDeviceId || undefined);
    if (!mediaStream || disposed) {
      if (mediaStream) {
        mediaStream.getTracks().forEach((t) => t.stop());
      }
      return false;
    }

    const Ctx =
      typeof window !== 'undefined'
        ? window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
        : undefined;
    if (!Ctx) {
      mediaStream.getTracks().forEach((t) => t.stop());
      return false;
    }

    try {
      const ctx = new Ctx();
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

      const trackLabel = mediaStream.getAudioTracks()[0]?.label?.trim() || 'Mikrofon Aktif';
      const timeDomain = new Uint8Array(node.fftSize);
      const freqData = new Uint8Array(node.frequencyBinCount);

      // Sample at ~16Hz (every 62ms) — buttery UI without heavy CPU load
      sampleTimer = window.setInterval(() => {
        if (!active || !analyser || disposed) return;

        analyser.getByteTimeDomainData(timeDomain);
        analyser.getByteFrequencyData(freqData);

        // Compute RMS energy from waveform
        let sumSq = 0;
        for (let i = 0; i < timeDomain.length; i++) {
          const normalized = (timeDomain[i] - 128) / 128;
          sumSq += normalized * normalized;
        }
        const rms = Math.sqrt(sumSq / timeDomain.length);

        // Perceptual dB scaling boosted for 5–10m far-field voice sensitivity
        const db = 20 * Math.log10(Math.max(rms, 0.0001));
        const rawPct = Math.max(0, Math.min(100, ((db + 58) / 48) * 100));

        // Fast attack, smooth decay for legible equalizer movement
        smoothedLevel =
          rawPct > smoothedLevel
            ? smoothedLevel * 0.35 + rawPct * 0.65
            : smoothedLevel * 0.72 + rawPct * 0.28;

        // Track adaptive room noise floor slowly when quiet
        if (smoothedLevel < noiseFloor + 12) {
          noiseFloor = Math.max(3, Math.min(45, noiseFloor * 0.96 + smoothedLevel * 0.04));
        } else {
          // Very slow upward drift if room ambience permanently rises
          noiseFloor = Math.max(3, Math.min(45, noiseFloor * 0.996 + smoothedLevel * 0.004));
        }

        // Speech-band energy focus (roughly 250Hz..3400Hz across fftSize=512 bins)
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
          // Boost far-field mid-voice harmonics slightly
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
          // Reset sustained counter only after 420ms silence gap (bridges brief pauses between words)
          voiceStartMs = 0;
        }

        const voiceSustainedMs = voiceStartMs > 0 ? now - voiceStartMs : 0;

        if (smoothedLevel > peakRecentLevel || now - peakRecentAtMs > 2800) {
          peakRecentLevel = smoothedLevel;
          peakRecentAtMs = now;
        }

        // Range quality status calibrated for 5–10m classroom speaker projection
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
    cleanupAudioNodes();
    snapshot = { ...INITIAL_MIC_SIGNAL };
    emit();
  };

  return {
    start,
    stop,
    async setDevice(deviceId: string) {
      currentDeviceId = deviceId;
      saveSelectedMicDeviceId(deviceId);
      if (active) {
        return start(deviceId);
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
      cleanupAudioNodes();
      listeners.clear();
    },
  };
}

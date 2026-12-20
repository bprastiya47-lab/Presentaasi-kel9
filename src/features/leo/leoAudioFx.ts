/**
 * Synthesized Zero-Dependency Web Audio SFX calibrated for Classroom Speakers:
 * 1. Crisp Leo command acknowledgement tick (`playLeoConfirmTick`)
 * 2. Warm, clear two-note wake chime (`playLeoWakeChime`)
 * 3. Gentle descending standby tone when Active Window expires (`playLeoListeningExpiredTone`)
 * 4. Subtle organic paper page-flip whoosh (`playPageFlipSfx`)
 */

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    try {
      sharedAudioCtx = new Ctx();
    } catch {
      return null;
    }
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

/**
 * Crisp precision click/tick when Leo executes a presentation command.
 * Tuned to cut cleanly through classroom acoustics without being harsh.
 */
export function playLeoConfirmTick(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    // Primary harmonic body
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(740, now);
    osc.frequency.exponentialRampToValueAtTime(1120, now + 0.055);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.11, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.105);

    // Subtle crisp transient overtone for far-field speaker clarity
    const overtone = ctx.createOscillator();
    const overGain = ctx.createGain();
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(1480, now);
    overtone.frequency.exponentialRampToValueAtTime(1760, now + 0.04);
    overGain.gain.setValueAtTime(0.001, now);
    overGain.gain.exponentialRampToValueAtTime(0.035, now + 0.008);
    overGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    overtone.connect(overGain);
    overGain.connect(ctx.destination);
    overtone.start(now);
    overtone.stop(now + 0.065);
  } catch {
    // Ignore audio errors
  }
}

/**
 * Clear, warm two-note ascending wake chime when "Leo" is called or mic turns on.
 * Audible from 5–10m away in a classroom without locking the microphone.
 */
export function playLeoWakeChime(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const notes = [587.33, 880.0]; // D5 -> A5 (clean resonant fifth)
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.072;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.095, start + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.19);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.2);
    });
  } catch {
    // Ignore
  }
}

/**
 * Very soft descending two-note tone when Active Listening Window expires -> returns to Standby.
 */
export function playLeoListeningExpiredTone(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const notes = [523.25, 392.0]; // C5 -> G4 soft settle
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.085;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.038, start + 0.016);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.17);
    });
  } catch {
    // Ignore
  }
}

/**
 * Realistic soft paper-turn sound using filtered noise envelope.
 */
export function playPageFlipSfx(direction: 'forward' | 'backward' = 'forward'): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const duration = 0.24;
    const sampleRate = ctx.sampleRate;
    const frameCount = Math.floor(sampleRate * duration);
    const buffer = ctx.createBuffer(1, frameCount, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frameCount; i++) {
      const t = i / frameCount;
      // Smooth bell-shaped rustle envelope
      const env = Math.sin(Math.PI * t) * Math.pow(1 - t * 0.35, 1.4);
      data[i] = (Math.random() * 2 - 1) * env;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    const now = ctx.currentTime;
    const startFreq = direction === 'forward' ? 950 : 1450;
    const endFreq = direction === 'forward' ? 1950 : 850;
    filter.frequency.setValueAtTime(startFreq, now);
    filter.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    filter.Q.value = 1.6;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.11, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + duration + 0.02);
  } catch {
    // Ignore
  }
}

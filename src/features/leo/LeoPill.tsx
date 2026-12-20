import React, { useEffect, useState } from 'react';
import {
  Volume2,
  VolumeX,
  ChevronUp,
  ChevronDown,
  Send,
  Sparkles,
  Mic,
  Radio,
  Zap,
  Square,
  RefreshCw,
} from 'lucide-react';
import { LeoLogo } from './LeoLogo';
import {
  INITIAL_MIC_SIGNAL,
  listAudioInputDevices,
  type MicDeviceInfo,
  type MicSignalSnapshot,
} from './farFieldMicMonitor';
import type {
  ActiveWindowSnapshot,
  LeoDistancePreset,
  LeoResponseMode,
  LeoStatus,
} from './leoPresentationEngine';

interface LeoPillProps {
  status: LeoStatus;
  voiceMuted: boolean;
  distancePreset: LeoDistancePreset;
  responseMode: LeoResponseMode;
  alwaysListen: boolean;
  selectedMicDeviceId: string;
  lastTranscript: string;
  toastLabel: string;
  errorMsg: string | null;
  subscribeMicSignal: (listener: (snapshot: MicSignalSnapshot) => void) => () => void;
  subscribeActiveWindow: (listener: (snapshot: ActiveWindowSnapshot) => void) => () => void;
  onToggleMic: () => void;
  onInterruptSpeech: () => void;
  onToggleVoiceMute: () => void;
  onChangeDistancePreset: (preset: LeoDistancePreset) => void;
  onChangeResponseMode: (mode: LeoResponseMode) => void;
  onToggleAlwaysListen: () => void;
  onSelectMicDevice: (deviceId: string) => void;
  onSubmitCommand: (cmd: string) => void;
  onGreetAudience: () => void;
}

const QUICK_COMMANDS = [
  { label: 'Intro Kelompok', cmd: 'leo perkenalkan kelompok', accent: true },
  { label: 'Rangkum Slide', cmd: 'leo jelaskan halaman ini', accent: true },
  { label: 'Ringkasan', cmd: 'leo ringkasan', accent: false },
  { label: 'Sapa', cmd: 'leo sapa audiens', accent: false },
  { label: 'Buka', cmd: 'leo buka', accent: false },
  { label: 'Next', cmd: 'leo next', accent: false },
  { label: 'Prev', cmd: 'leo prev', accent: false },
  { label: 'Fokus Kiri', cmd: 'leo fokus kiri', accent: false },
  { label: 'Fokus Kanan', cmd: 'leo fokus kanan', accent: false },
  { label: 'Maximize', cmd: 'leo maximize', accent: false },
  { label: 'Normal', cmd: 'leo normal', accent: false },
  { label: 'Kurt Lewin', cmd: 'leo ke kurt lewin', accent: false },
  { label: 'Kesimpulan', cmd: 'leo ke kesimpulan', accent: false },
];

const INITIAL_ACTIVE_WINDOW: ActiveWindowSnapshot = {
  active: false,
  remainingMs: 0,
  totalMs: 45000,
  progress: 0,
};

/**
 * Ultra-compact ReFourX Leo AI corner orb-pill engineered for 5–10m projector legibility
 * without ever obstructing the 3D passport book.
 */
export const LeoPill: React.FC<LeoPillProps> = ({
  status,
  voiceMuted,
  distancePreset,
  responseMode,
  alwaysListen,
  selectedMicDeviceId,
  lastTranscript,
  toastLabel,
  errorMsg,
  subscribeMicSignal,
  subscribeActiveWindow,
  onToggleMic,
  onInterruptSpeech,
  onToggleVoiceMute,
  onChangeDistancePreset,
  onChangeResponseMode,
  onToggleAlwaysListen,
  onSelectMicDevice,
  onSubmitCommand,
  onGreetAudience,
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [textInput, setTextInput] = useState('');
  const [micSignal, setMicSignal] = useState<MicSignalSnapshot>(INITIAL_MIC_SIGNAL);
  const [activeWindow, setActiveWindow] = useState<ActiveWindowSnapshot>(INITIAL_ACTIVE_WINDOW);
  const [devices, setDevices] = useState<MicDeviceInfo[]>([]);

  const isMicActive = status === 'standby' || status === 'listening' || status === 'speaking';

  // Subscribe directly to real-time mic waveform & active-window countdown so App/3D book never re-render!
  useEffect(() => {
    const unsubMic = subscribeMicSignal(setMicSignal);
    const unsubWindow = subscribeActiveWindow(setActiveWindow);
    return () => {
      unsubMic();
      unsubWindow();
    };
  }, [subscribeMicSignal, subscribeActiveWindow]);

  // Refresh available audio input devices when drawer opens or mic turns on
  useEffect(() => {
    if (!drawerOpen && !isMicActive) return;
    let mounted = true;
    const refresh = async () => {
      const list = await listAudioInputDevices();
      if (mounted) setDevices(list);
    };
    void refresh();

    const mediaDevices = typeof navigator !== 'undefined' ? navigator.mediaDevices : undefined;
    const onDeviceChange = () => {
      void refresh();
    };
    mediaDevices?.addEventListener?.('devicechange', onDeviceChange);
    return () => {
      mounted = false;
      mediaDevices?.removeEventListener?.('devicechange', onDeviceChange);
    };
  }, [drawerOpen, isMicActive]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = textInput.trim();
    if (!clean) return;
    onSubmitCommand(clean);
    setTextInput('');
  };

  const handleMainPillClick = () => {
    // Instant Barge-In: clicking pill while Leo is speaking immediately stops speech & resumes listening!
    if (status === 'speaking') {
      onInterruptSpeech();
      return;
    }
    onToggleMic();
  };

  const signalBadgeColor =
    micSignal.rangeStatus === 'clear'
      ? 'bg-[#C4F135]/18 text-[#C4F135] border-[#C4F135]/40'
      : micSignal.rangeStatus === 'weak'
        ? 'bg-amber-400/15 text-amber-300 border-amber-400/35'
        : 'bg-zinc-700/40 text-zinc-400 border-white/10';

  const statusPillLabel =
    status === 'speaking'
      ? 'BICARA'
      : alwaysListen && isMicActive
        ? 'BEBAS WAKE'
        : status === 'listening'
          ? 'MENDENGAR...'
          : status === 'standby'
            ? distancePreset === 'classroom_far'
              ? 'SIAGA 10M'
              : 'SIAGA 3M'
            : status === 'error'
              ? 'MIC !'
              : 'Leo';

  const remainingSec = Math.ceil(activeWindow.remainingMs / 1000);

  return (
    <div className="fixed bottom-2.5 right-3 z-50 flex flex-col items-end gap-1.5 select-none">
      {/* Compact Ephemeral Transcript / Feedback Toast */}
      {(toastLabel || errorMsg) && (
        <div
          role="status"
          aria-live="polite"
          className={`max-w-[290px] rounded-lg border px-3 py-1.5 text-[11px] font-medium shadow-xl backdrop-blur-md ${
            errorMsg
              ? 'border-rose-400/40 bg-[#1B1012]/95 text-rose-200'
              : 'border-[#C4F135]/40 bg-[#0F1410]/95 text-[#F2F7F2]'
          }`}
        >
          {errorMsg ? (
            <span>{errorMsg}</span>
          ) : (
            <div className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#C4F135]" />
              <span className="truncate">{toastLabel}</span>
            </div>
          )}
        </div>
      )}

      {/* Expandable Far-Field Control & Command Drawer (Closed by Default) */}
      {drawerOpen && (
        <div className="w-[312px] rounded-2xl border border-white/14 bg-[#0D130F]/96 p-3 text-[#F4F7F4] shadow-2xl backdrop-blur-xl">
          {/* Header */}
          <div className="mb-2.5 flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-[#C4F135]" />
              <span className="text-[11px] font-bold tracking-wide text-white">Leo AI · Far-Field</span>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onInterruptSpeech}
                title="Potong / Hentikan Suara Leo"
                className={`flex h-6 items-center gap-1 rounded-md px-2 text-[10px] font-bold transition ${
                  status === 'speaking'
                    ? 'bg-rose-500/25 text-rose-200 ring-1 ring-rose-400/50 hover:bg-rose-500/35'
                    : 'bg-white/8 text-zinc-400 hover:bg-white/15 hover:text-white'
                }`}
              >
                <Square className="h-2.5 w-2.5 fill-current" />
                Stop Suara
              </button>
              <button
                type="button"
                onClick={onToggleVoiceMute}
                title={voiceMuted ? 'Aktifkan Suara TTS Leo' : 'Mute TTS (Chime saja)'}
                className={`flex h-6 w-6 items-center justify-center rounded-md transition ${
                  voiceMuted
                    ? 'bg-amber-400/20 text-amber-300'
                    : 'bg-white/10 text-zinc-300 hover:text-white'
                }`}
              >
                {voiceMuted ? <VolumeX className="h-3 w-3" /> : <Volume2 className="h-3 w-3" />}
              </button>
              <button
                type="button"
                onClick={onGreetAudience}
                className="rounded-md bg-[#C4F135]/15 px-2 py-0.5 text-[10px] font-bold text-[#C4F135] hover:bg-[#C4F135]/25"
              >
                Sapa
              </button>
            </div>
          </div>

          {/* Distance Preset & Response Mode Toggles */}
          <div className="mb-2.5 grid grid-cols-2 gap-1.5">
            <div className="rounded-lg border border-white/10 bg-black/30 p-1.5">
              <div className="mb-1 flex items-center gap-1 text-[9px] font-semibold uppercase tracking-wider text-zinc-400">
                <Radio className="h-2.5 w-2.5 text-[#C4F135]" />
                Mode Jarak
              </div>
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() => onChangeDistancePreset('desk')}
                  className={`rounded px-1.5 py-1 text-[9.5px] font-semibold transition ${
                    distancePreset === 'desk'
                      ? 'bg-[#C4F135] text-[#0A0F0B]'
                      : 'bg-white/6 text-zinc-300 hover:bg-white/12'
                  }`}
                >
                  Meja 1–3m
                </button>
                <button
                  type="button"
                  onClick={() => onChangeDistancePreset('classroom_far')}
                  className={`rounded px-1.5 py-1 text-[9.5px] font-semibold transition ${
                    distancePreset === 'classroom_far'
                      ? 'bg-[#C4F135] text-[#0A0F0B]'
                      : 'bg-white/6 text-zinc-300 hover:bg-white/12'
                  }`}
                >
                  Kelas 5–10m
                </button>
              </div>
            </div>

            <div className="rounded-lg border border-white/10 bg-black/30 p-1.5">
              <div className="mb-1 flex items-center gap-1 text-[9px] font-semibold uppercase tracking-wider text-zinc-400">
                <Zap className="h-2.5 w-2.5 text-[#C4F135]" />
                Respon Cepat
              </div>
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() => onChangeResponseMode('fast_chime')}
                  className={`rounded px-1.5 py-1 text-[9.5px] font-semibold transition ${
                    responseMode === 'fast_chime'
                      ? 'bg-[#C4F135] text-[#0A0F0B]'
                      : 'bg-white/6 text-zinc-300 hover:bg-white/12'
                  }`}
                >
                  Kilat
                </button>
                <button
                  type="button"
                  onClick={() => onChangeResponseMode('voice_chime')}
                  className={`rounded px-1.5 py-1 text-[9.5px] font-semibold transition ${
                    responseMode === 'voice_chime'
                      ? 'bg-[#C4F135] text-[#0A0F0B]'
                      : 'bg-white/6 text-zinc-300 hover:bg-white/12'
                  }`}
                >
                  Suara+Chime
                </button>
              </div>
            </div>
          </div>

          {/* Bebas Wake / Stage Direct-Command Toggle */}
          <button
            type="button"
            onClick={onToggleAlwaysListen}
            className={`mb-2.5 flex w-full items-center justify-between rounded-lg border px-2.5 py-1.5 text-left transition ${
              alwaysListen
                ? 'border-[#C4F135]/55 bg-[#C4F135]/14 text-[#F4F7F4]'
                : 'border-white/10 bg-black/30 text-zinc-300 hover:border-white/20'
            }`}
          >
            <div className="min-w-0 pr-2">
              <div className="flex items-center gap-1.5 text-[10px] font-bold">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    alwaysListen ? 'bg-[#C4F135]' : 'bg-zinc-500'
                  }`}
                />
                <span>Bebas Wake (Tanpa panggil “Leo”)</span>
              </div>
              <p className="truncate text-[9px] text-zinc-400">
                {alwaysListen
                  ? 'Aktif — bilang “next”, “balik”, “ringkasan” langsung'
                  : 'Cocok jarak 5–10m: perintah langsung tanpa “Leo”'}
              </p>
            </div>
            <span
              className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] font-extrabold tracking-wide ${
                alwaysListen
                  ? 'bg-[#C4F135] text-[#0A0F0B]'
                  : 'bg-white/8 text-zinc-400'
              }`}
            >
              {alwaysListen ? 'ON' : 'OFF'}
            </span>
          </button>

          {/* Live Far-Field Mic Signal Meter & Device Picker */}
          <div className="mb-2.5 rounded-lg border border-white/10 bg-black/35 p-2">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[10px] font-semibold text-zinc-200">
                <Mic className={`h-3 w-3 ${isMicActive ? 'text-[#C4F135]' : 'text-zinc-400'}`} />
                <span>Sinyal Mic</span>
                <span className="font-mono text-[9.5px] text-zinc-400">
                  {micSignal.active ? `${micSignal.level}%` : isMicActive ? 'STT' : 'Off'}
                </span>
              </div>
              <div className="flex items-center gap-1">
                <span
                  className={`rounded border px-1.5 py-0.5 text-[9px] font-bold tracking-wide ${
                    micSignal.active
                      ? signalBadgeColor
                      : isMicActive
                        ? 'border-[#C4F135]/40 bg-[#C4F135]/15 text-[#C4F135]'
                        : 'border-white/10 bg-white/5 text-zinc-400'
                  }`}
                >
                  {micSignal.active
                    ? micSignal.rangeLabel
                    : isMicActive
                      ? 'Aktif (STT)'
                      : 'Mic Mati'}
                </span>
                <button
                  type="button"
                  onClick={onToggleMic}
                  className={`rounded px-1.5 py-0.5 text-[9px] font-bold transition ${
                    isMicActive
                      ? 'bg-rose-500/20 text-rose-200 hover:bg-rose-500/30'
                      : 'bg-[#C4F135] text-[#0A0F0B] hover:brightness-110'
                  }`}
                >
                  {isMicActive ? 'Matikan' : 'Nyalakan'}
                </button>
              </div>
            </div>

            {/* Signal Bar + Noise Floor Marker */}
            <div className="relative mb-2 h-2 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className={`h-full rounded-full transition-[width] duration-75 ${
                  micSignal.active
                    ? micSignal.rangeStatus === 'clear'
                      ? 'bg-[#C4F135]'
                      : micSignal.rangeStatus === 'weak'
                        ? 'bg-amber-400'
                        : 'bg-zinc-500'
                    : isMicActive
                      ? 'bg-[#C4F135]/60 animate-pulse'
                      : 'bg-zinc-600'
                }`}
                style={{
                  width: `${
                    micSignal.active ? Math.max(4, micSignal.level) : isMicActive ? 45 : 0
                  }%`,
                }}
              />
              {micSignal.active && (
                <div
                  title={`Noise floor ruangan: ${micSignal.noiseFloor}%`}
                  className="absolute top-0 bottom-0 w-[2px] bg-white/60"
                  style={{ left: `${Math.min(96, micSignal.noiseFloor)}%` }}
                />
              )}
            </div>

            {/* Audio Input Device Selector */}
            <div className="flex items-center gap-1">
              <select
                aria-label="Pilih perangkat mikrofon"
                value={selectedMicDeviceId}
                onChange={(e) => onSelectMicDevice(e.target.value)}
                className="w-full truncate rounded-md border border-white/12 bg-[#090D0A] px-2 py-1 text-[10px] text-zinc-200 focus:border-[#C4F135]/70 focus:outline-none"
              >
                <option value="">Mikrofon Default Sistem</option>
                {devices.map((dev) => (
                  <option key={dev.deviceId} value={dev.deviceId}>
                    {dev.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                title="Refresh daftar mikrofon"
                onClick={async () => {
                  const list = await listAudioInputDevices();
                  setDevices(list);
                }}
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-white/10 bg-white/5 text-zinc-300 hover:bg-white/12 hover:text-white"
              >
                <RefreshCw className="h-3 w-3" />
              </button>
            </div>
          </div>

          {/* Last Live Transcript (also shows raw STT heard in standby so far-field pickup is verifiable) */}
          {(lastTranscript || isMicActive) && (
            <div className="mb-2 flex items-center justify-between gap-2 rounded-md bg-white/6 px-2 py-1 text-[10px] text-zinc-300">
              <span className="truncate">
                {lastTranscript ? `“${lastTranscript}”` : 'Siap menangkap suara...'}
              </span>
              {alwaysListen && isMicActive ? (
                <span className="shrink-0 font-mono text-[9px] font-bold text-[#C4F135]">
                  BEBAS
                </span>
              ) : (
                activeWindow.active && (
                  <span className="shrink-0 font-mono text-[9px] font-bold text-[#C4F135]">
                    {remainingSec}s
                  </span>
                )
              )}
            </div>
          )}

          {/* Quick Command Chips */}
          <div className="mb-2 flex flex-wrap gap-1">
            {QUICK_COMMANDS.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => onSubmitCommand(item.cmd)}
                className={`rounded-md border px-2 py-0.5 text-[10px] font-medium transition ${
                  item.accent
                    ? 'border-[#C4F135]/45 bg-[#C4F135]/15 text-[#C4F135] hover:bg-[#C4F135]/25'
                    : 'border-white/10 bg-white/5 text-zinc-200 hover:border-[#C4F135]/50 hover:text-[#C4F135]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Direct Text / Chain Command Input */}
          <form onSubmit={handleSubmit} className="flex items-center gap-1">
            <input
              type="text"
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder='Ketik "leo buka lalu fokus kiri"...'
              className="flex-1 rounded-md border border-white/12 bg-black/40 px-2 py-1 text-[11px] text-white placeholder:text-zinc-500 focus:border-[#C4F135]/70 focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Kirim perintah ke Leo"
              className="flex h-7 w-7 items-center justify-center rounded-md bg-[#C4F135] text-[#0B0F0C]"
            >
              <Send className="h-3 w-3" />
            </button>
          </form>
        </div>
      )}

      {/* Ultra-Compact Projector-Legible Corner Pill */}
      <div
        className={`relative flex h-9 items-center gap-1 overflow-hidden rounded-full border p-1 pr-1.5 text-[#F4F7F4] shadow-lg backdrop-blur-md transition hover:opacity-100 ${
          status === 'listening'
            ? 'border-[#C4F135] bg-[#0D140F] opacity-100 ring-2 ring-[#C4F135]/35'
            : status === 'speaking'
              ? 'border-[#C4F135]/80 bg-[#0D140F] opacity-100 ring-1 ring-[#C4F135]/30'
              : status === 'error'
                ? 'border-rose-400/70 bg-[#1B1012] opacity-100'
                : isMicActive || drawerOpen
                  ? 'border-white/22 bg-[#0D140F]/95 opacity-100'
                  : 'border-white/14 bg-[#0D140F]/90 opacity-80'
        }`}
      >
        <button
          type="button"
          onClick={handleMainPillClick}
          title={
            status === 'speaking'
              ? 'Klik untuk potong suara Leo (Barge-in)'
              : 'Nyalakan / Matikan Mic Leo (L)'
          }
          aria-label={status === 'speaking' ? 'Hentikan suara Leo' : 'Toggle Mikrofon Leo AI'}
          className="flex items-center gap-1.5 rounded-full pr-1 focus:outline-none"
        >
          <div className="relative">
            <LeoLogo size={26} active={isMicActive} />
            {(status === 'standby' || status === 'listening') && (
              <span className="absolute -right-0.5 -top-0.5 flex h-2 w-2">
                <span
                  className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${
                    micSignal.voiceActive || status === 'listening' ? 'bg-[#C4F135]' : 'bg-emerald-400'
                  }`}
                />
                <span
                  className={`relative inline-flex h-2 w-2 rounded-full ${
                    micSignal.voiceActive || status === 'listening' ? 'bg-[#C4F135]' : 'bg-emerald-400'
                  }`}
                />
              </span>
            )}
          </div>

          {/* Real-Time 4-Bar Far-Field Waveform Visualizer when Mic is Active */}
          {isMicActive && (
            <span className="flex h-3.5 items-center gap-[2px]" aria-hidden="true">
              {status === 'speaking' || !micSignal.active ? (
                <>
                  <span className="leo-eq-bar h-2.5 w-[2px] rounded-full bg-[#C4F135]" />
                  <span
                    className="leo-eq-bar h-3.5 w-[2px] rounded-full bg-[#C4F135]"
                    style={{ animationDelay: '120ms' }}
                  />
                  <span
                    className="leo-eq-bar h-2 w-[2px] rounded-full bg-[#C4F135]"
                    style={{ animationDelay: '240ms' }}
                  />
                  <span
                    className="leo-eq-bar h-3 w-[2px] rounded-full bg-[#C4F135]"
                    style={{ animationDelay: '360ms' }}
                  />
                </>
              ) : (
                micSignal.bands.map((val, idx) => (
                  <span
                    key={idx}
                    className={`w-[2px] rounded-full transition-[height] duration-75 ${
                      micSignal.voiceActive || status === 'listening'
                        ? 'bg-[#C4F135]'
                        : 'bg-emerald-300/75'
                    }`}
                    style={{
                      height: `${Math.round(3 + val * 11)}px`,
                    }}
                  />
                ))
              )}
            </span>
          )}

          {/* High-Contrast Status Badge for 5–10m Classroom Visibility */}
          <span
            className={`text-[10px] font-extrabold tracking-wider ${
              status === 'listening' || status === 'speaking'
                ? 'text-[#C4F135]'
                : status === 'error'
                  ? 'text-rose-300'
                  : 'text-white'
            }`}
          >
            {statusPillLabel}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setDrawerOpen((v) => !v)}
          title="Panel Far-Field & Perintah Leo"
          aria-label="Buka panel perintah Leo"
          className="flex h-6 w-6 items-center justify-center rounded-full bg-white/8 text-zinc-300 transition hover:bg-white/15 hover:text-white"
        >
          {drawerOpen ? <ChevronDown className="h-3 w-3" /> : <ChevronUp className="h-3 w-3" />}
        </button>

        {/* Thin #C4F135 Active Window Countdown Bar */}
        {!alwaysListen && status === 'listening' && activeWindow.active && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-2 bottom-0 left-2 h-[2px] overflow-hidden rounded-full bg-white/10"
          >
            <div
              className="h-full bg-[#C4F135] transition-[width] duration-100 ease-linear"
              style={{ width: `${Math.round(activeWindow.progress * 100)}%` }}
            />
          </div>
        )}
      </div>
    </div>
  );
};

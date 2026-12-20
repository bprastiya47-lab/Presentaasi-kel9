import React, { useState } from 'react';
import { Volume2, VolumeX, ChevronUp, ChevronDown, Send, Sparkles } from 'lucide-react';
import { LeoLogo } from './LeoLogo';
import type { LeoStatus } from './leoPresentationEngine';

interface LeoPillProps {
  status: LeoStatus;
  voiceMuted: boolean;
  lastTranscript: string;
  toastLabel: string;
  errorMsg: string | null;
  onToggleMic: () => void;
  onToggleVoiceMute: () => void;
  onSubmitCommand: (cmd: string) => void;
  onGreetAudience: () => void;
}

const QUICK_COMMANDS = [
  { label: 'Sapa', cmd: 'leo sapa audiens' },
  { label: 'Buka', cmd: 'leo buka' },
  { label: 'Next', cmd: 'leo next' },
  { label: 'Prev', cmd: 'leo prev' },
  { label: 'Maximize', cmd: 'leo maximize' },
  { label: 'Fokus Kiri', cmd: 'leo fokus kiri' },
  { label: 'Fokus Kanan', cmd: 'leo fokus kanan' },
  { label: 'Normal', cmd: 'leo normal' },
  { label: 'Kurt Lewin', cmd: 'leo ke kurt lewin' },
  { label: 'Kesimpulan', cmd: 'leo ke kesimpulan' },
];

/**
 * Ultra-compact ReFourX Leo AI corner orb-pill so it NEVER obstructs the passport spread.
 */
export const LeoPill: React.FC<LeoPillProps> = ({
  status,
  voiceMuted,
  lastTranscript,
  toastLabel,
  errorMsg,
  onToggleMic,
  onToggleVoiceMute,
  onSubmitCommand,
  onGreetAudience,
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [textInput, setTextInput] = useState('');

  const isMicActive = status === 'standby' || status === 'listening' || status === 'speaking';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = textInput.trim();
    if (!clean) return;
    onSubmitCommand(clean);
    setTextInput('');
  };

  return (
    <div className="fixed bottom-2.5 right-3 z-50 flex flex-col items-end gap-1.5 select-none">
      {/* Compact Ephemeral Transcript Toast */}
      {(toastLabel || errorMsg) && (
        <div
          role="status"
          aria-live="polite"
          className={`max-w-[260px] rounded-lg border px-3 py-1.5 text-[11px] font-medium shadow-xl backdrop-blur-md ${
            errorMsg
              ? 'border-rose-400/40 bg-[#1B1012]/95 text-rose-200'
              : 'border-[#C4F135]/35 bg-[#0F1410]/95 text-[#F2F7F2]'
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

      {/* Expandable Command Drawer (Closed by Default) */}
      {drawerOpen && (
        <div className="w-[285px] rounded-2xl border border-white/12 bg-[#0F1410]/96 p-3 text-[#F4F7F4] shadow-2xl backdrop-blur-xl">
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Sparkles className="h-3 w-3 text-[#C4F135]" />
              <span className="text-[11px] font-bold tracking-wide text-white">Leo AI</span>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onToggleVoiceMute}
                title={voiceMuted ? 'Aktifkan Suara TTS Leo' : 'Mute TTS (Tick saja)'}
                className={`flex h-6 w-6 items-center justify-center rounded-md transition ${
                  voiceMuted ? 'bg-amber-400/20 text-amber-300' : 'bg-white/10 text-zinc-300 hover:text-white'
                }`}
              >
                {voiceMuted ? <VolumeX className="h-3 w-3" /> : <Volume2 className="h-3 w-3" />}
              </button>
              <button
                type="button"
                onClick={onGreetAudience}
                className="rounded-md bg-[#C4F135]/15 px-2 py-0.5 text-[10px] font-bold text-[#C4F135] hover:bg-[#C4F135]/25"
              >
                Demo Sapa
              </button>
            </div>
          </div>

          {lastTranscript && (
            <div className="mb-2 truncate rounded-md bg-white/6 px-2 py-1 text-[10px] text-zinc-300">
              “{lastTranscript}”
            </div>
          )}

          <div className="mb-2 flex flex-wrap gap-1">
            {QUICK_COMMANDS.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => onSubmitCommand(item.cmd)}
                className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-medium text-zinc-200 transition hover:border-[#C4F135]/50 hover:text-[#C4F135]"
              >
                {item.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="flex items-center gap-1">
            <input
              type="text"
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder='Ketik "leo ke bab 2"...'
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

      {/* Whisper-Small ReFourX Corner Pill */}
      <div
        className={`flex h-9 items-center gap-1 rounded-full border p-1 pr-1.5 text-[#F4F7F4] shadow-lg backdrop-blur-md transition hover:opacity-100 ${
          status === 'listening'
            ? 'border-[#C4F135] bg-[#0F1410] opacity-100 ring-2 ring-[#C4F135]/35'
            : status === 'speaking'
              ? 'border-[#C4F135]/70 bg-[#0F1410] opacity-100'
              : status === 'error'
                ? 'border-rose-400/70 bg-[#1B1012] opacity-100'
                : isMicActive || drawerOpen
                  ? 'border-white/20 bg-[#0F1410]/95 opacity-100'
                  : 'border-white/14 bg-[#0F1410]/90 opacity-75'
        }`}
      >
        <button
          type="button"
          onClick={onToggleMic}
          title="Nyalakan / Matikan Mic Leo (L)"
          aria-label="Toggle Mikrofon Leo AI"
          className="flex items-center gap-2 rounded-full pr-1.5 focus:outline-none"
        >
          <div className="relative">
            <LeoLogo size={26} active={isMicActive} />
            {(status === 'standby' || status === 'listening') && (
              <span className="absolute -right-0.5 -top-0.5 flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#C4F135] opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#C4F135]" />
              </span>
            )}
          </div>

          {status === 'listening' || status === 'speaking' ? (
            <div className="flex items-center gap-1.5">
              <span className="flex h-3 items-center gap-[2px]" aria-hidden="true">
                <span className="leo-eq-bar h-2 w-[2px] rounded-full bg-[#C4F135]" />
                <span
                  className="leo-eq-bar h-3 w-[2px] rounded-full bg-[#C4F135]"
                  style={{ animationDelay: '140ms' }}
                />
                <span
                  className="leo-eq-bar h-2 w-[2px] rounded-full bg-[#C4F135]"
                  style={{ animationDelay: '280ms' }}
                />
              </span>
              <span className="text-[10px] font-bold tracking-wide text-[#C4F135]">
                {status === 'listening' ? 'Dengar' : 'Bicara'}
              </span>
            </div>
          ) : (
            <span className="text-[11px] font-bold tracking-wide text-white">
              {status === 'standby' ? 'Leo · On' : status === 'error' ? 'Mic !' : 'Leo'}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setDrawerOpen((v) => !v)}
          title="Panel Perintah Leo"
          aria-label="Buka panel perintah Leo"
          className="flex h-6 w-6 items-center justify-center rounded-full bg-white/8 text-zinc-300 transition hover:bg-white/15 hover:text-white"
        >
          {drawerOpen ? <ChevronDown className="h-3 w-3" /> : <ChevronUp className="h-3 w-3" />}
        </button>
      </div>
    </div>
  );
};

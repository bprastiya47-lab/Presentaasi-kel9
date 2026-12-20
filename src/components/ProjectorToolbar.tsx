import React, { useState } from 'react';
import {
  Maximize2,
  Minimize2,
  Expand,
  Shrink,
  PanelLeft,
  PanelRight,
  Volume2,
  VolumeX,
  Minus,
  Plus,
} from 'lucide-react';
import { SPREAD_DIRECTORY } from '../data/presentationData';

interface ProjectorToolbarProps {
  spreadIndex: number;
  isMaximized: boolean;
  focusedSide: 'left' | 'right' | null;
  isFullscreen: boolean;
  fontScale: number;
  sfxEnabled: boolean;
  onToggleMaximize: () => void;
  onToggleFocus: (side: 'left' | 'right') => void;
  onToggleFullscreen: () => void;
  onFontDecrease: () => void;
  onFontIncrease: () => void;
  onToggleSfx: () => void;
  onGoToSpread: (index: number) => void;
}

/**
 * Whisper-thin, unobtrusive corner controls modeled after the minimal reference chrome.
 * Fades gently to stay out of the way during live presentation, snaps to full opacity on hover.
 */
export const ProjectorToolbar: React.FC<ProjectorToolbarProps> = ({
  spreadIndex,
  isMaximized,
  focusedSide,
  isFullscreen,
  fontScale,
  sfxEnabled,
  onToggleMaximize,
  onToggleFocus,
  onToggleFullscreen,
  onFontDecrease,
  onFontIncrease,
  onToggleSfx,
  onGoToSpread,
}) => {
  const [tocOpen, setTocOpen] = useState(false);
  const currentMeta = SPREAD_DIRECTORY[spreadIndex] || SPREAD_DIRECTORY[0];
  const canFocusPages = spreadIndex >= 1 && spreadIndex <= 7;

  return (
    <>
      {/* Top-Left Tiny Page Counter / TOC Trigger */}
      <div className="fixed left-3 top-2.5 z-50 flex flex-col items-start gap-1.5 select-none">
        <button
          type="button"
          onClick={() => setTocOpen((v) => !v)}
          title="Daftar Isi & Loncat Halaman"
          className={`flex h-8 items-center gap-1.5 rounded-full border border-white/12 bg-black/45 px-3 font-mono-code text-[11px] font-semibold text-white/90 backdrop-blur-md transition hover:bg-black/75 hover:opacity-100 ${
            tocOpen ? 'opacity-100' : 'opacity-65'
          }`}
        >
          <span>{currentMeta.shortLabel}</span>
        </button>

        {tocOpen && (
          <div className="w-[240px] rounded-xl border border-white/15 bg-[#0F1410]/96 p-1.5 text-white shadow-2xl backdrop-blur-xl">
            {SPREAD_DIRECTORY.map((item) => {
              const active = item.index === spreadIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onGoToSpread(item.index);
                    setTocOpen(false);
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition ${
                    active
                      ? 'bg-[#C4F135] font-bold text-[#0B0F0C]'
                      : 'text-zinc-200 hover:bg-white/10'
                  }`}
                >
                  <span className="truncate">{item.title}</span>
                  <span
                    className={`shrink-0 font-mono-code text-[10px] ${
                      active ? 'text-[#0B0F0C]/75' : 'text-zinc-400'
                    }`}
                  >
                    {item.shortLabel}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Top-Right Compact Icon-Only Projector Bar */}
      <div className="fixed right-3 top-2.5 z-50 flex items-center gap-0.5 rounded-full border border-white/12 bg-black/45 p-0.5 text-white opacity-65 backdrop-blur-md transition hover:bg-black/75 hover:opacity-100 select-none">
        <button
          type="button"
          onClick={onFontDecrease}
          disabled={fontScale <= 0.85}
          title="Perkecil Teks (-)"
          aria-label="Perkecil ukuran teks"
          className="flex h-7 w-7 items-center justify-center rounded-full text-white/90 transition hover:bg-white/15 disabled:opacity-30"
        >
          <Minus className="h-3 w-3" />
        </button>
        <button
          type="button"
          onClick={onFontIncrease}
          disabled={fontScale >= 1.45}
          title="Perbesar Teks (+)"
          aria-label="Perbesar ukuran teks"
          className="flex h-7 w-7 items-center justify-center rounded-full text-white/90 transition hover:bg-white/15 disabled:opacity-30"
        >
          <Plus className="h-3 w-3" />
        </button>

        {canFocusPages && (
          <>
            <div className="mx-0.5 h-3.5 w-px bg-white/15" />
            <button
              type="button"
              onClick={() => onToggleFocus('left')}
              title="Fokus Halaman Kiri (1)"
              aria-label="Fokus Halaman Kiri"
              className={`flex h-7 w-7 items-center justify-center rounded-full transition ${
                focusedSide === 'left'
                  ? 'bg-[#C4F135] text-[#0B0F0C]'
                  : 'text-white/90 hover:bg-white/15'
              }`}
            >
              <PanelLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onToggleFocus('right')}
              title="Fokus Halaman Kanan (2)"
              aria-label="Fokus Halaman Kanan"
              className={`flex h-7 w-7 items-center justify-center rounded-full transition ${
                focusedSide === 'right'
                  ? 'bg-[#C4F135] text-[#0B0F0C]'
                  : 'text-white/90 hover:bg-white/15'
              }`}
            >
              <PanelRight className="h-3.5 w-3.5" />
            </button>
          </>
        )}

        <div className="mx-0.5 h-3.5 w-px bg-white/15" />

        <button
          type="button"
          onClick={onToggleMaximize}
          title={isMaximized ? 'Tampilan Normal (M)' : 'Maximize Buku (M)'}
          aria-label="Toggle Mode Maximize"
          className={`flex h-7 w-7 items-center justify-center rounded-full transition ${
            isMaximized
              ? 'bg-[#C4F135] text-[#0B0F0C]'
              : 'text-white/90 hover:bg-white/15'
          }`}
        >
          {isMaximized ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
        </button>

        <button
          type="button"
          onClick={onToggleFullscreen}
          title="Fullscreen Browser (F)"
          aria-label="Toggle Fullscreen Browser"
          className={`flex h-7 w-7 items-center justify-center rounded-full transition ${
            isFullscreen ? 'text-[#C4F135]' : 'text-white/90 hover:bg-white/15'
          }`}
        >
          {isFullscreen ? <Shrink className="h-3.5 w-3.5" /> : <Expand className="h-3.5 w-3.5" />}
        </button>

        <button
          type="button"
          onClick={onToggleSfx}
          title={sfxEnabled ? 'Matikan Suara Balik Halaman' : 'Aktifkan Suara Balik Halaman'}
          aria-label="Toggle Suara Balik Halaman"
          className="flex h-7 w-7 items-center justify-center rounded-full text-white/80 transition hover:bg-white/15 hover:text-white"
        >
          {sfxEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5 opacity-50" />}
        </button>
      </div>
    </>
  );
};

import React from 'react';
import { RotateCcw, Mic } from 'lucide-react';
import { PRESENTATION_META } from '../data/presentationData';
import { DotMatrixEmblem, GoldFoilSeal, RubberStampRect } from './PassportDecorations';

interface FrontCoverProps {
  onOpen: () => void;
}

/**
 * Navy Leatherette Hardcover Front with Topic-Specific Transformation & Equilibrium Emblem.
 */
export const FrontCoverFace: React.FC<FrontCoverProps> = ({ onOpen }) => {
  return (
    <div
      onClick={onOpen}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpen();
        }
      }}
      aria-label="Buka Presentasi Perubahan Organisasi dan Manajemen Stres"
      className="leather-cover group relative flex h-full w-full cursor-pointer flex-col justify-between rounded-r-[22px] rounded-l-[4px] border border-[#3B519F]/40 px-7 py-7 text-white select-none"
    >
      {/* Realistic Debossed Spine Groove on Left */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-7 rounded-l-[4px]"
        style={{
          background:
            'linear-gradient(to right, rgba(9,16,44,0.62) 0%, rgba(45,67,138,0.28) 46%, rgba(8,14,38,0.58) 66%, rgba(255,255,255,0.16) 76%, transparent 100%)',
        }}
      />

      {/* Top Row Metadata + Embossed Material Title */}
      <div className="relative z-10 pl-4">
        <div className="flex items-start justify-between text-[11px] font-semibold tracking-[0.18em] text-[#C8D6F4]/85">
          <span className="font-mono-code uppercase">{PRESENTATION_META.groupLabel}</span>
          <span className="font-mono-code">{PRESENTATION_META.year}</span>
        </div>

        <div className="mt-4 text-center">
          <h1 className="embossed-silver font-display text-[clamp(1.75rem,2.9vw,2.65rem)] uppercase leading-[1.02] tracking-[0.03em]">
            PERUBAHAN ORGANISASI
            <br />
            &amp; MANAJEMEN STRES
          </h1>
        </div>
      </div>

      {/* Center Custom Dot-Matrix Transformation & Balance Emblem */}
      <div className="relative z-10 my-2 flex flex-col items-center justify-center pl-4">
        <DotMatrixEmblem className="h-[clamp(132px,22vh,210px)] w-auto drop-shadow-[0_4px_12px_rgba(6,12,35,0.5)] transition-transform duration-500 group-hover:scale-[1.03]" />
      </div>

      {/* Bottom Embossed Subtitle Only (Clean, Zero Guide Text) */}
      <div className="relative z-10 pl-4 text-center">
        <p className="mx-auto max-w-[360px] text-[12px] leading-[1.5] text-[#D8E3FB]/88 sm:text-[13px]">
          {PRESENTATION_META.subtitle}
        </p>
      </div>
    </div>
  );
};

/**
 * Navy Leatherette Hardcover Back Cover.
 */
export const BackCoverFace: React.FC<{ onReopen: () => void }> = ({ onReopen }) => {
  return (
    <div
      onClick={onReopen}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onReopen();
        }
      }}
      aria-label="Kembali ke halaman sebelumnya"
      className="leather-cover relative flex h-full w-full cursor-pointer flex-col items-center justify-between rounded-l-[22px] rounded-r-[4px] border border-[#3B519F]/40 px-8 py-8 text-white select-none"
    >
      {/* Debossed Spine Groove on Right edge of Back Cover */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 w-7 rounded-r-[4px]"
        style={{
          background:
            'linear-gradient(to left, rgba(9,16,44,0.62) 0%, rgba(45,67,138,0.28) 46%, rgba(8,14,38,0.58) 66%, rgba(255,255,255,0.16) 76%, transparent 100%)',
        }}
      />

      <div className="pr-4 text-center">
        <span className="font-mono-code text-[11px] font-semibold tracking-[0.26em] text-[#C4D4F5]/80">
          {PRESENTATION_META.groupLabel} · {PRESENTATION_META.year}
        </span>
      </div>

      <div className="flex flex-col items-center pr-4 text-center">
        <div className="flex h-24 w-24 items-center justify-center rounded-full border-2 border-white/25 bg-white/5">
          <DotMatrixEmblem className="h-16 w-16 opacity-90" />
        </div>
        <p className="embossed-silver mt-4 font-display text-xl uppercase tracking-[0.06em]">
          PERUBAHAN ORGANISASI
        </p>
        <p className="mt-1 font-mono-code text-xs tracking-widest text-[#C4D4F5]/80">
          &amp; MANAJEMEN STRES
        </p>
      </div>

      {/* Decorative Embossed Barcode */}
      <div className="flex flex-col items-center pr-4">
        <div className="flex h-7 items-end gap-[3px] opacity-55" aria-hidden="true">
          {[3, 1, 2, 4, 1, 3, 2, 1, 4, 2, 1, 3, 1, 2, 4, 2, 1, 3].map((w, i) => (
            <span
              key={i}
              style={{ width: `${w * 2}px` }}
              className="h-full rounded-[1px] bg-white/85"
            />
          ))}
        </div>
        <span className="mt-1.5 font-mono-code text-[10px] tracking-[0.22em] text-[#C4D4F5]/75">
          KELOMPOK 9 · 2026
        </span>
      </div>
    </div>
  );
};

/**
 * Clean Tactile Closing Card beside Back Cover (Ending Scene).
 */
export const ClosingCard: React.FC<{
  onRestart: () => void;
  onDemoLeo: () => void;
}> = ({ onRestart, onDemoLeo }) => {
  return (
    <div className="paper-grain relative flex h-full w-full flex-col justify-between rounded-[20px] border border-zinc-900/12 bg-[#F6F3EC] p-7 text-zinc-900 shadow-[0_24px_60px_rgba(0,0,0,0.38)] sm:p-9">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-full bg-[#233570] px-3 py-1 font-mono-code text-[11px] font-bold tracking-widest text-white">
            PENUTUP · Q&amp;A
          </span>
          <GoldFoilSeal topText="ADAPTIF" mainText="2026" size={64} />
        </div>

        <h2 className="mt-5 font-display text-[clamp(2rem,3.4vw,3rem)] uppercase leading-[0.98] text-[#1D2D66]">
          Terima Kasih &amp;
          <br />
          <span className="text-[#E24B65]">Sesi Tanya Jawab</span>
        </h2>

        <p className="mt-4 text-base leading-relaxed text-zinc-700">
          Perubahan adalah peluang untuk tumbuh bersama. Silakan ajukan pertanyaan atau diskusikan
          materi <strong>Perubahan Organisasi &amp; Manajemen Stres</strong> bersama{' '}
          <strong>Kelompok 9</strong>.
        </p>

        <div className="mt-6">
          <RubberStampRect topLabel="KELOMPOK 9" mainText="SELESAI" bottomLabel="2026" />
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-zinc-900/10 pt-5">
        <button
          type="button"
          onClick={onRestart}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#233570] px-5 py-3 text-sm font-bold text-white shadow-md transition hover:bg-[#1B2A5C] active:scale-[0.98]"
        >
          <RotateCcw className="h-4 w-4" />
          <span>Buka Lagi dari Awal</span>
        </button>

        <button
          type="button"
          onClick={onDemoLeo}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border-2 border-[#0F1410] bg-[#0F1410] px-5 py-3 text-sm font-bold text-[#C4F135] shadow-md transition hover:brightness-115 active:scale-[0.98]"
        >
          <Mic className="h-4 w-4" />
          <span>Tanya / Demo Leo</span>
        </button>
      </div>
    </div>
  );
};

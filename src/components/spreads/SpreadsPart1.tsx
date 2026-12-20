import React from 'react';
import { ArrowRight, RotateCcw } from 'lucide-react';
import {
  GROUP_MEMBERS,
  PRESENTATION_META,
  PRESENTATION_SPREADS,
} from '../../data/presentationData';
import {
  GoldFoilSeal,
  HelloNameSticker,
  PageFocusButton,
  PagePillBadge,
  RubberStampCircle,
  SpineStitches,
  VerticalDotMatrixStamp,
} from '../PassportDecorations';

export interface SpreadPageProps {
  focusedSide: 'left' | 'right' | null;
  onToggleFocus: (side: 'left' | 'right') => void;
}

/* =========================================================================
   SPREAD 1 — PERKENALAN KELOMPOK (HANYA NIM & NAMA UNTUK 5 ANGGOTA)
   ========================================================================= */
export const Spread1Left: React.FC<SpreadPageProps> = ({ focusedSide, onToggleFocus }) => {
  return (
    <div className="paper-grain page-scalable relative flex h-full w-full flex-col justify-between bg-[#F4F1EA] p-6 pr-8 text-zinc-900 sm:p-8 sm:pr-10">
      <div className="spine-gutter-left pointer-events-none absolute inset-y-0 right-0 w-10" />
      <PageFocusButton side="left" isFocused={focusedSide === 'left'} onToggleFocus={onToggleFocus} />

      <div>
        <PagePillBadge code="P 01" label="IDENTITAS PASPOR" />

        {/* Halftone Blue Photo + Editorial Metadata */}
        <div className="mt-5 flex items-start gap-5">
          <div className="relative shrink-0">
            <div className="absolute -bottom-2 -right-2 h-full w-full bg-[#E6556B]" />
            <div className="relative h-[146px] w-[120px] overflow-hidden bg-[#2F47F0]">
              <img
                src="/images/01-cover-sungai-hutan.jpg"
                alt="Change Passport"
                className="h-full w-full object-cover opacity-85 mix-blend-luminosity contrast-125"
              />
              <div className="absolute inset-0 bg-[#2F47F0]/40 mix-blend-multiply" />
            </div>
          </div>

          <div className="flex flex-1 flex-col justify-between gap-3.5 pt-1">
            <div className="border-b border-zinc-900/15 pb-3">
              <div className="font-mono-code text-[0.65em] font-medium uppercase tracking-[0.2em] text-zinc-500">
                MATERI
              </div>
              <div className="mt-1 font-display text-[1.25em] uppercase leading-[1.05] text-[#2F47F0]">
                PERUBAHAN &amp; STRES
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="font-mono-code text-[0.65em] font-medium uppercase tracking-[0.2em] text-zinc-500">
                  PERSONEL
                </div>
                <div className="mt-0.5 font-display text-[1.7em] leading-none text-zinc-950">
                  05
                </div>
              </div>
              <RubberStampCircle topText="KEL. 9" bottomText="2026" color="blue" />
            </div>
          </div>
        </div>

        {/* Giant Royal Blue Nameplate */}
        <div className="mt-6">
          <h2 className="font-display text-[2.8em] uppercase leading-[0.9] tracking-wide text-[#2F47F0]">
            {PRESENTATION_META.groupLabel}
          </h2>
          <p className="mt-2 font-editorial-serif text-[1.2em] leading-snug text-zinc-700">
            {PRESENTATION_META.course}
          </p>
        </div>
      </div>

      {/* Bottom Passport MRZ */}
      <div className="border-t border-zinc-900/15 pt-2.5 font-mono-code text-[0.62em] leading-relaxed tracking-[0.15em] text-zinc-400">
        <div>P&lt;IDN&lt;&lt;KELOMPOK&lt;9&lt;&lt;PERUBAHAN&lt;ORGANISASI&lt;&lt;</div>
        <div>2026&lt;&lt;MANAJEMEN&lt;STRES&lt;&lt;ADAPTIF&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;</div>
      </div>
    </div>
  );
};

export const Spread1Right: React.FC<SpreadPageProps> = ({ focusedSide, onToggleFocus }) => {
  return (
    <div className="paper-grain page-scalable relative flex h-full w-full flex-col justify-between bg-[#F4F1EA] p-6 pl-8 pr-10 text-zinc-900 sm:p-8 sm:pl-10">
      <div className="spine-gutter-right pointer-events-none absolute inset-y-0 left-0 w-10" />
      <SpineStitches />
      <VerticalDotMatrixStamp text="PERUBAHAN ORGANISASI" />
      <PageFocusButton
        side="right"
        isFocused={focusedSide === 'right'}
        onToggleFocus={onToggleFocus}
      />

      <div>
        <p className="font-mono-code text-[0.68em] font-semibold uppercase tracking-[0.22em] text-zinc-500">
          PASSENGER MANIFEST
        </p>
        <h2 className="mt-1 pr-8 font-display text-[2.3em] uppercase leading-[0.94] text-zinc-950">
          ANGGOTA KELOMPOK
        </h2>

        {/* Clean Editorial Hairline Ledger: ONLY NIM & Nama */}
        <div className="mt-5 border-t-2 border-zinc-900">
          {GROUP_MEMBERS.map((member, idx) => (
            <div
              key={`${member.nim}-${idx}`}
              className="flex items-baseline justify-between gap-4 border-b border-zinc-900/14 py-3"
            >
              <div className="flex min-w-0 items-baseline gap-3.5">
                <span className="font-mono-code text-[0.82em] font-bold text-[#2F47F0]">
                  0{idx + 1}
                </span>
                <span className="truncate text-[1.1em] font-extrabold tracking-tight text-zinc-950">
                  {member.nama}
                </span>
              </div>
              <span className="shrink-0 font-mono-code text-[0.86em] font-semibold tracking-wider text-zinc-600">
                {member.nim}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Tilted HELLO Sticker */}
      <div className="flex items-end justify-between pt-2">
        <span className="font-editorial-serif text-[1.02em] italic text-[#2F47F0]">
          Kelompok 9 · 2026
        </span>
        <HelloNameSticker label="KELOMPOK 9" sublabel="PERUBAHAN & STRES" className="-mb-3 -mr-2" />
      </div>
    </div>
  );
};

/* =========================================================================
   SPREAD 2 — BAB 1: MEMAHAMI PERUBAHAN ORGANISASI & METAFORA
   ========================================================================= */
export const Spread2Left: React.FC<SpreadPageProps> = ({ focusedSide, onToggleFocus }) => {
  const { bab1 } = PRESENTATION_SPREADS;

  return (
    <div className="paper-grain page-scalable relative flex h-full w-full flex-col bg-[#F6F3EC] p-5 pr-7 text-zinc-900 sm:p-7 sm:pr-9">
      <div className="spine-gutter-left pointer-events-none absolute inset-y-0 right-0 w-10" />
      <PageFocusButton side="left" isFocused={focusedSide === 'left'} onToggleFocus={onToggleFocus} />

      <div className="shrink-0">
        <PagePillBadge code="P 02" label={bab1.chapter} />
        <h2 className="mt-2.5 pr-8 font-display text-[1.95em] uppercase leading-[0.96] text-zinc-950">
          {bab1.title}
        </h2>
      </div>

      {/* Editorial Hairline List with comfortable reading rhythm */}
      <div className="page-scroll-clean mt-3.5 flex flex-1 flex-col justify-center overflow-y-auto border-t border-zinc-900/18 pr-1">
        {bab1.items.map((item) => (
          <div
            key={item.title}
            className="flex items-start gap-3.5 border-b border-zinc-900/14 py-3"
          >
            <span className="pt-0.5 font-display text-[1.75em] leading-[0.85] text-[#2F47F0]">
              {item.tag}
            </span>
            <div className="min-w-0">
              <h3 className="text-[0.98em] font-extrabold leading-snug text-zinc-950">
                {item.title}
              </h3>
              <p className="mt-1 text-[0.84em] leading-[1.42] text-zinc-700">{item.description}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const Spread2Right: React.FC<SpreadPageProps> = ({ focusedSide, onToggleFocus }) => {
  const { bab1 } = PRESENTATION_SPREADS;

  return (
    <div className="paper-grain page-scalable relative flex h-full w-full flex-col justify-between bg-[#F6F3EC] p-5 pl-7 pr-9 text-zinc-900 sm:p-7 sm:pl-9">
      <div className="spine-gutter-right pointer-events-none absolute inset-y-0 left-0 w-10" />
      <SpineStitches />
      <VerticalDotMatrixStamp text="BAB 01 · METAFORA" />
      <PageFocusButton
        side="right"
        isFocused={focusedSide === 'right'}
        onToggleFocus={onToggleFocus}
      />

      <div className="shrink-0">
        <span className="font-mono-code text-[0.68em] font-semibold uppercase tracking-[0.2em] text-[#2F47F0]">
          METAFORA PERUBAHAN
        </span>
        <h2 className="mt-1 pr-8 font-display text-[1.95em] uppercase leading-[0.96] text-zinc-950">
          {bab1.metaphorTitle}
        </h2>
      </div>

      {/* Two Contrasting Editorial Bib Tickets */}
      <div className="page-scroll-clean my-3 flex flex-1 flex-col justify-center gap-3.5 overflow-y-auto pr-1">
        {bab1.metaphors.map((meta, idx) => {
          const isCalm = idx === 0;
          return (
            <div
              key={meta.title}
              className="overflow-hidden rounded-xl border border-zinc-900/12 bg-white shadow-[0_6px_20px_rgba(0,0,0,0.05)]"
            >
              <div
                className={`flex items-center justify-between px-4 py-1.5 font-mono-code text-[0.68em] font-bold tracking-[0.16em] ${
                  isCalm ? 'bg-[#6FE0A8] text-[#0D2E1E]' : 'bg-[#2F47F0] text-white'
                }`}
              >
                <span>{meta.tag}</span>
                <span>0{idx + 1}</span>
              </div>
              <div className="px-4 py-3">
                <h3 className="font-display text-[1.4em] uppercase leading-tight text-zinc-950">
                  {meta.title}
                </h3>
                <p className="mt-1.5 text-[0.84em] leading-[1.44] text-zinc-700">
                  {meta.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Mint Pill Comparison Track */}
      <div className="flex shrink-0 items-center gap-2 rounded-full border border-dashed border-zinc-900/25 p-1">
        <span className="rounded-full bg-[#6FE0A8] px-3 py-0.5 text-[0.72em] font-bold text-[#0D2E1E]">
          Calm Waters
        </span>
        <span className="flex-1 text-center font-mono-code text-[0.66em] text-zinc-500">
          STABIL ───▶ DINAMIS
        </span>
        <span className="rounded-full bg-[#2F47F0] px-3 py-0.5 text-[0.72em] font-bold text-white">
          White-Water Rapids
        </span>
      </div>
    </div>
  );
};

/* =========================================================================
   SPREAD 3 — MODEL TIGA LANGKAH KURT LEWIN (CORAL + CHARCOAL 3D FLAP!)
   ========================================================================= */
export const Spread3Left: React.FC<SpreadPageProps> = ({ focusedSide, onToggleFocus }) => {
  const { lewin } = PRESENTATION_SPREADS;

  return (
    <div className="page-scalable relative flex h-full w-full flex-col bg-[#E5516A] p-5 pr-7 text-[#1A1615] sm:p-7 sm:pr-9">
      <div className="spine-gutter-left pointer-events-none absolute inset-y-0 right-0 w-10" />
      <PageFocusButton
        side="left"
        isFocused={focusedSide === 'left'}
        dark
        onToggleFocus={onToggleFocus}
      />

      <div className="shrink-0">
        <PagePillBadge code="P 03" label="3 TAHAP UTAMA" />
        <div className="mt-2 flex items-end gap-3">
          <span className="font-display text-[4.1em] leading-[0.8] text-[#1A1615]">3</span>
          <h2 className="pb-0.5 font-display text-[1.75em] uppercase leading-[0.94] text-[#1A1615]">
            LANGKAH
            <br />
            KURT LEWIN
          </h2>
        </div>
      </div>

      {/* 3 Main Stages directly on coral paper with clean black hairlines */}
      <div className="page-scroll-clean mt-3 flex flex-1 flex-col justify-center overflow-y-auto border-t-2 border-[#1A1615] pr-1">
        {lewin.steps.map((s) => (
          <div
            key={s.step}
            className="flex items-start gap-3 border-b border-[#1A1615]/30 py-2.5"
          >
            <span className="pt-0.5 font-mono-code text-[0.88em] font-bold text-[#1A1615]">
              {s.step}
            </span>
            <div className="min-w-0">
              <h3 className="font-display text-[1.28em] uppercase leading-tight tracking-wide text-[#1A1615]">
                {s.name}
              </h3>
              <p className="mt-1 text-[0.82em] font-semibold leading-[1.4] text-[#1A1615]/92">
                {s.summary}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

interface Spread3RightProps extends SpreadPageProps {
  flapOpen: boolean;
  onToggleFlap: () => void;
}

export const Spread3Right: React.FC<Spread3RightProps> = ({
  focusedSide,
  onToggleFocus,
  flapOpen,
  onToggleFlap,
}) => {
  const { lewin } = PRESENTATION_SPREADS;
  const isFocusedRight = focusedSide === 'right';

  return (
    <div
      className="page-scalable relative flex h-full w-full flex-col justify-between bg-[#E5516A] p-5 pl-7 pr-9 text-[#1A1615] sm:p-7 sm:pl-9"
      style={{ overflow: isFocusedRight ? 'hidden' : 'visible' }}
    >
      <div className="spine-gutter-right pointer-events-none absolute inset-y-0 left-0 w-10" />
      <SpineStitches dark />
      <VerticalDotMatrixStamp text="KURT LEWIN" dark />
      <PageFocusButton
        side="right"
        isFocused={isFocusedRight}
        dark
        onToggleFocus={onToggleFocus}
      />

      {/* UNDER-PAGE CONTENT (Revealed when Charcoal Flap swings open) */}
      <div className="relative z-10 flex h-full flex-col justify-between">
        <div>
          <span className="font-mono-code text-[0.72em] font-bold uppercase tracking-[0.2em] text-[#1A1615]/80">
            PENGANTAR · {lewin.introLabel}
          </span>

          <div className="mt-3.5 border-t-2 border-[#1A1615] pt-4">
            <p className="font-editorial-serif text-[1.42em] leading-[1.32] text-[#1A1615]">
              “{lewin.intro}”
            </p>
          </div>

          {isFocusedRight && (
            <div className="mt-5 border-t border-[#1A1615]/25 pt-3.5">
              {lewin.flapChecklist.map((row) => (
                <div key={row.phase} className="flex items-baseline gap-3 py-1.5">
                  <span className="font-mono-code text-[0.74em] font-bold text-[#1A1615]">
                    {row.phase}
                  </span>
                  <span className="text-[0.88em] font-semibold text-[#1A1615]/90">
                    {row.action}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-end justify-between gap-3">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFlap();
            }}
            className="inline-flex items-center gap-2 rounded-full bg-[#1A1615] px-4 py-2 text-[0.82em] font-bold text-white transition hover:bg-black"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Tutup Flap</span>
          </button>

          <GoldFoilSeal topText="MODEL KLASIK" mainText="LEWIN" size={84} />
        </div>
      </div>

      {/* 3D HINGED CHARCOAL FLAP — Covers 100% of right page when closed (zero text bleed!) */}
      {!isFocusedRight ? (
        <div
          className={`foldout-flap-wrapper absolute inset-0 z-30 w-full ${
            flapOpen ? 'is-open' : ''
          }`}
        >
          {/* Front Face (Closed Charcoal Card) */}
          <div
            onClick={(e) => {
              e.stopPropagation();
              onToggleFlap();
            }}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onToggleFlap();
              }
            }}
            aria-label="Buka kartu lipat Model Kurt Lewin"
            className="foldout-face charcoal-speckled flex cursor-pointer flex-col justify-between rounded-r-[18px] p-6 pl-8 text-white shadow-[-8px_0_24px_rgba(0,0,0,0.34)] transition hover:brightness-105 sm:p-8 sm:pl-10"
          >
            <div>
              <span className="font-mono-code text-[0.68em] font-semibold uppercase tracking-[0.2em] text-zinc-400">
                {lewin.introLabel}
              </span>
              <h3 className="mt-2 font-display text-[3.1em] uppercase leading-[0.9] text-[#EB5B73]">
                MODEL
                <br />
                KURT LEWIN
              </h3>
              <p className="mt-4 text-[0.94em] leading-[1.52] text-zinc-200">{lewin.intro}</p>
            </div>

            <div className="flex items-center justify-start border-t border-white/15 pt-4">
              <span className="inline-flex items-center gap-2 font-mono-code text-[0.88em] font-bold tracking-widest text-[#EB5B73]">
                <span>BUKA RINGKASAN</span>
                <ArrowRight className="h-4 w-4 animate-pulse" />
              </span>
            </div>
          </div>

          {/* Inside Face (Visible cleanly on right inside viewport when unfolded!) */}
          <div
            onClick={(e) => {
              e.stopPropagation();
              onToggleFlap();
            }}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onToggleFlap();
              }
            }}
            aria-label="Tutup kartu lipat Model Kurt Lewin"
            className="foldout-face foldout-face-inside paper-grain flex cursor-pointer flex-col justify-between rounded-r-[18px] rounded-l-[10px] border border-zinc-900/15 bg-[#EFECE4] p-5 text-zinc-900 shadow-[12px_18px_36px_rgba(0,0,0,0.34)] sm:p-6"
          >
            <div>
              <div className="flex items-center justify-between border-b border-zinc-900/15 pb-2.5 font-mono-code text-[0.72em] font-bold uppercase tracking-widest">
                <span className="text-zinc-500">ALUR 3 FASE</span>
                <span className="text-[#E5516A]">LEWIN</span>
              </div>

              <div className="mt-3 divide-y divide-zinc-900/12">
                {lewin.flapChecklist.map((row) => (
                  <div key={row.phase} className="py-3">
                    <div className="font-mono-code text-[0.72em] font-bold tracking-wider text-[#E5516A]">
                      {row.phase}
                    </div>
                    <p className="mt-1 text-[0.86em] font-semibold leading-snug text-zinc-800">
                      {row.action}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-end justify-between border-t border-zinc-900/15 pt-3">
              <div className="flex h-6 items-end gap-[2px]" aria-hidden="true">
                {[2, 1, 3, 1, 2, 4, 1, 2, 1, 3, 2, 1, 3].map((w, i) => (
                  <span
                    key={i}
                    style={{ width: `${w * 2}px` }}
                    className="h-full bg-zinc-900/80"
                  />
                ))}
              </div>
              <span className="font-mono-code text-[0.7em] font-bold uppercase tracking-wider text-zinc-500">
                TUTUP ←
              </span>
            </div>
          </div>
        </div>
      ) : (
        !flapOpen && (
          <div
            onClick={(e) => {
              e.stopPropagation();
              onToggleFlap();
            }}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onToggleFlap();
              }
            }}
            className="charcoal-speckled absolute inset-5 z-30 flex cursor-pointer flex-col justify-between rounded-2xl p-8 text-white shadow-2xl"
          >
            <div>
              <span className="font-mono-code text-xs uppercase tracking-[0.2em] text-zinc-400">
                {lewin.introLabel}
              </span>
              <h3 className="mt-2 font-display text-[3.2em] uppercase leading-[0.9] text-[#EB5B73]">
                MODEL KURT LEWIN
              </h3>
              <p className="mt-4 text-[1.04em] leading-relaxed text-zinc-200">{lewin.intro}</p>
            </div>
            <span className="inline-flex w-fit items-center gap-2 rounded-full bg-[#EB5B73] px-5 py-2.5 text-sm font-bold text-white">
              <span>BUKA RINGKASAN</span>
              <ArrowRight className="h-4 w-4" />
            </span>
          </div>
        )
      )}
    </div>
  );
};

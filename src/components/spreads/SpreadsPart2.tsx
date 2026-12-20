import React from 'react';
import { ArrowRight, RotateCcw } from 'lucide-react';
import { PRESENTATION_SPREADS } from '../../data/presentationData';
import {
  GoldFoilSeal,
  PageFocusButton,
  PagePillBadge,
  RubberStampCircle,
  RubberStampRect,
  SpineStitches,
  VerticalDotMatrixStamp,
} from '../PassportDecorations';
import type { SpreadPageProps } from './SpreadsPart1';

/* =========================================================================
   SPREAD 4 — BAB 2: RESISTENSI (PENOLAKAN) TERHADAP PERUBAHAN
   ========================================================================= */
export const Spread4Left: React.FC<SpreadPageProps> = ({ focusedSide, onToggleFocus }) => {
  const { bab2 } = PRESENTATION_SPREADS;

  return (
    <div className="paper-grain page-scalable relative flex h-full w-full flex-col bg-[#F3C54B] p-5 pr-7 text-[#1A1816] sm:p-7 sm:pr-9">
      <div className="spine-gutter-left pointer-events-none absolute inset-y-0 right-0 w-10" />
      <PageFocusButton side="left" isFocused={focusedSide === 'left'} onToggleFocus={onToggleFocus} />

      <div className="shrink-0">
        <PagePillBadge code="P 04" label={bab2.chapter} />
        <h2 className="mt-2.5 pr-8 font-display text-[1.95em] uppercase leading-[0.96] text-[#1A1816]">
          {bab2.title}
        </h2>
      </div>

      {/* 3 Clean Editorial Rows Directly on Ochre Paper */}
      <div className="page-scroll-clean mt-3.5 flex flex-1 flex-col justify-center overflow-y-auto border-t-2 border-[#1A1816] pr-1">
        {bab2.items.map((item, idx) => (
          <div key={item.title} className="border-b border-[#1A1816]/28 py-3">
            <div className="flex items-center gap-2">
              <span
                className={`rounded px-2 py-0.5 font-mono-code text-[0.65em] font-bold tracking-wider ${
                  idx === 0
                    ? 'bg-[#1A1816] text-[#F3C54B]'
                    : idx === 1
                      ? 'bg-[#9E241B] text-white'
                      : 'bg-[#1D2D66] text-white'
                }`}
              >
                {item.tag}
              </span>
              <h3 className="text-[0.96em] font-extrabold leading-snug text-[#1A1816]">
                {item.title}
              </h3>
            </div>
            <p className="mt-1.5 text-[0.83em] font-medium leading-[1.42] text-[#1A1816]/92">
              {item.description}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};

interface Spread4RightProps extends SpreadPageProps {
  flapOpen: boolean;
  onToggleFlap: () => void;
}

export const Spread4Right: React.FC<Spread4RightProps> = ({
  focusedSide,
  onToggleFocus,
  flapOpen,
  onToggleFlap,
}) => {
  const { bab2 } = PRESENTATION_SPREADS;

  return (
    <div className="paper-grain page-scalable relative flex h-full w-full flex-col justify-between bg-[#FAF6EA] p-5 pl-7 pr-9 text-zinc-900 sm:p-7 sm:pl-9">
      <div className="spine-gutter-right pointer-events-none absolute inset-y-0 left-0 w-10" />
      <SpineStitches />
      <VerticalDotMatrixStamp text="BAB 02 · PERLAWANAN" />
      <PageFocusButton
        side="right"
        isFocused={focusedSide === 'right'}
        onToggleFocus={onToggleFocus}
      />

      <div className="shrink-0">
        <span className="font-mono-code text-[0.68em] font-bold uppercase tracking-[0.2em] text-[#C42E3E]">
          SPEKTRUM RESISTENSI
        </span>
        <h2 className="mt-1 pr-8 font-display text-[2.1em] uppercase leading-[0.95] text-zinc-950">
          {bab2.resistanceFormsTitle}
        </h2>
      </div>

      {/* Two Contrasting Editorial Blocks */}
      <div className="page-scroll-clean my-3 flex flex-1 flex-col justify-center gap-4 overflow-y-auto pr-1">
        {/* Terbuka & Langsung (Overt) */}
        <div className="border-l-4 border-[#D93848] pl-4">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-[1.48em] uppercase leading-none text-zinc-950">
              {bab2.resistanceForms[0].title}
            </h3>
            <span className="rounded-full bg-[#D93848] px-2.5 py-0.5 font-mono-code text-[0.62em] font-bold tracking-wider text-white">
              {bab2.resistanceForms[0].tag}
            </span>
          </div>
          <p className="mt-1.5 text-[0.86em] leading-[1.46] text-zinc-700">
            {bab2.resistanceForms[0].description}
          </p>
        </div>

        {/* Terselubung & Tertunda (Implicit) */}
        <div className="rounded-xl bg-[#1B1917] p-4 text-white">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-[1.48em] uppercase leading-none text-[#F3C54B]">
              {bab2.resistanceForms[1].title}
            </h3>
            <span className="rounded-full bg-white/15 px-2.5 py-0.5 font-mono-code text-[0.62em] font-bold tracking-wider text-[#F3C54B]">
              {bab2.resistanceForms[1].tag}
            </span>
          </div>
          <p className="mt-1.5 text-[0.86em] leading-[1.46] text-zinc-200">
            {bab2.resistanceForms[1].description}
          </p>
        </div>
      </div>

      {/* Interactive Diagnostic Fold-Up Strip */}
      <div className="relative z-20 shrink-0">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFlap();
          }}
          className="flex w-full items-center justify-between rounded-lg border border-zinc-900/20 bg-[#F3C54B] px-4 py-2 text-[0.82em] font-extrabold text-[#181614] transition hover:brightness-95"
        >
          <span>{flapOpen ? 'Tutup Ringkasan Sinyal' : 'Lihat Ringkasan Sinyal →'}</span>
          {flapOpen ? <RotateCcw className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}
        </button>

        {flapOpen && (
          <div className="absolute bottom-11 left-0 right-0 z-30 rounded-xl border-2 border-[#181614] bg-[#FFFDF7] p-4 shadow-[0_-14px_32px_rgba(0,0,0,0.22)]">
            <div className="grid grid-cols-2 gap-4">
              {bab2.flapSignals.map((sig) => (
                <div key={sig.label}>
                  <div className="font-mono-code text-[0.7em] font-bold uppercase tracking-wider text-[#C42E3E]">
                    {sig.label}
                  </div>
                  <p className="mt-1 text-[0.84em] font-semibold leading-snug text-zinc-800">
                    {sig.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

/* =========================================================================
   SPREAD 5 — MENGATASI RESISTENSI & BAB 3: APA ITU STRES KERJA?
   ========================================================================= */
export const Spread5Left: React.FC<SpreadPageProps> = ({ focusedSide, onToggleFocus }) => {
  const { overcomeAndStressIntro } = PRESENTATION_SPREADS;

  return (
    <div className="paper-grain page-scalable relative flex h-full w-full flex-col bg-[#F4F1EA] p-5 pr-7 text-zinc-900 sm:p-7 sm:pr-9">
      <div className="spine-gutter-left pointer-events-none absolute inset-y-0 right-0 w-10" />
      <PageFocusButton side="left" isFocused={focusedSide === 'left'} onToggleFocus={onToggleFocus} />

      <div className="shrink-0">
        <PagePillBadge code="P 05" label="MENGATASI RESISTENSI" />
        <h2 className="mt-2.5 pr-8 font-display text-[2.05em] uppercase leading-[0.95] text-[#2442D8]">
          {overcomeAndStressIntro.overcomeTitle}
        </h2>
      </div>

      <div className="page-scroll-clean mt-3.5 flex flex-1 flex-col justify-center overflow-y-auto border-t border-zinc-900/18 pr-1">
        {overcomeAndStressIntro.overcomeItems.map((item) => (
          <div
            key={item.title}
            className="flex items-start gap-3.5 border-b border-zinc-900/14 py-3"
          >
            <span className="pt-0.5 font-mono-code text-[0.9em] font-bold text-[#2442D8]">
              {item.tag}
            </span>
            <div className="min-w-0">
              <h3 className="text-[0.98em] font-extrabold leading-snug text-zinc-950">
                {item.title}
              </h3>
              <p className="mt-1 text-[0.84em] leading-[1.44] text-zinc-700">{item.description}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const Spread5Right: React.FC<SpreadPageProps> = ({ focusedSide, onToggleFocus }) => {
  const { overcomeAndStressIntro } = PRESENTATION_SPREADS;

  return (
    <div className="page-scalable relative flex h-full w-full flex-col bg-[#152138] p-5 pl-7 pr-9 text-white sm:p-7 sm:pl-9">
      <div className="spine-gutter-right pointer-events-none absolute inset-y-0 left-0 w-10" />
      <SpineStitches dark />
      <VerticalDotMatrixStamp text="BAB 03 · STRES" dark />
      <PageFocusButton
        side="right"
        isFocused={focusedSide === 'right'}
        dark
        onToggleFocus={onToggleFocus}
      />

      <div className="shrink-0">
        <PagePillBadge code="P 06" label={overcomeAndStressIntro.stressChapter} dark />
        <h2 className="mt-2.5 pr-8 font-display text-[2.1em] uppercase leading-[0.95] text-[#7BE8B4]">
          {overcomeAndStressIntro.stressTitle}
        </h2>
      </div>

      <div className="page-scroll-clean mt-3.5 flex flex-1 flex-col justify-center overflow-y-auto border-t border-white/16 pr-1">
        {overcomeAndStressIntro.stressItems.map((item) => (
          <div key={item.title} className="border-b border-white/14 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-[#7BE8B4]/18 px-2 py-0.5 font-mono-code text-[0.65em] font-bold tracking-widest text-[#7BE8B4]">
                {item.tag}
              </span>
              <h3 className="text-[0.98em] font-extrabold text-white">{item.title}</h3>
            </div>
            <p className="mt-1.5 text-[0.84em] leading-[1.44] text-slate-200">{item.description}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

/* =========================================================================
   SPREAD 6 — STRATEGI MENGELOLA STRES (INDIVIDU VS PERUSAHAAN)
   ========================================================================= */
export const Spread6Left: React.FC<SpreadPageProps> = ({ focusedSide, onToggleFocus }) => {
  const { stressStrategies } = PRESENTATION_SPREADS;

  return (
    <div className="paper-grain page-scalable relative flex h-full w-full flex-col bg-[#F3F5EE] p-5 pr-7 text-zinc-900 sm:p-7 sm:pr-9">
      <div className="spine-gutter-left pointer-events-none absolute inset-y-0 right-0 w-10" />
      <PageFocusButton side="left" isFocused={focusedSide === 'left'} onToggleFocus={onToggleFocus} />

      <div className="flex shrink-0 items-start justify-between gap-2 pr-8">
        <div>
          <PagePillBadge code="P 07" label="INDIVIDU" />
          <h2 className="mt-2 font-display text-[2em] uppercase leading-[0.96] text-[#146B45]">
            {stressStrategies.individualTitle}
          </h2>
        </div>
        <RubberStampCircle
          topText="CALM"
          bottomText="MIND"
          color="emerald"
          className="hidden shrink-0 sm:inline-flex"
        />
      </div>

      <div className="page-scroll-clean mt-3 flex flex-1 flex-col justify-center overflow-y-auto border-t border-[#146B45]/25 pr-1">
        {stressStrategies.individualItems.map((item) => (
          <div
            key={item.title}
            className="flex items-start gap-3.5 border-b border-[#146B45]/20 py-3"
          >
            <span className="pt-0.5 font-display text-[1.7em] leading-[0.85] text-[#146B45]">
              {item.tag}
            </span>
            <div className="min-w-0">
              <h3 className="text-[0.98em] font-extrabold leading-snug text-zinc-950">
                {item.title}
              </h3>
              <p className="mt-1 text-[0.84em] leading-[1.44] text-zinc-700">{item.description}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const Spread6Right: React.FC<SpreadPageProps> = ({ focusedSide, onToggleFocus }) => {
  const { stressStrategies } = PRESENTATION_SPREADS;

  return (
    <div className="paper-grain page-scalable relative flex h-full w-full flex-col bg-[#F3F5EE] p-5 pl-7 pr-9 text-zinc-900 sm:p-7 sm:pl-9">
      <div className="spine-gutter-right pointer-events-none absolute inset-y-0 left-0 w-10" />
      <SpineStitches />
      <VerticalDotMatrixStamp text="ORGANISASIONAL · 04" />
      <PageFocusButton
        side="right"
        isFocused={focusedSide === 'right'}
        onToggleFocus={onToggleFocus}
      />

      <div className="shrink-0 pr-8">
        <PagePillBadge code="P 08" label="ORGANISASIONAL" />
        <h2 className="mt-2 font-display text-[2em] uppercase leading-[0.96] text-zinc-950">
          {stressStrategies.organizationalTitle}
        </h2>
      </div>

      {/* Architectural 2x2 Hairline Passport Grid */}
      <div className="page-scroll-clean mt-3.5 grid flex-1 grid-cols-2 overflow-y-auto border-y-2 border-zinc-900">
        {stressStrategies.organizationalItems.map((card, idx) => (
          <div
            key={card.tag}
            className={`flex flex-col justify-center p-3.5 ${
              idx % 2 === 0 ? 'border-r border-zinc-900/18 pl-0' : 'pr-0'
            } ${idx < 2 ? 'border-b border-zinc-900/18' : ''}`}
          >
            <div className="font-display text-[1.75em] leading-none text-[#146B45]">
              {card.tag}
            </div>
            <h3 className="mt-1.5 text-[0.94em] font-extrabold leading-snug text-zinc-950">
              {card.title}
            </h3>
            <p className="mt-1 text-[0.8em] leading-[1.42] text-zinc-700">{card.description}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

/* =========================================================================
   SPREAD 7 — ORGANISASI PEMBELAJAR & INTI PEMBAHASAN (PENUTUP)
   ========================================================================= */
export const Spread7Left: React.FC<SpreadPageProps> = ({ focusedSide, onToggleFocus }) => {
  const { closing } = PRESENTATION_SPREADS;
  const pillColors = ['bg-[#2F47F0] text-white', 'bg-[#6EE0A8] text-zinc-950'];

  return (
    <div className="paper-grain page-scalable relative flex h-full w-full flex-col justify-between bg-[#F4F1EA] p-6 pr-8 text-zinc-900 sm:p-7 sm:pr-9">
      <div className="spine-gutter-left pointer-events-none absolute inset-y-0 right-0 w-10" />
      <PageFocusButton side="left" isFocused={focusedSide === 'left'} onToggleFocus={onToggleFocus} />

      <div className="shrink-0">
        <PagePillBadge code="P 09" label={closing.learningOrgSubtitle} />
        <h2 className="mt-2.5 pr-8 font-editorial-serif text-[2.05em] leading-[1.06] text-zinc-950">
          {closing.learningOrgTitle}
        </h2>
      </div>

      {/* Editorial Hairline Rows with Pill Tags */}
      <div className="page-scroll-clean my-auto overflow-y-auto border-t border-zinc-900/18 pr-1">
        {closing.learningOrgItems.map((item, idx) => (
          <div key={item.title} className="border-b border-zinc-900/18 py-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-[1.45em] uppercase leading-none text-zinc-950">
                {item.title}
              </h3>
              <span
                className={`rounded-full px-3 py-0.5 font-mono-code text-[0.66em] font-bold tracking-wider ${
                  pillColors[idx] || pillColors[0]
                }`}
              >
                {item.tag}
              </span>
            </div>
            <p className="mt-2 text-[0.9em] leading-[1.5] text-zinc-700">{item.description}</p>
          </div>
        ))}
      </div>

      <span className="font-mono-code text-[0.66em] uppercase tracking-[0.2em] text-zinc-500">
        LEARNING ORGANIZATION
      </span>
    </div>
  );
};

export const Spread7Right: React.FC<SpreadPageProps> = ({ focusedSide, onToggleFocus }) => {
  const { closing } = PRESENTATION_SPREADS;

  return (
    <div className="paper-grain page-scalable relative flex h-full w-full flex-col justify-between bg-[#F4F1EA] p-6 pl-8 pr-10 text-zinc-900 sm:p-7 sm:pl-9">
      <div className="spine-gutter-right pointer-events-none absolute inset-y-0 left-0 w-10" />
      <SpineStitches />
      <VerticalDotMatrixStamp text="PERUBAHAN & STRES" />
      <PageFocusButton
        side="right"
        isFocused={focusedSide === 'right'}
        onToggleFocus={onToggleFocus}
      />

      <div className="shrink-0">
        <PagePillBadge code="P 10" label="PENUTUP" />
        <h2 className="mt-2.5 pr-8 font-display text-[2.45em] uppercase leading-[0.93] text-[#E24B65]">
          {closing.conclusionTitle}
        </h2>
      </div>

      {/* 2 Rich Editorial Takeaways */}
      <div className="page-scroll-clean my-auto overflow-y-auto border-t border-zinc-900/18 pr-1">
        {closing.conclusionItems.map((item) => (
          <div key={item.title} className="border-b border-zinc-900/14 py-4">
            <h3 className="text-[1.04em] font-extrabold leading-snug text-zinc-950">
              {item.title}
            </h3>
            <p className="mt-1.5 text-[0.88em] leading-[1.48] text-zinc-700">{item.description}</p>
          </div>
        ))}
      </div>

      {/* Exit Stamp + Gold Foil Seal */}
      <div className="flex shrink-0 items-center justify-between pt-2">
        <RubberStampRect topLabel="KELOMPOK 9" mainText="SELESAI" bottomLabel="PRESENTASI" />
        <GoldFoilSeal topText="KEL. 9" mainText="ADAPTIF" size={78} />
      </div>
    </div>
  );
};

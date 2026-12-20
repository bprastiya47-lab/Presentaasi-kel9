import React from 'react';
import { ZoomIn, Minimize2 } from 'lucide-react';

/**
 * Custom Silver-Foil Dot-Matrix Emblem for "Perubahan Organisasi & Manajemen Stres":
 * Interlocking circular transformation cycle (adaptive organizational change)
 * framing a balanced equilibrium compass star (calm mind & stress management).
 */
export const DotMatrixEmblem: React.FC<{ className?: string }> = ({ className = '' }) => {
  const dots: Array<{ cx: number; cy: number; r: number; opacity: number }> = [];
  const center = 9;

  for (let row = 0; row < 19; row++) {
    for (let col = 0; col < 19; col++) {
      const dx = col - center;
      const dy = row - center;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const angle = Math.atan2(dy, dx);

      // Outer twin transformation cycle arcs
      const isOuterRing = dist >= 7.1 && dist <= 8.6;
      const inGap =
        (angle > -0.28 && angle < 0.28) || angle > Math.PI - 0.28 || angle < -Math.PI + 0.28;

      // Arrowheads at top-right and bottom-left of the cycle
      const isTopArrow = row <= 4 && col >= 13 && col <= 16 && Math.abs(row + col - 17) <= 1.2;
      const isBottomArrow = row >= 14 && col >= 2 && col <= 5 && Math.abs(row + col - 19) <= 1.2;

      // Inner calm equilibrium 4-point compass diamond (stress balance core)
      const manhattan = Math.abs(dx) + Math.abs(dy);
      const isCompassAxis =
        (Math.abs(dx) <= 1 && Math.abs(dy) <= 4.5 && manhattan <= 5.2) ||
        (Math.abs(dy) <= 1 && Math.abs(dx) <= 4.5 && manhattan <= 5.2) ||
        manhattan <= 2.6;

      if ((isOuterRing && !inGap) || isTopArrow || isBottomArrow || isCompassAxis) {
        const isCore = manhattan <= 2.2;
        const shade = isCore ? 1 : 0.72 + ((col + (18 - row)) / 36) * 0.28;
        dots.push({
          cx: 12 + col * 10,
          cy: 12 + row * 10,
          r: isCore ? 4.0 : 3.5,
          opacity: Number(Math.min(1, shade).toFixed(2)),
        });
      }
    }
  }

  return (
    <svg viewBox="0 0 204 204" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="silver-dot-grad" x1="0" y1="0" x2="204" y2="204" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="50%" stopColor="#CFD9EE" />
          <stop offset="100%" stopColor="#94A8D4" />
        </linearGradient>
      </defs>
      {dots.map((d, idx) => (
        <circle
          key={idx}
          cx={d.cx}
          cy={d.cy}
          r={d.r}
          fill="url(#silver-dot-grad)"
          fillOpacity={d.opacity}
        />
      ))}
    </svg>
  );
};

/**
 * Vertical perforated passport margin lettering (like "AI STUDIO" on right page edge).
 */
export const VerticalDotMatrixStamp: React.FC<{
  text?: string;
  dark?: boolean;
}> = ({ text = 'PERUBAHAN & STRES', dark = false }) => (
  <div
    aria-hidden="true"
    className={`pointer-events-none absolute right-2 top-6 flex flex-col items-center gap-[3px] font-mono-code text-[9px] font-semibold tracking-[0.28em] select-none ${
      dark ? 'text-white/25' : 'text-zinc-900/24'
    }`}
    style={{ writingMode: 'vertical-rl' }}
  >
    {text}
  </div>
);

/**
 * Center stitched spine binding marks.
 */
export const SpineStitches: React.FC<{ dark?: boolean }> = ({ dark = false }) => (
  <div
    aria-hidden="true"
    className="pointer-events-none absolute inset-y-6 left-0 z-20 flex -translate-x-1/2 flex-col justify-between py-4"
  >
    {[0, 1, 2, 3, 4].map((i) => (
      <span
        key={i}
        className={`block h-4 w-[3px] rounded-full ${
          dark ? 'bg-white/35' : 'bg-zinc-900/25'
        }`}
      />
    ))}
  </div>
);

/**
 * Circular Passport Rubber Stamp (inspired by NOV / DEC stamps in Keyframe 3).
 */
export const RubberStampCircle: React.FC<{
  topText: string;
  bottomText: string;
  color?: 'blue' | 'crimson' | 'emerald';
  className?: string;
}> = ({ topText, bottomText, color = 'blue', className = '' }) => {
  const palette =
    color === 'crimson'
      ? { ring: 'border-[#D93848]', bg: 'bg-[#D93848]', text: 'text-[#D93848]' }
      : color === 'emerald'
        ? { ring: 'border-[#197A4E]', bg: 'bg-[#197A4E]', text: 'text-[#197A4E]' }
        : { ring: 'border-[#2B46E5]', bg: 'bg-[#2B46E5]', text: 'text-[#2B46E5]' };

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none inline-flex h-[74px] w-[74px] -rotate-12 items-center justify-center rounded-full border-2 border-dashed p-1 opacity-90 select-none ${palette.ring} ${className}`}
    >
      <div
        className={`flex h-full w-full flex-col items-center justify-center rounded-full text-center text-white shadow-inner ${palette.bg}`}
      >
        <span className="font-display text-[15px] leading-none tracking-wider">{topText}</span>
        <span className="mt-0.5 font-mono-code text-[8px] font-medium uppercase tracking-widest opacity-90">
          {bottomText}
        </span>
      </div>
    </div>
  );
};

/**
 * Rectangular Passport Exit Stamp (inspired by "EXIT 2026 CLEARED" in Keyframe 8).
 */
export const RubberStampRect: React.FC<{
  topLabel: string;
  mainText: string;
  bottomLabel: string;
  className?: string;
}> = ({ topLabel, mainText, bottomLabel, className = '' }) => (
  <div
    aria-hidden="true"
    className={`pointer-events-none inline-flex -rotate-6 flex-col items-center rounded-md border-[2.5px] border-zinc-900/80 px-3 py-1.5 text-zinc-900/85 select-none ${className}`}
  >
    <span className="font-mono-code text-[8px] font-semibold uppercase tracking-[0.22em]">
      {topLabel}
    </span>
    <span className="font-display text-lg leading-tight tracking-wider">{mainText}</span>
    <span className="font-mono-code text-[8px] font-semibold uppercase tracking-[0.25em]">
      {bottomLabel}
    </span>
  </div>
);

/**
 * Scalloped Metallic Gold Foil Seal (inspired by Keyframes 4 & 8).
 */
export const GoldFoilSeal: React.FC<{
  topText: string;
  mainText: string;
  size?: number;
  className?: string;
}> = ({ topText, mainText, size = 84, className = '' }) => {
  // 24-point scalloped badge polygon
  const points: string[] = [];
  const spikes = 24;
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? 48 : 42.5;
    const angle = (i * Math.PI) / spikes;
    points.push(`${(50 + r * Math.cos(angle)).toFixed(2)},${(50 + r * Math.sin(angle)).toFixed(2)}`);
  }

  return (
    <div
      aria-hidden="true"
      style={{ width: size, height: size }}
      className={`pointer-events-none relative inline-flex items-center justify-center drop-shadow-md select-none ${className}`}
    >
      <svg viewBox="0 0 100 100" className="h-full w-full">
        <defs>
          <linearGradient id="gold-foil-grad" x1="10" y1="5" x2="90" y2="95" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FDE68A" />
            <stop offset="32%" stopColor="#D99E26" />
            <stop offset="55%" stopColor="#FEF08A" />
            <stop offset="80%" stopColor="#B87D14" />
            <stop offset="100%" stopColor="#F5CA5C" />
          </linearGradient>
        </defs>
        <polygon points={points.join(' ')} fill="url(#gold-foil-grad)" stroke="#8A5A08" strokeWidth="1.2" />
        <circle cx="50" cy="50" r="35" fill="none" stroke="#6B4405" strokeWidth="1.2" strokeDasharray="2 2" />
        <circle cx="50" cy="50" r="31" fill="none" stroke="#6B4405" strokeWidth="0.9" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center px-2 text-center text-[#452803]">
        <span className="font-mono-code text-[7px] font-bold uppercase tracking-widest leading-none">
          {topText}
        </span>
        <span className="mt-0.5 font-display text-[15px] leading-none tracking-wide">
          {mainText}
        </span>
      </div>
    </div>
  );
};

/**
 * Tilted Red "HELLO my name is" Sticker Badge (inspired by Keyframe 3).
 */
export const HelloNameSticker: React.FC<{
  label: string;
  sublabel?: string;
  className?: string;
}> = ({ label, sublabel = 'KELOMPOK 9 · 2026', className = '' }) => (
  <div
    className={`inline-block w-[156px] -rotate-6 rounded-xl border-2 border-white bg-[#E34A5F] p-1 shadow-[0_10px_22px_rgba(0,0,0,0.22)] select-none ${className}`}
  >
    <div className="px-2 pb-1 pt-0.5 text-center text-white">
      <div className="font-display text-lg leading-none tracking-wider">HELLO</div>
      <div className="text-[8px] font-semibold tracking-wider opacity-95">my name is</div>
    </div>
    <div className="rounded-lg bg-[#FFFDF8] px-2 py-1.5 text-center">
      <div className="font-display text-sm tracking-wide text-zinc-900">{label}</div>
      <div className="mt-0.5 font-mono-code text-[7px] font-semibold uppercase tracking-wider text-zinc-500">
        {sublabel}
      </div>
    </div>
  </div>
);

/**
 * Corner Page Focus Reader Button (Zoom into Left or Right page individually).
 */
export const PageFocusButton: React.FC<{
  side: 'left' | 'right';
  isFocused: boolean;
  dark?: boolean;
  onToggleFocus: (side: 'left' | 'right') => void;
}> = ({ side, isFocused, dark = false, onToggleFocus }) => (
  <button
    type="button"
    onClick={(e) => {
      e.stopPropagation();
      onToggleFocus(side);
    }}
    title={
      isFocused
        ? 'Kembali ke tampilan 2 halaman (Esc)'
        : `Fokus penuh halaman ${side === 'left' ? 'Kiri (1)' : 'Kanan (2)'}`
    }
    aria-label={
      isFocused
        ? 'Keluar mode fokus halaman'
        : `Perbesar halaman ${side === 'left' ? 'kiri' : 'kanan'}`
    }
    className={`absolute top-3.5 z-30 flex h-7 w-7 items-center justify-center rounded-full border opacity-35 transition-all hover:opacity-100 ${
      side === 'left' ? 'right-4' : 'right-6'
    } ${
      dark
        ? 'border-white/20 bg-white/10 text-white hover:bg-white/25'
        : 'border-zinc-900/15 bg-white/75 text-zinc-700 hover:bg-zinc-900 hover:text-white'
    }`}
  >
    {isFocused ? <Minimize2 className="h-3.5 w-3.5" /> : <ZoomIn className="h-3.5 w-3.5" />}
  </button>
);

/**
 * Page pill header (like "P 01 · YOUR YEAR" in Keyframes 3–8).
 */
export const PagePillBadge: React.FC<{
  code: string;
  label: string;
  dark?: boolean;
}> = ({ code, label, dark = false }) => (
  <div className="inline-flex items-center gap-2">
    <span
      className={`rounded-full px-2.5 py-0.5 font-mono-code text-[11px] font-bold tracking-wider ${
        dark ? 'bg-white text-zinc-950' : 'bg-zinc-900 text-white'
      }`}
    >
      {code}
    </span>
    <span
      className={`font-mono-code text-[11px] font-semibold uppercase tracking-[0.14em] ${
        dark ? 'text-white/80' : 'text-zinc-600'
      }`}
    >
      {label}
    </span>
  </div>
);

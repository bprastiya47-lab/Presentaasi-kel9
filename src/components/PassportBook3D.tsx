import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { BackCoverFace, ClosingCard, FrontCoverFace } from './PassportCovers';
import {
  Spread1Left,
  Spread1Right,
  Spread2Left,
  Spread2Right,
  Spread3Left,
  Spread3Right,
} from './spreads/SpreadsPart1';
import {
  Spread4Left,
  Spread4Right,
  Spread5Left,
  Spread5Right,
  Spread6Left,
  Spread6Right,
  Spread7Left,
  Spread7Right,
} from './spreads/SpreadsPart2';

export interface PassportBook3DProps {
  spreadIndex: number; // 0 = Front Cover, 1..7 = Spreads 1..7, 8 = Back Cover + Closing Card
  isMaximized: boolean;
  focusedSide: 'left' | 'right' | null;
  fontScale: number;
  lewinFlapOpen: boolean;
  bab2FlapOpen: boolean;
  onToggleLewinFlap: () => void;
  onToggleBab2Flap: () => void;
  onNext: () => void;
  onPrev: () => void;
  onGoToSpread: (idx: number) => void;
  onToggleFocus: (side: 'left' | 'right') => void;
  onExitFocus: () => void;
  onDemoLeo: () => void;
}

const TOTAL_LEAVES = 8;

export const PassportBook3D: React.FC<PassportBook3DProps> = ({
  spreadIndex,
  isMaximized,
  focusedSide,
  fontScale,
  lewinFlapOpen,
  bab2FlapOpen,
  onToggleLewinFlap,
  onToggleBab2Flap,
  onNext,
  onPrev,
  onGoToSpread,
  onToggleFocus,
  onExitFocus,
  onDemoLeo,
}) => {
  // Subtle cursor-driven 3D perspective tilt (disabled during Maximize/Focus for projector stability)
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const prevSpreadRef = useRef(spreadIndex);
  const [turningLeaf, setTurningLeaf] = useState<number | null>(null);

  useEffect(() => {
    const prev = prevSpreadRef.current;
    if (prev !== spreadIndex) {
      const activeLeaf = spreadIndex > prev ? prev : spreadIndex;
      setTurningLeaf(activeLeaf);
      prevSpreadRef.current = spreadIndex;
      const t = window.setTimeout(() => setTurningLeaf(null), 840);
      return () => window.clearTimeout(t);
    }
  }, [spreadIndex]);

  useEffect(() => {
    if (isMaximized || focusedSide !== null) {
      setTilt({ rx: 0, ry: 0 });
      return;
    }

    const onMouseMove = (e: MouseEvent) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 2; // -1..1
      const ny = (e.clientY / window.innerHeight - 0.5) * 2; // -1..1
      setTilt({
        rx: Number((-ny * 2.4).toFixed(2)),
        ry: Number((nx * 3.1).toFixed(2)),
      });
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    return () => window.removeEventListener('mousemove', onMouseMove);
  }, [isMaximized, focusedSide]);

  // Compute effective font scale (auto-boosted slightly in Maximize & Focus Reader modes)
  const effectiveFontScale = useMemo(() => {
    if (focusedSide !== null) return Number((fontScale + 0.16).toFixed(2));
    if (isMaximized) return Number((fontScale + 0.1).toFixed(2));
    return fontScale;
  }, [fontScale, isMaximized, focusedSide]);

  // Helper to render specific spread side for Razor-Sharp Focus Reader Mode (zero CSS-scale blur!)
  const renderFocusedPage = () => {
    if (!focusedSide || spreadIndex < 1 || spreadIndex > 7) return null;
    const shared = { focusedSide, onToggleFocus };

    switch (spreadIndex) {
      case 1:
        return focusedSide === 'left' ? <Spread1Left {...shared} /> : <Spread1Right {...shared} />;
      case 2:
        return focusedSide === 'left' ? <Spread2Left {...shared} /> : <Spread2Right {...shared} />;
      case 3:
        return focusedSide === 'left' ? (
          <Spread3Left {...shared} />
        ) : (
          <Spread3Right {...shared} flapOpen={lewinFlapOpen} onToggleFlap={onToggleLewinFlap} />
        );
      case 4:
        return focusedSide === 'left' ? (
          <Spread4Left {...shared} />
        ) : (
          <Spread4Right {...shared} flapOpen={bab2FlapOpen} onToggleFlap={onToggleBab2Flap} />
        );
      case 5:
        return focusedSide === 'left' ? <Spread5Left {...shared} /> : <Spread5Right {...shared} />;
      case 6:
        return focusedSide === 'left' ? <Spread6Left {...shared} /> : <Spread6Right {...shared} />;
      case 7:
        return focusedSide === 'left' ? <Spread7Left {...shared} /> : <Spread7Right {...shared} />;
      default:
        return null;
    }
  };

  // Focus Reader Mode: native 1:1 vector DOM single-page projector view
  if (focusedSide !== null && spreadIndex >= 1 && spreadIndex <= 7) {
    return (
      <div
        className="relative z-30 flex h-full w-full items-center justify-center p-4 pt-16 pb-16 sm:p-6"
        style={{ ['--page-font-scale' as string]: effectiveFontScale }}
      >
        <div className="relative flex h-[min(86vh,860px)] w-[min(92vw,960px)] flex-col overflow-hidden rounded-[22px] border-[4px] border-[#233570] bg-[#F5F2EB] shadow-[0_32px_90px_rgba(0,0,0,0.52)]">
          {renderFocusedPage()}

          {/* Quick Bottom Strip inside Focus Reader to switch Left/Right or Exit */}
          <div className="flex items-center justify-between border-t border-zinc-900/12 bg-zinc-950/92 px-4 py-2 text-xs text-white">
            <div className="flex items-center gap-2">
              <span className="rounded bg-[#C4F135] px-2 py-0.5 font-mono-code text-[10px] font-bold uppercase text-zinc-950">
                FOKUS {focusedSide === 'left' ? 'KIRI' : 'KANAN'}
              </span>
              <span className="text-zinc-300">Spread {spreadIndex} / 7</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onToggleFocus(focusedSide === 'left' ? 'right' : 'left')}
                className="rounded-lg bg-white/10 px-3 py-1 font-semibold text-white transition hover:bg-white/20"
              >
                Pindah ke Halaman {focusedSide === 'left' ? 'Kanan (2)' : 'Kiri (1)'}
              </button>
              <button
                type="button"
                onClick={onExitFocus}
                className="inline-flex items-center gap-1 rounded-lg bg-white px-3 py-1 font-bold text-zinc-950 transition hover:bg-zinc-200"
              >
                <X className="h-3.5 w-3.5" />
                <span>Buku Penuh (Esc)</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Physical leaves definition (Front = Right page before flip, Back = Left page after flip)
  const sharedPageProps = { focusedSide: null as 'left' | 'right' | null, onToggleFocus };

  const leaves: Array<{
    front: React.ReactNode;
    back: React.ReactNode;
    isCoverFront?: boolean;
    isCoverBack?: boolean;
    allowRightOverflow?: boolean;
  }> = [
    {
      front: <FrontCoverFace onOpen={() => onGoToSpread(1)} />,
      back: <Spread1Left {...sharedPageProps} />,
      isCoverFront: true,
    },
    {
      front: <Spread1Right {...sharedPageProps} />,
      back: <Spread2Left {...sharedPageProps} />,
    },
    {
      front: <Spread2Right {...sharedPageProps} />,
      back: <Spread3Left {...sharedPageProps} />,
    },
    {
      front: (
        <Spread3Right
          {...sharedPageProps}
          flapOpen={lewinFlapOpen}
          onToggleFlap={onToggleLewinFlap}
        />
      ),
      back: <Spread4Left {...sharedPageProps} />,
      allowRightOverflow: spreadIndex === 3,
    },
    {
      front: (
        <Spread4Right
          {...sharedPageProps}
          flapOpen={bab2FlapOpen}
          onToggleFlap={onToggleBab2Flap}
        />
      ),
      back: <Spread5Left {...sharedPageProps} />,
    },
    {
      front: <Spread5Right {...sharedPageProps} />,
      back: <Spread6Left {...sharedPageProps} />,
    },
    {
      front: <Spread6Right {...sharedPageProps} />,
      back: <Spread7Left {...sharedPageProps} />,
    },
    {
      front: <Spread7Right {...sharedPageProps} />,
      back: <BackCoverFace onReopen={() => onGoToSpread(7)} />,
      isCoverBack: true,
    },
  ];

  // Book horizontal shift & dynamic width:
  // When Kurt Lewin's 3D flap opens on Spread 3, shrink book to 63vw and shift left -23%
  // so ALL THREE PANELS (Left Page + Revealed Coral Page + Unfolded Cream Flap) fit 100% inside viewport!
  const isThreePanelOpen = spreadIndex === 3 && lewinFlapOpen;

  const translateX =
    spreadIndex === 0
      ? '-25%'
      : isThreePanelOpen
        ? '-24%'
        : '0%';

  // Real physical container sizing (generous open-book proportions, zero CSS-scale blur)
  const bookSizeClass = isThreePanelOpen
    ? isMaximized
      ? 'w-[min(60vw,1060px)] h-[min(90vh,880px)]'
      : 'w-[min(60vw,940px)] h-[min(82vh,740px)]'
    : isMaximized
      ? 'w-[min(98vw,1680px)] h-[min(93vh,940px)]'
      : 'w-[min(90vw,1280px)] h-[min(84vh,760px)]';

  return (
    <div
      className="passport-scene relative flex h-full w-full items-center justify-center px-4 py-6 sm:px-8"
      style={{ ['--page-font-scale' as string]: effectiveFontScale }}
    >
      {/* Left & Right Circular Edge Navigation Arrows (Matching Keyframes 1–8) */}
      {spreadIndex > 0 && (
        <button
          type="button"
          onClick={onPrev}
          title="Halaman Sebelumnya (←)"
          aria-label="Halaman Sebelumnya"
          className="fixed left-4 top-1/2 z-40 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/48 text-white shadow-xl backdrop-blur-md transition hover:scale-105 hover:bg-black/75 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C4F135]"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
      )}

      {spreadIndex < 8 && (
        <button
          type="button"
          onClick={onNext}
          title="Halaman Berikutnya (→ / Space)"
          aria-label="Halaman Berikutnya"
          className="fixed right-4 top-1/2 z-40 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/48 text-white shadow-xl backdrop-blur-md transition hover:scale-105 hover:bg-black/75 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C4F135]"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      )}

      {/* 3D Passport Book Container */}
      <div
        className={`passport-book-3d relative ${bookSizeClass}`}
        style={{
          transform: `translateX(${translateX}) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        }}
      >
        {/* Realistic Book Drop Shadow onto the Green Cutting Mat */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-2 rounded-[26px] transition-all duration-700"
          style={{
            left: spreadIndex === 0 ? '50%' : '0%',
            right: spreadIndex === 8 ? '50%' : '0%',
            boxShadow:
              '0 34px 70px rgba(4, 24, 12, 0.56), 0 14px 26px rgba(4, 24, 12, 0.42)',
          }}
        />

        {/* Peeking Top Bookmark / Postcard Tab (Visible above top edge like Keyframes 1–6!) */}
        {spreadIndex < 8 && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-7 left-[52%] z-0 flex h-11 w-32 -rotate-3 items-start justify-center rounded-t-lg border border-sky-900/15 bg-gradient-to-b from-[#E5F3FB] to-[#F7F4EC] pt-1.5 shadow-md"
          >
            <span className="font-editorial-serif text-xs font-semibold tracking-wide text-[#2442D8]">
              Kelompok 9
            </span>
          </div>
        )}

        {/* Peeking Right Die-Cut Stickers (Visible when closed on Cover, matching Keyframe 1!) */}
        {spreadIndex === 0 && (
          <>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute right-[-26px] top-[38%] z-0 flex h-16 w-12 rotate-6 items-center justify-center rounded-r-xl border-2 border-white bg-[#F6C84C] shadow-md"
            >
              <span className="font-mono-code text-[9px] font-bold uppercase tracking-wider text-zinc-900 [writing-mode:vertical-rl]">
                BAB 1-3
              </span>
            </div>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-[11%] right-[-32px] z-0 h-20 w-14 rotate-6 rounded-r-xl border-2 border-white bg-[#E34A5F] p-1 shadow-md"
            >
              <div className="h-full w-full rounded-md bg-white/95" />
            </div>
          </>
        )}

        {/* Navy Hardcover Outer Backing Frame (visible as thin navy trim around open spreads!) */}
        {spreadIndex >= 1 && spreadIndex <= 7 && (
          <div
            aria-hidden="true"
            className="leather-cover pointer-events-none absolute -inset-[5px] z-0 rounded-[24px] shadow-inner"
          />
        )}

        {/* Closing Card on Right Side when Back Cover Closes (Spread 8!) */}
        {spreadIndex === 8 && (
          <div className="absolute inset-y-0 left-[52%] right-0 z-10 pl-3 transition-all duration-700">
            <ClosingCard onRestart={() => onGoToSpread(0)} onDemoLeo={onDemoLeo} />
          </div>
        )}

        {/* 8 Physical 3D Flipping Leaves */}
        {leaves.map((leaf, i) => {
          const isFlipped = i < spreadIndex;

          // Z-index layering so active flipping leaf clears both stacks cleanly
          let zIndex = isFlipped ? i + 1 : TOTAL_LEAVES - i;
          if (turningLeaf === i) {
            zIndex = TOTAL_LEAVES + 12;
          } else if (leaf.allowRightOverflow) {
            zIndex = TOTAL_LEAVES + 8;
          }

          const rightRoundClass = leaf.isCoverFront ? 'rounded-r-[22px]' : 'rounded-r-[18px]';
          const leftRoundClass = leaf.isCoverBack ? 'rounded-l-[22px]' : 'rounded-l-[18px]';

          const isFrontActive = spreadIndex === i;
          const isBackActive = spreadIndex === i + 1;

          return (
            <div
              key={i}
              className={`passport-leaf ${isFlipped ? 'is-flipped' : ''}`}
              style={{ zIndex }}
            >
              {/* FRONT FACE (Right Side Page) */}
              <div
                className={`passport-face passport-face-front ${rightRoundClass} ${
                  leaf.isCoverFront ? '' : 'border-r border-zinc-900/12'
                } ${isFrontActive ? 'pointer-events-auto' : 'pointer-events-none'}`}
                style={{
                  overflow: leaf.allowRightOverflow ? 'visible' : 'hidden',
                }}
              >
                {leaf.front}

                {/* Edge click hotspot on right rim for tactile page flipping (except Cover/Flap) */}
                {!leaf.isCoverFront && isFrontActive && spreadIndex < 8 && (
                  <button
                    type="button"
                    onClick={onNext}
                    aria-label="Balik ke halaman berikutnya"
                    className="absolute inset-y-14 right-0 z-20 w-5 cursor-pointer bg-transparent hover:bg-black/4"
                  />
                )}
              </div>

              {/* BACK FACE (Left Side Page after flipping 180°) */}
              <div
                className={`passport-face passport-face-back ${leftRoundClass} ${
                  leaf.isCoverBack ? '' : 'border-l border-zinc-900/12'
                } ${isBackActive ? 'pointer-events-auto' : 'pointer-events-none'}`}
              >
                {leaf.back}

                {/* Edge click hotspot on left rim to flip back */}
                {!leaf.isCoverBack && isBackActive && spreadIndex > 0 && (
                  <button
                    type="button"
                    onClick={onPrev}
                    aria-label="Balik ke halaman sebelumnya"
                    className="absolute inset-y-14 left-0 z-20 w-5 cursor-pointer bg-transparent hover:bg-black/4"
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

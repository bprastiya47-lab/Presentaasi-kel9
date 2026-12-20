import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CuttingMatStage } from './components/CuttingMatStage';
import { PassportBook3D } from './components/PassportBook3D';
import { ProjectorToolbar } from './components/ProjectorToolbar';
import { LeoPill } from './features/leo/LeoPill';
import {
  createLeoPresentationController,
  LEO_GREETING_SCRIPT,
  LEO_WAKE_ACK_SCRIPT,
  type LeoPresentationController,
  type LeoStatus,
} from './features/leo/leoPresentationEngine';
import {
  playLeoConfirmTick,
  playLeoWakeChime,
  playPageFlipSfx,
} from './features/leo/leoAudioFx';
import type { ParsedPresentationIntent } from './features/leo/presentationIntentParser';

export const App: React.FC = () => {
  const [spreadIndex, setSpreadIndex] = useState<number>(0);
  const [isMaximized, setIsMaximized] = useState<boolean>(false);
  const [focusedSide, setFocusedSide] = useState<'left' | 'right' | null>(null);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [fontScale, setFontScale] = useState<number>(1.0);
  const [sfxEnabled, setSfxEnabled] = useState<boolean>(true);

  // Interactive fold-out flaps state
  const [lewinFlapOpen, setLewinFlapOpen] = useState<boolean>(false);
  const [bab2FlapOpen, setBab2FlapOpen] = useState<boolean>(false);

  // Leo AI voice state
  const [leoStatus, setLeoStatus] = useState<LeoStatus>('off');
  const [voiceMuted, setVoiceMuted] = useState<boolean>(false);
  const [lastTranscript, setLastTranscript] = useState<string>('');
  const [toastLabel, setToastLabel] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const leoControllerRef = useRef<LeoPresentationController | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const voiceMutedRef = useRef(voiceMuted);
  const sfxEnabledRef = useRef(sfxEnabled);
  const spreadIndexRef = useRef(spreadIndex);

  useEffect(() => {
    voiceMutedRef.current = voiceMuted;
  }, [voiceMuted]);

  useEffect(() => {
    sfxEnabledRef.current = sfxEnabled;
  }, [sfxEnabled]);

  useEffect(() => {
    spreadIndexRef.current = spreadIndex;
  }, [spreadIndex]);

  const showToast = useCallback((msg: string) => {
    setErrorMsg(null);
    setToastLabel(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastLabel('');
    }, 3200);
  }, []);

  const goToSpread = useCallback((target: number) => {
    const clamped = Math.max(0, Math.min(8, target));
    const current = spreadIndexRef.current;
    if (clamped !== current) {
      if (sfxEnabledRef.current) {
        playPageFlipSfx(clamped > current ? 'forward' : 'backward');
      }
      // Automatically tuck open flaps when leaving their spread
      if (current === 3 && clamped !== 3) setLewinFlapOpen(false);
      if (current === 4 && clamped !== 4) setBab2FlapOpen(false);
      if (clamped === 0 || clamped === 8) setFocusedSide(null);
      setSpreadIndex(clamped);
    }
  }, []);

  const handleNext = useCallback(() => {
    goToSpread(spreadIndexRef.current + 1);
  }, [goToSpread]);

  const handlePrev = useCallback(() => {
    goToSpread(spreadIndexRef.current - 1);
  }, [goToSpread]);

  const handleToggleFocus = useCallback((side: 'left' | 'right') => {
    if (spreadIndexRef.current < 1 || spreadIndexRef.current > 7) return;
    setFocusedSide((prev) => (prev === side ? null : side));
  }, []);

  const handleToggleFullscreen = useCallback(() => {
    if (typeof document === 'undefined') return;
    if (!document.fullscreenElement) {
      void document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      void document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Speak helper honoring Mute toggle & Echo Guard
  const respondWithLeo = useCallback((spokenText: string, forceSpeak = false) => {
    playLeoConfirmTick();
    if (!voiceMutedRef.current || forceSpeak) {
      void leoControllerRef.current?.speakWithEchoGuard(spokenText);
    }
  }, []);

  const handleGreetAudience = useCallback(() => {
    showToast('Leo menyapa audiens ✓');
    void leoControllerRef.current?.speakWithEchoGuard(LEO_GREETING_SCRIPT, true);
  }, [showToast]);

  // Execute parsed voice / text commands instantaneously
  const handleLeoIntent = useCallback(
    (intent: ParsedPresentationIntent) => {
      switch (intent.type) {
        case 'wake_ack':
          playLeoWakeChime();
          showToast('Leo: “Ya, siap!” (langsung beri perintah)');
          if (!voiceMutedRef.current) {
            void leoControllerRef.current?.speakWithEchoGuard(LEO_WAKE_ACK_SCRIPT, true);
          } else {
            leoControllerRef.current?.openActiveWindow(10000);
          }
          break;

        case 'open_book':
          goToSpread(1);
          showToast('Leo buka ✓');
          playLeoConfirmTick();
          break;

        case 'next':
          if (spreadIndexRef.current < 8) {
            goToSpread(spreadIndexRef.current + 1);
            showToast('Leo next ✓');
            playLeoConfirmTick();
          } else {
            showToast('Sudah di halaman penutup');
          }
          break;

        case 'prev':
          if (spreadIndexRef.current > 0) {
            goToSpread(spreadIndexRef.current - 1);
            showToast('Leo prev ✓');
            playLeoConfirmTick();
          } else {
            showToast('Sudah di sampul depan');
          }
          break;

        case 'goto_spread':
          if (intent.targetSpread !== undefined) {
            goToSpread(intent.targetSpread);
            showToast(`Leo → ${intent.targetLabel || `Spread ${intent.targetSpread}`} ✓`);
            playLeoConfirmTick();
          }
          break;

        case 'maximize':
          setFocusedSide(null);
          setIsMaximized(true);
          showToast('Leo maximize ✓');
          playLeoConfirmTick();
          break;

        case 'focus_left':
          if (spreadIndexRef.current === 0 || spreadIndexRef.current === 8) {
            goToSpread(1);
          }
          setFocusedSide('left');
          showToast('Leo fokus kiri ✓');
          playLeoConfirmTick();
          break;

        case 'focus_right':
          if (spreadIndexRef.current === 0 || spreadIndexRef.current === 8) {
            goToSpread(1);
          }
          setFocusedSide('right');
          showToast('Leo fokus kanan ✓');
          playLeoConfirmTick();
          break;

        case 'normal_view':
          setFocusedSide(null);
          setIsMaximized(false);
          showToast('Leo tampilan normal ✓');
          playLeoConfirmTick();
          break;

        case 'toggle_flap': {
          const idx = spreadIndexRef.current;
          if (idx === 3) {
            setLewinFlapOpen((prev) =>
              intent.flapAction === 'open' ? true : intent.flapAction === 'close' ? false : !prev
            );
            showToast('Leo kartu lipat Kurt Lewin ✓');
            playLeoConfirmTick();
          } else if (idx === 4) {
            setBab2FlapOpen((prev) =>
              intent.flapAction === 'open' ? true : intent.flapAction === 'close' ? false : !prev
            );
            showToast('Leo kartu sinyal perlawanan ✓');
            playLeoConfirmTick();
          } else {
            goToSpread(3);
            setLewinFlapOpen(true);
            showToast('Leo buka flap Kurt Lewin ✓');
            playLeoConfirmTick();
          }
          break;
        }

        case 'close_book':
          goToSpread(8);
          setFocusedSide(null);
          showToast('Leo tutup paspor ✓');
          respondWithLeo('Terima kasih semuanya, sesi tanya jawab dimulai.');
          break;

        case 'greet_audience':
          handleGreetAudience();
          break;

        default:
          showToast(`Didengar: “${intent.rawTranscript}”`);
          break;
      }
    },
    [goToSpread, handleGreetAudience, respondWithLeo, showToast]
  );

  // Initialize ReFourX Leo Presentation Voice Controller
  useEffect(() => {
    const controller = createLeoPresentationController({
      onStatusChange: setLeoStatus,
      onTranscript: (text, isFinal) => {
        setLastTranscript(text);
        if (text && !isFinal) {
          showToast(`Mendengar: “${text}”`);
        }
      },
      onIntent: handleLeoIntent,
      onError: (msg) => {
        setErrorMsg(msg);
        window.setTimeout(() => setErrorMsg(null), 6500);
      },
    });
    leoControllerRef.current = controller;
    return () => {
      controller.dispose();
      leoControllerRef.current = null;
    };
  }, [handleLeoIntent, showToast]);

  const handleToggleMic = useCallback(() => {
    const nowOn = leoControllerRef.current?.toggleListening() ?? false;
    if (nowOn) {
      playLeoWakeChime();
      showToast('Leo aktif mendengarkan (langsung ucapkan perintah)');
    } else {
      showToast('Mikrofon Leo dimatikan');
    }
  }, [showToast]);

  // Secret Reliable Keyboard Fallback (Always Active During Live Class!)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return;
      }

      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        setFocusedSide(null);
        setIsMaximized((v) => !v);
      } else if (e.key === '1') {
        e.preventDefault();
        handleToggleFocus('left');
      } else if (e.key === '2') {
        e.preventDefault();
        handleToggleFocus('right');
      } else if (e.key === 'Escape') {
        if (focusedSide !== null) {
          e.preventDefault();
          setFocusedSide(null);
        }
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        handleToggleFullscreen();
      } else if (e.key === 'l' || e.key === 'L') {
        e.preventDefault();
        handleToggleMic();
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        setFontScale((s) => Number(Math.min(1.45, s + 0.1).toFixed(2)));
      } else if (e.key === '-') {
        e.preventDefault();
        setFontScale((s) => Number(Math.max(0.85, s - 0.1).toFixed(2)));
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    focusedSide,
    handleNext,
    handlePrev,
    handleToggleFocus,
    handleToggleFullscreen,
    handleToggleMic,
  ]);

  const readerMode = isMaximized || focusedSide !== null;

  return (
    <main className="h-screen w-screen overflow-hidden">
      <CuttingMatStage readerMode={readerMode}>
        <PassportBook3D
          spreadIndex={spreadIndex}
          isMaximized={isMaximized}
          focusedSide={focusedSide}
          fontScale={fontScale}
          lewinFlapOpen={lewinFlapOpen}
          bab2FlapOpen={bab2FlapOpen}
          onToggleLewinFlap={() => {
            if (sfxEnabled) playPageFlipSfx(lewinFlapOpen ? 'backward' : 'forward');
            setLewinFlapOpen((v) => !v);
          }}
          onToggleBab2Flap={() => {
            if (sfxEnabled) playPageFlipSfx(bab2FlapOpen ? 'backward' : 'forward');
            setBab2FlapOpen((v) => !v);
          }}
          onNext={handleNext}
          onPrev={handlePrev}
          onGoToSpread={goToSpread}
          onToggleFocus={handleToggleFocus}
          onExitFocus={() => setFocusedSide(null)}
          onDemoLeo={handleGreetAudience}
        />
      </CuttingMatStage>

      <ProjectorToolbar
        spreadIndex={spreadIndex}
        isMaximized={isMaximized}
        focusedSide={focusedSide}
        isFullscreen={isFullscreen}
        fontScale={fontScale}
        sfxEnabled={sfxEnabled}
        onToggleMaximize={() => {
          setFocusedSide(null);
          setIsMaximized((v) => !v);
        }}
        onToggleFocus={handleToggleFocus}
        onToggleFullscreen={handleToggleFullscreen}
        onFontDecrease={() => setFontScale((s) => Number(Math.max(0.85, s - 0.1).toFixed(2)))}
        onFontIncrease={() => setFontScale((s) => Number(Math.min(1.45, s + 0.1).toFixed(2)))}
        onToggleSfx={() => setSfxEnabled((v) => !v)}
        onGoToSpread={goToSpread}
      />

      <LeoPill
        status={leoStatus}
        voiceMuted={voiceMuted}
        lastTranscript={lastTranscript}
        toastLabel={toastLabel}
        errorMsg={errorMsg}
        onToggleMic={handleToggleMic}
        onToggleVoiceMute={() => {
          setVoiceMuted((v) => {
            const next = !v;
            showToast(next ? 'Suara Leo dimute (tick saja)' : 'Suara TTS Leo aktif');
            return next;
          });
        }}
        onSubmitCommand={(cmd) => leoControllerRef.current?.submitTextCommand(cmd)}
        onGreetAudience={handleGreetAudience}
      />
    </main>
  );
};

export default App;

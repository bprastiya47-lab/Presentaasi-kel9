import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CuttingMatStage } from './components/CuttingMatStage';
import { PassportBook3D } from './components/PassportBook3D';
import { ProjectorToolbar } from './components/ProjectorToolbar';
import { LeoPill } from './features/leo/LeoPill';
import {
  INITIAL_MIC_SIGNAL,
  loadSelectedMicDeviceId,
  type MicSignalSnapshot,
} from './features/leo/farFieldMicMonitor';
import {
  playLeoConfirmTick,
  playLeoListeningExpiredTone,
  playLeoWakeChime,
  playPageFlipSfx,
} from './features/leo/leoAudioFx';
import {
  getGroupIntroductionScript,
  getSpreadSummaryScript,
  resolveTopicAnswer,
} from './features/leo/leoKnowledgeHelper';
import {
  createLeoPresentationController,
  LEO_GREETING_SCRIPT,
  LEO_WAKE_ACK_SCRIPT,
  loadLeoAlwaysListen,
  loadLeoDistancePreset,
  loadLeoResponseMode,
  saveLeoResponseMode,
  type ActiveWindowSnapshot,
  type LeoDistancePreset,
  type LeoPresentationController,
  type LeoResponseMode,
  type LeoStatus,
} from './features/leo/leoPresentationEngine';
import type { ParsedPresentationIntent } from './features/leo/presentationIntentParser';

const MULTI_COMMAND_STEP_DELAY_MS = 420;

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
  const [distancePreset, setDistancePreset] = useState<LeoDistancePreset>(() =>
    loadLeoDistancePreset()
  );
  const [responseMode, setResponseMode] = useState<LeoResponseMode>(() => loadLeoResponseMode());
  const [alwaysListen, setAlwaysListen] = useState<boolean>(() => loadLeoAlwaysListen());
  const [selectedMicDeviceId, setSelectedMicDeviceId] = useState<string>(() =>
    loadSelectedMicDeviceId()
  );
  const [lastTranscript, setLastTranscript] = useState<string>('');
  const [toastLabel, setToastLabel] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [leoController, setLeoController] = useState<LeoPresentationController | null>(null);

  const leoControllerRef = useRef<LeoPresentationController | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const errorTimerRef = useRef<number | null>(null);
  const chainTimersRef = useRef<number[]>([]);

  const voiceMutedRef = useRef(voiceMuted);
  const responseModeRef = useRef(responseMode);
  const sfxEnabledRef = useRef(sfxEnabled);
  const spreadIndexRef = useRef(spreadIndex);
  const lewinFlapOpenRef = useRef(lewinFlapOpen);
  const bab2FlapOpenRef = useRef(bab2FlapOpen);

  useEffect(() => {
    voiceMutedRef.current = voiceMuted;
  }, [voiceMuted]);

  useEffect(() => {
    responseModeRef.current = responseMode;
  }, [responseMode]);

  useEffect(() => {
    sfxEnabledRef.current = sfxEnabled;
  }, [sfxEnabled]);

  useEffect(() => {
    spreadIndexRef.current = spreadIndex;
  }, [spreadIndex]);

  useEffect(() => {
    lewinFlapOpenRef.current = lewinFlapOpen;
  }, [lewinFlapOpen]);

  useEffect(() => {
    bab2FlapOpenRef.current = bab2FlapOpen;
  }, [bab2FlapOpen]);

  const clearChainTimers = useCallback(() => {
    chainTimersRef.current.forEach((id) => window.clearTimeout(id));
    chainTimersRef.current = [];
  }, []);

  const showToast = useCallback((msg: string) => {
    setErrorMsg(null);
    setToastLabel(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      toastTimerRef.current = null;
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
      if (current === 3 && clamped !== 3) {
        lewinFlapOpenRef.current = false;
        setLewinFlapOpen(false);
      }
      if (current === 4 && clamped !== 4) {
        bab2FlapOpenRef.current = false;
        setBab2FlapOpen(false);
      }
      if (clamped === 0 || clamped === 8) setFocusedSide(null);
      spreadIndexRef.current = clamped;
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

  // Speak helper honoring Mute toggle & zero-lock Echo Guard
  const respondWithLeo = useCallback(
    (spokenText: string, reopenActiveAfter = false, forceSpeak = false) => {
      playLeoConfirmTick();
      if (!voiceMutedRef.current || forceSpeak) {
        void leoControllerRef.current?.speakWithEchoGuard(spokenText, reopenActiveAfter);
      } else {
        // 0ms echo cooldown when muted: keep mic unlocked!
        leoControllerRef.current?.openActiveWindow();
      }
    },
    []
  );

  const handleGreetAudience = useCallback(() => {
    showToast('Leo menyapa audiens ✓');
    void leoControllerRef.current?.speakWithEchoGuard(LEO_GREETING_SCRIPT, true);
  }, [showToast]);

  const handleInterruptSpeech = useCallback(() => {
    clearChainTimers();
    leoControllerRef.current?.interruptSpeech();
    playLeoConfirmTick();
    showToast('Suara Leo dihentikan — siap mendengar ✓');
  }, [clearChainTimers, showToast]);

  // Execute a single parsed voice / text command instantaneously
  const executeSingleIntent = useCallback(
    (intent: ParsedPresentationIntent) => {
      switch (intent.type) {
        case 'wake_ack':
          playLeoWakeChime();
          if (responseModeRef.current === 'voice_chime' && !voiceMutedRef.current) {
            showToast('Leo: “Ya, siap!” (langsung beri perintah)');
            void leoControllerRef.current?.speakWithEchoGuard(LEO_WAKE_ACK_SCRIPT, true);
          } else {
            // Fast-Ack Mode (Mode Kilat): instant chime + green toast with 0ms mic lock!
            showToast('Leo siap ✓ (langsung beri perintah)');
            leoControllerRef.current?.openActiveWindow();
          }
          break;

        case 'stop_speaking':
          clearChainTimers();
          leoControllerRef.current?.interruptSpeech();
          playLeoConfirmTick();
          showToast('Leo berhenti bicara ✓');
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

        case 'toggle_fullscreen':
          handleToggleFullscreen();
          showToast('Leo layar penuh ✓');
          playLeoConfirmTick();
          break;

        case 'font_zoom':
          if (intent.fontAction === 'increase') {
            setFontScale((s) => Number(Math.min(1.45, s + 0.1).toFixed(2)));
            showToast('Leo perbesar teks ✓');
          } else if (intent.fontAction === 'decrease') {
            setFontScale((s) => Number(Math.max(0.85, s - 0.1).toFixed(2)));
            showToast('Leo perkecil teks ✓');
          } else {
            setFontScale(1.0);
            showToast('Leo reset ukuran teks ✓');
          }
          playLeoConfirmTick();
          break;

        case 'toggle_flap': {
          const idx = spreadIndexRef.current;
          const isClosing = intent.flapAction === 'close';
          const isOpening = intent.flapAction === 'open';
          if (idx === 3) {
            const next = isOpening ? true : isClosing ? false : !lewinFlapOpenRef.current;
            lewinFlapOpenRef.current = next;
            setLewinFlapOpen(next);
            if (sfxEnabledRef.current) playPageFlipSfx(next ? 'forward' : 'backward');
            showToast(next ? 'Leo buka ringkasan Kurt Lewin ✓' : 'Leo tutup ringkasan Kurt Lewin ✓');
            playLeoConfirmTick();
          } else if (idx === 4) {
            const next = isOpening ? true : isClosing ? false : !bab2FlapOpenRef.current;
            bab2FlapOpenRef.current = next;
            setBab2FlapOpen(next);
            if (sfxEnabledRef.current) playPageFlipSfx(next ? 'forward' : 'backward');
            showToast(next ? 'Leo buka ringkasan sinyal ✓' : 'Leo tutup ringkasan sinyal ✓');
            playLeoConfirmTick();
          } else {
            const next = !isClosing;
            goToSpread(3);
            lewinFlapOpenRef.current = next;
            setLewinFlapOpen(next);
            showToast(next ? 'Leo buka ringkasan Kurt Lewin ✓' : 'Leo tutup ringkasan ✓');
            playLeoConfirmTick();
          }
          break;
        }

        case 'explain_current': {
          const summary = getSpreadSummaryScript(spreadIndexRef.current);
          showToast('Leo merangkum halaman ini ✓');
          respondWithLeo(summary, true);
          break;
        }

        case 'ask_topic': {
          const answer = resolveTopicAnswer(intent.topicQuery || intent.cleanedCommand);
          if (answer) {
            goToSpread(answer.targetSpread);
            showToast(`Leo → ${answer.targetLabel} ✓`);
            respondWithLeo(answer.answerScript, true);
          } else {
            const fallbackSummary = getSpreadSummaryScript(spreadIndexRef.current);
            showToast('Leo menjelaskan halaman aktif ✓');
            respondWithLeo(fallbackSummary, true);
          }
          break;
        }

        case 'close_book':
          goToSpread(8);
          setFocusedSide(null);
          showToast('Leo tutup paspor ✓');
          respondWithLeo(
            'Terima kasih banyak Pak Ziyadi dan teman-teman semuanya, sesi tanya jawab dimulai.',
            false
          );
          break;

        case 'introduce_group': {
          goToSpread(1);
          showToast('Leo memperkenalkan Kelompok 9 ✓');
          const introScript = getGroupIntroductionScript();
          playLeoConfirmTick();
          void leoControllerRef.current?.speakWithEchoGuard(introScript, true);
          break;
        }

        case 'greet_audience':
          handleGreetAudience();
          break;

        default:
          showToast(`Didengar: “${intent.rawTranscript}”`);
          break;
      }
    },
    [clearChainTimers, goToSpread, handleGreetAudience, handleToggleFullscreen, respondWithLeo, showToast]
  );

  // Execute single or chained commands smoothly with 420ms animation pacing between steps
  const handleLeoIntents = useCallback(
    (intents: ParsedPresentationIntent[]) => {
      if (intents.length === 0) return;
      clearChainTimers();

      if (intents.length === 1) {
        executeSingleIntent(intents[0]);
        return;
      }

      const chainLabels = intents.map((i) => i.targetLabel || i.type).join(' → ');
      showToast(`Leo berantai: ${chainLabels}`);

      intents.forEach((intent, idx) => {
        if (idx === 0) {
          executeSingleIntent(intent);
        } else {
          const timerId = window.setTimeout(() => {
            executeSingleIntent(intent);
          }, idx * MULTI_COMMAND_STEP_DELAY_MS);
          chainTimersRef.current.push(timerId);
        }
      });
    },
    [clearChainTimers, executeSingleIntent, showToast]
  );

  // Initialize Upgraded Far-Field Leo Presentation Voice Controller
  useEffect(() => {
    const controller = createLeoPresentationController({
      onStatusChange: setLeoStatus,
      onRawHeard: (text) => {
        if (text) setLastTranscript(text);
      },
      onTranscript: (text, isFinal) => {
        setLastTranscript(text);
        if (text && !isFinal) {
          showToast(`Mendengar: “${text}”`);
        }
      },
      onIntents: handleLeoIntents,
      onError: (msg) => {
        setErrorMsg(msg);
        if (errorTimerRef.current !== null) {
          window.clearTimeout(errorTimerRef.current);
        }
        errorTimerRef.current = window.setTimeout(() => {
          errorTimerRef.current = null;
          setErrorMsg(null);
        }, 6500);
      },
      onActiveWindowExpired: () => {
        if (sfxEnabledRef.current) {
          playLeoListeningExpiredTone();
        }
      },
      onWatchdogRecovered: () => {
        showToast('Leo menyegarkan mic otomatis ✓');
      },
    });
    leoControllerRef.current = controller;
    setLeoController(controller);

    return () => {
      clearChainTimers();
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
        toastTimerRef.current = null;
      }
      if (errorTimerRef.current !== null) {
        window.clearTimeout(errorTimerRef.current);
        errorTimerRef.current = null;
      }
      controller.dispose();
      leoControllerRef.current = null;
      setLeoController(null);
    };
  }, [clearChainTimers, handleLeoIntents, showToast]);

  const subscribeMicSignal = useCallback(
    (listener: (snapshot: MicSignalSnapshot) => void) => {
      if (leoController) {
        return leoController.subscribeMicSignal(listener);
      }
      listener(INITIAL_MIC_SIGNAL);
      return () => {};
    },
    [leoController]
  );

  const subscribeActiveWindow = useCallback(
    (listener: (snapshot: ActiveWindowSnapshot) => void) => {
      if (leoController) {
        return leoController.subscribeActiveWindow(listener);
      }
      listener({ active: false, remainingMs: 0, totalMs: 45000, progress: 0 });
      return () => {};
    },
    [leoController]
  );

  const handleToggleMic = useCallback(() => {
    const nowOn = leoControllerRef.current?.toggleListening() ?? false;
    if (nowOn) {
      playLeoWakeChime();
      showToast(
        alwaysListen
          ? 'Leo Bebas Wake aktif (langsung ucapkan perintah)'
          : distancePreset === 'classroom_far'
            ? 'Leo Kelas 5–10m aktif (langsung beri perintah)'
            : 'Leo aktif mendengarkan (langsung beri perintah)'
      );
    } else {
      showToast('Mikrofon Leo dimatikan');
    }
  }, [alwaysListen, distancePreset, showToast]);

  const handleChangeDistancePreset = useCallback(
    (preset: LeoDistancePreset) => {
      setDistancePreset(preset);
      leoControllerRef.current?.setDistancePreset(preset);
      showToast(
        preset === 'classroom_far'
          ? 'Mode Kelas Jauh 5–10m aktif (window 45 dtk)'
          : 'Mode Meja 1–3m aktif (window 15 dtk)'
      );
    },
    [showToast]
  );

  const handleToggleAlwaysListen = useCallback(() => {
    setAlwaysListen((prev) => {
      const next = !prev;
      leoControllerRef.current?.setAlwaysListen(next);
      showToast(
        next
          ? 'Bebas Wake aktif: perintah langsung tanpa "Leo"'
          : 'Mode Wake Word aktif: panggil "Leo" dulu'
      );
      return next;
    });
  }, [showToast]);

  const handleChangeResponseMode = useCallback(
    (mode: LeoResponseMode) => {
      setResponseMode(mode);
      saveLeoResponseMode(mode);
      showToast(
        mode === 'fast_chime'
          ? 'Mode Kilat: Wake balas chime (0ms jeda mic)'
          : 'Mode Suara + Chime aktif'
      );
    },
    [showToast]
  );

  const handleSelectMicDevice = useCallback(
    (deviceId: string) => {
      setSelectedMicDeviceId(deviceId);
      void leoControllerRef.current?.setMicDevice(deviceId).then((ok) => {
        showToast(ok ? 'Perangkat mikrofon diperbarui ✓' : 'Menggunakan mikrofon default sistem');
      });
    },
    [showToast]
  );

  // Secret Reliable Keyboard Fallback (Always Active During Live Class!)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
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
        distancePreset={distancePreset}
        responseMode={responseMode}
        alwaysListen={alwaysListen}
        selectedMicDeviceId={selectedMicDeviceId}
        lastTranscript={lastTranscript}
        toastLabel={toastLabel}
        errorMsg={errorMsg}
        subscribeMicSignal={subscribeMicSignal}
        subscribeActiveWindow={subscribeActiveWindow}
        onToggleMic={handleToggleMic}
        onInterruptSpeech={handleInterruptSpeech}
        onToggleVoiceMute={() => {
          setVoiceMuted((v) => {
            const next = !v;
            showToast(next ? 'Suara Leo dimute (tick saja)' : 'Suara TTS Leo aktif');
            return next;
          });
        }}
        onChangeDistancePreset={handleChangeDistancePreset}
        onChangeResponseMode={handleChangeResponseMode}
        onToggleAlwaysListen={handleToggleAlwaysListen}
        onSelectMicDevice={handleSelectMicDevice}
        onSubmitCommand={(cmd) => leoControllerRef.current?.submitTextCommand(cmd)}
        onGreetAudience={handleGreetAudience}
      />
    </main>
  );
};

export default App;

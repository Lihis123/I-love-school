import { useCallback, useEffect, useRef, useState } from 'react';
import { AppShell } from './components/AppShell';
import { CampusMapView } from './components/CampusMapView';
import { CharacterCreatorView } from './components/CharacterCreatorView';
import { CollectionView } from './components/CollectionView';
import { DiplomaView } from './components/DiplomaView';
import { EndingView } from './components/EndingView';
import { EventModal } from './components/EventModal';
import type { FunnySceneId } from './components/FunnyScene';
import { GradeIntroView } from './components/GradeIntroView';
import { MainMenuView } from './components/MainMenuView';
import { MiniGameResultView } from './components/MiniGameResultView';
import { PatchNotesModal } from './components/PatchNotesModal';
import { PeriodClockBar } from './components/PeriodClockBar';
import { PreMiniGameView } from './components/PreMiniGameView';
import { ReactionBanner, type ReactionDelta } from './components/ReactionBanner';
import { RecessHustleView } from './components/RecessHustleView';
import { RoomView } from './components/RoomView';
import { SettingsModal } from './components/SettingsModal';
import { SummerSchoolView } from './components/SummerSchoolView';
import { TopHud } from './components/TopHud';
import {
  CollapsePresence,
  usePresence,
  ViewTransition,
  type TransitionKind,
} from './components/ViewTransition';
import { WilmaToast } from './components/WilmaToast';
import { setSoundEnabled, soundFx } from './engine/audio';
import {
  computeMiniGameModifiers,
  getInGameActionConsumables,
} from './engine/economy';
import { buildRunSummary } from './engine/endingMatcher';
import { resolveEnvironment } from './engine/environments';
import {
  createNewRun,
  gameReducer,
  getScheduledTargetDestination,
  type GameAction,
} from './engine/gameState';
import { getSchoolPhase } from './engine/grading';
import { translate } from './engine/i18n';
import {
  clearAllDeviceData,
  createDefaultMetaState,
  exportDeviceSaveCode,
  hydrateFromBackupIfNeeded,
  importDeviceSaveCode,
  loadMetaState,
  loadRunState,
  requestPersistentStorage,
  saveMetaState,
  saveRunState,
} from './engine/storage';
import { DEFAULT_CHARACTER, sanitizeCharacterProfile } from './engine/character';
import type { CharacterProfile, Language, MetaState, RunState } from './engine/types';
import {
  createWilmaTracker,
  detectWilmaNotifications,
  WILMA_TOAST_DURATION_MS,
  type WilmaNotification,
} from './engine/wilmaQueue';
import { MiniGameHost } from './minigames/MiniGameHost';

type Screen = 'menu' | 'character_create' | 'collection' | 'play';

function getViewDescriptor(
  screen: Screen,
  run: RunState | null
): { key: string; group: string } {
  if (screen === 'menu') return { key: 'menu', group: 'menu' };
  if (screen === 'character_create') return { key: 'character_create', group: 'character_create' };
  if (screen === 'collection') return { key: 'collection', group: 'collection' };
  if (!run) return { key: 'play-empty', group: 'menu' };

  const campus = run.gradeState.campus;
  switch (run.phase) {
    case 'SCHOOL_EVENT':
    case 'EVENT_OUTCOME': {
      const eventId =
        campus.pendingEventId ?? run.gradeState.lastEventOutcome?.eventId ?? 'evt';
      return { key: `play-${run.grade}-EVENT-${eventId}`, group: 'EVENT' };
    }
    case 'RECESS_HUSTLE':
    case 'RECESS_OUTCOME':
      return { key: `play-${run.grade}-RECESS`, group: 'RECESS' };
    case 'CAMPUS_ROAM':
      return { key: `play-${run.grade}-CAMPUS_ROAM`, group: 'CAMPUS_ROAM' };
    case 'ROOM_VIEW':
      return {
        key: `play-${run.grade}-ROOM_VIEW-${campus.activeRoomId ?? 'room'}-${campus.activeVendor ?? 'none'}`,
        group: campus.activeVendor ? 'VENDOR' : 'ROOM_VIEW',
      };
    case 'SUMMER_SCHOOL':
      return {
        key: `play-${run.grade}-SUMMER_SCHOOL-${run.gradeState.summerSchoolSubject ?? 'sub'}`,
        group: 'SUMMER_SCHOOL',
      };
    default:
      return {
        key: `play-${run.grade}-${run.phase}-${campus.activeClassIndex}`,
        group: run.phase,
      };
  }
}

function getTransitionKind(prevGroup: string, nextGroup: string): TransitionKind {
  if (prevGroup === nextGroup) return 'fade-slide';
  if (nextGroup === 'collection' || nextGroup === 'character_create') return 'slide-left';
  if ((prevGroup === 'collection' || prevGroup === 'character_create') && nextGroup === 'menu') return 'slide-right';
  if (prevGroup === 'menu' || prevGroup === 'character_create') return 'zoom-in';
  if (nextGroup === 'menu') return 'zoom-out';

  if (
    nextGroup === 'DIPLOMA' ||
    nextGroup === 'GRADUATION_DIPLOMA' ||
    nextGroup === 'ENDING_REVEAL' ||
    nextGroup === 'GRADE_INTRO'
  ) {
    return 'ceremony';
  }

  if (
    (prevGroup === 'GRADE_INTRO' && nextGroup === 'CAMPUS_ROAM') ||
    (prevGroup === 'CAMPUS_ROAM' &&
      (nextGroup === 'ROOM_VIEW' ||
        nextGroup === 'VENDOR' ||
        nextGroup === 'PRE_MINIGAME')) ||
    (prevGroup === 'ROOM_VIEW' &&
      (nextGroup === 'VENDOR' ||
        nextGroup === 'PRE_MINIGAME' ||
        nextGroup === 'RECESS')) ||
    (prevGroup === 'PRE_MINIGAME' && nextGroup === 'MINIGAME')
  ) {
    return 'zoom-in';
  }

  if (
    (prevGroup === 'ROOM_VIEW' && nextGroup === 'CAMPUS_ROAM') ||
    (prevGroup === 'VENDOR' &&
      (nextGroup === 'ROOM_VIEW' || nextGroup === 'CAMPUS_ROAM')) ||
    (prevGroup === 'MINIGAME_RESULT' && nextGroup === 'CAMPUS_ROAM')
  ) {
    return 'zoom-out';
  }

  return 'fade-slide';
}

function getMoodEmoji(run: RunState): string {
  if (run.gradeState.caughtCheating || run.gradeState.caughtCheatingThisLesson) {
    return '😰';
  }
  if (run.pendingCrash || run.gradeState.campus?.hungryDebuff) return '😵‍💫';
  if (run.activeBoostNext || run.gradeState.campus?.campusSprintBoostActive) return '⚡';
  if (run.teacherRep >= 75 && run.classRep < 40) return '😇';
  if (run.classRep >= 75) return '😎';
  if (run.teacherRep < 30) return '😈';
  return '🙂';
}

export function App() {
  const [meta, setMeta] = useState<MetaState>(() => loadMetaState());
  const [run, setRun] = useState<RunState | null>(() => loadRunState());
  const [screen, setScreen] = useState<Screen>('menu');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [patchNotesOpen, setPatchNotesOpen] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [liveHudClock, setLiveHudClock] = useState<{ remainingMs: number; stamina: number }>({
    remainingMs: run?.gradeState.campus?.periodRemainingMs ?? 0,
    stamina: run?.gradeState.campus?.stamina ?? 100,
  });
  const [wilmaQueue, setWilmaQueue] = useState<WilmaNotification[]>([]);
  const [reaction, setReaction] = useState<{
    id: number;
    scene: FunnySceneId;
    title: string;
    subtitle?: string;
    tone: 'pos' | 'neg' | 'warn';
    deltas?: ReactionDelta[];
  } | null>(null);

  const wilmaTrackerRef = useRef(createWilmaTracker(run));
  const seenWilmaKeysRef = useRef<Set<string>>(new Set());
  const wilmaIdSeqRef = useRef(0);
  const lastHustleSoundKeyRef = useRef('');
  const latestMetaRef = useRef(meta);
  const latestRunRef = useRef(run);
  const prevEventOutcomeRef = useRef(run?.gradeState.lastEventOutcome);
  const prevHustleOutcomeRef = useRef(run?.gradeState.lastHustleOutcome);
  const prevCheatCountRef = useRef(run?.gradeState.cheatSuccessCount ?? 0);
  const prevCaughtLessonRef = useRef(run?.gradeState.caughtCheatingThisLesson ?? false);
  const prevTardyCountRef = useRef(run?.gradeState.campus?.tardiesThisGrade ?? 0);
  const roomRemainingRef = useRef(run?.gradeState.campus?.periodRemainingMs ?? 0);
  const reactionTimerRef = useRef<number | null>(null);

  latestMetaRef.current = meta;
  latestRunRef.current = run;

  const effectivePaused = isPaused || settingsOpen;

  const syncRunTrackingRefs = useCallback((targetRun: RunState | null) => {
    wilmaTrackerRef.current = createWilmaTracker(targetRun);
    seenWilmaKeysRef.current.clear();
    lastHustleSoundKeyRef.current = '';
    prevEventOutcomeRef.current = targetRun?.gradeState.lastEventOutcome;
    prevHustleOutcomeRef.current = targetRun?.gradeState.lastHustleOutcome;
    prevCheatCountRef.current = targetRun?.gradeState.cheatSuccessCount ?? 0;
    prevCaughtLessonRef.current = targetRun?.gradeState.caughtCheatingThisLesson ?? false;
    prevTardyCountRef.current = targetRun?.gradeState.campus?.tardiesThisGrade ?? 0;
    setWilmaQueue([]);
  }, []);

  const triggerReaction = useCallback(
    (payload: {
      scene: FunnySceneId;
      title: string;
      subtitle?: string;
      tone: 'pos' | 'neg' | 'warn';
      deltas?: ReactionDelta[];
    }) => {
      if (reactionTimerRef.current !== null) {
        window.clearTimeout(reactionTimerRef.current);
      }
      const id = Date.now() + Math.random();
      setReaction({ id, ...payload });
      reactionTimerRef.current = window.setTimeout(() => {
        setReaction((curr) => (curr?.id === id ? null : curr));
        reactionTimerRef.current = null;
      }, 2600);
    },
    []
  );

  useEffect(() => {
    return () => {
      if (reactionTimerRef.current !== null) {
        window.clearTimeout(reactionTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    void requestPersistentStorage();
    void hydrateFromBackupIfNeeded().then(({ meta: bMeta, run: bRun }) => {
      if (bMeta) setMeta(bMeta);
      if (bRun) {
        syncRunTrackingRefs(bRun);
        setRun(bRun);
      }
    });
  }, [syncRunTrackingRefs]);

  useEffect(() => {
    const flush = () => {
      saveMetaState(latestMetaRef.current);
      saveRunState(latestRunRef.current);
    };
    const onVisChange = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', onVisChange);
    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', onVisChange);
    };
  }, []);

  useEffect(() => {
    setSoundEnabled(meta.soundEnabled);
    saveMetaState(meta);
  }, [meta]);

  useEffect(() => {
    saveRunState(run);
  }, [run]);

  // Auto-close mini-map whenever leaving CAMPUS_ROAM
  useEffect(() => {
    if (run?.phase !== 'CAMPUS_ROAM') {
      setMapOpen(false);
    }
  }, [run?.phase]);

  // Keep liveHudClock & roomRemainingRef synced when RunState period/room updates
  useEffect(() => {
    if (!run) return;
    roomRemainingRef.current = run.gradeState.campus.periodRemainingMs;
    setLiveHudClock({
      remainingMs: run.gradeState.campus.periodRemainingMs,
      stamina: run.gradeState.campus.stamina,
    });
  }, [
    run?.grade,
    run?.phase,
    run?.gradeState.campus.period,
    run?.gradeState.campus.periodRemainingMs,
    run?.gradeState.campus.stamina,
  ]);

  useEffect(() => {
    if (!run || screen !== 'play') return;

    const evtOutcome = run.gradeState.lastEventOutcome;
    if (evtOutcome && evtOutcome !== prevEventOutcomeRef.current) {
      prevEventOutcomeRef.current = evtOutcome;
      const fmt = (n: number) => (n > 0 ? `+${n}` : `${n}`);
      const deltas: ReactionDelta[] = [];
      if (evtOutcome.teacherRepDelta !== 0) {
        deltas.push({
          label: translate(meta.language, 'ui.deltaTeacher', { delta: fmt(evtOutcome.teacherRepDelta) }),
          positive: evtOutcome.teacherRepDelta > 0,
        });
      }
      if (evtOutcome.classRepDelta !== 0) {
        deltas.push({
          label: translate(meta.language, 'ui.deltaClass', { delta: fmt(evtOutcome.classRepDelta) }),
          positive: evtOutcome.classRepDelta > 0,
        });
      }
      if (evtOutcome.behaviorDelta !== 0) {
        deltas.push({
          label: translate(meta.language, 'ui.deltaBehavior', { delta: fmt(evtOutcome.behaviorDelta) }),
          positive: evtOutcome.behaviorDelta > 0,
        });
      }
      if (evtOutcome.creditsDelta !== 0) {
        deltas.push({
          label: translate(meta.language, 'ui.deltaCredits', { delta: fmt(evtOutcome.creditsDelta) }),
          positive: evtOutcome.creditsDelta > 0,
        });
      }

      if (evtOutcome.classRepDelta >= 10 && evtOutcome.teacherRepDelta < 0) {
        triggerReaction({
          scene: 'prank_success',
          tone: 'pos',
          title: translate(meta.language, 'ui.reactionPrankSuccess'),
          subtitle: translate(meta.language, 'ui.reactionPrankSub'),
          deltas,
        });
      } else if (evtOutcome.teacherRepDelta <= -8) {
        triggerReaction({
          scene: 'teacher_angry',
          tone: 'neg',
          title: translate(meta.language, 'ui.reactionTeacherAngry'),
          subtitle: translate(meta.language, 'ui.reactionTeacherAngrySub'),
          deltas,
        });
      } else if (evtOutcome.teacherRepDelta >= 10 && evtOutcome.behaviorDelta >= 1) {
        triggerReaction({
          scene: 'grade_ace',
          tone: 'pos',
          title: translate(meta.language, 'ui.reactionTeacherPleased'),
          subtitle: translate(meta.language, 'ui.reactionTeacherPleasedSub'),
          deltas,
        });
      } else if (evtOutcome.creditsDelta >= 10 || evtOutcome.classRepDelta >= 8) {
        triggerReaction({
          scene: 'prank_success',
          tone: 'pos',
          title: translate(meta.language, 'ui.eventReactionPositive'),
          deltas,
        });
      }
    } else if (!evtOutcome) {
      prevEventOutcomeRef.current = undefined;
    }

    const cheatCount = run.gradeState.cheatSuccessCount;
    if (cheatCount > prevCheatCountRef.current && run.phase === 'MINIGAME') {
      triggerReaction({
        scene: 'prank_success',
        tone: 'pos',
        title: translate(meta.language, 'ui.reactionCheatSuccess'),
        subtitle: translate(meta.language, 'ui.reactionCheatSuccessSub'),
      });
    }
    prevCheatCountRef.current = cheatCount;

    const caughtLesson = run.gradeState.caughtCheatingThisLesson;
    if (caughtLesson && !prevCaughtLessonRef.current && run.phase === 'MINIGAME') {
      triggerReaction({
        scene: 'teacher_angry',
        tone: 'neg',
        title: translate(meta.language, 'ui.reactionCheatCaught'),
        subtitle: translate(meta.language, 'ui.reactionCheatCaughtSub'),
      });
    }
    prevCaughtLessonRef.current = caughtLesson;

    const tardies = run.gradeState.campus.tardiesThisGrade;
    if (tardies > prevTardyCountRef.current && run.phase === 'MINIGAME') {
      triggerReaction({
        scene: 'teacher_angry',
        tone: 'neg',
        title: translate(meta.language, 'ui.reactionTardyTitle'),
        subtitle: translate(meta.language, 'ui.reactionTardySub'),
        deltas: [
          {
            label: translate(meta.language, 'ui.deltaTeacher', { delta: '-8' }),
            positive: false,
          },
        ],
      });
    }
    prevTardyCountRef.current = tardies;

    const hustle = run.gradeState.lastHustleOutcome;
    if (hustle && hustle !== prevHustleOutcomeRef.current) {
      prevHustleOutcomeRef.current = hustle;
      if (run.phase !== 'RECESS_OUTCOME' && !hustle.busted && hustle.creditsDelta > 0) {
        triggerReaction({
          scene: 'prank_success',
          tone: 'pos',
          title: translate(meta.language, 'ui.reactionHustleSuccess'),
          subtitle: translate(meta.language, 'ui.reactionHustleSub'),
          deltas: [
            {
              label: translate(meta.language, 'ui.deltaCredits', { delta: `+${hustle.creditsDelta}` }),
              positive: true,
            },
          ],
        });
      }
    } else if (!hustle) {
      prevHustleOutcomeRef.current = undefined;
    }
  }, [run, screen, meta.language, triggerReaction]);

  const activeWilma = screen === 'play' ? (wilmaQueue[0] ?? null) : null;

  useEffect(() => {
    if (!activeWilma) return;
    const timer = window.setTimeout(() => {
      setWilmaQueue((curr) => (curr[0]?.id === activeWilma.id ? curr.slice(1) : curr));
    }, WILMA_TOAST_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [activeWilma?.id]);

  useEffect(() => {
    if (!run || screen !== 'play') return;

    const hustle = run.gradeState.lastHustleOutcome;
    if (hustle) {
      const hKey = `${run.grade}-${hustle.hustleId}-${hustle.busted}-${hustle.creditsDelta}-${hustle.doubledDown}`;
      if (hKey !== lastHustleSoundKeyRef.current) {
        lastHustleSoundKeyRef.current = hKey;
        if (hustle.busted) soundFx.busted();
        else if (hustle.creditsDelta > 0) soundFx.coin();
      }
    } else {
      lastHustleSoundKeyRef.current = '';
    }

    const { events, nextTracker } = detectWilmaNotifications(run, wilmaTrackerRef.current);
    wilmaTrackerRef.current = nextTracker;

    if (events.length > 0) {
      const additions: WilmaNotification[] = [];
      for (const ev of events) {
        if (!seenWilmaKeysRef.current.has(ev.dedupeKey)) {
          seenWilmaKeysRef.current.add(ev.dedupeKey);
          wilmaIdSeqRef.current += 1;
          additions.push({ id: wilmaIdSeqRef.current, ...ev });
        }
      }
      if (additions.length > 0) {
        setWilmaQueue((prev) => [...prev, ...additions]);
      }
    }
  }, [run, screen]);

  // Auto-advance MINIGAME_RESULT after a clear feedback pause
  useEffect(() => {
    if (!run || screen !== 'play' || run.phase !== 'MINIGAME_RESULT' || effectivePaused) {
      return;
    }
    const res = run.gradeState.lastMiniGameResult;
    const delayMs =
      res?.wasCaughtCheating || res?.gearCaughtItemId || res?.mutatorBonusCredits || res?.comebackTeacherRep
        ? 2700
        : 2200;
    const timer = window.setTimeout(() => {
      setRun((prev) =>
        prev && prev.phase === 'MINIGAME_RESULT'
          ? gameReducer(prev, { type: 'CONTINUE_AFTER_MINIGAME' })
          : prev
      );
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [run, screen, effectivePaused]);

  useEffect(() => {
    if (
      run &&
      run.phase === 'ENDING_REVEAL' &&
      run.finalEndingId &&
      !run.endingRecorded
    ) {
      soundFx.fanfare();
      const summary = buildRunSummary(run);
      const endingId = run.finalEndingId;
      setRun((prev) =>
        prev ? gameReducer(prev, { type: 'MARK_ENDING_RECORDED' }) : prev
      );
      setMeta((prev) => {
        const existing = prev.unlockedEndings[endingId];
        return {
          ...prev,
          totalRunsCompleted: prev.totalRunsCompleted + 1,
          unlockedEndings: {
            ...prev.unlockedEndings,
            [endingId]: {
              unlockedAt: existing?.unlockedAt ?? new Date().toISOString(),
              bestGPA: existing
                ? Math.max(existing.bestGPA, summary.finalGPA)
                : summary.finalGPA,
              timesUnlocked: (existing?.timesUnlocked ?? 0) + 1,
            },
          },
        };
      });
    }
  }, [run]);

  const dispatch = useCallback((action: GameAction) => {
    setRun((prev) => {
      if (!prev) return prev;
      const next = gameReducer(prev, action);
      saveRunState(next);
      return next;
    });
  }, []);

  // Period clock tick inside ROOM_VIEW for non-modal interior rooms
  useEffect(() => {
    if (!run || screen !== 'play' || run.phase !== 'ROOM_VIEW' || effectivePaused) {
      return;
    }
    const campus = run.gradeState.campus;
    const isTimed = campus.period !== 'MORNING_ARRIVAL' && campus.period !== 'DISMISSAL';
    const isShoppingOverlay = campus.activeVendor === 'kiosk' || campus.activeVendor === 'shady';
    const isLockerOverlay = campus.activeRoomId === 'hallway_lockers';
    if (!isTimed || isShoppingOverlay || isLockerOverlay) {
      return;
    }

    let last = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const dt = now - last;
      last = now;
      roomRemainingRef.current = Math.max(0, roomRemainingRef.current - dt);
      setLiveHudClock((prev) => ({ ...prev, remainingMs: roomRemainingRef.current }));
      if (roomRemainingRef.current <= 0) {
        window.clearInterval(timer);
        soundFx.bell();
        dispatch({ type: 'EXPIRE_PERIOD_BELL' });
      }
    }, 200);

    return () => {
      window.clearInterval(timer);
    };
  }, [
    run?.phase,
    run?.gradeState.campus.period,
    run?.gradeState.campus.activeVendor,
    run?.gradeState.campus.activeRoomId,
    screen,
    effectivePaused,
    dispatch,
  ]);

  const openCharacterCreator = () => {
    setIsPaused(false);
    setMapOpen(false);
    setReaction(null);
    setScreen('character_create');
  };

  const confirmNewRun = (character: CharacterProfile) => {
    const cleanCharacter = sanitizeCharacterProfile(character);
    const fresh = createNewRun(Date.now(), cleanCharacter);
    syncRunTrackingRefs(fresh);
    setReaction(null);
    setIsPaused(false);
    setMapOpen(false);
    soundFx.bell();
    setMeta((prev) => ({ ...prev, lastCharacter: cleanCharacter }));
    saveRunState(fresh);
    setRun(fresh);
    setScreen('play');
  };

  const handleLanguageChange = (lang: Language) => {
    setMeta((prev) => ({ ...prev, language: lang }));
  };

  const schoolPhase =
    screen === 'play' && run ? getSchoolPhase(run.grade) : 'alakoulu';
  const envCtx = resolveEnvironment(screen, run);

  const renderPlayContent = (activeRun: RunState) => {
    const campus = activeRun.gradeState.campus;
    const activeClass = campus.scheduledClasses[campus.activeClassIndex];
    const targetRoom = getScheduledTargetDestination(activeRun);

    switch (activeRun.phase) {
      case 'GRADE_INTRO':
        return (
          <GradeIntroView
            run={activeRun}
            language={meta.language}
            onBeginYear={() => dispatch({ type: 'BEGIN_GRADE_YEAR' })}
            onUseConsumable={(itemId) => dispatch({ type: 'USE_CONSUMABLE', itemId })}
          />
        );

      case 'CAMPUS_ROAM':
        return (
          <CampusMapView
            run={activeRun}
            language={meta.language}
            season={envCtx.season}
            targetRoom={targetRoom}
            paused={effectivePaused}
            mapOpen={mapOpen}
            onCloseMap={() => setMapOpen(false)}
            onToggleMap={() => setMapOpen((o) => !o)}
            onLiveTimerTick={(remainingMs, stamina) =>
              setLiveHudClock({ remainingMs, stamina })
            }
            onSyncSnapshot={(playerPos, stamina, periodRemainingMs) =>
              dispatch({
                type: 'SYNC_CAMPUS_SNAPSHOT',
                playerPos,
                stamina,
                periodRemainingMs,
                period: campus.period,
              })
            }
            onEnterRoom={(roomId, playerPos, stamina, periodRemainingMs, spottedByPatrol) =>
              dispatch({
                type: 'ENTER_ROOM',
                roomId,
                playerPos,
                stamina,
                periodRemainingMs,
                spottedByPatrol,
              })
            }
            onOpenShadyDealer={(caughtByPatrol, playerPos, stamina, periodRemainingMs) =>
              dispatch({
                type: 'OPEN_SHADY_DEALER',
                caughtByPatrol,
                playerPos,
                stamina,
                periodRemainingMs,
              })
            }
            onReportInfraction={(kind) =>
              dispatch({ type: 'REPORT_PATROL_INFRACTION', kind })
            }
            onUseCampusSprintItem={(itemId) =>
              dispatch({ type: 'USE_CAMPUS_SPRINT_ITEM', itemId })
            }
            onExpireBell={() => dispatch({ type: 'EXPIRE_PERIOD_BELL' })}
          />
        );

      case 'ROOM_VIEW':
        return (
          <RoomView
            run={activeRun}
            language={meta.language}
            season={envCtx.season}
            onExitRoom={() =>
              dispatch({
                type: 'EXIT_ROOM',
                periodRemainingMs: roomRemainingRef.current,
              })
            }
            onCloseVendor={() => dispatch({ type: 'CLOSE_VENDOR_OVERLAY' })}
            onBuyVendorItem={(itemId, vendor) =>
              dispatch({ type: 'BUY_VENDOR_ITEM', itemId, vendor })
            }
            onSwapLockerItem={(direction, itemId) =>
              dispatch({ type: 'SWAP_LOCKER_ITEM', direction, itemId })
            }
            onUseConsumable={(itemId) => dispatch({ type: 'USE_CONSUMABLE', itemId })}
            onTriggerRoomHotspot={(actionId) =>
              dispatch({
                type: 'TRIGGER_ROOM_HOTSPOT',
                actionId,
                periodRemainingMs: roomRemainingRef.current,
              })
            }
            onOpenRecessHustle={() =>
              dispatch({
                type: 'OPEN_RECESS_HUSTLE',
                periodRemainingMs: roomRemainingRef.current,
              })
            }
            onOpenShadyDealer={() =>
              dispatch({
                type: 'OPEN_SHADY_DEALER',
                periodRemainingMs: roomRemainingRef.current,
              })
            }
          />
        );

      case 'PRE_MINIGAME': {
        if (!activeClass) return null;
        return (
          <PreMiniGameView
            run={activeRun}
            subject={activeClass.subject}
            mutator={activeClass.mutator}
            language={meta.language}
            paused={effectivePaused}
            onToggleGear={(itemId) => dispatch({ type: 'TOGGLE_GEAR', itemId })}
            onUseConsumable={(itemId) => dispatch({ type: 'USE_CONSUMABLE', itemId })}
            onStart={() => dispatch({ type: 'START_MINIGAME' })}
          />
        );
      }

      case 'MINIGAME': {
        if (!activeClass) return null;
        const subject = activeClass.subject;
        const modifiers = computeMiniGameModifiers(activeRun, subject, activeClass.mutator);
        const actionItems = getInGameActionConsumables(activeRun.consumables);

        return (
          <MiniGameHost
            subject={subject}
            grade={activeRun.grade}
            language={meta.language}
            mutator={activeClass.mutator}
            seating={activeRun.gradeState.seating ?? 'middle'}
            season={envCtx.season}
            externalPaused={effectivePaused}
            onTogglePause={() => setIsPaused((p) => !p)}
            modifiers={modifiers}
            cheatSheetsOwned={actionItems.length}
            actionItems={actionItems}
            cheatSuccessCount={activeRun.gradeState.cheatSuccessCount}
            extraTimeSecondsAdded={activeRun.gradeState.extraTimeSecondsAdded ?? 0}
            caughtCheatingThisLesson={activeRun.gradeState.caughtCheatingThisLesson}
            onUseCheatSheet={(teacherLooking, itemId) =>
              dispatch({ type: 'USE_IN_GAME_ACTION_ITEM', itemId, teacherLooking })
            }
            onClassroomInterrupt={(choice) => {
              dispatch({ type: 'APPLY_CLASSROOM_INTERRUPT', choice });
              if (choice === 'peek') {
                triggerReaction({
                  scene: 'sneaky_peek',
                  tone: 'pos',
                  title: translate(meta.language, 'ui.reactionNotePeek'),
                  subtitle: translate(meta.language, 'ui.reactionNotePeekSub'),
                  deltas: [
                    {
                      label: translate(meta.language, 'ui.deltaClass', { delta: '+4' }),
                      positive: true,
                    },
                    {
                      label: translate(meta.language, 'ui.deltaTeacher', { delta: '-2' }),
                      positive: false,
                    },
                  ],
                });
              } else {
                triggerReaction({
                  scene: 'grade_ace',
                  tone: 'pos',
                  title: translate(meta.language, 'ui.reactionNoteIgnore'),
                  subtitle: translate(meta.language, 'ui.reactionNoteIgnoreSub'),
                  deltas: [
                    {
                      label: translate(meta.language, 'ui.deltaTeacher', { delta: '+2' }),
                      positive: true,
                    },
                  ],
                });
              }
            }}
            onComplete={(score) =>
              dispatch({ type: 'COMPLETE_MINIGAME', subject, score })
            }
          />
        );
      }

      case 'MINIGAME_RESULT': {
        const res = activeRun.gradeState.lastMiniGameResult;
        if (!res) return null;
        return (
          <MiniGameResultView
            result={res}
            grade={activeRun.grade}
            language={meta.language}
            character={activeRun.character}
            ownedGear={activeRun.ownedGear}
            onContinue={() => dispatch({ type: 'CONTINUE_AFTER_MINIGAME' })}
          />
        );
      }

      case 'SCHOOL_EVENT':
      case 'EVENT_OUTCOME': {
        const eventId =
          activeRun.phase === 'EVENT_OUTCOME'
            ? activeRun.gradeState.lastEventOutcome?.eventId
            : campus.pendingEventId ?? undefined;
        if (!eventId) return null;
        return (
          <EventModal
            eventId={eventId}
            language={meta.language}
            character={activeRun.character}
            ownedGear={activeRun.ownedGear}
            outcome={
              activeRun.phase === 'EVENT_OUTCOME'
                ? activeRun.gradeState.lastEventOutcome
                : undefined
            }
            onChoose={(choiceIndex) =>
              dispatch({ type: 'CHOOSE_EVENT_OPTION', choiceIndex })
            }
            onContinue={() => dispatch({ type: 'CONTINUE_AFTER_EVENT' })}
          />
        );
      }

      case 'RECESS_HUSTLE':
      case 'RECESS_OUTCOME':
        return (
          <RecessHustleView
            classRep={activeRun.classRep}
            ownedGear={activeRun.ownedGear}
            character={activeRun.character}
            seating={activeRun.gradeState.seating}
            seed={activeRun.rngSeed + activeRun.grade * 31 + campus.activeClassIndex}
            language={meta.language}
            outcome={
              activeRun.phase === 'RECESS_OUTCOME'
                ? activeRun.gradeState.lastHustleOutcome
                : undefined
            }
            onSelectHustle={(hustleId) =>
              dispatch({ type: 'CHOOSE_RECESS_HUSTLE', hustleId })
            }
            onDoubleDown={() => dispatch({ type: 'DOUBLE_DOWN_HUSTLE' })}
            onContinue={() => dispatch({ type: 'CONTINUE_AFTER_RECESS' })}
          />
        );

      case 'DIPLOMA':
        return (
          <DiplomaView
            run={activeRun}
            language={meta.language}
            onContinue={() => dispatch({ type: 'CONTINUE_AFTER_DIPLOMA' })}
          />
        );

      case 'SUMMER_SCHOOL':
        return (
          <SummerSchoolView
            mode="summer"
            grade={activeRun.grade}
            subject={activeRun.gradeState.summerSchoolSubject}
            language={meta.language}
            character={activeRun.character}
            paused={effectivePaused}
            onTogglePause={() => setIsPaused((p) => !p)}
            onResolveSummer={(score) =>
              dispatch({ type: 'RESOLVE_SUMMER_SCHOOL', score })
            }
            onAcknowledgeHeldBack={() => dispatch({ type: 'ACKNOWLEDGE_HELD_BACK' })}
          />
        );

      case 'HELD_BACK':
        return (
          <SummerSchoolView
            mode="held_back"
            grade={activeRun.grade}
            language={meta.language}
            character={activeRun.character}
            onResolveSummer={(score) =>
              dispatch({ type: 'RESOLVE_SUMMER_SCHOOL', score })
            }
            onAcknowledgeHeldBack={() => dispatch({ type: 'ACKNOWLEDGE_HELD_BACK' })}
          />
        );

      case 'GRADUATION_DIPLOMA':
        return (
          <DiplomaView
            run={activeRun}
            language={meta.language}
            isGraduation
            onContinue={() => dispatch({ type: 'CONTINUE_TO_ENDING_REVEAL' })}
          />
        );

      case 'ENDING_REVEAL':
        return (
          <EndingView
            run={activeRun}
            endingId={activeRun.finalEndingId ?? 'ending_lottery_winner'}
            language={meta.language}
            onPlayAgain={openCharacterCreator}
            onOpenCollection={() => setScreen('collection')}
          />
        );
    }
  };

  const phaseHandlesOwnPause =
    run?.phase === 'MINIGAME' || run?.phase === 'SUMMER_SCHOOL';

  const viewDesc = getViewDescriptor(screen, run);
  const prevGroupRef = useRef<string>(viewDesc.group);
  const transitionKind = getTransitionKind(prevGroupRef.current, viewDesc.group);
  useEffect(() => {
    prevGroupRef.current = viewDesc.group;
  }, [viewDesc.group]);

  const showClockBar =
    screen === 'play' &&
    Boolean(run) &&
    (run?.phase === 'CAMPUS_ROAM' || run?.phase === 'ROOM_VIEW');

  const showPauseOverlay =
    screen === 'play' && Boolean(run) && isPaused && !phaseHandlesOwnPause;
  const pausePresence = usePresence(showPauseOverlay, 220);
  const settingsPresence = usePresence(settingsOpen, 220);
  const patchNotesPresence = usePresence(patchNotesOpen, 220);

  const activeCampus = run?.gradeState.campus;
  const activeClass = activeCampus?.scheduledClasses[activeCampus.activeClassIndex];
  const targetRoom = run ? getScheduledTargetDestination(run) : 'classroom_desk';

  return (
    <AppShell
      schoolPhase={schoolPhase}
      environmentId={envCtx.id}
      header={
        <CollapsePresence show={screen === 'play' && Boolean(run)} durationMs={230}>
          {run ? (
            <TopHud
              grade={run.grade}
              credits={run.credits}
              teacherRep={run.teacherRep}
              classRep={run.classRep}
              behaviorDelta={run.gradeState.behaviorDelta}
              language={meta.language}
              character={run.character}
              playerMood={envCtx.playerMood}
              scheduledClasses={run.gradeState.campus.scheduledClasses}
              schoolPeriod={run.gradeState.campus.period}
              gamePhase={run.phase}
              subjectGrades={run.gradeState.subjectGrades}
              moodEmoji={getMoodEmoji(run)}
              isPaused={isPaused}
              onTogglePause={
                run.phase !== 'ENDING_REVEAL'
                  ? () => setIsPaused((p) => !p)
                  : undefined
              }
              onOpenSettings={() => setSettingsOpen(true)}
              onOpenMenu={() => {
                setIsPaused(false);
                setMapOpen(false);
                setReaction(null);
                setWilmaQueue([]);
                setScreen('menu');
              }}
            />
          ) : null}
        </CollapsePresence>
      }
    >
      {(activeWilma || (screen === 'play' && reaction)) && (
        <div className="top-toast-stack">
          {activeWilma && (
            <WilmaToast
              key={activeWilma.id}
              character={run?.character}
              title={translate(meta.language, 'ui.wilmaPrefix')}
              message={
                activeWilma.itemId
                  ? translate(meta.language, activeWilma.msgKey, {
                      item: translate(meta.language, `items.${activeWilma.itemId}.name`),
                    })
                  : translate(meta.language, activeWilma.msgKey)
              }
            />
          )}

          {screen === 'play' && reaction && (
            <ReactionBanner
              key={reaction.id}
              scene={reaction.scene}
              character={run?.character}
              title={reaction.title}
              subtitle={reaction.subtitle}
              tone={reaction.tone}
              deltas={reaction.deltas}
              onDismiss={() => setReaction(null)}
            />
          )}
        </div>
      )}

      <CollapsePresence show={showClockBar} durationMs={230}>
        {run && activeCampus ? (
          <PeriodClockBar
            language={meta.language}
            period={activeCampus.period}
            targetRoom={targetRoom}
            targetSubject={activeClass?.subject}
            remainingMs={liveHudClock.remainingMs}
            stamina={liveHudClock.stamina}
            hungryDebuff={activeCampus.hungryDebuff}
            campusSprintBoostActive={activeCampus.campusSprintBoostActive}
            mapOpen={mapOpen}
            onToggleMap={
              run.phase === 'CAMPUS_ROAM'
                ? () => setMapOpen((o) => !o)
                : undefined
            }
            onGoToDiploma={
              activeCampus.period === 'DISMISSAL'
                ? () => dispatch({ type: 'GO_TO_DIPLOMA_DIRECT' })
                : undefined
            }
          />
        ) : null}
      </CollapsePresence>

      <ViewTransition
        transitionKey={viewDesc.key}
        kind={transitionKind}
        style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', gap: 8 }}
      >
        {screen === 'menu' && (
          <MainMenuView
            language={meta.language}
            hasSavedRun={Boolean(run && run.phase !== 'ENDING_REVEAL')}
            savedGrade={run?.grade}
            character={run?.character ?? meta.lastCharacter}
            unlockedCount={Object.keys(meta.unlockedEndings).length}
            onStartNew={openCharacterCreator}
            onContinue={() => {
              setIsPaused(false);
              setMapOpen(false);
              setScreen('play');
            }}
            onOpenCollection={() => setScreen('collection')}
            onOpenSettings={() => setSettingsOpen(true)}
            onOpenPatchNotes={() => setPatchNotesOpen(true)}
          />
        )}

        {screen === 'character_create' && (
          <CharacterCreatorView
            initialCharacter={meta.lastCharacter ?? DEFAULT_CHARACTER}
            language={meta.language}
            onConfirm={confirmNewRun}
            onBack={() => setScreen('menu')}
          />
        )}

        {screen === 'collection' && (
          <CollectionView
            meta={meta}
            language={meta.language}
            onBack={() => setScreen('menu')}
          />
        )}

        {screen === 'play' && run && (
          <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
            {renderPlayContent(run)}
          </div>
        )}
      </ViewTransition>

      {pausePresence.shouldRender && (
        <div
          className={
            pausePresence.stage === 'exit' ? 'modal-backdrop-exit' : 'modal-backdrop-enter'
          }
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 18,
            background: 'rgba(15, 23, 42, 0.28)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
        >
          <div
            className={`card ${
              pausePresence.stage === 'exit' ? 'modal-card-exit' : 'modal-card-enter'
            }`}
            style={{
              width: '100%',
              maxWidth: 340,
              textAlign: 'center',
              padding: 24,
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
              alignItems: 'center',
              boxShadow: 'var(--shadow-md)',
            }}
          >
            <h2 style={{ margin: 0 }}>{translate(meta.language, 'ui.pausedTitle')}</h2>
            <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
              {translate(meta.language, 'ui.pausedBreakHint')}
            </p>
            <button
              type="button"
              className="btn-primary"
              onClick={() => setIsPaused(false)}
            >
              {translate(meta.language, 'ui.resume')}
            </button>
          </div>
        </div>
      )}

      {settingsPresence.shouldRender && (
        <SettingsModal
          language={meta.language}
          soundEnabled={meta.soundEnabled}
          hasActiveRun={Boolean(run)}
          exiting={settingsPresence.stage === 'exit'}
          onChangeLanguage={handleLanguageChange}
          onToggleSound={() =>
            setMeta((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))
          }
          onOpenPatchNotes={() => {
            setSettingsOpen(false);
            setPatchNotesOpen(true);
          }}
          onResetRun={() => {
            syncRunTrackingRefs(null);
            setRun(null);
            setReaction(null);
            setIsPaused(false);
            setMapOpen(false);
            setSettingsOpen(false);
            setScreen('menu');
          }}
          onExportSave={() => exportDeviceSaveCode(meta, run)}
          onImportSave={(code) => {
            const imported = importDeviceSaveCode(code);
            if (!imported) return false;
            if (imported.meta) setMeta(imported.meta);
            if (imported.run) {
              syncRunTrackingRefs(imported.run);
              setReaction(null);
              setRun(imported.run);
            }
            return true;
          }}
          onClearAllData={() => {
            clearAllDeviceData();
            syncRunTrackingRefs(null);
            setRun(null);
            setReaction(null);
            setMeta(createDefaultMetaState());
            setIsPaused(false);
            setMapOpen(false);
            setSettingsOpen(false);
            setScreen('menu');
          }}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {patchNotesPresence.shouldRender && (
        <PatchNotesModal
          language={meta.language}
          exiting={patchNotesPresence.stage === 'exit'}
          onClose={() => setPatchNotesOpen(false)}
        />
      )}
    </AppShell>
  );
}

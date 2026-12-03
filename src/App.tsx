import { useEffect, useRef, useState } from 'react';
import { AppShell } from './components/AppShell';
import { CollectionView } from './components/CollectionView';
import { DiplomaView } from './components/DiplomaView';
import { EndingView } from './components/EndingView';
import { EventModal } from './components/EventModal';
import type { FunnySceneId } from './components/FunnyScene';
import { GradeIntroView } from './components/GradeIntroView';
import { MainMenuView } from './components/MainMenuView';
import { MiniGameResultView } from './components/MiniGameResultView';
import { PatchNotesModal } from './components/PatchNotesModal';
import { PreMiniGameView } from './components/PreMiniGameView';
import { ReactionBanner, type ReactionDelta } from './components/ReactionBanner';
import { RecessHustleView } from './components/RecessHustleView';
import { SettingsModal } from './components/SettingsModal';
import { ShopView } from './components/ShopView';
import { SummerSchoolView } from './components/SummerSchoolView';
import { TopHud } from './components/TopHud';
import { WilmaToast } from './components/WilmaToast';
import { setSoundEnabled, soundFx } from './engine/audio';
import {
  computeMiniGameModifiers,
  getInGameActionConsumables,
} from './engine/economy';
import { buildRunSummary } from './engine/endingMatcher';
import { createNewRun, gameReducer, type GameAction } from './engine/gameState';
import { resolveEnvironment } from './engine/environments';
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
import type { Language, MetaState, RunState } from './engine/types';
import { MiniGameHost } from './minigames/MiniGameHost';

type Screen = 'menu' | 'collection' | 'play';

function getMoodEmoji(run: RunState): string {
  if (run.gradeState.caughtCheating || run.gradeState.caughtCheatingThisLesson) {
    return '😰';
  }
  if (run.pendingCrash) return '😵‍💫';
  if (run.activeBoostNext) return '⚡';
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
  const [wilmaToast, setWilmaToast] = useState<{ id: number; message: string } | null>(null);
  const [reaction, setReaction] = useState<{
    id: number;
    scene: FunnySceneId;
    title: string;
    subtitle?: string;
    tone: 'pos' | 'neg' | 'warn';
    deltas?: ReactionDelta[];
  } | null>(null);
  const lastWilmaKeyRef = useRef('');
  const lastHustleSoundKeyRef = useRef('');
  const latestMetaRef = useRef(meta);
  const latestRunRef = useRef(run);
  const prevEventOutcomeRef = useRef(run?.gradeState.lastEventOutcome);
  const prevHustleOutcomeRef = useRef(run?.gradeState.lastHustleOutcome);
  const prevCheatCountRef = useRef(run?.gradeState.cheatSuccessCount ?? 0);
  const prevCaughtLessonRef = useRef(run?.gradeState.caughtCheatingThisLesson ?? false);
  const reactionTimerRef = useRef<number | null>(null);

  latestMetaRef.current = meta;
  latestRunRef.current = run;

  const effectivePaused = isPaused || settingsOpen;

  const triggerReaction = (payload: {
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
  };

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
      if (bRun) setRun(bRun);
    });
  }, []);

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
  }, [run, screen, meta.language]);

  useEffect(() => {
    if (!run || screen !== 'play') return;
    let key = '';
    let msg = '';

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

    if (run.phase === 'MINIGAME_RESULT' && run.gradeState.lastMiniGameResult) {
      const res = run.gradeState.lastMiniGameResult;
      if (res.wasCaughtCheating) {
        key = `cheat-${run.grade}-${run.gradeState.currentStepIndex}`;
        msg = translate(meta.language, 'ui.wilmaCheating');
      } else if (res.gearCaughtItemId) {
        key = `gear-${run.grade}-${run.gradeState.currentStepIndex}`;
        msg = translate(meta.language, 'ui.wilmaConfiscated', {
          item: translate(meta.language, `items.${res.gearCaughtItemId}.name`),
        });
      }
    } else if (hustle?.busted) {
      key = `recess-${run.grade}-${hustle.hustleId}-${hustle.doubledDown}`;
      msg = translate(meta.language, 'ui.wilmaBusted');
    } else if (run.phase === 'SHOP' && run.gradeState.lastShopFeedback?.confiscated) {
      key = `shop-${run.grade}-${run.credits}-${run.gradeState.lastShopFeedback.itemId}`;
      msg = translate(meta.language, 'ui.wilmaConfiscated', {
        item: translate(meta.language, `items.${run.gradeState.lastShopFeedback.itemId}.name`),
      });
    }

    if (key && key !== lastWilmaKeyRef.current) {
      lastWilmaKeyRef.current = key;
      const id = Date.now();
      setWilmaToast({ id, message: msg });
      const timer = window.setTimeout(() => {
        setWilmaToast((curr) => (curr?.id === id ? null : curr));
      }, 3200);
      return () => window.clearTimeout(timer);
    }
  }, [run, screen, meta.language]);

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

  const dispatch = (action: GameAction) => {
    setRun((prev) => {
      if (!prev) return prev;
      const next = gameReducer(prev, action);
      saveRunState(next);
      return next;
    });
  };

  const startNewRun = () => {
    lastWilmaKeyRef.current = '';
    lastHustleSoundKeyRef.current = '';
    prevEventOutcomeRef.current = undefined;
    prevHustleOutcomeRef.current = undefined;
    prevCheatCountRef.current = 0;
    prevCaughtLessonRef.current = false;
    setReaction(null);
    setWilmaToast(null);
    setIsPaused(false);
    soundFx.bell();
    const fresh = createNewRun();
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
    const step = activeRun.gradeState.steps[activeRun.gradeState.currentStepIndex];

    switch (activeRun.phase) {
      case 'GRADE_INTRO':
        return (
          <GradeIntroView
            run={activeRun}
            language={meta.language}
            onSelectSeating={(seating) => dispatch({ type: 'SET_SEATING', seating })}
            onBeginYear={() => dispatch({ type: 'BEGIN_GRADE_YEAR' })}
            onUseConsumable={(itemId) => dispatch({ type: 'USE_CONSUMABLE', itemId })}
          />
        );

      case 'PRE_MINIGAME': {
        if (!step || step.type !== 'minigame') return null;
        return (
          <PreMiniGameView
            run={activeRun}
            subject={step.subject}
            mutator={step.mutator}
            language={meta.language}
            paused={effectivePaused}
            onToggleGear={(itemId) => dispatch({ type: 'TOGGLE_GEAR', itemId })}
            onUseConsumable={(itemId) => dispatch({ type: 'USE_CONSUMABLE', itemId })}
            onStart={() => dispatch({ type: 'START_MINIGAME' })}
          />
        );
      }

      case 'MINIGAME': {
        if (!step || step.type !== 'minigame') return null;
        const subject = step.subject;
        const modifiers = computeMiniGameModifiers(activeRun, subject, step.mutator);
        const actionItems = getInGameActionConsumables(activeRun.consumables);

        return (
          <MiniGameHost
            subject={subject}
            grade={activeRun.grade}
            language={meta.language}
            mutator={step.mutator}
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
            onContinue={() => dispatch({ type: 'CONTINUE_AFTER_MINIGAME' })}
          />
        );
      }

      case 'SCHOOL_EVENT':
      case 'EVENT_OUTCOME': {
        const eventId =
          activeRun.phase === 'EVENT_OUTCOME'
            ? activeRun.gradeState.lastEventOutcome?.eventId
            : step?.type === 'event'
              ? step.eventId
              : undefined;
        if (!eventId) return null;
        return (
          <EventModal
            eventId={eventId}
            language={meta.language}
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
            seating={activeRun.gradeState.seating}
            seed={activeRun.rngSeed + activeRun.grade * 31 + activeRun.gradeState.currentStepIndex}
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
            onResolveSummer={(score) =>
              dispatch({ type: 'RESOLVE_SUMMER_SCHOOL', score })
            }
            onAcknowledgeHeldBack={() => dispatch({ type: 'ACKNOWLEDGE_HELD_BACK' })}
          />
        );

      case 'SHOP':
        return (
          <ShopView
            run={activeRun}
            language={meta.language}
            onBuy={(itemId) => dispatch({ type: 'BUY_SHOP_ITEM', itemId })}
            onNextGrade={() => dispatch({ type: 'ADVANCE_TO_NEXT_GRADE' })}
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
            onPlayAgain={startNewRun}
            onOpenCollection={() => setScreen('collection')}
          />
        );
    }
  };

  const phaseHandlesOwnPause =
    run?.phase === 'MINIGAME' || run?.phase === 'SUMMER_SCHOOL';

  return (
    <AppShell
      schoolPhase={schoolPhase}
      environmentId={envCtx.id}
      header={
        screen === 'play' && run ? (
          <TopHud
            grade={run.grade}
            credits={run.credits}
            teacherRep={run.teacherRep}
            classRep={run.classRep}
            behaviorDelta={run.gradeState.behaviorDelta}
            language={meta.language}
            steps={run.gradeState.steps}
            currentStepIndex={run.gradeState.currentStepIndex}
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
              setReaction(null);
              setScreen('menu');
            }}
          />
        ) : undefined
      }
    >
      {wilmaToast && (
        <WilmaToast
          key={wilmaToast.id}
          title={translate(meta.language, 'ui.wilmaPrefix')}
          message={wilmaToast.message}
        />
      )}

      {screen === 'play' && reaction && (
        <ReactionBanner
          key={reaction.id}
          scene={reaction.scene}
          title={reaction.title}
          subtitle={reaction.subtitle}
          tone={reaction.tone}
          deltas={reaction.deltas}
          onDismiss={() => setReaction(null)}
        />
      )}

      {screen === 'menu' && (
        <div key="menu" className="screen-enter">
          <MainMenuView
            language={meta.language}
            hasSavedRun={Boolean(run && run.phase !== 'ENDING_REVEAL')}
            savedGrade={run?.grade}
            unlockedCount={Object.keys(meta.unlockedEndings).length}
            onStartNew={startNewRun}
            onContinue={() => {
              setIsPaused(false);
              setScreen('play');
            }}
            onOpenCollection={() => setScreen('collection')}
            onOpenSettings={() => setSettingsOpen(true)}
            onOpenPatchNotes={() => setPatchNotesOpen(true)}
          />
        </div>
      )}

      {screen === 'collection' && (
        <div key="collection" className="screen-enter">
          <CollectionView
            meta={meta}
            language={meta.language}
            onBack={() => setScreen('menu')}
          />
        </div>
      )}

      {screen === 'play' && run && (
        isPaused && !phaseHandlesOwnPause ? (
          <div className="card pop-in" style={{ textAlign: 'center', padding: 28, display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center' }}>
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
        ) : (
          <div
            key={`${run.grade}-${run.phase}-${run.gradeState.currentStepIndex}`}
            className="screen-enter"
            style={{ flex: 1, display: 'flex', flexDirection: 'column' }}
          >
            {renderPlayContent(run)}
          </div>
        )
      )}

      {settingsOpen && (
        <SettingsModal
          language={meta.language}
          soundEnabled={meta.soundEnabled}
          hasActiveRun={Boolean(run)}
          onChangeLanguage={handleLanguageChange}
          onToggleSound={() =>
            setMeta((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))
          }
          onOpenPatchNotes={() => {
            setSettingsOpen(false);
            setPatchNotesOpen(true);
          }}
          onResetRun={() => {
            setRun(null);
            setReaction(null);
            setWilmaToast(null);
            setIsPaused(false);
            setSettingsOpen(false);
            setScreen('menu');
          }}
          onExportSave={() => exportDeviceSaveCode(meta, run)}
          onImportSave={(code) => {
            const imported = importDeviceSaveCode(code);
            if (!imported) return false;
            if (imported.meta) setMeta(imported.meta);
            if (imported.run) setRun(imported.run);
            return true;
          }}
          onClearAllData={() => {
            clearAllDeviceData();
            setRun(null);
            setMeta(createDefaultMetaState());
            setIsPaused(false);
            setSettingsOpen(false);
            setScreen('menu');
          }}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {patchNotesOpen && (
        <PatchNotesModal
          language={meta.language}
          onClose={() => setPatchNotesOpen(false)}
        />
      )}
    </AppShell>
  );
}

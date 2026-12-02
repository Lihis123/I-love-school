import { useEffect, useRef, useState } from 'react';
import { AppShell } from './components/AppShell';
import { AssetIcon } from './components/AssetIcon';
import { CollectionView } from './components/CollectionView';
import { ConfettiBurst } from './components/ConfettiBurst';
import { DiplomaView } from './components/DiplomaView';
import { EndingView } from './components/EndingView';
import { EventModal } from './components/EventModal';
import { GradeIntroView } from './components/GradeIntroView';
import { MainMenuView } from './components/MainMenuView';
import { PreMiniGameView } from './components/PreMiniGameView';
import { RecessHustleView } from './components/RecessHustleView';
import { SettingsModal } from './components/SettingsModal';
import { ShopView } from './components/ShopView';
import { SummerSchoolView } from './components/SummerSchoolView';
import { TopHud } from './components/TopHud';
import { WilmaToast } from './components/WilmaToast';
import { setSoundEnabled, soundFx } from './engine/audio';
import {
  computeMiniGameModifiers,
  getInGameSkipConsumables,
} from './engine/economy';
import { buildRunSummary } from './engine/endingMatcher';
import { createNewRun, gameReducer, type GameAction } from './engine/gameState';
import { getSchoolPhase, getSubjectAssetId } from './engine/grading';
import { translate } from './engine/i18n';
import {
  loadMetaState,
  loadRunState,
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
  const [isPaused, setIsPaused] = useState(false);
  const [wilmaToast, setWilmaToast] = useState<{ id: number; message: string } | null>(null);
  const recordedEndingRef = useRef(false);
  const lastWilmaKeyRef = useRef('');
  const lastHustleSoundKeyRef = useRef('');

  const effectivePaused = isPaused || settingsOpen;

  useEffect(() => {
    setSoundEnabled(meta.soundEnabled);
    saveMetaState(meta);
  }, [meta]);

  useEffect(() => {
    if (!run) {
      saveRunState(null);
      return;
    }
    const safeRun =
      run.phase === 'MINIGAME' ? { ...run, phase: 'PRE_MINIGAME' as const } : run;
    saveRunState(safeRun);
  }, [run]);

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

  // Auto-advance MINIGAME_RESULT after a brief celebration so flow stays fluid
  useEffect(() => {
    if (!run || screen !== 'play' || run.phase !== 'MINIGAME_RESULT' || effectivePaused) {
      return;
    }
    const res = run.gradeState.lastMiniGameResult;
    const delayMs =
      res?.wasCaughtCheating || res?.gearCaughtItemId || res?.mutatorBonusCredits || res?.comebackTeacherRep
        ? 2300
        : 1700;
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
      !recordedEndingRef.current
    ) {
      recordedEndingRef.current = true;
      soundFx.fanfare();
      const summary = buildRunSummary(run);
      const endingId = run.finalEndingId;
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
    setRun((prev) => (prev ? gameReducer(prev, action) : prev));
  };

  const startNewRun = () => {
    recordedEndingRef.current = false;
    lastWilmaKeyRef.current = '';
    lastHustleSoundKeyRef.current = '';
    setIsPaused(false);
    soundFx.bell();
    const fresh = createNewRun();
    setRun(fresh);
    setScreen('play');
  };

  const handleLanguageChange = (lang: Language) => {
    setMeta((prev) => ({ ...prev, language: lang }));
  };

  const schoolPhase =
    screen === 'play' && run ? getSchoolPhase(run.grade) : 'alakoulu';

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
        const skipItems = getInGameSkipConsumables(activeRun.consumables);

        return (
          <MiniGameHost
            subject={subject}
            grade={activeRun.grade}
            language={meta.language}
            mutator={step.mutator}
            externalPaused={effectivePaused}
            onTogglePause={() => setIsPaused((p) => !p)}
            modifiers={modifiers}
            cheatSheetsOwned={skipItems.length}
            cheatSuccessCount={activeRun.gradeState.cheatSuccessCount}
            caughtCheatingThisLesson={activeRun.gradeState.caughtCheatingThisLesson}
            onUseCheatSheet={(teacherLooking) =>
              dispatch({ type: 'USE_IN_GAME_ACTION_ITEM', teacherLooking })
            }
            onClassroomInterrupt={(choice) =>
              dispatch({ type: 'APPLY_CLASSROOM_INTERRUPT', choice })
            }
            onComplete={(score) =>
              dispatch({ type: 'COMPLETE_MINIGAME', subject, score })
            }
          />
        );
      }

      case 'MINIGAME_RESULT': {
        const res = activeRun.gradeState.lastMiniGameResult;
        if (!res) return null;
        const isHigh = res.grade >= 9;
        const isFail = res.grade <= 4 || res.wasCaughtCheating;
        return (
          <div
            style={{ display: 'flex', flexDirection: 'column', gap: 14, cursor: 'pointer' }}
            onClick={() => dispatch({ type: 'CONTINUE_AFTER_MINIGAME' })}
          >
            <div
              className={`card ${isFail ? 'shake-x' : ''}`}
              style={{
                position: 'relative',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
                gap: 10,
                padding: 20,
              }}
            >
              {isHigh && !res.wasCaughtCheating && <ConfettiBurst />}
              <AssetIcon id={getSubjectAssetId(res.subject, activeRun.grade)} size="lg" />
              <h2 style={{ margin: 0 }}>{translate(meta.language, 'ui.lessonComplete')}</h2>
              <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
                {translate(meta.language, 'ui.scoreLabel', { score: res.rawScore })}
              </p>
              <div
                className="stamp-slam"
                style={{
                  fontSize: '1.6rem',
                  fontWeight: 900,
                  padding: '6px 18px',
                  borderRadius: 12,
                  border: `3px solid ${
                    res.grade <= 4
                      ? 'var(--accent-danger)'
                      : res.grade >= 8
                        ? 'var(--accent-success)'
                        : 'var(--accent-primary)'
                  }`,
                  color:
                    res.grade <= 4
                      ? 'var(--accent-danger)'
                      : res.grade >= 8
                        ? 'var(--accent-success)'
                        : 'var(--accent-primary)',
                  background:
                    res.grade <= 4
                      ? 'var(--accent-danger-bg)'
                      : res.grade >= 8
                        ? 'var(--accent-success-bg)'
                        : 'var(--bg-subtle)',
                }}
              >
                {translate(meta.language, 'ui.gradeEarned', { grade: res.grade })}
              </div>
              {res.gearCaughtItemId && (
                <p style={{ margin: 0, color: 'var(--accent-danger)', fontWeight: 700 }}>
                  {translate(meta.language, 'ui.gearCaughtAlert', {
                    item: translate(meta.language, `items.${res.gearCaughtItemId}.name`),
                  })}
                </p>
              )}
              {res.wasCaughtCheating && (
                <p style={{ margin: 0, color: 'var(--accent-danger)', fontWeight: 700 }}>
                  {translate(meta.language, 'ui.caughtCheatingAlert')}
                </p>
              )}
              {res.mutatorBonusCredits && (
                <p style={{ margin: 0, color: 'var(--accent-success)', fontWeight: 700 }}>
                  {translate(meta.language, 'ui.mutatorBonusAlert', {
                    credits: res.mutatorBonusCredits,
                  })}
                </p>
              )}
              {res.mutatorBonusTeacherRep && (
                <p style={{ margin: 0, color: 'var(--accent-success)', fontWeight: 700 }}>
                  {translate(meta.language, 'ui.deltaTeacher', {
                    delta: `+${res.mutatorBonusTeacherRep}`,
                  })}
                </p>
              )}
              {res.comebackTeacherRep && (
                <p style={{ margin: 0, color: 'var(--accent-success)', fontWeight: 700 }}>
                  {translate(meta.language, 'ui.comebackAlert', {
                    delta: res.comebackTeacherRep,
                  })}
                </p>
              )}
            </div>
          </div>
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
      header={
        screen === 'play' && run ? (
          <TopHud
            grade={run.grade}
            credits={run.credits}
            teacherRep={run.teacherRep}
            classRep={run.classRep}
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
          onResetRun={() => {
            setRun(null);
            setIsPaused(false);
            setSettingsOpen(false);
            setScreen('menu');
          }}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </AppShell>
  );
}

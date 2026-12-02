import { useEffect, useRef, useState } from 'react';
import { AssetIcon } from './components/AssetIcon';
import { AppShell } from './components/AppShell';
import { CollectionView } from './components/CollectionView';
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
import { setSoundEnabled, soundFx } from './engine/audio';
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

export function App() {
  const [meta, setMeta] = useState<MetaState>(() => loadMetaState());
  const [run, setRun] = useState<RunState | null>(() => loadRunState());
  const [screen, setScreen] = useState<Screen>('menu');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const recordedEndingRef = useRef(false);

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
            language={meta.language}
            onToggleCalculator={() => dispatch({ type: 'TOGGLE_CALCULATOR' })}
            onUseConsumable={(itemId) => dispatch({ type: 'USE_CONSUMABLE', itemId })}
            onStart={() => dispatch({ type: 'START_MINIGAME' })}
          />
        );
      }

      case 'MINIGAME': {
        if (!step || step.type !== 'minigame') return null;
        const subject = step.subject;
        const calcActive =
          subject === 'math' &&
          activeRun.ownedGear.includes('item_calculator') &&
          (activeRun.grade >= 5 || activeRun.calculatorEnabled);

        let timeMult = 1.0;
        if (calcActive) timeMult *= 1.3;
        if (activeRun.energyDrinkActiveNext) timeMult *= 1.25;
        if (activeRun.pendingSugarCrash) timeMult *= 0.85;

        let zoneMult = 1.0;
        if (subject === 'pe' && activeRun.ownedGear.includes('item_sneakers')) {
          zoneMult *= 1.15;
        }
        if (activeRun.energyDrinkActiveNext) zoneMult *= 1.25;
        if (activeRun.pendingSugarCrash) zoneMult *= 0.85;

        const shields =
          (subject === 'math' || subject === 'language') &&
          activeRun.ownedGear.includes('item_study_guide')
            ? 1
            : 0;

        const cheatCount = activeRun.consumables.filter(
          (c) => c === 'item_cheat_sheet'
        ).length;

        return (
          <MiniGameHost
            subject={subject}
            grade={activeRun.grade}
            language={meta.language}
            modifiers={{
              timeMultiplier: timeMult,
              zoneMultiplier: zoneMult,
              mistakeShields: shields,
              energyDrinkActive: activeRun.energyDrinkActiveNext,
              sugarCrashActive: activeRun.pendingSugarCrash,
              calculatorActive: calcActive,
            }}
            cheatSheetsOwned={cheatCount}
            caughtCheatingThisGrade={activeRun.gradeState.caughtCheating}
            onUseCheatSheet={() => dispatch({ type: 'USE_CHEAT_SHEET_IN_GAME' })}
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
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div
              className="card"
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
                gap: 10,
                padding: 20,
              }}
            >
              <AssetIcon id={getSubjectAssetId(res.subject, activeRun.grade)} size="lg" />
              <h2 style={{ margin: 0 }}>{translate(meta.language, 'ui.lessonComplete')}</h2>
              <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
                {translate(meta.language, 'ui.scoreLabel', { score: res.rawScore })}
              </p>
              <div style={{ fontSize: '1.6rem', fontWeight: 900 }}>
                {translate(meta.language, 'ui.gradeEarned', { grade: res.grade })}
              </div>
              {res.calculatorCaught && (
                <p style={{ margin: 0, color: 'var(--accent-danger)', fontWeight: 700 }}>
                  {translate(meta.language, 'ui.calculatorCaughtAlert')}
                </p>
              )}
              {res.wasCaughtCheating && (
                <p style={{ margin: 0, color: 'var(--accent-danger)', fontWeight: 700 }}>
                  {translate(meta.language, 'ui.caughtCheatingAlert')}
                </p>
              )}
            </div>
            <button
              type="button"
              className="btn-primary"
              onClick={() => dispatch({ type: 'CONTINUE_AFTER_MINIGAME' })}
            >
              {translate(meta.language, 'ui.continue')}
            </button>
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
        return (
          <RecessHustleView
            classRep={activeRun.classRep}
            ownedGear={activeRun.ownedGear}
            language={meta.language}
            onSelectHustle={(hustleId) =>
              dispatch({ type: 'CHOOSE_RECESS_HUSTLE', hustleId })
            }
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
            onOpenSettings={() => setSettingsOpen(true)}
            onOpenMenu={() => setScreen('menu')}
          />
        ) : undefined
      }
    >
      {screen === 'menu' && (
        <MainMenuView
          language={meta.language}
          hasSavedRun={Boolean(run && run.phase !== 'ENDING_REVEAL')}
          savedGrade={run?.grade}
          unlockedCount={Object.keys(meta.unlockedEndings).length}
          onStartNew={startNewRun}
          onContinue={() => setScreen('play')}
          onOpenCollection={() => setScreen('collection')}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      )}

      {screen === 'collection' && (
        <CollectionView
          meta={meta}
          language={meta.language}
          onBack={() => setScreen('menu')}
        />
      )}

      {screen === 'play' && run && renderPlayContent(run)}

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
            setSettingsOpen(false);
            setScreen('menu');
          }}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </AppShell>
  );
}

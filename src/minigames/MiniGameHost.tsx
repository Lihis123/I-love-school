import { useCallback, useEffect, useRef, useState } from 'react';
import { AssetIcon } from '../components/AssetIcon';
import { FunnyScene } from '../components/FunnyScene';
import { usePresence } from '../components/ViewTransition';
import { gameMusic, soundFx } from '../engine/audio';
import { SUBJECT_MUSIC_THEME } from '../engine/musicTracks';
import type { SeasonId } from '../engine/environments';
import { clamp, getSubjectAssetId, scoreToGrade } from '../engine/grading';
import { translate } from '../engine/i18n';
import type {
  GradeLevel,
  Language,
  LessonMutatorId,
  SeatingPosition,
  ShopItemDefinition,
  ShopItemId,
  SubjectId,
} from '../engine/types';
import { GameArtIcon } from '../components/GameArt';
import styles from './MiniGameHost.module.css';
import { MINIGAME_REGISTRY } from './registry';
import {
  getBaseDurationSeconds,
  type ActionFeedbackKind,
  type MiniGameModifiers,
} from './types';

interface MiniGameHostProps {
  subject: SubjectId;
  grade: GradeLevel;
  language: Language;
  mutator?: LessonMutatorId;
  seating?: SeatingPosition;
  season?: SeasonId;
  isSummerSchool?: boolean;
  externalPaused?: boolean;
  onTogglePause?: () => void;
  modifiers: MiniGameModifiers;
  cheatSheetsOwned: number;
  actionItems?: ShopItemDefinition[];
  cheatSuccessCount: number;
  extraTimeSecondsAdded?: number;
  caughtCheatingThisLesson: boolean;
  onUseCheatSheet: (teacherLooking?: boolean, itemId?: ShopItemId) => void;
  onClassroomInterrupt?: (choice: 'peek' | 'ignore') => void;
  onComplete: (score: number) => void;
}

const GRADE_STEPS = [4, 5, 6, 7, 8, 9, 10] as const;

export function MiniGameHost({
  subject,
  grade,
  language,
  mutator,
  isSummerSchool = false,
  externalPaused,
  onTogglePause,
  modifiers,
  cheatSheetsOwned,
  actionItems,
  cheatSuccessCount,
  extraTimeSecondsAdded = 0,
  caughtCheatingThisLesson,
  onUseCheatSheet,
  onClassroomInterrupt,
  onComplete,
}: MiniGameHostProps) {
  const baseSeconds = getBaseDurationSeconds(subject, isSummerSchool, grade);
  const totalMs = Math.round(baseSeconds * modifiers.timeMultiplier * 1000);

  const [remainingMs, setRemainingMs] = useState(totalMs);
  const [internalPaused, setInternalPaused] = useState(false);
  const paused = externalPaused ?? internalPaused;
  const handleTogglePause = onTogglePause ?? (() => setInternalPaused((p) => !p));
  const [shieldsLeft, setShieldsLeft] = useState(modifiers.mistakeShields);
  const [usedCheatHere, setUsedCheatHere] = useState(false);
  const [liveScore, setLiveScore] = useState(0);
  const [teacherLooking, setTeacherLooking] = useState(false);
  const [interrupt, setInterrupt] = useState<'note' | 'announcement' | null>(null);
  const [rushBonus, setRushBonus] = useState(0);
  const [actionFeedback, setActionFeedback] = useState<ActionFeedbackKind | null>(null);
  const secondsLeft = Math.ceil(remainingMs / 1000);
  const isFinalSprint = remainingMs > 0 && secondsLeft <= 5;

  const remainingMsRef = useRef(totalMs);
  const latestScoreRef = useRef(0);
  const completedRef = useRef(false);
  const lastSecRef = useRef(Math.ceil(totalMs / 1000));
  const lastGradeRef = useRef(4);
  const interruptFiredRef = useRef(false);
  const rushBonusRef = useRef(0);
  const teacherLookingRef = useRef(false);
  const feedbackTimerRef = useRef<number | null>(null);
  const prevExtraTimeRef = useRef(extraTimeSecondsAdded);

  const availableActionItems: ShopItemDefinition[] = actionItems
    ? actionItems
    : cheatSheetsOwned > 0
      ? [
          {
            id: 'item_cheat_sheet',
            type: 'consumable',
            cost: 16,
            assetId: 'item_cheat_sheet',
            inGameAction: {
              type: 'skip_question',
              baseCatchChance: 0.22,
              lowRepThreshold: 30,
              lowRepCatchChance: 0.38,
              caughtTeacherRepDelta: -25,
            },
          },
        ]
      : [];

  const primaryActionItem = availableActionItems[0];

  const triggerActionFeedback = useCallback((kind: ActionFeedbackKind) => {
    setActionFeedback(kind);
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = window.setTimeout(() => {
      setActionFeedback(null);
      feedbackTimerRef.current = null;
    }, 380);
  }, []);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (extraTimeSecondsAdded > prevExtraTimeRef.current) {
      const diffSec = extraTimeSecondsAdded - prevExtraTimeRef.current;
      prevExtraTimeRef.current = extraTimeSecondsAdded;
      const next = Math.min(totalMs, remainingMsRef.current + diffSec * 1000);
      remainingMsRef.current = next;
      setRemainingMs(next);
      soundFx.correct();
      triggerActionFeedback('ok');
    }
  }, [extraTimeSecondsAdded, totalMs, triggerActionFeedback]);

  const finishWithScore = useCallback(
    (score: number) => {
      if (completedRef.current) return;
      completedRef.current = true;
      gameMusic.stop();
      onComplete(clamp(score + rushBonusRef.current, 0, 100));
    },
    [onComplete]
  );

  // Adaptive soundtrack: starts with the subject theme, follows pause and
  // switches intensity during FEVER and the final five seconds.
  useEffect(() => {
    gameMusic.start(SUBJECT_MUSIC_THEME[subject]);
    return () => gameMusic.stop();
  }, [subject]);

  useEffect(() => {
    gameMusic.setPaused(paused);
  }, [paused]);

  useEffect(() => {
    gameMusic.setSprint(isFinalSprint);
  }, [isFinalSprint]);

  const finalSprintSoundRef = useRef(false);
  useEffect(() => {
    if (isFinalSprint && !finalSprintSoundRef.current) {
      finalSprintSoundRef.current = true;
      if (!paused) soundFx.whistle();
    } else if (!isFinalSprint) {
      finalSprintSoundRef.current = false;
    }
  }, [isFinalSprint, paused]);

  // Main countdown timer + final-5s heartbeat + mid-lesson micro-interruption
  useEffect(() => {
    if (paused || completedRef.current) return;
    let last = performance.now();
    const interval = window.setInterval(() => {
      const now = performance.now();
      const dt = now - last;
      last = now;
      const next = Math.max(0, remainingMsRef.current - dt);
      remainingMsRef.current = next;
      setRemainingMs(next);

      const sec = Math.ceil(next / 1000);
      if (sec !== lastSecRef.current) {
        lastSecRef.current = sec;
        if (sec >= 1 && sec <= 5) {
          soundFx.heartbeat();
        }
      }

      if (
        !isSummerSchool &&
        !interruptFiredRef.current &&
        totalMs > 10000 &&
        next <= totalMs * 0.55 &&
        next > 4000
      ) {
        interruptFiredRef.current = true;
        const kind = (grade + Math.floor(next)) % 2 === 0 ? 'note' : 'announcement';
        setInterrupt(kind);
        if (kind === 'announcement') {
          rushBonusRef.current = 5;
          setRushBonus(5);
          soundFx.bell();
        } else {
          soundFx.tap();
        }
      }

      if (next <= 0) {
        window.clearInterval(interval);
        finishWithScore(latestScoreRef.current);
      }
    }, 80);

    return () => window.clearInterval(interval);
  }, [paused, finishWithScore, isSummerSchool, totalMs, grade]);

  // Auto-dismiss classroom interruption after 3.4s
  useEffect(() => {
    if (!interrupt || paused) return;
    const t = window.setTimeout(() => setInterrupt(null), 3400);
    return () => window.clearTimeout(t);
  }, [interrupt, paused]);

  // Teacher Gaze Patrol cycle when in-game action items are available
  useEffect(() => {
    if (paused || isSummerSchool || availableActionItems.length === 0 || usedCheatHere) return;
    let timerId = 0;
    const cycle = () => {
      teacherLookingRef.current = !teacherLookingRef.current;
      setTeacherLooking(teacherLookingRef.current);
      timerId = window.setTimeout(cycle, teacherLookingRef.current ? 2200 : 3400);
    };
    timerId = window.setTimeout(cycle, teacherLookingRef.current ? 1800 : 2800);
    return () => window.clearTimeout(timerId);
  }, [paused, isSummerSchool, availableActionItems.length, usedCheatHere]);

  const handleCheatClick = () => {
    if (usedCheatHere || !primaryActionItem || isSummerSchool || paused) return;
    setUsedCheatHere(true);
    onUseCheatSheet(teacherLookingRef.current, primaryActionItem.id);
  };

  const pct = Math.max(0, Math.min(100, (remainingMs / totalMs) * 100));
  const liveGrade = scoreToGrade(clamp(liveScore + rushBonus, 0, 100));

  const ActiveGame = MINIGAME_REGISTRY[subject];

  const handleConsumeShield = useCallback(() => {
    soundFx.shieldBreak();
    setShieldsLeft((s) => Math.max(0, s - 1));
    triggerActionFeedback('shield');
  }, [triggerActionFeedback]);

  const handleScoreChange = useCallback((score: number) => {
    latestScoreRef.current = score;
    setLiveScore(score);
    const nextGrade = scoreToGrade(clamp(score + rushBonusRef.current, 0, 100));
    if (nextGrade > lastGradeRef.current) {
      lastGradeRef.current = nextGrade;
      soundFx.gradeUp();
    }
  }, []);

  const handleGameComplete = useCallback(
    (score: number) => {
      latestScoreRef.current = score;
      finishWithScore(score);
    },
    [finishWithScore]
  );

  const isEnergyBoost = modifiers.boostVisualStyle === 'energy';
  const boostLabel = modifiers.boostLabelKey
    ? translate(language, modifiers.boostLabelKey)
    : modifiers.boostActiveItemId
      ? translate(language, `items.${modifiers.boostActiveItemId}.name`)
      : '';

  const arenaFeedbackClass =
    actionFeedback === 'ok' || actionFeedback === 'perfect'
      ? styles.arenaOk
      : actionFeedback === 'err'
        ? `${styles.arenaErr} shake-x`
        : actionFeedback === 'shield'
          ? styles.arenaShield
          : '';

  const hasPills = Boolean(
    mutator ||
      shieldsLeft > 0 ||
      modifiers.boostActiveItemId ||
      modifiers.sugarCrashActive ||
      caughtCheatingThisLesson
  );

  const pausePresence = usePresence(paused, 220);
  const showInterrupt = Boolean(interrupt) && !paused;
  const interruptPresence = usePresence(showInterrupt, 210);
  const lastInterruptRef = useRef<'note' | 'announcement' | null>(null);
  if (interrupt) lastInterruptRef.current = interrupt;
  const displayedInterrupt = interrupt ?? lastInterruptRef.current;

  return (
    <div
      className={`${styles.host} no-select`}
      data-music-theme={SUBJECT_MUSIC_THEME[subject]}
      data-final-sprint={isFinalSprint ? 'true' : undefined}
    >
      {interruptPresence.shouldRender && displayedInterrupt && (
        <div
          className={`${styles.interruptBanner} ${
            displayedInterrupt === 'announcement' ? styles.interruptPassive : ''
          } ${interruptPresence.stage === 'exit' ? 'pop-out' : 'pop-in'}`}
        >
          {displayedInterrupt === 'note' ? (
            <>
              <span className={styles.interruptText}>
                <GameArtIcon id="item_cheat_sheet" className="game-art-inline" /> {translate(language, 'ui.interruptNote')}
              </span>
              <div className={styles.interruptActions}>
                <button
                  type="button"
                  className={styles.interruptBtn}
                  onClick={() => {
                    soundFx.click();
                    setInterrupt(null);
                    onClassroomInterrupt?.('peek');
                  }}
                >
                  {translate(language, 'ui.interruptPeek')}
                </button>
                <button
                  type="button"
                  className={styles.interruptBtnGhost}
                  onClick={() => {
                    soundFx.tap();
                    setInterrupt(null);
                    onClassroomInterrupt?.('ignore');
                  }}
                >
                  {translate(language, 'ui.interruptIgnore')}
                </button>
              </div>
            </>
          ) : (
            <span className={styles.interruptText}>
              <GameArtIcon id="chat_icon" className="game-art-inline" /> {translate(language, 'ui.interruptAnnouncement')}
            </span>
          )}
        </div>
      )}

      <div className={styles.topBar}>
        <div className={styles.subjectTitle}>
          <AssetIcon id={getSubjectAssetId(subject, grade)} size="sm" />
          <span>{translate(language, `subjects.${subject}.name`)}</span>
        </div>
        <div className={styles.topRight}>
          {!isSummerSchool && availableActionItems.length > 0 && !usedCheatHere && (
            <span
              className={`${styles.gazePill} ${
                teacherLooking ? styles.gazeDanger : styles.gazeSafe
              }`}
              title={translate(
                language,
                teacherLooking ? 'ui.teacherWatching' : 'ui.teacherWriting'
              )}
            >
              <FunnyScene
                scene={teacherLooking ? 'teacher_patrol_watching' : 'teacher_patrol_writing'}
                size="sm"
              />
            </span>
          )}
          <div
            className={`${styles.timerPill} ${secondsLeft <= 5 ? styles.timerUrgent : ''} ${
              isFinalSprint ? styles.timerSprint : ''
            }`}
          >
            <span key={secondsLeft} className={styles.timerTick}>
              {secondsLeft}
            </span>
            s
          </div>
        </div>
      </div>

      <div className={styles.progressTrack}>
        <div
          className={`${styles.progressFill} ${isFinalSprint ? styles.progressSprint : ''}`}
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className={styles.thermometer} aria-label={translate(language, 'ui.gradeThermometer')}>
        {GRADE_STEPS.map((g) => {
          const isCurrent = g === liveGrade;
          const tierClass = isCurrent
            ? g <= 4
              ? styles.thermoFail
              : g <= 6
                ? styles.thermoWarn
                : g >= 9
                  ? styles.thermoAce
                  : ''
            : '';
          return (
            <span
              key={g}
              className={`${styles.thermoStep} ${
                isCurrent
                  ? `${styles.thermoCurrent} ${tierClass}`
                  : g < liveGrade
                    ? styles.thermoPassed
                    : ''
              }`}
            >
              {g}
            </span>
          );
        })}
      </div>

      {hasPills && (
        <div className={styles.pills}>
          {mutator && (
            <span className={`${styles.pill} ${styles.pillWarn} pop-in`}>
              {translate(language, `mutators.${mutator}.title`)}
            </span>
          )}
          {shieldsLeft > 0 && (
            <span className={`${styles.pill} pop-in`}>
              {translate(language, 'ui.mistakeShieldActive')}
            </span>
          )}
          {modifiers.boostActiveItemId && (
            <span className={`${styles.pill} pop-in`}>
              {translate(language, 'ui.boostArmed', { item: boostLabel })}
            </span>
          )}
          {modifiers.sugarCrashActive && (
            <span className={`${styles.pill} ${styles.pillWarn} pop-in`}>
              <GameArtIcon id="moon_icon" className="game-art-inline" /> {translate(language, 'ui.sugarCrashWarning')}
            </span>
          )}
          {caughtCheatingThisLesson && (
            <span className={`${styles.pill} ${styles.pillDanger} pop-in`}>
              {translate(language, 'ui.caughtCheatingAlert')}
            </span>
          )}
        </div>
      )}

      <div
        className={`card ${styles.arena} ${isEnergyBoost ? styles.arenaBoosted : ''} ${
          modifiers.sugarCrashActive ? styles.arenaCrashed : ''
        } ${arenaFeedbackClass} ${isFinalSprint ? styles.arenaSprint : ''}`}
      >
        {isFinalSprint && !paused && (
          <>
            <span className={styles.sprintLines} aria-hidden="true" />
            <div className={styles.finalSprint} role="status" data-final-sprint="true">
              <GameArtIcon id="badge_sprint" className={styles.finalSprintBadge} />
              <span className={styles.finalSprintLabel}>{translate(language, 'ui.finalSprint')}</span>
              <GameArtIcon id="fx_sparkle" className={styles.finalSprintSparkle} />
            </div>
          </>
        )}
        {actionFeedback && !paused && (
          <div
            className={`${styles.feedbackBadge} ${
              actionFeedback === 'ok' || actionFeedback === 'perfect'
                ? styles.feedbackBadgeOk
                : actionFeedback === 'err'
                  ? styles.feedbackBadgeErr
                  : styles.feedbackBadgeShield
            }`}
            aria-hidden="true"
          >
            {actionFeedback === 'perfect'
              ? `★ ${translate(language, 'ui.perfectHit')}`
              : actionFeedback === 'ok'
                ? '✓'
                : actionFeedback === 'shield'
                  ? <GameArtIcon id="shield_icon" className="game-art-inline" />
                  : '✗'}
          </div>
        )}

        {pausePresence.shouldRender && (
          <div
            className={`${styles.pausedOverlay} ${
              pausePresence.stage === 'exit' ? 'modal-backdrop-exit' : 'modal-backdrop-enter'
            }`}
          >
            <div
              className={`${styles.pausedCard} ${
                pausePresence.stage === 'exit' ? 'modal-card-exit' : 'modal-card-enter'
              }`}
            >
              <h3>{translate(language, 'ui.pausedTitle')}</h3>
              <p>{translate(language, 'ui.pausedHint')}</p>
              <button type="button" className="btn-primary" onClick={handleTogglePause}>
                {translate(language, 'ui.resume')}
              </button>
            </div>
          </div>
        )}

        <div
          className={`${styles.gameLayer} ${paused ? styles.gameLayerPaused : ''}`}
          aria-hidden={paused ? true : undefined}
        >
          <ActiveGame
            grade={grade}
            language={language}
            paused={paused}
            modifiers={{ ...modifiers, mistakeShields: shieldsLeft }}
            cheatSignal={cheatSuccessCount}
            onConsumeShield={handleConsumeShield}
            onActionFeedback={triggerActionFeedback}
            onScoreChange={handleScoreChange}
            onComplete={handleGameComplete}
          />
        </div>
      </div>

      {(!onTogglePause || (!isSummerSchool && primaryActionItem && !usedCheatHere)) && (
        <div className={styles.footerActions}>
          {!onTogglePause && (
            <button
              type="button"
              className="btn-secondary"
              onClick={handleTogglePause}
            >
              {paused ? translate(language, 'ui.resume') : translate(language, 'ui.pause')}
            </button>
          )}

          {!isSummerSchool && primaryActionItem && !usedCheatHere && (
            <button
              type="button"
              className={`${styles.cheatBtn} ${teacherLooking ? styles.cheatRisky : ''}`}
              disabled={paused}
              onClick={handleCheatClick}
            >
              <span>{translate(language, `items.${primaryActionItem.id}.name`)}</span>
              <FunnyScene
                scene={teacherLooking ? 'teacher_patrol_watching' : 'teacher_patrol_writing'}
                size="sm"
              />
            </button>
          )}
        </div>
      )}
    </div>
  );
}

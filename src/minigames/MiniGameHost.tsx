import { useCallback, useEffect, useRef, useState } from 'react';
import { AssetIcon } from '../components/AssetIcon';
import { soundFx } from '../engine/audio';
import { clamp, getSubjectAssetId, scoreToGrade } from '../engine/grading';
import { translate } from '../engine/i18n';
import type { GradeLevel, Language, LessonMutatorId, SubjectId } from '../engine/types';
import styles from './MiniGameHost.module.css';
import { MINIGAME_REGISTRY } from './registry';
import { getBaseDurationSeconds, type MiniGameModifiers } from './types';

interface MiniGameHostProps {
  subject: SubjectId;
  grade: GradeLevel;
  language: Language;
  mutator?: LessonMutatorId;
  isSummerSchool?: boolean;
  externalPaused?: boolean;
  onTogglePause?: () => void;
  modifiers: MiniGameModifiers;
  cheatSheetsOwned: number;
  cheatSuccessCount: number;
  caughtCheatingThisLesson: boolean;
  onUseCheatSheet: (teacherLooking?: boolean) => void;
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
  cheatSuccessCount,
  caughtCheatingThisLesson,
  onUseCheatSheet,
  onClassroomInterrupt,
  onComplete,
}: MiniGameHostProps) {
  const baseSeconds = getBaseDurationSeconds(subject, isSummerSchool);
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

  const remainingMsRef = useRef(totalMs);
  const latestScoreRef = useRef(0);
  const completedRef = useRef(false);
  const lastSecRef = useRef(Math.ceil(totalMs / 1000));
  const lastGradeRef = useRef(4);
  const interruptFiredRef = useRef(false);
  const rushBonusRef = useRef(0);
  const teacherLookingRef = useRef(false);

  const finishWithScore = useCallback(
    (score: number) => {
      if (completedRef.current) return;
      completedRef.current = true;
      soundFx.bell();
      onComplete(clamp(score + rushBonusRef.current, 0, 100));
    },
    [onComplete]
  );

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
        totalMs > 12000 &&
        next <= totalMs * 0.55 &&
        next > 4500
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

  // Teacher Gaze Patrol cycle when cheat sheets are available (preserved across pause/resume)
  useEffect(() => {
    if (paused || isSummerSchool || cheatSheetsOwned <= 0 || usedCheatHere) return;
    let timerId = 0;
    const cycle = () => {
      teacherLookingRef.current = !teacherLookingRef.current;
      setTeacherLooking(teacherLookingRef.current);
      timerId = window.setTimeout(cycle, teacherLookingRef.current ? 2200 : 3400);
    };
    timerId = window.setTimeout(cycle, teacherLookingRef.current ? 1800 : 2800);
    return () => window.clearTimeout(timerId);
  }, [paused, isSummerSchool, cheatSheetsOwned, usedCheatHere]);

  const handleCheatClick = () => {
    if (usedCheatHere || cheatSheetsOwned <= 0 || isSummerSchool || paused) return;
    setUsedCheatHere(true);
    onUseCheatSheet(teacherLookingRef.current);
  };

  const secondsLeft = Math.ceil(remainingMs / 1000);
  const pct = Math.max(0, Math.min(100, (remainingMs / totalMs) * 100));
  const liveGrade = scoreToGrade(clamp(liveScore + rushBonus, 0, 100));

  const ActiveGame = MINIGAME_REGISTRY[subject];

  const handleConsumeShield = useCallback(() => {
    soundFx.shieldBreak();
    setShieldsLeft((s) => Math.max(0, s - 1));
  }, []);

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

  return (
    <div className={`${styles.host} no-select`}>
      <div className={styles.topBar}>
        <div className={styles.subjectTitle}>
          <AssetIcon id={getSubjectAssetId(subject, grade)} size="sm" />
          <span>{translate(language, `subjects.${subject}.name`)}</span>
        </div>
        <div className={styles.topRight}>
          {!isSummerSchool && cheatSheetsOwned > 0 && !usedCheatHere && (
            <span
              className={`${styles.gazePill} ${
                teacherLooking ? styles.gazeDanger : styles.gazeSafe
              }`}
              title={translate(
                language,
                teacherLooking ? 'ui.teacherWatching' : 'ui.teacherWriting'
              )}
            >
              {teacherLooking ? '👀' : '🧑‍🏫✏️'}
            </span>
          )}
          <div className={`${styles.timerPill} ${secondsLeft <= 5 ? styles.timerUrgent : ''}`}>
            {secondsLeft}s
          </div>
        </div>
      </div>

      <div className={styles.progressTrack}>
        <div className={styles.progressFill} style={{ width: `${pct}%` }} />
      </div>

      <div className={styles.thermometer} aria-label={translate(language, 'ui.gradeThermometer')}>
        {GRADE_STEPS.map((g) => (
          <span
            key={g}
            className={`${styles.thermoStep} ${
              g === liveGrade
                ? styles.thermoCurrent
                : g < liveGrade
                  ? styles.thermoPassed
                  : ''
            }`}
          >
            {g}
          </span>
        ))}
      </div>

      <div className={styles.pills}>
        {mutator && (
          <span className={`${styles.pill} ${styles.pillWarn}`}>
            {translate(language, `mutators.${mutator}.title`)}
          </span>
        )}
        {shieldsLeft > 0 && (
          <span className={styles.pill}>
            {translate(language, 'ui.mistakeShieldActive')}
          </span>
        )}
        {modifiers.boostActiveItemId && (
          <span className={styles.pill}>
            {translate(language, 'ui.boostArmed', { item: boostLabel })}
          </span>
        )}
        {modifiers.sugarCrashActive && (
          <span className={`${styles.pill} ${styles.pillWarn}`}>
            💤 {translate(language, 'ui.sugarCrashWarning')}
          </span>
        )}
        {caughtCheatingThisLesson && (
          <span className={`${styles.pill} ${styles.pillDanger}`}>
            {translate(language, 'ui.caughtCheatingAlert')}
          </span>
        )}
      </div>

      <div
        className={`card ${styles.arena} ${isEnergyBoost ? styles.arenaBoosted : ''} ${
          modifiers.sugarCrashActive ? styles.arenaCrashed : ''
        }`}
      >
        {interrupt && !paused && (
          <div className={`${styles.interruptBanner} pop-in`}>
            {interrupt === 'note' ? (
              <>
                <span className={styles.interruptText}>
                  📩 {translate(language, 'ui.interruptNote')}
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
                📢 {translate(language, 'ui.interruptAnnouncement')}
              </span>
            )}
          </div>
        )}

        {paused && (
          <div className={styles.pausedCard}>
            <h3>{translate(language, 'ui.pausedTitle')}</h3>
            <p>{translate(language, 'ui.pausedHint')}</p>
            <button type="button" className="btn-primary" onClick={handleTogglePause}>
              {translate(language, 'ui.resume')}
            </button>
          </div>
        )}

        <div className={`${styles.gameLayer} ${paused ? styles.hidden : ''}`}>
          <ActiveGame
            grade={grade}
            language={language}
            paused={paused}
            modifiers={{ ...modifiers, mistakeShields: shieldsLeft }}
            cheatSignal={cheatSuccessCount}
            onConsumeShield={handleConsumeShield}
            onScoreChange={handleScoreChange}
            onComplete={handleGameComplete}
          />
        </div>
      </div>

      {(!onTogglePause || (!isSummerSchool && cheatSheetsOwned > 0 && !usedCheatHere)) && (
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

          {!isSummerSchool && cheatSheetsOwned > 0 && !usedCheatHere && (
            <button
              type="button"
              className={`${styles.cheatBtn} ${teacherLooking ? styles.cheatRisky : ''}`}
              disabled={paused}
              onClick={handleCheatClick}
            >
              {translate(language, 'ui.cheatSheetButton')}{' '}
              {teacherLooking ? '👀' : '🧑‍🏫✏️'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

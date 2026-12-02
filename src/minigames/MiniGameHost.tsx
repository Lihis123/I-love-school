import { useCallback, useEffect, useRef, useState } from 'react';
import { AssetIcon } from '../components/AssetIcon';
import { soundFx } from '../engine/audio';
import { getSubjectAssetId } from '../engine/grading';
import { translate } from '../engine/i18n';
import type { GradeLevel, Language, SubjectId } from '../engine/types';
import { HomeEcChemGame } from './HomeEcChemGame';
import { LanguageGame } from './LanguageGame';
import { MathGame } from './MathGame';
import { MemoryGame } from './MemoryGame';
import styles from './MiniGameHost.module.css';
import { PeGame } from './PeGame';
import { getBaseDurationSeconds, type MiniGameModifiers } from './types';

interface MiniGameHostProps {
  subject: SubjectId;
  grade: GradeLevel;
  language: Language;
  isSummerSchool?: boolean;
  modifiers: MiniGameModifiers;
  cheatSheetsOwned: number;
  caughtCheatingThisGrade: boolean;
  onUseCheatSheet: () => void;
  onComplete: (score: number) => void;
}

export function MiniGameHost({
  subject,
  grade,
  language,
  isSummerSchool = false,
  modifiers,
  cheatSheetsOwned,
  caughtCheatingThisGrade,
  onUseCheatSheet,
  onComplete,
}: MiniGameHostProps) {
  const baseSeconds = getBaseDurationSeconds(subject, isSummerSchool);
  const totalMs = Math.round(baseSeconds * modifiers.timeMultiplier * 1000);

  const [remainingMs, setRemainingMs] = useState(totalMs);
  const [paused, setPaused] = useState(false);
  const [shieldsLeft, setShieldsLeft] = useState(modifiers.mistakeShields);
  const [cheatSignal, setCheatSignal] = useState(0);
  const [usedCheatHere, setUsedCheatHere] = useState(false);

  const latestScoreRef = useRef(0);
  const completedRef = useRef(false);

  const finishWithScore = useCallback(
    (score: number) => {
      if (completedRef.current) return;
      completedRef.current = true;
      soundFx.bell();
      onComplete(score);
    },
    [onComplete]
  );

  useEffect(() => {
    if (paused || completedRef.current) return;
    let last = performance.now();
    const interval = window.setInterval(() => {
      const now = performance.now();
      const dt = now - last;
      last = now;
      setRemainingMs((prev) => {
        const next = prev - dt;
        if (next <= 0) {
          window.clearInterval(interval);
          finishWithScore(latestScoreRef.current);
          return 0;
        }
        return next;
      });
    }, 80);

    return () => window.clearInterval(interval);
  }, [paused, finishWithScore]);

  const handleCheatClick = () => {
    if (usedCheatHere || cheatSheetsOwned <= 0 || isSummerSchool) return;
    setUsedCheatHere(true);
    onUseCheatSheet();
    setCheatSignal((s) => s + 1);
  };

  const secondsLeft = Math.ceil(remainingMs / 1000);
  const pct = Math.max(0, Math.min(100, (remainingMs / totalMs) * 100));

  const gameProps = {
    grade,
    language,
    paused,
    modifiers: { ...modifiers, mistakeShields: shieldsLeft },
    cheatSignal,
    onConsumeShield: () => setShieldsLeft((s) => Math.max(0, s - 1)),
    onScoreChange: (score: number) => {
      latestScoreRef.current = score;
    },
    onComplete: (score: number) => {
      latestScoreRef.current = score;
      finishWithScore(score);
    },
  };

  return (
    <div className={`${styles.host} no-select`}>
      <div className={styles.topBar}>
        <div className={styles.subjectTitle}>
          <AssetIcon id={getSubjectAssetId(subject, grade)} size="sm" />
          <span>{translate(language, `subjects.${subject}.name`)}</span>
        </div>
        <div className={`${styles.timerPill} ${secondsLeft <= 5 ? styles.timerUrgent : ''}`}>
          {secondsLeft}s
        </div>
      </div>

      <div className={styles.progressTrack}>
        <div className={styles.progressFill} style={{ width: `${pct}%` }} />
      </div>

      <div className={styles.pills}>
        {shieldsLeft > 0 && (
          <span className={styles.pill}>
            {translate(language, 'ui.mistakeShieldActive')}
          </span>
        )}
        {modifiers.energyDrinkActive && (
          <span className={styles.pill}>{translate(language, 'ui.energyDrinkArmed')}</span>
        )}
        {modifiers.sugarCrashActive && (
          <span className={`${styles.pill} ${styles.pillWarn}`}>
            {translate(language, 'ui.sugarCrashWarning')}
          </span>
        )}
        {caughtCheatingThisGrade && (
          <span className={`${styles.pill} ${styles.pillDanger}`}>
            {translate(language, 'ui.caughtCheatingAlert')}
          </span>
        )}
      </div>

      <div className={`card ${styles.arena}`}>
        {paused ? (
          <div className={styles.pausedCard}>
            <h3>{translate(language, 'ui.pausedTitle')}</h3>
            <p>{translate(language, 'ui.pausedHint')}</p>
            <button type="button" className="btn-primary" onClick={() => setPaused(false)}>
              {translate(language, 'ui.resume')}
            </button>
          </div>
        ) : (
          <>
            {subject === 'math' && <MathGame {...gameProps} />}
            {subject === 'language' && <LanguageGame {...gameProps} />}
            {subject === 'pe' && <PeGame {...gameProps} />}
            {subject === 'memory' && <MemoryGame {...gameProps} />}
            {subject === 'homeEcChem' && <HomeEcChemGame {...gameProps} />}
          </>
        )}
      </div>

      <div className={styles.footerActions}>
        <button
          type="button"
          className="btn-secondary"
          onClick={() => setPaused((p) => !p)}
        >
          {paused ? translate(language, 'ui.resume') : translate(language, 'ui.pause')}
        </button>

        {!isSummerSchool && cheatSheetsOwned > 0 && !usedCheatHere && (
          <button
            type="button"
            className={styles.cheatBtn}
            onClick={handleCheatClick}
          >
            {translate(language, 'ui.cheatSheetButton')}
          </button>
        )}
      </div>
    </div>
  );
}

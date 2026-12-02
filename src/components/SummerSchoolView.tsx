import { useEffect, useState } from 'react';
import { soundFx } from '../engine/audio';
import { translate } from '../engine/i18n';
import type { GradeLevel, Language, SubjectId } from '../engine/types';
import { MiniGameHost } from '../minigames/MiniGameHost';
import { AssetIcon } from './AssetIcon';
import { EnvironmentStage } from './EnvironmentStage';
import { FunnyScene } from './FunnyScene';
import styles from './SummerSchoolView.module.css';

interface SummerSchoolViewProps {
  mode: 'summer' | 'held_back';
  grade: GradeLevel;
  subject?: SubjectId;
  language: Language;
  paused?: boolean;
  onTogglePause?: () => void;
  onResolveSummer: (score: number) => void;
  onAcknowledgeHeldBack: () => void;
}

export function SummerSchoolView({
  mode,
  grade,
  subject = 'math_early',
  language,
  paused = false,
  onTogglePause,
  onResolveSummer,
  onAcknowledgeHeldBack,
}: SummerSchoolViewProps) {
  const [testing, setTesting] = useState(false);
  const [countdown, setCountdown] = useState(3);

  useEffect(() => {
    if (mode !== 'summer' || testing || paused) return;
    if (countdown <= 0) {
      soundFx.bell();
      setTesting(true);
      return;
    }
    soundFx.tick();
    const t = window.setTimeout(() => setCountdown((c) => c - 1), 850);
    return () => window.clearTimeout(t);
  }, [mode, testing, paused, countdown]);

  if (mode === 'held_back') {
    return (
      <div className={styles.wrap}>
        <EnvironmentStage environment="summer_classroom" playerMood="stressed" />
        <div className={`card ${styles.cardBox}`}>
          <FunnyScene scene="grade_fail" size="lg" />
          <h2>{translate(language, 'ui.heldBackTitle')}</h2>
          <p>{translate(language, 'ui.heldBackDesc', { grade })}</p>
        </div>
        <button type="button" className="btn-primary" onClick={onAcknowledgeHeldBack}>
          {translate(language, 'ui.repeatGradeBtn', { grade })}
        </button>
      </div>
    );
  }

  if (testing) {
    return (
      <MiniGameHost
        subject={subject}
        grade={grade}
        language={language}
        isSummerSchool
        externalPaused={paused}
        onTogglePause={onTogglePause}
        modifiers={{
          timeMultiplier: 1,
          zoneMultiplier: 1,
          mistakeShields: 0,
          scoreBonus: 0,
          sugarCrashActive: false,
        }}
        cheatSheetsOwned={0}
        cheatSuccessCount={0}
        caughtCheatingThisLesson={false}
        onUseCheatSheet={() => {}}
        onComplete={(score) => {
          setTesting(false);
          onResolveSummer(score);
        }}
      />
    );
  }

  return (
    <div className={styles.wrap}>
      <EnvironmentStage environment="summer_classroom" playerMood="tired" />
      <div className={`card ${styles.cardBox}`}>
        <AssetIcon id="summer_school" size="xl" />
        <h2>{translate(language, 'ui.summerSchoolTitle')}</h2>
        <p>
          {translate(language, 'ui.summerSchoolDesc', {
            subject: translate(language, `subjects.${subject}.name`),
          })}
        </p>
      </div>
      <button
        type="button"
        className={`card ${styles.countdownCard}`}
        onClick={() => {
          soundFx.bell();
          setTesting(true);
        }}
      >
        <span className={styles.countdownLabel}>
          {translate(language, 'ui.examStartingLabel')}
        </span>
        <span key={countdown} className={`${styles.countdownNum} pop-in`}>
          {Math.max(1, countdown)}
        </span>
      </button>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { soundFx } from '../engine/audio';
import { translate } from '../engine/i18n';
import type { CharacterProfile, GradeLevel, Language, SubjectId } from '../engine/types';
import { MiniGameHost } from '../minigames/MiniGameHost';
import { AssetIcon } from './AssetIcon';
import { FunnyScene } from './FunnyScene';
import { ViewTransition } from './ViewTransition';
import styles from './SummerSchoolView.module.css';

interface SummerSchoolViewProps {
  mode: 'summer' | 'held_back';
  grade: GradeLevel;
  subject?: SubjectId;
  language: Language;
  character?: CharacterProfile;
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
  character,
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

  const subKey =
    mode === 'held_back' ? 'held_back' : testing ? 'testing' : 'countdown';

  return (
    <ViewTransition
      transitionKey={subKey}
      kind={testing ? 'zoom-in' : 'fade-slide'}
      style={{ flex: 1, display: 'flex', flexDirection: 'column' }}
    >
      {mode === 'held_back' ? (
        <div className={styles.wrap}>
          <div className={`card pop-in ${styles.cardBox}`}>
            <FunnyScene scene="grade_fail" character={character} size="md" />
            <h2>{translate(language, 'ui.heldBackTitle')}</h2>
            <p>{translate(language, 'ui.heldBackDesc', { grade })}</p>
          </div>
          <button
            type="button"
            className="btn-primary card-rise"
            onClick={onAcknowledgeHeldBack}
          >
            {translate(language, 'ui.repeatGradeBtn', { grade })}
          </button>
        </div>
      ) : testing ? (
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
      ) : (
        <div className={styles.wrap}>
          <div className={`card card-rise ${styles.cardBox}`}>
            <AssetIcon id="summer_school" size="lg" />
            <h2>{translate(language, 'ui.summerSchoolTitle')}</h2>
            <p>
              {translate(language, 'ui.summerSchoolDesc', {
                subject: translate(language, `subjects.${subject}.name`),
              })}
            </p>
          </div>
          <button
            type="button"
            className={`card card-rise ${styles.countdownCard}`}
            style={{ animationDelay: '70ms' }}
            onClick={() => {
              soundFx.bell();
              setTesting(true);
            }}
          >
            <div className={styles.countdownRow}>
              <span className={styles.countdownLabel}>
                {translate(language, 'ui.examStartingLabel')}
              </span>
              <span key={countdown} className={`${styles.countdownNum} pop-in`}>
                {Math.max(1, countdown)}
              </span>
            </div>
          </button>
        </div>
      )}
    </ViewTransition>
  );
}

import { useState } from 'react';
import { translate } from '../engine/i18n';
import type { GradeLevel, Language, SubjectId } from '../engine/types';
import { MiniGameHost } from '../minigames/MiniGameHost';
import { AssetIcon } from './AssetIcon';
import styles from './SummerSchoolView.module.css';

interface SummerSchoolViewProps {
  mode: 'summer' | 'held_back';
  grade: GradeLevel;
  subject?: SubjectId;
  language: Language;
  onResolveSummer: (score: number) => void;
  onAcknowledgeHeldBack: () => void;
}

export function SummerSchoolView({
  mode,
  grade,
  subject = 'math',
  language,
  onResolveSummer,
  onAcknowledgeHeldBack,
}: SummerSchoolViewProps) {
  const [testing, setTesting] = useState(false);

  if (mode === 'held_back') {
    return (
      <div className={styles.wrap}>
        <div className={`card ${styles.cardBox}`}>
          <AssetIcon id="held_back" size="xl" />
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
        modifiers={{
          timeMultiplier: 1,
          zoneMultiplier: 1,
          mistakeShields: 0,
          energyDrinkActive: false,
          sugarCrashActive: false,
          calculatorActive: false,
        }}
        cheatSheetsOwned={0}
        caughtCheatingThisGrade={false}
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
      <div className={`card ${styles.cardBox}`}>
        <AssetIcon id="summer_school" size="xl" />
        <h2>{translate(language, 'ui.summerSchoolTitle')}</h2>
        <p>
          {translate(language, 'ui.summerSchoolDesc', {
            subject: translate(language, `subjects.${subject}.name`),
          })}
        </p>
      </div>
      <button type="button" className="btn-primary" onClick={() => setTesting(true)}>
        {translate(language, 'ui.startMakeupTest')}
      </button>
    </div>
  );
}

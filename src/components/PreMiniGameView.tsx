import { useEffect, useState } from 'react';
import { soundFx } from '../engine/audio';
import {
  getPreGameBoostConsumables,
  getSubjectMomentum,
  getToggleableGearForSubject,
  isGearActiveForSubject,
} from '../engine/economy';
import { getSeasonFromRun, getSubjectEnvironment } from '../engine/environments';
import { getSchoolPhase, getSubjectAssetId } from '../engine/grading';
import { translate } from '../engine/i18n';
import type {
  ConsumableItemId,
  GearItemId,
  Language,
  LessonMutatorId,
  RunState,
  SubjectId,
} from '../engine/types';
import { AssetIcon } from './AssetIcon';
import { EnvironmentStage } from './EnvironmentStage';
import { FunnyScene } from './FunnyScene';
import styles from './PreMiniGameView.module.css';

interface PreMiniGameViewProps {
  run: RunState;
  subject: SubjectId;
  mutator?: LessonMutatorId;
  language: Language;
  paused?: boolean;
  onToggleGear: (itemId: GearItemId) => void;
  onUseConsumable: (id: ConsumableItemId) => void;
  onStart: () => void;
}

export function PreMiniGameView({
  run,
  subject,
  mutator,
  language,
  paused = false,
  onToggleGear,
  onUseConsumable,
  onStart,
}: PreMiniGameViewProps) {
  const toggleableGear = getToggleableGearForSubject(run.ownedGear, subject);
  const boostConsumables = getPreGameBoostConsumables(run.consumables);
  const momentum = getSubjectMomentum(run.history, subject);
  const [countdown, setCountdown] = useState(3);

  useEffect(() => {
    if (paused) return;
    if (countdown <= 0) {
      soundFx.bell();
      onStart();
      return;
    }
    soundFx.tick();
    const timer = window.setTimeout(() => {
      setCountdown((c) => c - 1);
    }, 800);
    return () => window.clearTimeout(timer);
  }, [countdown, paused, onStart]);

  const boostName = run.activeBoostNext
    ? translate(
        language,
        run.activeBoostNext.labelKey ?? `items.${run.activeBoostNext.itemId}.name`
      )
    : '';

  return (
    <div className={styles.wrap}>
      <EnvironmentStage
        environment={getSubjectEnvironment(subject)}
        schoolPhase={getSchoolPhase(run.grade)}
        season={getSeasonFromRun(run)}
        seating={run.gradeState.seating ?? 'middle'}
        mutator={mutator}
        playerMood={run.pendingCrash ? 'tired' : run.activeBoostNext ? 'boosted' : 'focus'}
      />

      <div className={`card ${styles.subjectCard}`}>
        <AssetIcon id={getSubjectAssetId(subject, run.grade)} size="lg" />
        <div className={styles.subjectText}>
          <h2>{translate(language, `subjects.${subject}.name`)}</h2>
          <p>{translate(language, `subjects.${subject}.hint`)}</p>
        </div>
      </div>

      <button
        type="button"
        className={`card ${styles.countdownCard}`}
        onClick={() => {
          soundFx.bell();
          onStart();
        }}
        aria-label={translate(language, 'ui.startingIn', { seconds: Math.max(1, countdown) })}
      >
        <div className={styles.countdownLabel}>
          {translate(language, 'ui.lessonStartingLabel')}
        </div>
        <div key={countdown} className={`${styles.countdownNum} pop-in`}>
          {Math.max(1, countdown)}
        </div>
        <div className={styles.countdownTrack}>
          <div
            className={styles.countdownFill}
            style={{ width: `${(Math.max(0, countdown) / 3) * 100}%` }}
          />
        </div>
      </button>

      {mutator && (
        <div className={`card pop-in ${styles.mutatorCard}`}>
          <p className={styles.mutatorTitle}>
            {translate(language, `mutators.${mutator}.title`)}
          </p>
          <p className={styles.mutatorDesc}>
            {translate(language, `mutators.${mutator}.desc`)}
          </p>
        </div>
      )}

      {momentum && (
        <div className="card">
          <p className={momentum === 'star' ? styles.safe : styles.warn}>
            {translate(language, `ui.momentum.${momentum}`)}
          </p>
        </div>
      )}

      {run.pendingCrash && (
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <FunnyScene scene="sugar_crash" size="sm" />
          <p className={styles.warn}>{translate(language, 'ui.sugarCrashWarning')}</p>
        </div>
      )}

      {toggleableGear.map(({ item, mod }) => {
        const maxRiskGrade = mod.toggleableUntilGrade ?? 0;
        const isRisky = run.grade <= maxRiskGrade;
        const isOn = isGearActiveForSubject(item.id, mod, run.grade, run.gearToggles);
        const itemName = translate(language, `items.${item.id}.name`);

        return (
          <div key={item.id} className={`card ${styles.optionBox}`}>
            <div className={styles.toggleRow}>
              <span className={styles.itemLabel}>
                {translate(language, 'ui.gearToggleLabel', { item: itemName })}
              </span>
              {isRisky ? (
                <button
                  type="button"
                  className={isOn ? 'btn-primary' : 'btn-secondary'}
                  onClick={() => onToggleGear(item.id)}
                >
                  {isOn ? translate(language, 'ui.on') : translate(language, 'ui.off')}
                </button>
              ) : (
                <span className={styles.safe}>{translate(language, 'ui.on')}</span>
              )}
            </div>
            <p className={isRisky ? styles.warn : styles.safe}>
              {isRisky
                ? translate(language, 'ui.gearRiskWarning', {
                    maxGrade: maxRiskGrade,
                  })
                : translate(language, 'ui.gearSafeNote')}
            </p>
          </div>
        );
      })}

      {run.activeBoostNext ? (
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <FunnyScene
            scene={run.activeBoostNext.visualStyle === 'energy' ? 'sugar_rush' : 'grade_ace'}
            size="sm"
          />
          <p className={styles.safe}>
            {translate(language, 'ui.boostArmed', {
              item: boostName,
            })}
          </p>
        </div>
      ) : (
        boostConsumables.map((item) => (
          <button
            key={item.id}
            type="button"
            className="btn-secondary"
            onClick={() => onUseConsumable(item.id)}
          >
            {translate(language, 'ui.activateBoost', {
              item: translate(language, `items.${item.id}.name`),
            })}
          </button>
        ))
      )}
    </div>
  );
}

import {
  getPreGameBoostConsumables,
  getToggleableGearForSubject,
  isGearActiveForSubject,
} from '../engine/economy';
import { getSubjectAssetId } from '../engine/grading';
import { translate } from '../engine/i18n';
import type {
  ConsumableItemId,
  GearItemId,
  Language,
  RunState,
  SubjectId,
} from '../engine/types';
import { AssetIcon } from './AssetIcon';
import styles from './PreMiniGameView.module.css';

interface PreMiniGameViewProps {
  run: RunState;
  subject: SubjectId;
  language: Language;
  onToggleGear: (itemId: GearItemId) => void;
  onUseConsumable: (id: ConsumableItemId) => void;
  onStart: () => void;
}

export function PreMiniGameView({
  run,
  subject,
  language,
  onToggleGear,
  onUseConsumable,
  onStart,
}: PreMiniGameViewProps) {
  const toggleableGear = getToggleableGearForSubject(run.ownedGear, subject);
  const boostConsumables = getPreGameBoostConsumables(run.consumables);

  return (
    <div className={styles.wrap}>
      <div className={`card ${styles.subjectCard}`}>
        <AssetIcon id={getSubjectAssetId(subject, run.grade)} size="lg" />
        <div className={styles.subjectText}>
          <h2>{translate(language, `subjects.${subject}.name`)}</h2>
          <p>{translate(language, `subjects.${subject}.hint`)}</p>
        </div>
      </div>

      {run.pendingCrash && (
        <div className="card">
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
                    chance: Math.round((mod.catchChance ?? 0) * 100),
                  })
                : translate(language, 'ui.gearSafeNote')}
            </p>
          </div>
        );
      })}

      {run.activeBoostNext ? (
        <div className="card">
          <p className={styles.safe}>
            {translate(language, 'ui.boostArmed', {
              item: translate(language, `items.${run.activeBoostNext.itemId}.name`),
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

      <button type="button" className="btn-primary" onClick={onStart}>
        {translate(language, 'ui.startLesson')}
      </button>
    </div>
  );
}

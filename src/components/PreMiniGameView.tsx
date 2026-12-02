import { getSubjectAssetId } from '../engine/grading';
import { translate } from '../engine/i18n';
import type { ConsumableItemId, Language, RunState, SubjectId } from '../engine/types';
import { AssetIcon } from './AssetIcon';
import styles from './PreMiniGameView.module.css';

interface PreMiniGameViewProps {
  run: RunState;
  subject: SubjectId;
  language: Language;
  onToggleCalculator: () => void;
  onUseConsumable: (id: ConsumableItemId) => void;
  onStart: () => void;
}

export function PreMiniGameView({
  run,
  subject,
  language,
  onToggleCalculator,
  onUseConsumable,
  onStart,
}: PreMiniGameViewProps) {
  const hasCalc = subject === 'math' && run.ownedGear.includes('item_calculator');
  const hasEnergyDrink = run.consumables.includes('item_energy_drink');

  return (
    <div className={styles.wrap}>
      <div className={`card ${styles.subjectCard}`}>
        <AssetIcon id={getSubjectAssetId(subject, run.grade)} size="lg" />
        <div className={styles.subjectText}>
          <h2>{translate(language, `subjects.${subject}.name`)}</h2>
          <p>{translate(language, `subjects.${subject}.hint`)}</p>
        </div>
      </div>

      {run.pendingSugarCrash && (
        <div className="card">
          <p className={styles.warn}>{translate(language, 'ui.sugarCrashWarning')}</p>
        </div>
      )}

      {hasCalc && (
        <div className={`card ${styles.optionBox}`}>
          <div className={styles.toggleRow}>
            <span className={styles.itemLabel}>
              {translate(language, 'ui.calculatorToggle')}
            </span>
            {run.grade <= 4 ? (
              <button
                type="button"
                className={run.calculatorEnabled ? 'btn-primary' : 'btn-secondary'}
                onClick={onToggleCalculator}
              >
                {run.calculatorEnabled
                  ? translate(language, 'ui.on')
                  : translate(language, 'ui.off')}
              </button>
            ) : (
              <span className={styles.safe}>{translate(language, 'ui.on')}</span>
            )}
          </div>
          <p className={run.grade <= 4 ? styles.warn : styles.safe}>
            {run.grade <= 4
              ? translate(language, 'ui.calculatorRiskWarning')
              : translate(language, 'ui.calculatorSafeNote')}
          </p>
        </div>
      )}

      {run.energyDrinkActiveNext ? (
        <div className="card">
          <p className={styles.safe}>{translate(language, 'ui.energyDrinkArmed')}</p>
        </div>
      ) : (
        hasEnergyDrink && (
          <button
            type="button"
            className="btn-secondary"
            onClick={() => onUseConsumable('item_energy_drink')}
          >
            {translate(language, 'ui.activateEnergyDrink')}
          </button>
        )
      )}

      <button type="button" className="btn-primary" onClick={onStart}>
        {translate(language, 'ui.startLesson')}
      </button>
    </div>
  );
}

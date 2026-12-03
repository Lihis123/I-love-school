import { soundFx } from '../engine/audio';
import {
  getMaxConsumables,
  isInstantConsumable,
  SEATING_OPTIONS,
} from '../engine/economy';
import { translate } from '../engine/i18n';
import type { ConsumableItemId, Language, RunState, SeatingPosition } from '../engine/types';
import { AssetIcon } from './AssetIcon';
import styles from './GradeIntroView.module.css';

interface GradeIntroViewProps {
  run: RunState;
  language: Language;
  onSelectSeating: (seating: SeatingPosition) => void;
  onBeginYear: () => void;
  onUseConsumable: (id: ConsumableItemId) => void;
}

export function GradeIntroView({
  run,
  language,
  onSelectSeating,
  onBeginYear,
  onUseConsumable,
}: GradeIntroViewProps) {
  const maxBelt = getMaxConsumables(run.ownedGear);
  const currentSeating = run.gradeState.seating ?? 'middle';
  const dareId = run.gradeState.dareId;
  const hasInventory = run.ownedGear.length > 0 || run.consumables.length > 0;

  return (
    <div className={styles.wrap}>
      {run.grade === 7 && (
        <div className={styles.ylakouluAlert}>
          {translate(language, 'ui.ylakouluUnlocked')}
        </div>
      )}

      {dareId && (
        <div className={`card ${styles.dareCard}`}>
          <span className={styles.dareHeader}>
            🎯 {translate(language, 'ui.yearlyDareTitle')}:
          </span>{' '}
          <span className={styles.dareDesc}>{translate(language, `dares.${dareId}`)}</span>
        </div>
      )}

      <div className="card">
        <h3 className={styles.sectionTitle}>{translate(language, 'ui.seatingTitle')}</h3>
        <div className={styles.seatingRow}>
          {SEATING_OPTIONS.map((seat) => {
            const active = currentSeating === seat.id;
            return (
              <button
                key={seat.id}
                type="button"
                aria-pressed={active}
                className={`${styles.seatBtn} ${active ? styles.seatActive : ''}`}
                onClick={() => {
                  soundFx.click();
                  onSelectSeating(seat.id);
                }}
              >
                <span className={styles.seatName}>
                  {translate(language, `ui.seating.${seat.id}.name`)}
                </span>
                <span className={styles.seatDesc}>
                  {translate(language, `ui.seating.${seat.id}.desc`)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {hasInventory && (
        <div className={`card ${styles.inventoryCard}`}>
          {run.ownedGear.length > 0 && (
            <div className={styles.invGroup}>
              <h3 className={styles.sectionTitle}>{translate(language, 'ui.ownedGear')}</h3>
              <div className={styles.chipWrap}>
                {run.ownedGear.map((gearId) => (
                  <div key={gearId} className={styles.chip}>
                    <AssetIcon id={gearId} size="sm" />
                    <span className={styles.chipName}>
                      {translate(language, `items.${gearId}.name`)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {run.consumables.length > 0 && (
            <div className={styles.invGroup}>
              <h3 className={styles.sectionTitle}>
                {translate(language, 'ui.consumableBelt', {
                  count: run.consumables.length,
                  max: maxBelt,
                })}
              </h3>
              <div className={styles.chipWrap}>
                {run.consumables.map((consId, idx) => (
                  <div key={`${consId}-${idx}`} className={styles.chip}>
                    <AssetIcon id={consId} size="sm" />
                    <span className={styles.chipName}>
                      {translate(language, `items.${consId}.name`)}
                    </span>
                    {isInstantConsumable(consId) && (
                      <button
                        type="button"
                        className={`btn-secondary ${styles.useBtn}`}
                        onClick={() => onUseConsumable(consId)}
                      >
                        {translate(language, 'ui.continue')}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <button
        type="button"
        className="btn-primary"
        onClick={() => {
          soundFx.bell();
          onBeginYear();
        }}
      >
        {translate(language, 'ui.beginSchoolYear')}
      </button>
    </div>
  );
}

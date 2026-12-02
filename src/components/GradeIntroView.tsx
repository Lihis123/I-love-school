import { soundFx } from '../engine/audio';
import {
  getHallwayRumorKey,
  getMaxConsumables,
  isInstantConsumable,
  SEATING_OPTIONS,
} from '../engine/economy';
import { getSchoolPhase } from '../engine/grading';
import { translate } from '../engine/i18n';
import type { ConsumableItemId, Language, RunState, SeatingPosition } from '../engine/types';
import { AssetIcon } from './AssetIcon';
import { EnvironmentStage } from './EnvironmentStage';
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
  const phase = getSchoolPhase(run.grade);
  const maxBelt = getMaxConsumables(run.ownedGear);
  const currentSeating = run.gradeState.seating ?? 'middle';
  const dareId = run.gradeState.dareId;
  const rumorKey = getHallwayRumorKey(run);

  return (
    <div className={styles.wrap}>
      <EnvironmentStage environment="hallway_lockers" schoolPhase={phase} />

      <div className={`card ${styles.banner}`}>
        <AssetIcon id={`phase_${phase}`} size="lg" />
        <div className={styles.bannerText}>
          <h2>{translate(language, 'ui.gradeLabel', { grade: run.grade })}</h2>
          <p>{translate(language, `ui.${phase}`)}</p>
        </div>
      </div>

      <div className={styles.rumorTicker}>
        <span aria-hidden="true">🗣️</span>
        <span>{translate(language, rumorKey)}</span>
      </div>

      {run.grade === 7 && (
        <div className={styles.ylakouluAlert}>
          {translate(language, 'ui.ylakouluUnlocked')}
        </div>
      )}

      {dareId && (
        <div className={`card ${styles.dareCard}`}>
          <div className={styles.dareHeader}>
            <span>🎯 {translate(language, 'ui.yearlyDareTitle')}</span>
          </div>
          <p className={styles.dareDesc}>{translate(language, `dares.${dareId}`)}</p>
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

      <div className="card">
        <h3 className={styles.sectionTitle}>{translate(language, 'ui.ownedGear')}</h3>
        {run.ownedGear.length === 0 ? (
          <p className={styles.empty}>{translate(language, 'ui.noGearYet')}</p>
        ) : (
          <div className={styles.itemList}>
            {run.ownedGear.map((gearId) => (
              <div key={gearId} className={styles.itemRow}>
                <div className={styles.itemInfo}>
                  <AssetIcon id={gearId} size="sm" />
                  <span className={styles.itemName}>
                    {translate(language, `items.${gearId}.name`)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="card">
        <h3 className={styles.sectionTitle}>
          {translate(language, 'ui.consumableBelt', {
            count: run.consumables.length,
            max: maxBelt,
          })}
        </h3>
        {run.consumables.length === 0 ? (
          <p className={styles.empty}>{translate(language, 'ui.noConsumables')}</p>
        ) : (
          <div className={styles.itemList}>
            {run.consumables.map((consId, idx) => (
              <div key={`${consId}-${idx}`} className={styles.itemRow}>
                <div className={styles.itemInfo}>
                  <AssetIcon id={consId} size="sm" />
                  <span className={styles.itemName}>
                    {translate(language, `items.${consId}.name`)}
                  </span>
                </div>
                {isInstantConsumable(consId) && (
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => onUseConsumable(consId)}
                  >
                    {translate(language, 'ui.continue')}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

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

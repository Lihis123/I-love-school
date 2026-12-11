import { soundFx } from '../engine/audio';
import { getMaxConsumables, isInstantConsumable } from '../engine/economy';
import { getSubjectAssetId } from '../engine/grading';
import { translate } from '../engine/i18n';
import type { ConsumableItemId, Language, RunState } from '../engine/types';
import { AssetIcon } from './AssetIcon';
import { CharacterAvatar } from './CharacterAvatar';
import { GameArtIcon } from './GameArt';
import styles from './GradeIntroView.module.css';

interface GradeIntroViewProps {
  run: RunState;
  language: Language;
  onBeginYear: () => void;
  onUseConsumable: (id: ConsumableItemId) => void;
}

export function GradeIntroView({
  run,
  language,
  onBeginYear,
  onUseConsumable,
}: GradeIntroViewProps) {
  const maxBelt = getMaxConsumables(run.ownedGear);
  const dareId = run.gradeState.dareId;
  const hasInventory = run.ownedGear.length > 0 || run.consumables.length > 0;
  const classes = run.gradeState.campus.scheduledClasses;

  return (
    <div className={styles.wrap}>
      <div
        className="card card-rise"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '8px 12px',
        }}
      >
        <CharacterAvatar character={run.character} expression="happy" size="sm" />
        <div style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 800, fontSize: '0.95rem', lineHeight: 1.2 }}>
            {run.character.name || translate(language, 'character.defaultName')}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
            {translate(language, 'ui.gradeLabel', { grade: run.grade })}
          </div>
        </div>
      </div>

      {run.grade === 7 && (
        <div className={`${styles.ylakouluAlert} pop-in`}>
          {translate(language, 'ui.ylakouluUnlocked')}
        </div>
      )}

      {dareId && (
        <div className={`card card-rise ${styles.dareCard}`}>
          <span className={styles.dareHeader}>
            <GameArtIcon id="target_icon" className="game-art-inline" /> {translate(language, 'ui.yearlyDareTitle')}:
          </span>{' '}
          <span className={styles.dareDesc}>{translate(language, `dares.${dareId}`)}</span>
        </div>
      )}

      <div className="card card-rise" style={{ animationDelay: '45ms' }}>
        <h3 className={styles.sectionTitle}>{translate(language, 'ui.timetableTitle')}</h3>
        <div className={styles.chipWrap}>
          {classes.map((cls, idx) => {
            const node = (
              <div key={`tt-${idx}`} className={styles.chip}>
                <AssetIcon id={getSubjectAssetId(cls.subject, run.grade)} size="sm" />
                <span className={styles.chipName}>
                  {idx + 1}. {translate(language, `subjects.${cls.subject}.name`)}
                </span>
              </div>
            );
            if (idx === 1) {
              return [
                node,
                <div key="tt-recess" className={styles.chip}>
                  <span aria-hidden="true"><GameArtIcon id="tree_icon" className="game-art-icon-sm" /></span>
                  <span className={styles.chipName}>
                    {translate(language, 'periods.RECESS')}
                  </span>
                </div>,
              ];
            }
            if (idx === 2) {
              return [
                node,
                <div key="tt-lunch" className={styles.chip}>
                  <span aria-hidden="true"><GameArtIcon id="lunch_tray" className="game-art-icon-sm" /></span>
                  <span className={styles.chipName}>
                    {translate(language, 'periods.LUNCH')}
                  </span>
                </div>,
              ];
            }
            return node;
          })}
        </div>
      </div>

      {hasInventory && (
        <div
          className={`card card-rise ${styles.inventoryCard}`}
          style={{ animationDelay: '90ms' }}
        >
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

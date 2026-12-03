import { ALL_ENDINGS } from '../engine/endingMatcher';
import { formatDecimal, translate } from '../engine/i18n';
import type { Language, MetaState } from '../engine/types';
import { AssetIcon } from './AssetIcon';
import styles from './CollectionView.module.css';

interface CollectionViewProps {
  meta: MetaState;
  language: Language;
  onBack: () => void;
}

export function CollectionView({ meta, language, onBack }: CollectionViewProps) {
  const unlockedCount = Object.keys(meta.unlockedEndings).length;

  return (
    <div className={styles.wrap}>
      <div className="card">
        <div className={styles.header}>
          <div>
            <h2>
              {translate(language, 'ui.collectionProgress', {
                unlocked: unlockedCount,
                total: ALL_ENDINGS.length,
              })}
            </h2>
            <p className={styles.sub}>
              {translate(language, 'ui.runsCompleted', {
                count: meta.totalRunsCompleted,
              })}
            </p>
          </div>
          <button type="button" className="btn-secondary" onClick={onBack}>
            {translate(language, 'ui.backToMenu')}
          </button>
        </div>
      </div>

      <div className={styles.list}>
        {ALL_ENDINGS.map((ending, idx) => {
          const entry = meta.unlockedEndings[ending.id];
          const isUnlocked = Boolean(entry);

          return (
            <div
              key={ending.id}
              className={`card card-rise ${styles.cardRow} ${isUnlocked ? '' : styles.locked}`}
              style={{ animationDelay: `${Math.min(idx, 8) * 35}ms` }}
            >
              <AssetIcon
                id={isUnlocked ? ending.assetId : 'locked_ending'}
                size="md"
              />
              <div className={styles.meta}>
                <h3>
                  {isUnlocked
                    ? translate(language, `endings.${ending.id}.title`)
                    : '???'}
                </h3>
                {isUnlocked && entry ? (
                  <>
                    <p>
                      {translate(language, 'ui.bestGpaLabel', {
                        gpa: formatDecimal(entry.bestGPA, language, 2),
                      })}
                    </p>
                    <p>
                      {translate(language, 'ui.unlockedOn', {
                        date: entry.unlockedAt.slice(0, 10),
                      })}
                    </p>
                  </>
                ) : (
                  <p>
                    {translate(language, 'ui.lockedEndingHint', {
                      hint: translate(language, `endings.${ending.id}.hint`),
                    })}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

import { getHustleMultiplier } from '../engine/economy';
import { translate } from '../engine/i18n';
import type { GearItemId, HustleId, Language } from '../engine/types';
import { AssetIcon } from './AssetIcon';
import styles from './RecessHustleView.module.css';

interface RecessHustleViewProps {
  classRep: number;
  ownedGear: GearItemId[];
  language: Language;
  onSelectHustle: (id: HustleId) => void;
}

export function RecessHustleView({
  classRep,
  ownedGear,
  language,
  onSelectHustle,
}: RecessHustleViewProps) {
  const mult = getHustleMultiplier(ownedGear);
  const canStickers = classRep >= 75;

  return (
    <div className={styles.wrap}>
      <div className="card">
        <div className={styles.header}>
          <AssetIcon id="hustle_recess" size="lg" />
          <div>
            <h2>{translate(language, 'ui.recessTitle')}</h2>
          </div>
        </div>
        <p className={styles.sub}>{translate(language, 'ui.recessSubtitle')}</p>
        {ownedGear.includes('item_backpack') && (
          <p className={styles.bonus}>{translate(language, 'ui.recessBackpackBonus')}</p>
        )}
      </div>

      <div className={styles.list}>
        <button
          type="button"
          className={styles.hustleBtn}
          onClick={() => onSelectHustle('hustle_candy')}
        >
          <span className={styles.hustleTitle}>{translate(language, 'ui.hustleCandy')}</span>
          <span className={styles.hustleDesc}>
            {translate(language, 'ui.hustleCandyDesc', {
              credits: Math.round(15 * mult),
            })}
          </span>
        </button>

        <button
          type="button"
          className={styles.hustleBtn}
          onClick={() => onSelectHustle('hustle_homework')}
        >
          <span className={styles.hustleTitle}>{translate(language, 'ui.hustleHomework')}</span>
          <span className={styles.hustleDesc}>
            {translate(language, 'ui.hustleHomeworkDesc', {
              credits: Math.round(25 * mult),
            })}
          </span>
        </button>

        <button
          type="button"
          className={styles.hustleBtn}
          disabled={!canStickers}
          onClick={() => onSelectHustle('hustle_stickers')}
        >
          <span className={styles.hustleTitle}>{translate(language, 'ui.hustleStickers')}</span>
          <span className={styles.hustleDesc}>
            {canStickers
              ? translate(language, 'ui.hustleStickersDesc', {
                  credits: Math.round(35 * mult),
                })
              : translate(language, 'ui.hustleStickersLocked')}
          </span>
        </button>

        <button
          type="button"
          className={styles.hustleBtn}
          onClick={() => onSelectHustle('hustle_skip')}
        >
          <span className={styles.hustleTitle}>{translate(language, 'ui.hustleSkip')}</span>
          <span className={styles.hustleDesc}>{translate(language, 'ui.hustleSkipDesc')}</span>
        </button>
      </div>
    </div>
  );
}

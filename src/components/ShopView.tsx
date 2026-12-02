import { useMemo } from 'react';
import { getMaxConsumables, getShopRotation, isSocialConsumable } from '../engine/economy';
import { translate } from '../engine/i18n';
import type { ConsumableItemId, GearItemId, Language, RunState, ShopItemId } from '../engine/types';
import { AssetIcon } from './AssetIcon';
import styles from './ShopView.module.css';

interface ShopViewProps {
  run: RunState;
  language: Language;
  onBuy: (itemId: ShopItemId) => void;
  onNextGrade: () => void;
}

export function ShopView({ run, language, onBuy, onNextGrade }: ShopViewProps) {
  const maxBelt = getMaxConsumables(run.ownedGear);
  const beltFull = run.consumables.length >= maxBelt;

  const rotation = useMemo(
    () => getShopRotation(run.ownedGear, run.rngSeed).items,
    // Keep stable per shop visit while updating if gear is bought
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [run.grade, run.history.gradeRecords.length]
  );

  return (
    <div className={styles.wrap}>
      <div className="card">
        <div className={styles.header}>
          <AssetIcon id="shop_cart" size="lg" />
          <div>
            <h2>{translate(language, 'ui.shopTitle')}</h2>
            <p>{translate(language, 'ui.shopSubtitle')}</p>
          </div>
        </div>
        <div className={styles.beltInfo}>
          {translate(language, 'ui.consumableBelt', {
            count: run.consumables.length,
            max: maxBelt,
          })}
        </div>
      </div>

      <div className={styles.grid}>
        {rotation.map((item) => {
          const isOwned =
            item.type === 'gear' && run.ownedGear.includes(item.id as GearItemId);
          const isBeltBlocked =
            item.type === 'consumable' &&
            !isSocialConsumable(item.id as ConsumableItemId) &&
            beltFull;
          const canAfford = run.credits >= item.cost;

          let btnLabel = translate(language, 'ui.buy', { cost: item.cost });
          if (isOwned) btnLabel = translate(language, 'ui.owned');
          else if (isBeltBlocked) btnLabel = translate(language, 'ui.beltFull');
          else if (!canAfford) btnLabel = translate(language, 'ui.notEnoughCredits');

          return (
            <div key={item.id} className={`card ${styles.itemCard}`}>
              <div className={styles.itemTop}>
                <AssetIcon id={item.assetId} size="md" />
                <div className={styles.itemMeta}>
                  <h3>{translate(language, `items.${item.id}.name`)}</h3>
                  <p>{translate(language, `items.${item.id}.desc`)}</p>
                </div>
              </div>
              <button
                type="button"
                className={isOwned || isBeltBlocked || !canAfford ? 'btn-secondary' : 'btn-primary'}
                disabled={isOwned || isBeltBlocked || !canAfford}
                onClick={() => onBuy(item.id)}
              >
                {btnLabel}
              </button>
            </div>
          );
        })}
      </div>

      <button type="button" className="btn-primary" onClick={onNextGrade}>
        {translate(language, 'ui.nextGradeBtn', { grade: run.grade + 1 })}
      </button>
    </div>
  );
}

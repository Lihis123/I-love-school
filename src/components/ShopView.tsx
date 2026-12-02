import { useEffect, useMemo, useRef } from 'react';
import { soundFx } from '../engine/audio';
import { getMaxConsumables, getShopRotation, isInstantConsumable } from '../engine/economy';
import { translate } from '../engine/i18n';
import type { Language, RunState, ShopItemId } from '../engine/types';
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
  const feedback = run.gradeState.lastShopFeedback;
  const prevFeedbackRef = useRef(feedback);

  useEffect(() => {
    if (feedback && feedback !== prevFeedbackRef.current) {
      if (feedback.confiscated) soundFx.busted();
      else soundFx.coin();
    }
    prevFeedbackRef.current = feedback;
  }, [feedback]);

  const rotation = useMemo(
    () => getShopRotation(run.ownedGear, run.rngSeed).items,
    // Keep shop stock stable during the current between-grade visit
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

      {feedback && (
        <div
          key={`${feedback.itemId}-${run.credits}`}
          className={`card ${feedback.confiscated ? 'shake-x' : 'pop-in'}`}
          style={{
            background: feedback.confiscated
              ? 'var(--accent-danger-bg)'
              : 'var(--accent-success-bg)',
            color: feedback.confiscated
              ? 'var(--accent-danger)'
              : 'var(--accent-success)',
            fontWeight: 700,
          }}
        >
          {feedback.confiscated
            ? translate(language, 'ui.shopItemConfiscated', {
                item: translate(language, `items.${feedback.itemId}.name`),
                delta: feedback.teacherRepDelta,
              })
            : translate(language, 'ui.shopItemBought', {
                item: translate(language, `items.${feedback.itemId}.name`),
              })}
        </div>
      )}

      <div className={styles.grid}>
        {rotation.map((item) => {
          const isOwned =
            item.type === 'gear' && run.ownedGear.includes(item.id);
          const isBeltBlocked =
            item.type === 'consumable' &&
            !isInstantConsumable(item.id) &&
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
                className={
                  isOwned || isBeltBlocked || !canAfford ? 'btn-secondary' : 'btn-primary'
                }
                disabled={isOwned || isBeltBlocked || !canAfford}
                onClick={() => onBuy(item.id)}
              >
                {btnLabel}
              </button>
            </div>
          );
        })}
      </div>

      <button
        type="button"
        className="btn-primary"
        onClick={() => {
          soundFx.bell();
          onNextGrade();
        }}
      >
        {translate(language, 'ui.nextGradeBtn', { grade: run.grade + 1 })}
      </button>
    </div>
  );
}

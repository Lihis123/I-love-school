import { useEffect, useRef } from 'react';
import { soundFx } from '../engine/audio';
import {
  getMaxConsumables,
  getShopItem,
  getShopRotation,
  isInstantConsumable,
} from '../engine/economy';
import { translate } from '../engine/i18n';
import type { Language, RunState, ShopItemId } from '../engine/types';
import { AssetIcon } from './AssetIcon';
import { EnvironmentStage } from './EnvironmentStage';
import { FunnyScene } from './FunnyScene';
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

  const offers =
    run.gradeState.shopOffers ??
    getShopRotation(run.ownedGear, run.rngSeed, run.grade).offers;

  return (
    <div className={styles.wrap}>
      <EnvironmentStage
        environment="kiosk_shop"
        playerMood={feedback?.confiscated ? 'busted' : 'happy'}
      />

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
            display: 'flex',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <FunnyScene
            scene={
              feedback.confiscated
                ? 'teacher_angry'
                : feedback.itemId.includes('energy') || feedback.itemId.includes('coffee')
                  ? 'sugar_rush'
                  : feedback.itemId.includes('cheat') || feedback.itemId.includes('note')
                    ? 'sneaky_peek'
                    : 'grade_ace'
            }
            size="md"
          />
          <span>
            {feedback.confiscated
              ? translate(language, 'ui.shopItemConfiscated', {
                  item: translate(language, `items.${feedback.itemId}.name`),
                })
              : translate(language, 'ui.shopItemBought', {
                  item: translate(language, `items.${feedback.itemId}.name`),
                })}
          </span>
        </div>
      )}

      <div className={styles.grid}>
        {offers.map((slot, idx) => {
          const item = getShopItem(slot.itemId);
          const isOwned =
            item.type === 'gear' && run.ownedGear.includes(item.id);
          const isSold = slot.sold;
          const isBeltBlocked =
            item.type === 'consumable' &&
            !isInstantConsumable(item.id) &&
            beltFull;
          const canAfford = run.credits >= item.cost;

          let btnLabel = translate(language, 'ui.buy', { cost: item.cost });
          if (isOwned) btnLabel = translate(language, 'ui.owned');
          else if (isSold) btnLabel = translate(language, 'ui.soldOut');
          else if (isBeltBlocked) btnLabel = translate(language, 'ui.beltFull');
          else if (!canAfford) btnLabel = translate(language, 'ui.notEnoughCredits');

          return (
            <div key={`${item.id}-${idx}`} className={`card ${styles.itemCard}`}>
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
                  isOwned || isSold || isBeltBlocked || !canAfford
                    ? 'btn-secondary'
                    : 'btn-primary'
                }
                disabled={isOwned || isSold || isBeltBlocked || !canAfford}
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

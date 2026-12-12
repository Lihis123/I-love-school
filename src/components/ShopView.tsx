import { useEffect, useRef } from 'react';
import { soundFx } from '../engine/audio';
import {
  getMaxConsumables,
  getShopItem,
  isInstantConsumable,
} from '../engine/economy';
import { translate } from '../engine/i18n';
import type { Language, RunState, ShopItemId, VendorId } from '../engine/types';
import { AssetIcon } from './AssetIcon';
import { FunnyScene } from './FunnyScene';
import { GameArtIcon } from './GameArt';
import styles from './ShopView.module.css';

interface ShopViewProps {
  run: RunState;
  language: Language;
  vendor?: VendorId;
  onBuy: (itemId: ShopItemId, vendor: VendorId) => void;
  onExit?: () => void;
  onNextGrade?: () => void;
}

export function ShopView({
  run,
  language,
  vendor = 'kiosk',
  onBuy,
  onExit,
  onNextGrade,
}: ShopViewProps) {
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

  const campus = run.gradeState.campus;
  const slots =
    vendor === 'shady'
      ? campus.shadyOffers.map((o) => ({
          itemId: o.itemId,
          price: o.price,
          discounted: o.discounted,
          sold: o.sold,
        }))
      : (campus.kioskOffers ?? run.gradeState.shopOffers ?? []).map((o) => ({
          itemId: o.itemId,
          price: getShopItem(o.itemId).cost,
          discounted: false,
          sold: o.sold,
        }));

  const handleClose = onExit ?? onNextGrade ?? (() => {});

  return (
    <div className={styles.wrap}>
      <div className={styles.headerBar}>
        <div className={styles.header}>
          <AssetIcon id={vendor === 'shady' ? 'shady_dealer' : 'shop_cart'} size="sm" />
          <h2>
            {translate(
              language,
              vendor === 'shady' ? 'vendors.shady.title' : 'ui.shopTitle'
            )}
          </h2>
        </div>
        <span className={styles.beltInfo}>
          {translate(language, 'ui.consumableBelt', {
            count: run.consumables.length,
            max: maxBelt,
          })}
          {run.lockerConsumables.length > 0 ? (
            <>
              {' · '}
              <GameArtIcon id="room_lockers" className="game-art-inline" /> {run.lockerConsumables.length}
            </>
          ) : (
            ''
          )}
        </span>
      </div>

      {vendor === 'shady' && (
        <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
          {translate(language, 'vendors.shady.subtitle')}
        </p>
      )}

      {feedback && (
        <div
          key={`${feedback.itemId}-${run.credits}-${feedback.storedInLocker}`}
          className={`card ${styles.feedbackCard} ${feedback.confiscated ? 'shake-x' : 'pop-in'}`}
          style={{
            background: feedback.confiscated
              ? 'var(--accent-danger-bg)'
              : 'var(--accent-success-bg)',
            color: feedback.confiscated
              ? 'var(--accent-danger)'
              : 'var(--accent-success)',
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
            size="sm"
          />
          <span>
            {feedback.confiscated
              ? translate(language, 'ui.shopItemConfiscated', {
                  item: translate(language, `items.${feedback.itemId}.name`),
                })
              : feedback.storedInLocker
                ? translate(language, 'ui.shopItemLocker', {
                    item: translate(language, `items.${feedback.itemId}.name`),
                  })
                : translate(language, 'ui.shopItemBought', {
                    item: translate(language, `items.${feedback.itemId}.name`),
                  })}
          </span>
        </div>
      )}

      <div className={styles.grid}>
        {slots.map((slot, idx) => {
          const item = getShopItem(slot.itemId);
          const isOwned = item.type === 'gear' && run.ownedGear.includes(item.id);
          const isSold = slot.sold;
          const canAfford = run.credits >= slot.price;
          const routesToLocker =
            item.type === 'consumable' && !isInstantConsumable(item.id) && beltFull;

          let btnLabel = translate(language, 'ui.buy', { cost: slot.price });
          if (isOwned) btnLabel = translate(language, 'ui.owned');
          else if (isSold) btnLabel = translate(language, 'ui.soldOut');
          else if (!canAfford) btnLabel = translate(language, 'ui.notEnoughCredits');
          else if (routesToLocker) btnLabel = `${translate(language, 'ui.buy', { cost: slot.price })} →`;

          return (
            <div
              key={`${item.id}-${idx}`}
              className={`card card-rise ${styles.itemCard}`}
              style={{ animationDelay: `${35 + idx * 45}ms` }}
            >
              <div className={styles.itemTop}>
                <AssetIcon id={item.assetId} size="lg" />
                <div className={styles.itemMeta}>
                  <h3>
                    {translate(language, `items.${item.id}.name`)}
                    {slot.discounted && !isOwned && !isSold && (
                      <span
                        style={{
                          marginLeft: 6,
                          fontSize: '0.7rem',
                          color: 'var(--accent-success)',
                          fontWeight: 900,
                        }}
                      >
                        -20%
                      </span>
                    )}
                  </h3>
                  <p>{translate(language, `items.${item.id}.desc`)}</p>
                </div>
              </div>
              <button
                type="button"
                className={`${
                  isOwned || isSold || !canAfford ? 'btn-secondary' : 'btn-primary'
                } ${styles.buyBtn}`}
                disabled={isOwned || isSold || !canAfford}
                onClick={() => onBuy(item.id, vendor)}
              >
                {btnLabel}
              </button>
            </div>
          );
        })}
      </div>

      <button
        type="button"
        className={`btn-primary ${styles.nextBtn}`}
        onClick={() => {
          soundFx.click();
          handleClose();
        }}
      >
        {onExit
          ? translate(language, 'ui.exitRoomBtn')
          : translate(language, 'ui.nextGradeBtn', { grade: run.grade + 1 })}
      </button>
    </div>
  );
}

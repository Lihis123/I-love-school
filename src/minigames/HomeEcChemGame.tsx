import { useCallback, useEffect, useRef, useState } from 'react';
import { AssetIcon } from '../components/AssetIcon';
import { soundFx } from '../engine/audio';
import { translate } from '../engine/i18n';
import type { GradeLevel } from '../engine/types';
import styles from './HomeEcChemGame.module.css';
import type { MiniGameProps } from './types';

interface SortItem {
  assetId: string;
  bin: 'kitchen' | 'lab';
}

const KITCHEN_ITEMS: SortItem[] = [
  { assetId: 'chem_kitchen_0', bin: 'kitchen' },
  { assetId: 'chem_kitchen_1', bin: 'kitchen' },
  { assetId: 'chem_kitchen_2', bin: 'kitchen' },
  { assetId: 'chem_kitchen_3', bin: 'kitchen' },
  { assetId: 'chem_kitchen_4', bin: 'kitchen' },
  { assetId: 'chem_kitchen_5', bin: 'kitchen' },
];

const LAB_ITEMS: SortItem[] = [
  { assetId: 'chem_lab_0', bin: 'lab' },
  { assetId: 'chem_lab_1', bin: 'lab' },
  { assetId: 'chem_lab_2', bin: 'lab' },
  { assetId: 'chem_lab_3', bin: 'lab' },
  { assetId: 'chem_lab_4', bin: 'lab' },
  { assetId: 'chem_lab_5', bin: 'lab' },
];

function getChemConfig(grade: GradeLevel) {
  if (grade <= 7) return { totalItems: 12, itemMs: 2200 };
  if (grade === 8) return { totalItems: 15, itemMs: 1700 };
  return { totalItems: 18, itemMs: 1350 };
}

function nextRandomItem(): SortItem {
  const pool = Math.random() < 0.5 ? KITCHEN_ITEMS : LAB_ITEMS;
  return pool[Math.floor(Math.random() * pool.length)];
}

export function HomeEcChemGame({
  grade,
  language,
  paused,
  modifiers,
  cheatSignal,
  onScoreChange,
  onComplete,
}: MiniGameProps) {
  const cfg = getChemConfig(grade);
  const effectiveItemMs = Math.round(cfg.itemMs * modifiers.timeMultiplier);

  const [item, setItem] = useState<SortItem>(() => nextRandomItem());
  const [nextItem, setNextItem] = useState<SortItem>(() => nextRandomItem());
  const [mysteryHidden, setMysteryHidden] = useState(false);
  const [chaosEmoji, setChaosEmoji] = useState<string | null>(null);
  const [count, setCount] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [combo, setCombo] = useState(0);
  const [dragX, setDragX] = useState(0);
  const [itemMsLeft, setItemMsLeft] = useState(effectiveItemMs);
  const [flash, setFlash] = useState<'ok' | 'err' | null>(null);

  const itemMsRef = useRef(effectiveItemMs);
  const touchStartX = useRef<number | null>(null);
  const prevCheatRef = useRef(cheatSignal);
  const flashTimerRef = useRef<number | null>(null);
  const mysteryTimerRef = useRef<number | null>(null);

  const triggerFlash = useCallback((kind: 'ok' | 'err', chaos?: string) => {
    setFlash(kind);
    setChaosEmoji(chaos ?? null);
    if (flashTimerRef.current !== null) {
      window.clearTimeout(flashTimerRef.current);
    }
    flashTimerRef.current = window.setTimeout(() => {
      setFlash(null);
      setChaosEmoji(null);
      flashTimerRef.current = null;
    }, 240);
  }, []);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
      if (mysteryTimerRef.current !== null) window.clearTimeout(mysteryTimerRef.current);
    };
  }, []);

  const scheduleMysteryIfNeeded = useCallback(
    (nextCountVal: number) => {
      if (mysteryTimerRef.current !== null) {
        window.clearTimeout(mysteryTimerRef.current);
        mysteryTimerRef.current = null;
      }
      if (grade >= 8 && nextCountVal > 0 && nextCountVal % 4 === 0) {
        setMysteryHidden(true);
        mysteryTimerRef.current = window.setTimeout(() => {
          setMysteryHidden(false);
          mysteryTimerRef.current = null;
        }, 360);
      } else {
        setMysteryHidden(false);
      }
    },
    [grade]
  );

  const advance = useCallback(
    (wasCorrect: boolean) => {
      const nextCount = count + 1;
      const nextCorrect = correct + (wasCorrect ? 1 : 0);
      const nextCombo = wasCorrect ? combo + 1 : 0;

      setCount(nextCount);
      setCorrect(nextCorrect);
      setCombo(nextCombo);

      const basePct = (nextCorrect / cfg.totalItems) * 90;
      const comboBonus = Math.min(10, nextCombo * 2);
      const score = Math.min(100, Math.round(basePct + (wasCorrect ? comboBonus : 0)));
      onScoreChange(score);

      if (nextCount >= cfg.totalItems) {
        onComplete(score);
        return;
      }

      setItem(nextItem);
      setNextItem(nextRandomItem());
      scheduleMysteryIfNeeded(nextCount);
      itemMsRef.current = effectiveItemMs;
      setItemMsLeft(effectiveItemMs);
    },
    [
      count,
      correct,
      combo,
      cfg.totalItems,
      effectiveItemMs,
      onScoreChange,
      onComplete,
      nextItem,
      scheduleMysteryIfNeeded,
    ]
  );

  useEffect(() => {
    if (paused) return;
    let last = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const dt = now - last;
      last = now;
      const next = itemMsRef.current - dt;
      if (next <= 0) {
        itemMsRef.current = effectiveItemMs;
        setItemMsLeft(effectiveItemMs);
        soundFx.wrong();
        triggerFlash('err', '💥');
        advance(false);
      } else {
        itemMsRef.current = next;
        setItemMsLeft(next);
      }
    }, 60);

    return () => window.clearInterval(timer);
  }, [paused, advance, effectiveItemMs, triggerFlash]);

  useEffect(() => {
    if (cheatSignal > prevCheatRef.current) {
      prevCheatRef.current = cheatSignal;
      soundFx.correct();
      triggerFlash('ok');
      advance(true);
    }
  }, [cheatSignal, advance, triggerFlash]);

  const handleSort = (bin: 'kitchen' | 'lab') => {
    const isHit = bin === item.bin;
    if (isHit) {
      const nextCombo = combo + 1;
      if (nextCombo >= 2) soundFx.streak(nextCombo);
      else soundFx.correct();
      triggerFlash('ok');
    } else {
      soundFx.wrong();
      triggerFlash('err', bin === 'kitchen' ? '💥' : '🔥');
    }
    advance(isHit);
  };

  const itemPct = Math.max(0, Math.min(100, (itemMsLeft / effectiveItemMs) * 100));
  const dragStyle =
    dragX !== 0
      ? {
          transform: `translateX(${dragX}px) rotate(${Math.max(-10, Math.min(10, dragX * 0.08))}deg)`,
        }
      : undefined;

  return (
    <div className={styles.wrap}>
      <div className={styles.statusRow}>
        <span>
          {translate(language, 'ui.waveLabel', {
            current: Math.min(cfg.totalItems, count + 1),
            total: cfg.totalItems,
          })}
        </span>
        {combo >= 2 ? (
          <span className={styles.comboPill}>
            🔥 {translate(language, 'ui.comboLabel', { combo })}
          </span>
        ) : count + 1 < cfg.totalItems ? (
          <span className={styles.nextPeek}>
            {translate(language, 'ui.nextItemLabel')}{' '}
            <AssetIcon id={nextItem.assetId} size="sm" />
          </span>
        ) : (
          <span />
        )}
      </div>

      <div
        className={`${styles.itemStage} ${
          flash === 'ok' ? styles.flashOk : flash === 'err' ? styles.flashErr : ''
        } ${combo >= 3 ? styles.onFire : ''}`}
        style={dragStyle}
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchMove={(e) => {
          if (touchStartX.current === null) return;
          const x = e.touches[0]?.clientX ?? touchStartX.current;
          setDragX(Math.max(-90, Math.min(90, x - touchStartX.current)));
        }}
        onTouchEnd={(e) => {
          if (touchStartX.current === null) return;
          const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
          const dx = endX - touchStartX.current;
          touchStartX.current = null;
          setDragX(0);
          if (dx < -40) handleSort('kitchen');
          else if (dx > 40) handleSort('lab');
        }}
      >
        {chaosEmoji ? (
          <div className={styles.chaosPop}>{chaosEmoji}</div>
        ) : mysteryHidden ? (
          <div className={styles.chaosPop}>❓</div>
        ) : (
          <div key={count} className={styles.itemPop}>
            <AssetIcon id={item.assetId} size="xl" />
          </div>
        )}
        <div className={styles.itemTimerTrack}>
          <div className={styles.itemTimerFill} style={{ width: `${itemPct}%` }} />
        </div>
      </div>

      <div className={styles.binRow}>
        <button
          type="button"
          className={styles.kitchenBtn}
          onClick={() => handleSort('kitchen')}
        >
          <AssetIcon id="chem_kitchen_0" size="sm" />
          <span>{translate(language, 'ui.sortKitchen')}</span>
        </button>
        <button
          type="button"
          className={styles.labBtn}
          onClick={() => handleSort('lab')}
        >
          <AssetIcon id="chem_lab_0" size="sm" />
          <span>{translate(language, 'ui.sortLab')}</span>
        </button>
      </div>
    </div>
  );
}

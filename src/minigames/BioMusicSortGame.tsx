import { useCallback, useEffect, useRef, useState } from 'react';
import { AssetIcon } from '../components/AssetIcon';
import { soundFx } from '../engine/audio';
import { translate } from '../engine/i18n';
import type { GradeLevel } from '../engine/types';
import { GameArtIcon } from '../components/GameArt';
import styles from './BioMusicSortGame.module.css';
import type { MiniGameProps } from './types';

interface SortItem {
  assetId: string;
  bin: 'bio' | 'music';
}

const BIO_ITEMS: SortItem[] = [
  { assetId: 'sort_bio_0', bin: 'bio' },
  { assetId: 'sort_bio_1', bin: 'bio' },
  { assetId: 'sort_bio_2', bin: 'bio' },
  { assetId: 'sort_bio_3', bin: 'bio' },
  { assetId: 'sort_bio_4', bin: 'bio' },
  { assetId: 'sort_bio_5', bin: 'bio' },
];

const MUSIC_ITEMS: SortItem[] = [
  { assetId: 'sort_music_0', bin: 'music' },
  { assetId: 'sort_music_1', bin: 'music' },
  { assetId: 'sort_music_2', bin: 'music' },
  { assetId: 'sort_music_3', bin: 'music' },
  { assetId: 'sort_music_4', bin: 'music' },
  { assetId: 'sort_music_5', bin: 'music' },
];

export function getSortConfig(grade: GradeLevel) {
  if (grade <= 7) {
    return { totalItems: 15, itemMs: 1450, showNextPeek: true, mistakePenalty: 0 };
  }
  if (grade === 8) {
    return { totalItems: 21, itemMs: 1000, showNextPeek: true, mistakePenalty: 3 };
  }
  return { totalItems: 26, itemMs: 760, showNextPeek: false, mistakePenalty: 5 };
}

function nextRandomItem(): SortItem {
  const pool = Math.random() < 0.5 ? BIO_ITEMS : MUSIC_ITEMS;
  return pool[Math.floor(Math.random() * pool.length)];
}

export function BioMusicSortGame({
  grade,
  language,
  paused,
  modifiers,
  cheatSignal,
  onConsumeShield,
  onActionFeedback,
  onScoreChange,
  onComplete,
}: MiniGameProps) {
  const cfg = getSortConfig(grade);
  const effectiveItemMs = Math.round(cfg.itemMs * modifiers.timeMultiplier);

  const [item, setItem] = useState<SortItem>(() => nextRandomItem());
  const [nextItem, setNextItem] = useState<SortItem>(() => nextRandomItem());
  const [isGolden, setIsGolden] = useState<boolean>(() => Math.random() < 0.12);
  const [chaosEmoji, setChaosEmoji] = useState<string | null>(null);
  const [count, setCount] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [combo, setCombo] = useState(0);
  const [dragX, setDragX] = useState(0);
  const [itemMsLeft, setItemMsLeft] = useState(effectiveItemMs);
  const [flash, setFlash] = useState<'ok' | 'err' | null>(null);

  const itemMsRef = useRef(effectiveItemMs);
  const touchStartX = useRef<number | null>(null);
  const prevCheatRef = useRef(cheatSignal);
  const flashTimerRef = useRef<number | null>(null);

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
    };
  }, []);

  const advance = useCallback(
    (wasCorrect: boolean, comboIncrement = 1) => {
      const nextCount = count + 1;
      const nextCorrect = correct + (wasCorrect ? 1 : 0);
      const nextMistakes = mistakes + (wasCorrect ? 0 : 1);
      const nextCombo = wasCorrect ? combo + comboIncrement : 0;

      setCount(nextCount);
      setCorrect(nextCorrect);
      setMistakes(nextMistakes);
      setCombo(nextCombo);

      const basePct = (nextCorrect / cfg.totalItems) * 90;
      const comboBonus = Math.min(10, nextCombo * 2);
      const score = Math.max(
        0,
        Math.min(
          100,
          Math.round(basePct + (wasCorrect ? comboBonus : 0) - nextMistakes * cfg.mistakePenalty)
        )
      );
      onScoreChange(score);

      if (nextCount >= cfg.totalItems) {
        onComplete(score);
        return;
      }

      setItem(nextItem);
      setNextItem(nextRandomItem());
      setIsGolden(Math.random() < 0.12);
      itemMsRef.current = effectiveItemMs;
      setItemMsLeft(effectiveItemMs);
    },
    [
      count,
      correct,
      mistakes,
      combo,
      cfg.totalItems,
      cfg.mistakePenalty,
      effectiveItemMs,
      onScoreChange,
      onComplete,
      nextItem,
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
        if (modifiers.mistakeShields > 0) {
          onConsumeShield();
          triggerFlash('ok');
          advance(true);
        } else {
          soundFx.wrong();
          triggerFlash('err', '⏱️');
          onActionFeedback?.('err');
          advance(false);
        }
      } else {
        itemMsRef.current = next;
        setItemMsLeft(next);
      }
    }, 50);

    return () => window.clearInterval(timer);
  }, [
    paused,
    advance,
    effectiveItemMs,
    triggerFlash,
    onActionFeedback,
    modifiers.mistakeShields,
    onConsumeShield,
  ]);

  useEffect(() => {
    if (cheatSignal > prevCheatRef.current) {
      prevCheatRef.current = cheatSignal;
      soundFx.correct();
      triggerFlash('ok');
      onActionFeedback?.('ok');
      advance(true);
    }
  }, [cheatSignal, advance, triggerFlash, onActionFeedback]);

  const handleSort = (bin: 'bio' | 'music') => {
    const isHit = bin === item.bin;
    if (isHit) {
      const nextCombo = combo + (isGolden ? 3 : 1);
      if (nextCombo >= 2) soundFx.streak(nextCombo);
      else soundFx.correct();
      triggerFlash('ok');
      onActionFeedback?.(isGolden ? 'perfect' : 'ok');
      advance(true, isGolden ? 3 : 1);
    } else if (modifiers.mistakeShields > 0) {
      onConsumeShield();
      triggerFlash('ok');
      advance(true);
    } else {
      soundFx.wrong();
      triggerFlash('err', '✗');
      onActionFeedback?.('err');
      advance(false);
    }
  };

  const itemPct = Math.max(0, Math.min(100, (itemMsLeft / effectiveItemMs) * 100));
  const dragStyle =
    dragX !== 0
      ? {
          transform: `translateX(${dragX}px) rotate(${Math.max(-10, Math.min(10, dragX * 0.08))}deg)`,
        }
      : undefined;

  const urgent = itemPct < 32;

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
            <GameArtIcon id="flame" className="game-art-inline" /> {translate(language, 'ui.comboLabel', { combo })}
          </span>
        ) : cfg.showNextPeek && count + 1 < cfg.totalItems ? (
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
          if (dx < -40) handleSort('bio');
          else if (dx > 40) handleSort('music');
        }}
      >
        <div className={styles.beltStrip} aria-hidden="true" />
        {chaosEmoji ? (
          <div className={styles.chaosPop}>{chaosEmoji}</div>
        ) : (
          <div key={count} className={`${styles.itemPop} ${isGolden ? styles.goldenItem : ''}`}>
            <AssetIcon id={item.assetId} size="xl" />
            {isGolden && (
              <span className={styles.goldenSpark} aria-hidden="true">
                <GameArtIcon id="sticker_star" className={styles.goldenSparkArt} />
              </span>
            )}
          </div>
        )}
        <div className={styles.itemTimerTrack}>
          <div className={styles.itemTimerFill} style={{ width: `${itemPct}%` }} />
        </div>
      </div>

      <div className={styles.binRow}>
        <button
          type="button"
          className={`${styles.bioBtn} ${urgent ? styles.urgentPulse : ''}`}
          onClick={() => handleSort('bio')}
        >
          <AssetIcon id="sort_bio_0" size="sm" />
          <span>{translate(language, 'ui.sortBio')}</span>
        </button>
        <button
          type="button"
          className={`${styles.musicBtn} ${urgent ? styles.urgentPulse : ''}`}
          onClick={() => handleSort('music')}
        >
          <AssetIcon id="sort_music_0" size="sm" />
          <span>{translate(language, 'ui.sortMusic')}</span>
        </button>
      </div>
    </div>
  );
}

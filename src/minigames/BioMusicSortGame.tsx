import { useCallback, useEffect, useRef, useState } from 'react';
import { AssetIcon } from '../components/AssetIcon';
import { soundFx } from '../engine/audio';
import { translate } from '../engine/i18n';
import type { GradeLevel } from '../engine/types';
import { GameArtIcon } from '../components/GameArt';
import { FxLayer, useArcadeFx, useFever } from './arcade/ArcadeFx';
import { BonusStar, StarTally, starPointsFor } from './arcade/BonusStar';
import feverStyles from './arcade/Fever.module.css';
import styles from './BioMusicSortGame.module.css';
import type { MiniGameProps } from './types';

export type SortCategory = 'animal' | 'plant' | 'music';
export type SortMode = 'two-bin' | 'three-bin' | 'shadow';

interface SortItem {
  assetId: string;
  bin: 'bio' | 'music';
  category: SortCategory;
}

const BIO_ITEMS: SortItem[] = [
  { assetId: 'sort_bio_0', bin: 'bio', category: 'animal' },
  { assetId: 'sort_bio_1', bin: 'bio', category: 'animal' },
  { assetId: 'sort_bio_2', bin: 'bio', category: 'plant' },
  { assetId: 'sort_bio_3', bin: 'bio', category: 'plant' },
  { assetId: 'sort_bio_4', bin: 'bio', category: 'animal' },
  { assetId: 'sort_bio_5', bin: 'bio', category: 'animal' },
];

const MUSIC_ITEMS: SortItem[] = [
  { assetId: 'sort_music_0', bin: 'music', category: 'music' },
  { assetId: 'sort_music_1', bin: 'music', category: 'music' },
  { assetId: 'sort_music_2', bin: 'music', category: 'music' },
  { assetId: 'sort_music_3', bin: 'music', category: 'music' },
  { assetId: 'sort_music_4', bin: 'music', category: 'music' },
  { assetId: 'sort_music_5', bin: 'music', category: 'music' },
];

const ALL_SORT_ITEMS: SortItem[] = [...BIO_ITEMS, ...MUSIC_ITEMS];

export function getSortConfig(grade: GradeLevel) {
  if (grade <= 7) {
    return { totalItems: 15, itemMs: 1800, showNextPeek: true, mistakePenalty: 0, bins: 2 as const, mysteryChance: 0, mode: 'two-bin' as SortMode };
  }
  if (grade === 8) {
    return { totalItems: 21, itemMs: 1300, showNextPeek: true, mistakePenalty: 3, bins: 3 as const, mysteryChance: 0, mode: 'three-bin' as SortMode };
  }
  return { totalItems: 26, itemMs: 1000, showNextPeek: false, mistakePenalty: 5, bins: 3 as const, mysteryChance: 0.35, mode: 'shadow' as SortMode };
}

function nextRandomItem(mode: SortMode): SortItem {
  if (mode === 'two-bin') {
    const pool = Math.random() < 0.5 ? BIO_ITEMS : MUSIC_ITEMS;
    return pool[Math.floor(Math.random() * pool.length)];
  }
  return ALL_SORT_ITEMS[Math.floor(Math.random() * ALL_SORT_ITEMS.length)];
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
  const mode = cfg.mode;
  const variantKey = `sortG${Math.min(9, Math.max(7, grade))}` as const;
  const effectiveItemMs = Math.round(cfg.itemMs * modifiers.timeMultiplier);

  const [item, setItem] = useState<SortItem>(() => nextRandomItem(mode));
  const [nextItem, setNextItem] = useState<SortItem>(() => nextRandomItem(mode));
  const [isGolden, setIsGolden] = useState<boolean>(() => Math.random() < 0.12);
  const [isMystery, setIsMystery] = useState<boolean>(() => Math.random() < cfg.mysteryChance);
  const [chaosEmoji, setChaosEmoji] = useState<string | null>(null);
  const [count, setCount] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [combo, setCombo] = useState(0);
  const [dragX, setDragX] = useState(0);
  const [itemMsLeft, setItemMsLeft] = useState(effectiveItemMs);
  const [flash, setFlash] = useState<'ok' | 'err' | null>(null);
  const [stars, setStars] = useState(0);
  const [starBonus, setStarBonus] = useState(0);

  const itemMsRef = useRef(effectiveItemMs);
  const touchStartX = useRef<number | null>(null);
  const prevCheatRef = useRef(cheatSignal);
  const flashTimerRef = useRef<number | null>(null);
  const { bursts, burst, callouts, callout } = useArcadeFx();
  const feverOn = useFever(combo, translate(language, 'ui.calloutFever'), callout);
  const handleStar = useCallback(
    (x: number, y: number) => {
      burst(feverOn ? 'perfect' : 'gold', x, y);
      callout(
        translate(language, feverOn ? 'ui.calloutFeverStar' : 'ui.calloutStar'),
        feverOn ? 'fever' : 'gold',
        x,
        Math.max(14, y - 10),
      );
      setStars((s) => s + 1);
      setStarBonus((b) => b + starPointsFor(feverOn));
    },
    [burst, callout, language, feverOn],
  );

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
          Math.round(basePct + (wasCorrect ? comboBonus : 0) - nextMistakes * cfg.mistakePenalty) + starBonus
        )
      );
      onScoreChange(score);

      if (nextCount >= cfg.totalItems) {
        onComplete(score);
        return;
      }

      setItem(nextItem);
      setNextItem(nextRandomItem(mode));
      setIsGolden(Math.random() < 0.12);
      setIsMystery(Math.random() < cfg.mysteryChance);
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
      cfg.mysteryChance,
      mode,
      effectiveItemMs,
      onScoreChange,
      onComplete,
      nextItem,
      starBonus,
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
          burst('gold', 50, 50);
          triggerFlash('ok');
          advance(true);
        } else {
          soundFx.wrong();
          burst('err', 50, 50);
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
    burst,
  ]);

  useEffect(() => {
    if (cheatSignal > prevCheatRef.current) {
      prevCheatRef.current = cheatSignal;
      soundFx.correct();
      burst('gold', 50, 44);
      triggerFlash('ok');
      onActionFeedback?.('ok');
      advance(true);
    }
  }, [cheatSignal, advance, triggerFlash, onActionFeedback, burst]);

  const handleSort = (target: 'bio' | 'music' | SortCategory) => {
    const isHit = cfg.bins === 2 ? target === item.bin : target === item.category;
    if (isHit) {
      const nextCombo = combo + (isGolden ? 3 : 1);
      if (nextCombo >= 2) soundFx.streak(nextCombo);
      else soundFx.correct();
      burst(isGolden ? 'perfect' : nextCombo >= 3 ? 'perfect' : 'ok', 50, 44);
      if (isGolden) {
        callout(translate(language, 'ui.calloutGolden'), 'gold', 50, 34);
      } else {
        callout(
          translate(language, nextCombo >= 3 ? 'ui.calloutPerfect' : 'ui.calloutNice'),
          nextCombo >= 3 ? 'perfect' : 'ok',
          50,
          34,
        );
      }
      triggerFlash('ok');
      onActionFeedback?.(isGolden ? 'perfect' : 'ok');
      advance(true, isGolden ? 3 : 1);
    } else if (modifiers.mistakeShields > 0) {
      onConsumeShield();
      burst('gold', 50, 44);
      triggerFlash('ok');
      advance(true);
    } else {
      soundFx.wrong();
      burst('err', 50, 44);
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
        <span className={styles.waveChip}>
          {translate(language, 'ui.waveLabel', {
            current: Math.min(cfg.totalItems, count + 1),
            total: cfg.totalItems,
          })}
          <StarTally count={stars} />
        </span>
        <div className={styles.statusRight}>
          {combo >= 2 ? (
            <span className={`${styles.comboPill} ${combo >= 4 ? styles.comboHot : ''}`}>
              <GameArtIcon id="flame" className="game-art-inline" /> {translate(language, 'ui.comboLabel', { combo })}
            </span>
          ) : cfg.showNextPeek && count + 1 < cfg.totalItems ? (
            <span className={styles.nextPeek}>
              {translate(language, 'ui.nextItemLabel')}{' '}
              <AssetIcon id={nextItem.assetId} size="sm" />
            </span>
          ) : (
            <span className={styles.hintText}>{translate(language, `minigames.variants.${variantKey}.how`)}</span>
          )}
          <span className={styles.streakDots} aria-hidden="true">
            {Array.from({ length: 5 }, (_, i) => (
              <span key={i} className={i < Math.min(5, combo) ? styles.dotLit : ''} />
            ))}
          </span>
        </div>
      </div>

      <div
        className={`${styles.itemStage} ${
          flash === 'ok' ? styles.flashOk : flash === 'err' ? styles.flashErr : ''
        } ${combo >= 3 ? styles.onFire : ''} ${feverOn ? feverStyles.feverGlow : ''}`}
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
          if (dx < -40) handleSort(cfg.bins === 2 ? 'bio' : 'animal');
          else if (dx > 40) handleSort('music');
        }}
      >
        <span className={styles.factoryBackdrop} aria-hidden="true" />
        <span className={styles.factoryPipeA} aria-hidden="true" />
        <span className={styles.factoryPipeB} aria-hidden="true" />
        <span className={styles.spotlight} aria-hidden="true" />
        <span className={styles.modeRibbon}>{translate(language, `minigames.variants.${variantKey}.name`)}</span>
        <span className={styles.conveyorBelt} aria-hidden="true" />
        <span className={styles.beltRollerLeft} aria-hidden="true" />
        <span className={styles.beltRollerRight} aria-hidden="true" />
        <span className={styles.scanBeam} aria-hidden="true" />
        {chaosEmoji ? (
          <div className={styles.chaosPop}>{chaosEmoji}</div>
        ) : (
          <div key={count} className={`${styles.itemPop} ${isGolden ? styles.goldenItem : ''} ${isMystery ? styles.shadowItem : ''}`}>
            <span className={styles.itemTray} aria-hidden="true" />
            {isMystery ? (
              <GameArtIcon id={item.assetId} className={styles.shadowArt} />
            ) : (
              <AssetIcon id={item.assetId} size="xl" className={styles.itemArt} />
            )}
            {isGolden && (
              <span className={styles.goldenSpark} aria-hidden="true">
                <GameArtIcon id="sticker_star" className={styles.goldenSparkArt} />
              </span>
            )}
            {isGolden && <span className={styles.goldenAura} aria-hidden="true" />}
          </div>
        )}
        <div className={styles.itemTimerTrack}>
          <div className={styles.itemTimerFill} style={{ width: `${itemPct}%` }} />
          <span className={styles.timerCap} aria-hidden="true" />
        </div>
        <BonusStar combo={combo} paused={paused} onCollect={handleStar} anchors={[{ x: 14, y: 17 }, { x: 86, y: 17 }]} />
        <FxLayer bursts={bursts} callouts={callouts} />
      </div>

      {cfg.bins === 3 ? (
        <div className={`${styles.binRow} ${styles.binRow3}`}>
          <button
            type="button"
            className={`${styles.bioBtn} ${styles.animalBtn} ${urgent ? styles.urgentPulse : ''}`}
            onClick={() => handleSort('animal')}
          >
            <span className={styles.binCrate} aria-hidden="true" />
            <AssetIcon id="sort_bio_0" size="sm" />
            <span className={styles.binLabel}>{translate(language, 'ui.sortAnimals')}</span>
            <span className={styles.binChute} aria-hidden="true" />
          </button>
          <button
            type="button"
            className={`${styles.plantBtn} ${urgent ? styles.urgentPulse : ''}`}
            onClick={() => handleSort('plant')}
          >
            <span className={styles.binCrate} aria-hidden="true" />
            <AssetIcon id="sort_bio_3" size="sm" />
            <span className={styles.binLabel}>{translate(language, 'ui.sortPlants')}</span>
            <span className={styles.binChute} aria-hidden="true" />
          </button>
          <button
            type="button"
            className={`${styles.musicBtn} ${urgent ? styles.urgentPulse : ''}`}
            onClick={() => handleSort('music')}
          >
            <span className={styles.binCrate} aria-hidden="true" />
            <AssetIcon id="sort_music_0" size="sm" />
            <span className={styles.binLabel}>{translate(language, 'ui.sortMusic')}</span>
            <span className={styles.binChute} aria-hidden="true" />
          </button>
        </div>
      ) : (
        <div className={styles.binRow}>
          <button
            type="button"
            className={`${styles.bioBtn} ${urgent ? styles.urgentPulse : ''}`}
            onClick={() => handleSort('bio')}
          >
            <span className={styles.binCrate} aria-hidden="true" />
            <AssetIcon id="sort_bio_0" size="sm" />
            <span className={styles.binLabel}>{translate(language, 'ui.sortBio')}</span>
            <span className={styles.binChute} aria-hidden="true" />
          </button>
          <button
            type="button"
            className={`${styles.musicBtn} ${urgent ? styles.urgentPulse : ''}`}
            onClick={() => handleSort('music')}
          >
            <span className={styles.binCrate} aria-hidden="true" />
            <AssetIcon id="sort_music_0" size="sm" />
            <span className={styles.binLabel}>{translate(language, 'ui.sortMusic')}</span>
            <span className={styles.binChute} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}

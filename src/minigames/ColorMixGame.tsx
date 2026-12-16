import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundFx } from '../engine/audio';
import { translate } from '../engine/i18n';
import { shuffleArray } from '../engine/prng';
import type { GradeLevel } from '../engine/types';
import { GameArtIcon } from '../components/GameArt';
import { FxLayer, useArcadeFx, useFever } from './arcade/ArcadeFx';
import { BonusStar, StarTally, starPointsFor } from './arcade/BonusStar';
import feverStyles from './arcade/Fever.module.css';
import styles from './ColorMixGame.module.css';
import type { MiniGameProps } from './types';

export type PigmentId = 'red' | 'yellow' | 'blue' | 'white' | 'black';

export interface PigmentDef {
  id: PigmentId;
  hex: string;
  borderHex: string;
  textHex: string;
}

export const PIGMENTS: Record<PigmentId, PigmentDef> = {
  red: { id: 'red', hex: '#EF4444', borderHex: '#B91C1C', textHex: '#FFFFFF' },
  yellow: { id: 'yellow', hex: '#FACC15', borderHex: '#CA8A04', textHex: '#1E293B' },
  blue: { id: 'blue', hex: '#3B82F6', borderHex: '#1D4ED8', textHex: '#FFFFFF' },
  white: { id: 'white', hex: '#FFFFFF', borderHex: '#94A3B8', textHex: '#1E293B' },
  black: { id: 'black', hex: '#1E293B', borderHex: '#0F172A', textHex: '#FFFFFF' },
};

export type ColorRecipeId =
  | 'orange'
  | 'green'
  | 'purple'
  | 'pink'
  | 'sky_blue'
  | 'pale_yellow'
  | 'gray'
  | 'dark_red'
  | 'dark_blue'
  | 'dark_yellow'
  | 'brown'
  | 'light_orange'
  | 'light_green'
  | 'light_purple'
  | 'dark_green'
  | 'dark_purple';

export interface ColorRecipe {
  id: ColorRecipeId;
  ingredients: readonly PigmentId[];
  hex: string;
  art: string;
  tier: 1 | 2 | 3;
}

export const COLOR_RECIPES: readonly ColorRecipe[] = [
  // Tier 1: 6 two-color mixes (Red, Yellow, Blue, White)
  { id: 'orange', ingredients: ['red', 'yellow'], hex: '#F97316', art: 'recipe_orange', tier: 1 },
  { id: 'green', ingredients: ['blue', 'yellow'], hex: '#22C55E', art: 'sort_bio_0', tier: 1 },
  { id: 'purple', ingredients: ['blue', 'red'], hex: '#9333EA', art: 'recipe_grapes', tier: 1 },
  { id: 'pink', ingredients: ['red', 'white'], hex: '#F472B6', art: 'recipe_flower', tier: 1 },
  { id: 'sky_blue', ingredients: ['blue', 'white'], hex: '#7DD3FC', art: 'vocab_cloud', tier: 1 },
  { id: 'pale_yellow', ingredients: ['white', 'yellow'], hex: '#FEF08A', art: 'recipe_icecream', tier: 1 },
  // Tier 2: 4 two-color shade mixes adding Black
  { id: 'gray', ingredients: ['black', 'white'], hex: '#94A3B8', art: 'recipe_rock', tier: 2 },
  { id: 'dark_red', ingredients: ['black', 'red'], hex: '#7F1D1D', art: 'recipe_cherries', tier: 2 },
  { id: 'dark_blue', ingredients: ['black', 'blue'], hex: '#1E3A8A', art: 'recipe_galaxy', tier: 2 },
  { id: 'dark_yellow', ingredients: ['black', 'yellow'], hex: '#856404', art: 'recipe_sunflower', tier: 2 },
  // Tier 3: 6 three-color master mixes
  { id: 'brown', ingredients: ['blue', 'red', 'yellow'], hex: '#92400E', art: 'recipe_bear', tier: 3 },
  { id: 'light_orange', ingredients: ['red', 'white', 'yellow'], hex: '#FDBA74', art: 'recipe_peach', tier: 3 },
  { id: 'light_green', ingredients: ['blue', 'white', 'yellow'], hex: '#86EFAC', art: 'recipe_leaf', tier: 3 },
  { id: 'light_purple', ingredients: ['blue', 'red', 'white'], hex: '#D8B4FE', art: 'recipe_lavender', tier: 3 },
  { id: 'dark_green', ingredients: ['black', 'blue', 'yellow'], hex: '#14532D', art: 'recipe_pine', tier: 3 },
  { id: 'dark_purple', ingredients: ['black', 'blue', 'red'], hex: '#4C1D95', art: 'recipe_blueberries', tier: 3 },
];

export type ColorMixMode = 'guided' | 'mystery' | 'master';

export function getColorMixConfig(grade: GradeLevel) {
  if (grade <= 1) {
    return {
      target: 6,
      palette: ['red', 'yellow', 'blue', 'white'] as PigmentId[],
      maxDrops: 2,
      minTier3Rounds: 0,
      mistakePenalty: 0,
      mode: 'guided' as ColorMixMode,
    };
  }
  if (grade === 2) {
    return {
      target: 9,
      palette: ['red', 'yellow', 'blue', 'white', 'black'] as PigmentId[],
      maxDrops: 2,
      minTier3Rounds: 0,
      mistakePenalty: 3,
      mode: 'mystery' as ColorMixMode,
    };
  }
  return {
    target: 10,
    palette: ['red', 'yellow', 'blue', 'white', 'black'] as PigmentId[],
    maxDrops: 3,
    minTier3Rounds: 6,
    mistakePenalty: 5,
    mode: 'master' as ColorMixMode,
  };
}

export function buildColorMixDeck(
  grade: GradeLevel,
  rng: () => number = Math.random
): ColorRecipe[] {
  const tier1 = COLOR_RECIPES.filter((r) => r.tier === 1);
  const tier2 = COLOR_RECIPES.filter((r) => r.tier === 2);
  const tier3 = COLOR_RECIPES.filter((r) => r.tier === 3);

  if (grade <= 1) {
    return shuffleArray(tier1, rng);
  }
  if (grade === 2) {
    return shuffleArray([...tier2, ...shuffleArray(tier1, rng).slice(0, 5)], rng);
  }
  return shuffleArray([...tier3, ...shuffleArray(tier2, rng).slice(0, 4)], rng);
}

export function isRecipeMatch(selected: readonly PigmentId[], recipe: ColorRecipe): boolean {
  if (selected.length !== recipe.ingredients.length) return false;
  const sortedSel = [...selected].sort();
  const sortedTarget = [...recipe.ingredients].sort();
  return sortedSel.every((p, idx) => p === sortedTarget[idx]);
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

/** Blend selected pigments into a cauldron colour. */
export function blendPigments(ids: readonly PigmentId[]): string {
  if (ids.length === 0) return '#8b5cf6';
  let r = 0;
  let g = 0;
  let b = 0;
  for (const id of ids) {
    const [pr, pg, pb] = hexToRgb(PIGMENTS[id].hex);
    r += pr;
    g += pg;
    b += pb;
  }
  return `rgb(${Math.round(r / ids.length)}, ${Math.round(g / ids.length)}, ${Math.round(b / ids.length)})`;
}

export function ColorMixGame({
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
  const cfg = getColorMixConfig(grade);
  const target = cfg.target;
  const mode = cfg.mode;
  const variantKey = `colorG${Math.min(3, Math.max(1, grade))}` as const;
  const roundMs = Math.round(
    (grade <= 1 ? 12000 : grade === 2 ? 10000 : 8200) * Math.max(0.7, modifiers.timeMultiplier),
  );

  const deck = useMemo(() => buildColorMixDeck(grade), [grade]);

  const [roundIdx, setRoundIdx] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [combo, setCombo] = useState(0);
  const [selected, setSelected] = useState<PigmentId[]>([]);
  const [flash, setFlash] = useState<'ok' | 'err' | null>(null);
  const [timeLeft, setTimeLeft] = useState(roundMs);
  const [stars, setStars] = useState(0);
  const [starBonus, setStarBonus] = useState(0);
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
  const prevCheatRef = useRef(cheatSignal);
  const flashTimerRef = useRef<number | null>(null);

  const recipe = deck[Math.min(roundIdx, deck.length - 1)];

  const triggerFlash = useCallback((kind: 'ok' | 'err') => {
    setFlash(kind);
    if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
    flashTimerRef.current = window.setTimeout(() => {
      setFlash(null);
      flashTimerRef.current = null;
    }, 300);
  }, []);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
    };
  }, []);

  const advance = useCallback(
    (wasCorrect: boolean) => {
      const nextRound = roundIdx + 1;
      const nextCorrect = correct + (wasCorrect ? 1 : 0);
      const nextMistakes = mistakes + (wasCorrect ? 0 : 1);

      setRoundIdx(nextRound);
      setCorrect(nextCorrect);
      setMistakes(nextMistakes);
      setCombo((c) => (wasCorrect ? c + 1 : 0));
      setSelected([]);

      const score = Math.min(
        100,
        Math.max(0, Math.round((nextCorrect / target) * 100 - nextMistakes * cfg.mistakePenalty)) + starBonus
      );
      onScoreChange(score);

      if (nextRound >= target) {
        onComplete(score);
      }
    },
    [roundIdx, correct, mistakes, target, cfg.mistakePenalty, onScoreChange, onComplete, starBonus]
  );

  const handleTimeout = useCallback(() => {
    if (paused) return;
    if (modifiers.mistakeShields > 0) {
      onConsumeShield();
      soundFx.tap();
      burst('gold', 50, 52);
      triggerFlash('ok');
      onActionFeedback?.('ok');
      advance(true);
    } else {
      soundFx.wrong();
      burst('err', 50, 52);
      triggerFlash('err');
      onActionFeedback?.('err');
      advance(false);
    }
  }, [paused, modifiers.mistakeShields, onConsumeShield, onActionFeedback, advance, triggerFlash, burst]);

  // Per-round rush timer
  useEffect(() => {
    setTimeLeft(roundMs);
    if (paused) return;
    const t0 = performance.now();
    const iv = window.setInterval(() => {
      const left = roundMs - (performance.now() - t0);
      if (left <= 0) {
        window.clearInterval(iv);
        setTimeLeft(0);
        handleTimeout();
      } else {
        setTimeLeft(left);
      }
    }, 100);
    return () => window.clearInterval(iv);
  }, [roundIdx, paused, roundMs, handleTimeout]);

  useEffect(() => {
    if (cheatSignal > prevCheatRef.current) {
      prevCheatRef.current = cheatSignal;
      soundFx.correct();
      burst('gold', 50, 48);
      triggerFlash('ok');
      onActionFeedback?.('ok');
      advance(true);
    }
  }, [cheatSignal, advance, triggerFlash, onActionFeedback, burst]);

  const handleRemoveSlot = (slotIdx: number) => {
    if (paused || mode === 'master') return;
    if (slotIdx >= selected.length) return;
    soundFx.tap();
    setSelected((prev) => prev.filter((_, i) => i !== slotIdx));
  };

  const handlePigmentTap = (pigmentId: PigmentId, paletteIdx: number) => {
    if (paused) return;
    if (selected.includes(pigmentId)) {
      if (mode === 'master') return;
      soundFx.tap();
      setSelected((prev) => prev.filter((p) => p !== pigmentId));
      return;
    }

    const nextSelected = [...selected, pigmentId];
    if (nextSelected.length < recipe.ingredients.length) {
      soundFx.note(paletteIdx);
      setSelected(nextSelected);
      return;
    }

    const matched = isRecipeMatch(nextSelected, recipe);
    if (matched) {
      const nextCombo = combo + 1;
      if (nextCombo >= 2) soundFx.streak(nextCombo);
      else soundFx.correct();
      burst(nextCombo >= 3 ? 'perfect' : 'ok', 50, 48);
      callout(
        translate(language, nextCombo >= 3 || recipe.ingredients.length === 3 ? 'ui.calloutPerfect' : 'ui.calloutNice'),
        nextCombo >= 3 || recipe.ingredients.length === 3 ? 'perfect' : 'ok',
        50,
        42,
      );
      triggerFlash('ok');
      onActionFeedback?.(recipe.ingredients.length === 3 ? 'perfect' : 'ok');
      advance(true);
    } else if (modifiers.mistakeShields > 0) {
      onConsumeShield();
      soundFx.tap();
      burst('gold', 50, 48);
      triggerFlash('ok');
      advance(true);
    } else {
      soundFx.wrong();
      burst('err', 50, 48);
      triggerFlash('err');
      onActionFeedback?.('err');
      advance(false);
    }
  };

  const cauldronColor = blendPigments(selected.length > 0 ? selected : recipe.ingredients);
  const hasSelection = selected.length > 0;

  return (
    <div className={styles.wrap}>
      <div className={styles.statusRow}>
        <span className={styles.waveChip}>
          {translate(language, 'ui.waveLabel', {
            current: Math.min(target, roundIdx + 1),
            total: target,
          })}
          <StarTally count={stars} />
        </span>
        <div className={styles.statusRight}>
          {combo >= 2 ? (
            <span className={`${styles.comboPill} ${combo >= 4 ? styles.comboHot : ''}`}>
              <GameArtIcon id="flame" className="game-art-inline" /> {translate(language, 'ui.comboLabel', { combo })}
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
        className={`${styles.mixStage} ${
          flash === 'ok' ? styles.flashOk : flash === 'err' ? styles.flashErr : ''
        } ${feverOn ? feverStyles.feverGlow : ''}`}
      >
        <span className={styles.labBackdrop} aria-hidden="true" />
        <span className={styles.labShelfA} aria-hidden="true" />
        <span className={styles.labShelfB} aria-hidden="true" />
        <span className={styles.labWindow} aria-hidden="true" />
        <span className={styles.modeRibbon}>{translate(language, `minigames.variants.${variantKey}.name`)}</span>
        <div className={styles.roundTimerTrack} aria-hidden="true">
          <div
            className={styles.roundTimerFill}
            style={{ width: `${Math.max(0, Math.min(100, (timeLeft / roundMs) * 100))}%` }}
          />
        </div>

        <div key={roundIdx} className={styles.targetRow}>
          <span
            className={`${styles.targetSwatch} ${roundIdx % 3 === 2 ? styles.goldenTarget : ''}`}
            style={{ backgroundColor: recipe.hex }}
            aria-hidden="true"
          >
            <span className={styles.targetShine} />
            <GameArtIcon id={recipe.art} className={styles.targetArt} />
          </span>
          <div className={styles.targetMeta}>
            {mode === 'mystery' ? (
              <span className={styles.targetName} aria-hidden="true">
                ???
              </span>
            ) : (
              <span className={styles.targetName}>
                {translate(language, `minigames.colorMix.recipes.${recipe.id}`)}
              </span>
            )}
            <span className={styles.mixBadge}>
              {translate(language, 'minigames.colorMix.mixCount', {
                count: recipe.ingredients.length,
              })}
            </span>
          </div>
        </div>

        <div className={styles.cauldronScene} aria-hidden="true">
          <span className={styles.cauldronSteamA} />
          <span className={styles.cauldronSteamB} />
          <span className={styles.cauldronFire} />
          <div className={styles.cauldron}>
            <span
              className={styles.cauldronLiquid}
              style={{ background: `radial-gradient(circle at 38% 30%, #ffffff55, transparent 42%), ${cauldronColor}` }}
            />
            <span className={styles.cauldronSurface} />
            <span className={styles.bubbleA} />
            <span className={styles.bubbleB} />
            <span className={styles.bubbleC} />
          </div>
          <span className={styles.cauldronRim} />
          <span className={styles.cauldronBase} />
          <span className={`${styles.cauldronGlow} ${hasSelection ? styles.cauldronGlowOn : ''}`} />
        </div>

        <div className={styles.slotsRow}>
          {Array.from({ length: recipe.ingredients.length }, (_, slotIdx) => {
            const filledId = selected[slotIdx];
            const pigment = filledId ? PIGMENTS[filledId] : null;
            return (
              <Fragment key={slotIdx}>
                {slotIdx > 0 && (
                  <span className={styles.plusSign} aria-hidden="true">
                    +
                  </span>
                )}
                {pigment ? (
                  <button
                    type="button"
                    className={`${styles.dropSlot} ${styles.dropSlotFilled}`}
                    style={{
                      backgroundColor: pigment.hex,
                      borderColor: pigment.borderHex,
                      color: pigment.textHex,
                    }}
                    onClick={() => handleRemoveSlot(slotIdx)}
                    aria-label={`${translate(
                      language,
                      `minigames.colorMix.pigments.${pigment.id}`
                    )} ×`}
                  >
                    ●
                  </button>
                ) : (
                  <span className={styles.dropSlot} aria-hidden="true">
                    ?
                  </span>
                )}
              </Fragment>
            );
          })}
        </div>
        <BonusStar combo={combo} paused={paused} onCollect={handleStar} anchors={[{ x: 87, y: 14 }, { x: 13, y: 86 }]} />
        <FxLayer bursts={bursts} callouts={callouts} />
      </div>

      <div
        className={cfg.palette.length === 4 ? styles.paletteGrid4 : styles.paletteGrid5}
      >
        {cfg.palette.map((id, idx) => {
          const def = PIGMENTS[id];
          const isSelected = selected.includes(id);
          return (
            <button
              key={id}
              type="button"
              data-pigment={id}
              aria-label={translate(language, `minigames.colorMix.pigments.${id}`)}
              aria-pressed={isSelected}
              className={`${styles.tubeBtn} ${isSelected ? styles.tubeSelected : ''}`}
              onClick={() => handlePigmentTap(id, idx)}
            >
              <span className={styles.bottle} aria-hidden="true">
                <span className={styles.bottleCork} />
                <span
                  className={styles.tubeDot}
                  style={{
                    backgroundColor: def.hex,
                    borderColor: def.borderHex,
                  }}
                />
                <span className={styles.bottleShine} />
                <span className={styles.bottleLabel} />
              </span>
              {mode === 'mystery' ? null : (
                <span className={styles.tubeLabel}>{translate(language, `minigames.colorMix.pigments.${id}`)}</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

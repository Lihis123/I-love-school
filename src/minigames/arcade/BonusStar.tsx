import { useCallback, useEffect, useRef, useState } from 'react';
import { soundFx } from '../../engine/audio';
import { GameArtIcon } from '../../components/GameArt';
import { FEVER_COMBO } from './ArcadeFx';
import styles from './BonusStar.module.css';

/** Base score awarded by an ordinary bonus star. */
export const STAR_BASE_POINTS = 2;
/** Bonus star score multiplier while FEVER mode is active. */
export const FEVER_STAR_MULTIPLIER = 2;

/** Score value of a bonus star collected right now. */
export function starPointsFor(feverOn: boolean): number {
  return STAR_BASE_POINTS * (feverOn ? FEVER_STAR_MULTIPLIER : 1);
}

export interface StarAnchor {
  x: number;
  y: number;
}

interface BonusStarProps {
  /** Current combo streak; a star spawns on every `every`-th milestone. */
  combo: number;
  paused: boolean;
  /** Called when the player taps the star, with its percentage position. */
  onCollect: (x: number, y: number) => void;
  /** Anchors (percent of the positioned parent) cycled through on spawns. */
  anchors?: readonly StarAnchor[];
  /** Combo streak step between star spawns. */
  every?: number;
  /** How long the star stays before fading out. */
  lifetimeMs?: number;
}

export const DEFAULT_STAR_ANCHORS: readonly StarAnchor[] = [
  { x: 11, y: 19 },
  { x: 89, y: 19 },
  { x: 11, y: 80 },
  { x: 89, y: 80 },
];

interface StarData {
  id: number;
  x: number;
  y: number;
}

/**
 * A golden collectible that pops into the game stage whenever the player hits a
 * combo milestone. Tapping it awards a small score bonus (handled by the game).
 * Rendered as a button so it is keyboard/tap friendly, absolutely positioned
 * inside the stage that renders it.
 */
export function BonusStar({
  combo,
  paused,
  onCollect,
  anchors = DEFAULT_STAR_ANCHORS,
  every = 3,
  lifetimeMs = 4600,
}: BonusStarProps) {
  const [star, setStar] = useState<StarData | null>(null);
  const prevComboRef = useRef(combo);
  const anchorRef = useRef(0);
  const seqRef = useRef(0);
  const remainingRef = useRef(lifetimeMs);
  const collectedRef = useRef<number | null>(null);

  useEffect(() => {
    const prev = prevComboRef.current;
    prevComboRef.current = combo;
    if (combo > prev && combo >= every && combo % every === 0) {
      const anchor = anchors[anchorRef.current % anchors.length];
      anchorRef.current += 1;
      seqRef.current += 1;
      remainingRef.current = lifetimeMs;
      setStar({ id: seqRef.current, x: anchor.x, y: anchor.y });
    }
  }, [combo, anchors, every, lifetimeMs]);

  // Pause-aware lifetime countdown.
  useEffect(() => {
    if (!star || paused) return;
    const iv = window.setInterval(() => {
      remainingRef.current -= 100;
      if (remainingRef.current <= 0) {
        remainingRef.current = lifetimeMs;
        setStar(null);
      }
    }, 100);
    return () => window.clearInterval(iv);
  }, [star, paused, lifetimeMs]);

  const collect = useCallback(() => {
    if (!star || paused) return;
    // Guard against firing twice (pointerdown followed by click).
    if (collectedRef.current === star.id) return;
    collectedRef.current = star.id;
    const { x, y } = star;
    remainingRef.current = lifetimeMs;
    setStar(null);
    soundFx.starPickup();
    onCollect(x, y);
  }, [star, paused, lifetimeMs, onCollect]);

  if (!star) return null;
  const boosted = combo >= FEVER_COMBO;

  return (
    <button
      key={star.id}
      type="button"
      className={`${styles.star} ${boosted ? styles.feverStar : ''}`}
      style={{ left: `${star.x}%`, top: `${star.y}%` }}
      data-bonus-star="true"
      data-fever-star={boosted ? 'true' : undefined}
      aria-label="Bonus star"
      onPointerDown={(e) => {
        // Collect immediately on press so parent pointer-capture games (ski slope)
        // and touch devices never swallow the tap.
        e.stopPropagation();
        collect();
      }}
      onClick={(e) => {
        e.stopPropagation();
        collect();
      }}
    >
      <span className={styles.starGlow} aria-hidden="true" />
      <GameArtIcon id={boosted ? 'bonus_star_fever' : 'bonus_star'} className={styles.starArt} />
      {boosted && (
        <>
          <GameArtIcon id="fx_sparkle" className={styles.starSparkle} />
          <span className={styles.feverTag} aria-hidden="true">
            ×{FEVER_STAR_MULTIPLIER}
          </span>
        </>
      )}
      <span className={`${styles.spark} ${styles.sparkA}`} aria-hidden="true">
        ✦
      </span>
      <span className={`${styles.spark} ${styles.sparkB}`} aria-hidden="true">
        ✦
      </span>
    </button>
  );
}

/** Small star-count chip shown in a game's status bar. */
export function StarTally({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span className={styles.tally} data-star-tally={count}>
      <span aria-hidden="true">★</span>
      {count}
    </span>
  );
}

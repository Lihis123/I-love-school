import { useCallback, useEffect, useRef, useState } from 'react';
import { soundFx } from '../engine/audio';
import { shuffleArray } from '../engine/prng';
import { translate } from '../engine/i18n';
import type { GradeLevel } from '../engine/types';
import { GameArtIcon } from '../components/GameArt';
import { FxLayer, useArcadeFx, useFever } from './arcade/ArcadeFx';
import { BonusStar, StarTally, starPointsFor } from './arcade/BonusStar';
import feverStyles from './arcade/Fever.module.css';
import styles from './CraftsHammerGame.module.css';
import type { MiniGameProps } from './types';

type SlotKind = 'empty' | 'nail' | 'hazard';

export type CraftsMode = 'single' | 'double' | 'order';

export function getCraftsConfig(grade: GradeLevel) {
  if (grade <= 4) {
    return { targetHits: 10, spawnMs: 1800, hazardChance: 0.2, maxHazards: 1, mistakePenalty: 7, nailsPerRound: 1, mode: 'single' as CraftsMode };
  }
  if (grade === 5) {
    return { targetHits: 15, spawnMs: 1500, hazardChance: 0.55, maxHazards: 2, mistakePenalty: 10, nailsPerRound: 2, mode: 'double' as CraftsMode };
  }
  return { targetHits: 19, spawnMs: 1350, hazardChance: 0.85, maxHazards: 3, mistakePenalty: 14, nailsPerRound: 3, mode: 'order' as CraftsMode };
}

export function getEffectiveCraftsDwellMs(baseMs: number, timeMultiplier: number): number {
  return Math.max(850, Math.round(baseMs * timeMultiplier));
}

export function buildCraftsBoard(
  nailsPerRound: number,
  hazardChance: number,
  maxHazards: number,
  prevNails: readonly number[],
  fromExpiry: boolean,
): { slots: SlotKind[]; order: number[] } {
  const slots: SlotKind[] = Array(9).fill('empty');
  const candidates = Array.from({ length: 9 }, (_, i) => i).filter((i) => !prevNails.includes(i));
  const nailIdxs = shuffleArray(candidates).slice(0, nailsPerRound);
  for (const idx of nailIdxs) slots[idx] = 'nail';
  const order = shuffleArray(nailIdxs);

  if (Math.random() < hazardChance) {
    const hazardPool = Array.from({ length: 9 }, (_, i) => i).filter(
      (i) => !nailIdxs.includes(i) && !(fromExpiry && prevNails.includes(i)),
    );
    const minHazards = maxHazards >= 3 ? 2 : 1;
    const desiredHazards =
      maxHazards <= 1 ? 1 : minHazards + Math.floor(Math.random() * (maxHazards - minHazards + 1));
    for (let h = 0; h < desiredHazards && hazardPool.length > 0; h++) {
      const pickIdx = Math.floor(Math.random() * hazardPool.length);
      const hazardIdx = hazardPool.splice(pickIdx, 1)[0];
      slots[hazardIdx] = 'hazard';
    }
  }
  return { slots, order };
}

export function CraftsHammerGame({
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
  const cfg = getCraftsConfig(grade);
  const mode = cfg.mode;
  const variantKey = `craftsG${Math.min(6, Math.max(4, grade))}` as const;
  const spawnIntervalMs = getEffectiveCraftsDwellMs(cfg.spawnMs, modifiers.timeMultiplier);

  const [initialBoard] = useState(() =>
    buildCraftsBoard(cfg.nailsPerRound, cfg.hazardChance, cfg.maxHazards, [], false),
  );
  const [slots, setSlots] = useState<SlotKind[]>(initialBoard.slots);
  const [hits, setHits] = useState(0);
  const [roundId, setRoundId] = useState(0);
  const [combo, setCombo] = useState(0);
  const [hammerPos, setHammerPos] = useState<{ x: number; y: number } | null>(null);
  const [nailOrder, setNailOrder] = useState<number[]>(initialBoard.order);
  const [step, setStep] = useState(0);
  const stepRef = useRef(0);
  const nailOrderRef = useRef<number[]>(initialBoard.order);
  const [slotFlash, setSlotFlash] = useState<{ idx: number; kind: 'ok' | 'err' | 'perfect' } | null>(null);
  const [swingTick, setSwingTick] = useState(0);
  const [stars, setStars] = useState(0);
  const [starBonus, setStarBonus] = useState(0);
  const { bursts, burst, callouts, callout } = useArcadeFx();
  const feverOn = useFever(combo, translate(language, 'ui.calloutFever'), callout, 50, 24);
  const handleStar = useCallback(
    (x: number, y: number) => {
      burst(feverOn ? 'perfect' : 'gold', x, y);
      callout(
        translate(language, feverOn ? 'ui.calloutFeverStar' : 'ui.calloutStar'),
        feverOn ? 'fever' : 'gold',
        x,
        Math.max(10, y - 10),
      );
      setStars((s) => s + 1);
      setStarBonus((b) => b + starPointsFor(feverOn));
    },
    [burst, callout, language, feverOn],
  );

  const slotsRef = useRef<SlotKind[]>(slots);
  const hitsRef = useRef(0);
  const mistakesRef = useRef(0);
  const prevCheatRef = useRef(cheatSignal);
  const flashTimerRef = useRef<number | null>(null);
  const spawnTimerRef = useRef<number | null>(null);
  const graceRef = useRef<{ idxs: number[]; until: number } | null>(null);
  const nailSpawnAtRef = useRef(performance.now());

  slotsRef.current = slots;

  useEffect(() => {
    return () => {
      if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
      if (spawnTimerRef.current !== null) window.clearTimeout(spawnTimerRef.current);
    };
  }, []);

  const updateScore = useCallback(
    (nextHits: number, nextMistakes: number) => {
      const progress = Math.min(1, nextHits / cfg.targetHits);
      const penalty = nextMistakes * cfg.mistakePenalty;
      const score = Math.max(0, Math.min(100, Math.round(progress * 100 - penalty) + starBonus));
      onScoreChange(score);
      if (nextHits >= cfg.targetHits) {
        onComplete(score);
      }
    },
    [cfg.targetHits, cfg.mistakePenalty, onScoreChange, onComplete, starBonus]
  );

  const spawnRound = useCallback(
    (fromExpiry = false) => {
      const prevNails = slotsRef.current
        .map((s, i) => (s === 'nail' ? i : -1))
        .filter((i) => i >= 0);
      const { slots: next, order } = buildCraftsBoard(
        cfg.nailsPerRound,
        cfg.hazardChance,
        cfg.maxHazards,
        prevNails,
        fromExpiry,
      );
      nailOrderRef.current = order;
      stepRef.current = 0;
      setNailOrder(order);
      setStep(0);

      if (fromExpiry && prevNails.length > 0) {
        graceRef.current = { idxs: prevNails, until: Date.now() + 180 };
      } else {
        graceRef.current = null;
      }

      slotsRef.current = next;
      nailSpawnAtRef.current = performance.now();
      setSlots(next);
      setRoundId((r) => r + 1);
    },
    [cfg.hazardChance, cfg.maxHazards, cfg.nailsPerRound]
  );

  // Resettable timeout per spawn: every nail stays put for 100% of spawnIntervalMs
  useEffect(() => {
    if (paused) {
      if (spawnTimerRef.current !== null) {
        window.clearTimeout(spawnTimerRef.current);
        spawnTimerRef.current = null;
      }
      return;
    }
    spawnTimerRef.current = window.setTimeout(() => {
      spawnTimerRef.current = null;
      spawnRound(true);
    }, spawnIntervalMs);

    return () => {
      if (spawnTimerRef.current !== null) {
        window.clearTimeout(spawnTimerRef.current);
        spawnTimerRef.current = null;
      }
    };
  }, [paused, roundId, spawnIntervalMs, spawnRound]);

  useEffect(() => {
    if (cheatSignal > prevCheatRef.current) {
      prevCheatRef.current = cheatSignal;
      soundFx.correct();
      burst('gold', 50, 50);
      onActionFeedback?.('ok');
      const nextHits = hitsRef.current + cfg.nailsPerRound;
      hitsRef.current = nextHits;
      setHits(nextHits);
      updateScore(nextHits, mistakesRef.current);
      spawnRound(false);
    }
  }, [cheatSignal, updateScore, spawnRound, onActionFeedback]);

  const clearSlot = (clearedIdx: number) => {
    const nextSlots = slotsRef.current.map((s, i) => (i === clearedIdx ? 'empty' : s));
    slotsRef.current = nextSlots;
    setSlots(nextSlots);
  };

  const handleTap = (idx: number) => {
    if (paused) return;
    const kind = slotsRef.current[idx];
    setSwingTick((t) => t + 1);
    const px = (((idx % 3) + 0.5) / 3) * 100;
    const py = ((Math.floor(idx / 3) + 0.5) / 3) * 100;
    if (kind === 'nail') {
      // Glow Order (Grade 6): nails must be hammered in the numbered sequence.
      if (mode === 'order') {
        const expected = nailOrderRef.current[stepRef.current];
        if (idx !== expected) {
          if (modifiers.mistakeShields > 0) {
            onConsumeShield();
            burst('gold', px, py);
            spawnRound(false);
          } else {
            soundFx.wrong();
            burst('err', px, py);
            onActionFeedback?.('err');
            setCombo(0);
            setSlotFlash({ idx, kind: 'err' });
            const nextMistakes = mistakesRef.current + 1;
            mistakesRef.current = nextMistakes;
            updateScore(hitsRef.current, nextMistakes);
          }
        } else {
          soundFx.correct();
          burst('ok', px, py);
          {
            const nextC = combo + 1;
            callout(
              translate(language, nextC >= 3 ? 'ui.calloutPerfect' : 'ui.calloutNice'),
              nextC >= 3 ? 'perfect' : 'ok',
              px,
              Math.max(12, py - 8),
            );
          }
          onActionFeedback?.('ok');
          setSlotFlash({ idx, kind: 'ok' });
          setCombo((c) => c + 1);
          const nextHits = hitsRef.current + 1;
          hitsRef.current = nextHits;
          setHits(nextHits);
          updateScore(nextHits, mistakesRef.current);
          const nextStep = stepRef.current + 1;
          stepRef.current = nextStep;
          setStep(nextStep);
          if (nextStep >= nailOrderRef.current.length) {
            spawnRound(false);
          } else {
            clearSlot(idx);
          }
        }
      } else {
        const elapsed = performance.now() - nailSpawnAtRef.current;
        const perfect = elapsed < spawnIntervalMs * 0.4;
        if (perfect) {
          soundFx.streak(2);
          burst('perfect', px, py);
          callout(translate(language, 'ui.calloutPerfect'), 'perfect', px, Math.max(12, py - 8));
          onActionFeedback?.('perfect');
          setSlotFlash({ idx, kind: 'perfect' });
          setCombo((c) => c + 2);
        } else {
          soundFx.correct();
          burst('ok', px, py);
          callout(
            translate(language, combo + 1 >= 3 ? 'ui.calloutPerfect' : 'ui.calloutNice'),
            combo + 1 >= 3 ? 'perfect' : 'ok',
            px,
            Math.max(12, py - 8),
          );
          onActionFeedback?.('ok');
          setSlotFlash({ idx, kind: 'ok' });
          setCombo((c) => c + 1);
        }
        const nextHits = hitsRef.current + 1;
        hitsRef.current = nextHits;
        setHits(nextHits);
        updateScore(nextHits, mistakesRef.current);
        if (mode === 'double') {
          clearSlot(idx);
          if (!slotsRef.current.includes('nail')) spawnRound(false);
        } else {
          spawnRound(false);
        }
      }
    } else if (
      kind === 'empty' &&
      graceRef.current &&
      graceRef.current.idxs.includes(idx) &&
      Date.now() <= graceRef.current.until
    ) {
      // Brief grace window if the nail just moved milliseconds before the tap landed
      graceRef.current = null;
      soundFx.tap();
      return;
    } else if (kind === 'hazard' || kind === 'empty') {
      if (modifiers.mistakeShields > 0 && kind === 'hazard') {
        onConsumeShield();
        burst('gold', px, py);
        spawnRound(false);
      } else {
        soundFx.wrong();
        burst('err', px, py);
        onActionFeedback?.('err');
        setCombo(0);
        setSlotFlash({ idx, kind: 'err' });
        const nextMistakes = mistakesRef.current + 1;
        mistakesRef.current = nextMistakes;
        updateScore(hitsRef.current, nextMistakes);
      }
    }
    if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
    flashTimerRef.current = window.setTimeout(() => {
      setSlotFlash(null);
      flashTimerRef.current = null;
    }, 220);
  };

  return (
    <div className={styles.wrap}>
      <div className={styles.statusRow}>
        <span className={styles.waveChip}>
          {translate(language, 'ui.waveLabel', {
            current: Math.min(cfg.targetHits, hits + 1),
            total: cfg.targetHits,
          })}
          <StarTally count={stars} />
        </span>
        <div className={styles.statusRight}>
          {combo >= 2 ? (
            <span className={`${styles.comboPill} ${combo >= 5 ? styles.comboHot : ''}`}>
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
        className={`${styles.board} ${feverOn ? feverStyles.feverGlow : ''}`}
        onPointerMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          setHammerPos({
            x: ((e.clientX - rect.left) / rect.width) * 100,
            y: ((e.clientY - rect.top) / rect.height) * 100,
          });
        }}
        onPointerLeave={() => setHammerPos(null)}
      >
        <span className={styles.pegboard} aria-hidden="true" />
        <span className={styles.benchShadow} aria-hidden="true" />
        <span className={styles.modeRibbon}>{translate(language, `minigames.variants.${variantKey}.name`)}</span>
        <span className={styles.toolRail} aria-hidden="true">
          <span className={styles.toolHangA}>
            <GameArtIcon id="subject_crafts_t2" className={styles.toolArt} />
          </span>
          <span className={styles.toolHangB}>
            <GameArtIcon id="craft_wood" className={styles.toolArt} />
          </span>
        </span>
        <span className={styles.woodGrain} aria-hidden="true" />
        {hammerPos && (
          <span
            key={swingTick}
            className={styles.hammerCursor}
            style={{ left: `${hammerPos.x}%`, top: `${hammerPos.y}%` }}
            aria-hidden="true"
          >
            <GameArtIcon id="subject_crafts_t2" className={styles.hammerArt} />
          </span>
        )}
        {slots.map((kind, idx) => {
          const isFlashed = slotFlash?.idx === idx;
          return (
            <button
              key={idx}
              type="button"
              className={`${styles.slot} ${
                kind === 'nail' ? styles.slotNail : kind === 'hazard' ? styles.slotHazard : ''
              } ${mode === 'order' && kind === 'nail' && nailOrder[step] === idx ? styles.slotNext : ''} ${
                isFlashed
                  ? slotFlash.kind === 'perfect'
                    ? styles.slotPerfect
                    : slotFlash.kind === 'ok'
                      ? styles.slotHit
                      : styles.slotErr
                  : ''
              }`}
              onClick={() => handleTap(idx)}
            >
              <span className={styles.slotInset} aria-hidden="true" />
              <span
                key={kind !== 'empty' ? `${roundId}-${kind}` : 'empty'}
                className={kind !== 'empty' ? styles.piecePop : undefined}
              >
                {kind === 'empty' ? (
                  <span className={styles.emptyPeg} aria-hidden="true" />
                ) : (
                  <GameArtIcon
                    id={kind === 'nail' ? 'craft_nail' : 'craft_hand'}
                    className={styles.pieceArt}
                  />
                )}
              </span>
              {mode === 'order' && kind === 'nail' && nailOrder.indexOf(idx) >= step && (
                <span className={styles.orderBadge} aria-hidden="true">
                  {nailOrder.indexOf(idx) + 1}
                </span>
              )}
              {kind === 'nail' && !paused && (
                <span
                  key={roundId}
                  className={styles.lifeBar}
                  style={{ animationDuration: `${spawnIntervalMs}ms` }}
                  aria-hidden="true"
                />
              )}
              {isFlashed && slotFlash.kind !== 'err' && (
                <span className={styles.sparkBurst} aria-hidden="true">
                  ✦ ✦
                </span>
              )}
              {isFlashed && slotFlash.kind === 'err' && (
                <span className={styles.errCross} aria-hidden="true">✗</span>
              )}
            </button>
          );
        })}
        <BonusStar combo={combo} paused={paused} onCollect={handleStar} anchors={[{ x: 14, y: 7 }, { x: 86, y: 7 }]} />
        <FxLayer bursts={bursts} callouts={callouts} />
      </div>
    </div>
  );
}

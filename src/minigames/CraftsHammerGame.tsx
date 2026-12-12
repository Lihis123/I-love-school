import { useCallback, useEffect, useRef, useState } from 'react';
import { soundFx } from '../engine/audio';
import { translate } from '../engine/i18n';
import type { GradeLevel } from '../engine/types';
import { GameArtIcon } from '../components/GameArt';
import styles from './CraftsHammerGame.module.css';
import type { MiniGameProps } from './types';

type SlotKind = 'empty' | 'nail' | 'hazard';

export function getCraftsConfig(grade: GradeLevel) {
  if (grade <= 4) {
    return { targetHits: 10, spawnMs: 1450, hazardChance: 0.2, maxHazards: 1, mistakePenalty: 7 };
  }
  if (grade === 5) {
    return { targetHits: 15, spawnMs: 1180, hazardChance: 0.55, maxHazards: 2, mistakePenalty: 10 };
  }
  return { targetHits: 19, spawnMs: 1050, hazardChance: 0.85, maxHazards: 3, mistakePenalty: 14 };
}

export function getEffectiveCraftsDwellMs(baseMs: number, timeMultiplier: number): number {
  return Math.max(850, Math.round(baseMs * timeMultiplier));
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
  const spawnIntervalMs = getEffectiveCraftsDwellMs(cfg.spawnMs, modifiers.timeMultiplier);

  const [slots, setSlots] = useState<SlotKind[]>(() => {
    const init: SlotKind[] = Array(9).fill('empty');
    init[4] = 'nail';
    return init;
  });
  const [hits, setHits] = useState(0);
  const [roundId, setRoundId] = useState(0);
  const [combo, setCombo] = useState(0);
  const [hammerPos, setHammerPos] = useState<{ x: number; y: number } | null>(null);
  const [slotFlash, setSlotFlash] = useState<{ idx: number; kind: 'ok' | 'err' | 'perfect' } | null>(null);

  const slotsRef = useRef<SlotKind[]>(slots);
  const hitsRef = useRef(0);
  const mistakesRef = useRef(0);
  const prevCheatRef = useRef(cheatSignal);
  const flashTimerRef = useRef<number | null>(null);
  const spawnTimerRef = useRef<number | null>(null);
  const graceRef = useRef<{ idx: number; until: number } | null>(null);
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
      const score = Math.max(0, Math.min(100, Math.round(progress * 100 - penalty)));
      onScoreChange(score);
      if (nextHits >= cfg.targetHits) {
        onComplete(score);
      }
    },
    [cfg.targetHits, cfg.mistakePenalty, onScoreChange, onComplete]
  );

  const spawnRound = useCallback(
    (fromExpiry = false) => {
      const prevNailIdx = slotsRef.current.indexOf('nail');
      const next: SlotKind[] = Array(9).fill('empty');

      const candidates = Array.from({ length: 9 }, (_, i) => i).filter(
        (i) => i !== prevNailIdx
      );
      const nailIdx = candidates[Math.floor(Math.random() * candidates.length)] ?? 0;
      next[nailIdx] = 'nail';

      if (Math.random() < cfg.hazardChance) {
        const hazardPool = Array.from({ length: 9 }, (_, i) => i).filter(
          (i) => i !== nailIdx && !(fromExpiry && i === prevNailIdx)
        );
        const minHazards = cfg.maxHazards >= 3 ? 2 : 1;
        const desiredHazards =
          cfg.maxHazards <= 1
            ? 1
            : minHazards + Math.floor(Math.random() * (cfg.maxHazards - minHazards + 1));
        for (let h = 0; h < desiredHazards && hazardPool.length > 0; h++) {
          const pickIdx = Math.floor(Math.random() * hazardPool.length);
          const hazardIdx = hazardPool.splice(pickIdx, 1)[0];
          next[hazardIdx] = 'hazard';
        }
      }

      if (fromExpiry && prevNailIdx !== -1) {
        graceRef.current = { idx: prevNailIdx, until: Date.now() + 180 };
      } else {
        graceRef.current = null;
      }

      slotsRef.current = next;
      nailSpawnAtRef.current = performance.now();
      setSlots(next);
      setRoundId((r) => r + 1);
    },
    [cfg.hazardChance, cfg.maxHazards]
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
      onActionFeedback?.('ok');
      const nextHits = hitsRef.current + 2;
      hitsRef.current = nextHits;
      setHits(nextHits);
      updateScore(nextHits, mistakesRef.current);
      spawnRound(false);
    }
  }, [cheatSignal, updateScore, spawnRound, onActionFeedback]);

  const handleTap = (idx: number) => {
    if (paused) return;
    const kind = slotsRef.current[idx];
    if (kind === 'nail') {
      const elapsed = performance.now() - nailSpawnAtRef.current;
      const perfect = elapsed < spawnIntervalMs * 0.4;
      if (perfect) {
        soundFx.streak(2);
        onActionFeedback?.('perfect');
        setSlotFlash({ idx, kind: 'perfect' });
        setCombo((c) => c + 2);
      } else {
        soundFx.correct();
        onActionFeedback?.('ok');
        setSlotFlash({ idx, kind: 'ok' });
        setCombo((c) => c + 1);
      }
      const nextHits = hitsRef.current + 1;
      hitsRef.current = nextHits;
      setHits(nextHits);
      updateScore(nextHits, mistakesRef.current);
      spawnRound(false);
    } else if (
      kind === 'empty' &&
      graceRef.current &&
      graceRef.current.idx === idx &&
      Date.now() <= graceRef.current.until
    ) {
      // Brief grace window if the nail just moved milliseconds before the tap landed
      graceRef.current = null;
      soundFx.tap();
      return;
    } else if (kind === 'hazard' || kind === 'empty') {
      if (modifiers.mistakeShields > 0 && kind === 'hazard') {
        onConsumeShield();
        spawnRound(false);
      } else {
        soundFx.wrong();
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
        <span>
          {translate(language, 'ui.waveLabel', {
            current: Math.min(cfg.targetHits, hits + 1),
            total: cfg.targetHits,
          })}
        </span>
        {combo >= 2 ? (
          <span className={styles.comboPill}>
            <GameArtIcon id="flame" className="game-art-inline" /> {translate(language, 'ui.comboLabel', { combo })}
          </span>
        ) : (
          <span>{translate(language, 'subjects.crafts_mid.hint')}</span>
        )}
      </div>

      <div
        className={styles.board}
        onPointerMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          setHammerPos({
            x: ((e.clientX - rect.left) / rect.width) * 100,
            y: ((e.clientY - rect.top) / rect.height) * 100,
          });
        }}
        onPointerLeave={() => setHammerPos(null)}
      >
        {hammerPos && (
          <span
            key={hits}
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
              } ${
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
              <span
                key={kind !== 'empty' ? `${roundId}-${kind}` : 'empty'}
                className={kind !== 'empty' ? styles.piecePop : undefined}
              >
                <GameArtIcon
                  id={kind === 'nail' ? 'craft_nail' : kind === 'hazard' ? 'craft_hand' : 'craft_wood'}
                  className={styles.pieceArt}
                />
              </span>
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
            </button>
          );
        })}
      </div>
    </div>
  );
}

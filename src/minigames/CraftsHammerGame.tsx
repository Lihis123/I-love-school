import { useCallback, useEffect, useRef, useState } from 'react';
import { soundFx } from '../engine/audio';
import { translate } from '../engine/i18n';
import type { GradeLevel } from '../engine/types';
import styles from './CraftsHammerGame.module.css';
import type { MiniGameProps } from './types';

type SlotKind = 'empty' | 'nail' | 'hazard';

function getCraftsConfig(grade: GradeLevel) {
  if (grade <= 4) return { targetHits: 10, spawnMs: 950, hazardChance: 0.2 };
  if (grade === 5) return { targetHits: 12, spawnMs: 780, hazardChance: 0.28 };
  return { targetHits: 14, spawnMs: 650, hazardChance: 0.35 };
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
  const spawnIntervalMs = Math.round(cfg.spawnMs * modifiers.timeMultiplier);

  const [slots, setSlots] = useState<SlotKind[]>(() => {
    const init: SlotKind[] = Array(9).fill('empty');
    init[4] = 'nail';
    return init;
  });
  const [hits, setHits] = useState(0);
  const [slotFlash, setSlotFlash] = useState<{ idx: number; kind: 'ok' | 'err' } | null>(null);

  const hitsRef = useRef(0);
  const mistakesRef = useRef(0);
  const prevCheatRef = useRef(cheatSignal);
  const flashTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
    };
  }, []);

  const updateScore = useCallback(
    (nextHits: number, nextMistakes: number) => {
      const progress = Math.min(1, nextHits / cfg.targetHits);
      const penalty = nextMistakes * 7;
      const score = Math.max(0, Math.min(100, Math.round(progress * 100 - penalty)));
      onScoreChange(score);
      if (nextHits >= cfg.targetHits) {
        onComplete(score);
      }
    },
    [cfg.targetHits, onScoreChange, onComplete]
  );

  const spawnRound = useCallback(() => {
    const next: SlotKind[] = Array(9).fill('empty');
    const nailIdx = Math.floor(Math.random() * 9);
    next[nailIdx] = 'nail';
    if (Math.random() < cfg.hazardChance) {
      let hazardIdx = Math.floor(Math.random() * 9);
      if (hazardIdx === nailIdx) hazardIdx = (nailIdx + 1) % 9;
      next[hazardIdx] = 'hazard';
    }
    setSlots(next);
  }, [cfg.hazardChance]);

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(spawnRound, spawnIntervalMs);
    return () => window.clearInterval(timer);
  }, [paused, spawnIntervalMs, spawnRound]);

  useEffect(() => {
    if (cheatSignal > prevCheatRef.current) {
      prevCheatRef.current = cheatSignal;
      soundFx.correct();
      onActionFeedback?.('ok');
      const nextHits = hitsRef.current + 2;
      hitsRef.current = nextHits;
      setHits(nextHits);
      updateScore(nextHits, mistakesRef.current);
      spawnRound();
    }
  }, [cheatSignal, updateScore, spawnRound, onActionFeedback]);

  const handleTap = (idx: number) => {
    if (paused) return;
    const kind = slots[idx];
    if (kind === 'nail') {
      soundFx.correct();
      onActionFeedback?.('ok');
      setSlotFlash({ idx, kind: 'ok' });
      const nextHits = hitsRef.current + 1;
      hitsRef.current = nextHits;
      setHits(nextHits);
      updateScore(nextHits, mistakesRef.current);
      spawnRound();
    } else if (kind === 'hazard' || kind === 'empty') {
      if (modifiers.mistakeShields > 0 && kind === 'hazard') {
        onConsumeShield();
        spawnRound();
      } else {
        soundFx.wrong();
        onActionFeedback?.('err');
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
        <span>{translate(language, 'subjects.crafts_mid.hint')}</span>
      </div>

      <div className={styles.board}>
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
                  ? slotFlash.kind === 'ok'
                    ? styles.slotHit
                    : styles.slotErr
                  : ''
              }`}
              onClick={() => handleTap(idx)}
            >
              {kind === 'nail' ? '🔩' : kind === 'hazard' ? '🖐️' : '🪵'}
            </button>
          );
        })}
      </div>
    </div>
  );
}

import { useCallback, useEffect, useRef, useState } from 'react';
import { soundFx } from '../engine/audio';
import { translate } from '../engine/i18n';
import type { GradeLevel } from '../engine/types';
import styles from './OddOneOutGame.module.css';
import type { MiniGameProps } from './types';

const SYMBOL_PAIRS: Array<[string, string]> = [
  ['💻', '🖥️'],
  ['🔒', '🔓'],
  ['📁', '📂'],
  ['🔋', '🪫'],
  ['📡', '🛰️'],
  ['⚙️', '🔧'],
  ['🟦', '🟪'],
  ['🟢', '🟡'],
  ['📄', '📃'],
  ['🔔', '🔕'],
];

interface GridRound {
  gridSize: number;
  cols: 3 | 4;
  normal: string;
  odd: string;
  oddIdx: number;
}

function getItConfig(grade: GradeLevel) {
  if (grade <= 7) return { rounds: 7, gridSize: 9, cols: 3 as const };
  if (grade === 8) return { rounds: 8, gridSize: 12, cols: 4 as const };
  return { rounds: 10, gridSize: 16, cols: 4 as const };
}

function makeRound(grade: GradeLevel): GridRound {
  const cfg = getItConfig(grade);
  const pair = SYMBOL_PAIRS[Math.floor(Math.random() * SYMBOL_PAIRS.length)];
  const flip = Math.random() < 0.5;
  return {
    gridSize: cfg.gridSize,
    cols: cfg.cols,
    normal: flip ? pair[0] : pair[1],
    odd: flip ? pair[1] : pair[0],
    oddIdx: Math.floor(Math.random() * cfg.gridSize),
  };
}

export function OddOneOutGame({
  grade,
  language,
  modifiers,
  cheatSignal,
  onConsumeShield,
  onActionFeedback,
  onScoreChange,
  onComplete,
}: MiniGameProps) {
  const cfg = getItConfig(grade);
  const [roundIdx, setRoundIdx] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [combo, setCombo] = useState(0);
  const [round, setRound] = useState<GridRound>(() => makeRound(grade));
  const [cellFlash, setCellFlash] = useState<{ idx: number; kind: 'ok' | 'err' } | null>(null);
  const prevCheatRef = useRef(cheatSignal);
  const flashTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
    };
  }, []);

  const advance = useCallback(
    (wasCorrect: boolean) => {
      const nextRound = roundIdx + 1;
      const nextCorrect = correct + (wasCorrect ? 1 : 0);
      setRoundIdx(nextRound);
      setCorrect(nextCorrect);
      setCombo((c) => (wasCorrect ? c + 1 : 0));

      const score = Math.round((nextCorrect / cfg.rounds) * 100);
      onScoreChange(score);

      if (nextRound >= cfg.rounds) {
        onComplete(score);
        return;
      }
      setRound(makeRound(grade));
    },
    [roundIdx, correct, cfg.rounds, onScoreChange, onComplete, grade]
  );

  useEffect(() => {
    if (cheatSignal > prevCheatRef.current) {
      prevCheatRef.current = cheatSignal;
      soundFx.correct();
      onActionFeedback?.('ok');
      advance(true);
    }
  }, [cheatSignal, advance, onActionFeedback]);

  const handleCellTap = (idx: number) => {
    const isHit = idx === round.oddIdx;
    if (isHit) {
      const nextCombo = combo + 1;
      if (nextCombo >= 2) soundFx.streak(nextCombo);
      else soundFx.correct();
      onActionFeedback?.('ok');
      setCellFlash({ idx, kind: 'ok' });
      advance(true);
    } else if (modifiers.mistakeShields > 0) {
      onConsumeShield();
      advance(true);
    } else {
      soundFx.wrong();
      onActionFeedback?.('err');
      setCellFlash({ idx, kind: 'err' });
      advance(false);
    }
    if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
    flashTimerRef.current = window.setTimeout(() => {
      setCellFlash(null);
      flashTimerRef.current = null;
    }, 200);
  };

  return (
    <div className={styles.wrap}>
      <div className={styles.statusRow}>
        <span>
          {translate(language, 'ui.waveLabel', {
            current: Math.min(cfg.rounds, roundIdx + 1),
            total: cfg.rounds,
          })}
        </span>
        {combo >= 2 ? (
          <span className={styles.comboPill}>
            🔥 {translate(language, 'ui.comboLabel', { combo })}
          </span>
        ) : (
          <span>{translate(language, 'subjects.it_late.hint')}</span>
        )}
      </div>

      <div
        key={roundIdx}
        className={`${round.cols === 3 ? styles.grid3 : styles.grid4} ${styles.gridPop}`}
      >
        {Array.from({ length: round.gridSize }, (_, idx) => {
          const isFlashed = cellFlash?.idx === idx;
          return (
            <button
              key={`${roundIdx}-${idx}`}
              type="button"
              className={`${styles.cell} ${
                isFlashed
                  ? cellFlash.kind === 'ok'
                    ? styles.cellOk
                    : styles.cellErr
                  : ''
              }`}
              onClick={() => handleCellTap(idx)}
            >
              {idx === round.oddIdx ? round.odd : round.normal}
            </button>
          );
        })}
      </div>
    </div>
  );
}

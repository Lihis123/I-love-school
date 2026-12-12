import { useCallback, useEffect, useRef, useState } from 'react';
import { soundFx } from '../engine/audio';
import { translate } from '../engine/i18n';
import type { GradeLevel } from '../engine/types';
import { GameArtIcon } from '../components/GameArt';
import styles from './OddOneOutGame.module.css';
import type { MiniGameProps } from './types';

interface SymbolPair {
  a: string;
  b: string;
  mono?: boolean;
}

const EASY_PAIRS: SymbolPair[] = [
  { a: 'oo_laptop', b: 'oo_monitor' },
  { a: 'oo_lock', b: 'oo_unlock' },
  { a: 'oo_folder', b: 'oo_folder_open' },
  { a: 'oo_battery', b: 'oo_battery_low' },
  { a: 'oo_antenna', b: 'oo_satellite' },
  { a: 'oo_gear', b: 'oo_wrench' },
  { a: 'oo_square_blue', b: 'oo_square_purple' },
  { a: 'oo_circle_green', b: 'oo_circle_yellow' },
  { a: 'oo_page', b: 'oo_page_curl' },
  { a: 'oo_bell', b: 'oo_bell_off' },
];

const MEDIUM_PAIRS: SymbolPair[] = [
  { a: 'oo_page', b: 'oo_page_curl' },
  { a: 'oo_folder', b: 'oo_folder_open' },
  { a: 'oo_bell', b: 'oo_bell_off' },
  { a: 'oo_clock3', b: 'oo_clock4' },
  { a: 'oo_arrow_ne', b: 'oo_arrow_se' },
  { a: 'oo_arrow_w', b: 'oo_arrow_sw' },
  { a: 'oo_square_black', b: 'oo_dot_small' },
  { a: 'O', b: '0', mono: true },
  { a: 'I', b: 'l', mono: true },
  { a: 'B', b: '8', mono: true },
  { a: 'S', b: '5', mono: true },
];

const HARD_PAIRS: SymbolPair[] = [
  { a: 'O', b: '0', mono: true },
  { a: 'I', b: 'l', mono: true },
  { a: 'B', b: '8', mono: true },
  { a: 'S', b: '5', mono: true },
  { a: 'Z', b: '2', mono: true },
  { a: 'rn', b: 'm', mono: true },
  { a: 'cl', b: 'd', mono: true },
  { a: '010', b: '0l0', mono: true },
  { a: '111', b: '1l1', mono: true },
  { a: '()()', b: '(())', mono: true },
  { a: '{}', b: '[]', mono: true },
  { a: ':::', b: ':;:', mono: true },
  { a: 'oo_clock3', b: 'oo_clock4' },
  { a: 'oo_arrow_w', b: 'oo_arrow_sw' },
  { a: 'oo_page', b: 'oo_page_curl' },
];

interface GridRound {
  gridSize: number;
  cols: 3 | 4 | 5;
  normal: string;
  odd: string;
  oddIdx: number;
  mono: boolean;
}

export function getItConfig(grade: GradeLevel) {
  if (grade <= 7) {
    return { rounds: 7, gridSize: 9, cols: 3 as const, tier: 1 as const, mistakePenalty: 0 };
  }
  if (grade === 8) {
    return { rounds: 11, gridSize: 16, cols: 4 as const, tier: 2 as const, mistakePenalty: 3 };
  }
  return { rounds: 15, gridSize: 25, cols: 5 as const, tier: 3 as const, mistakePenalty: 5 };
}

function makeRound(grade: GradeLevel): GridRound {
  const cfg = getItConfig(grade);
  const pool = cfg.tier === 1 ? EASY_PAIRS : cfg.tier === 2 ? MEDIUM_PAIRS : HARD_PAIRS;
  const pair = pool[Math.floor(Math.random() * pool.length)];
  const flip = Math.random() < 0.5;
  return {
    gridSize: cfg.gridSize,
    cols: cfg.cols,
    normal: flip ? pair.a : pair.b,
    odd: flip ? pair.b : pair.a,
    oddIdx: Math.floor(Math.random() * cfg.gridSize),
    mono: Boolean(pair.mono),
  };
}

export function OddOneOutGame({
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
  const cfg = getItConfig(grade);
  const roundMs = Math.round(
    (cfg.tier === 1 ? 5500 : cfg.tier === 2 ? 4500 : 3600) * Math.max(0.7, modifiers.timeMultiplier),
  );
  const [roundIdx, setRoundIdx] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [combo, setCombo] = useState(0);
  const [round, setRound] = useState<GridRound>(() => makeRound(grade));
  const [cellFlash, setCellFlash] = useState<{ idx: number; kind: 'ok' | 'err' } | null>(null);
  const [timeLeft, setTimeLeft] = useState(roundMs);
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
      const nextMistakes = mistakes + (wasCorrect ? 0 : 1);
      setRoundIdx(nextRound);
      setCorrect(nextCorrect);
      setMistakes(nextMistakes);
      setCombo((c) => (wasCorrect ? c + 1 : 0));

      const score = Math.max(
        0,
        Math.round((nextCorrect / cfg.rounds) * 100 - nextMistakes * cfg.mistakePenalty)
      );
      onScoreChange(score);

      if (nextRound >= cfg.rounds) {
        onComplete(score);
        return;
      }
      setRound(makeRound(grade));
    },
    [roundIdx, correct, mistakes, cfg.rounds, cfg.mistakePenalty, onScoreChange, onComplete, grade]
  );

  const handleTimeout = useCallback(() => {
    if (paused) return;
    if (modifiers.mistakeShields > 0) {
      onConsumeShield();
      onActionFeedback?.('ok');
      advance(true);
    } else {
      soundFx.wrong();
      onActionFeedback?.('err');
      advance(false);
    }
  }, [paused, modifiers.mistakeShields, onConsumeShield, onActionFeedback, advance]);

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
      onActionFeedback?.('ok');
      advance(true);
    }
  }, [cheatSignal, advance, onActionFeedback]);

  const handleCellTap = (idx: number) => {
    if (paused) return;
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

  const gridClass =
    round.cols === 3 ? styles.grid3 : round.cols === 4 ? styles.grid4 : styles.grid5;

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
            <GameArtIcon id="flame" className="game-art-inline" /> {translate(language, 'ui.comboLabel', { combo })}
          </span>
        ) : (
          <span>{translate(language, 'subjects.it_late.hint')}</span>
        )}
      </div>

      <div className={styles.roundTimerTrack} aria-hidden="true">
        <div
          className={styles.roundTimerFill}
          style={{ width: `${Math.max(0, Math.min(100, (timeLeft / roundMs) * 100))}%` }}
        />
      </div>

      <div key={roundIdx} className={`${gridClass} ${styles.gridPop}`}>
        {Array.from({ length: round.gridSize }, (_, idx) => {
          const isFlashed = cellFlash?.idx === idx;
          return (
            <button
              key={`${roundIdx}-${idx}`}
              type="button"
              className={`${styles.cell} ${styles.cellPop} ${round.mono ? styles.cellMono : ''} ${
                isFlashed
                  ? cellFlash.kind === 'ok'
                    ? styles.cellOk
                    : styles.cellErr
                  : ''
              }`}
              style={{ animationDelay: `${idx * 18}ms` }}
              onClick={() => handleCellTap(idx)}
            >
              {round.mono ? (
                idx === round.oddIdx ? round.odd : round.normal
              ) : (
                <GameArtIcon
                  id={idx === round.oddIdx ? round.odd : round.normal}
                  className={styles.cellArt}
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

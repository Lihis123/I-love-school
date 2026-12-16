import { useCallback, useEffect, useRef, useState } from 'react';
import { soundFx } from '../engine/audio';
import { translate } from '../engine/i18n';
import type { GradeLevel } from '../engine/types';
import { GameArtIcon } from '../components/GameArt';
import { FxLayer, useArcadeFx, useFever } from './arcade/ArcadeFx';
import { BonusStar, StarTally, starPointsFor } from './arcade/BonusStar';
import feverStyles from './arcade/Fever.module.css';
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

export type OddMode = 'odd' | 'mirror' | 'twin';

export interface GridRound {
  gridSize: number;
  cols: 3 | 4 | 5;
  normal: string;
  odd: string;
  oddIdx: number;
  oddIdxs: number[];
  mono: boolean;
  flipKind: 'mirror' | 'rotate' | null;
}

export function getItConfig(grade: GradeLevel) {
  if (grade <= 7) {
    return { rounds: 7, gridSize: 9, cols: 3 as const, tier: 1 as const, mistakePenalty: 0, mode: 'odd' as OddMode };
  }
  if (grade === 8) {
    return { rounds: 11, gridSize: 16, cols: 4 as const, tier: 2 as const, mistakePenalty: 3, mode: 'mirror' as OddMode };
  }
  return { rounds: 15, gridSize: 25, cols: 5 as const, tier: 3 as const, mistakePenalty: 5, mode: 'twin' as OddMode };
}

export function makeRound(grade: GradeLevel): GridRound {
  const cfg = getItConfig(grade);

  // Grade 8 "Mirror Glitch": every cell identical, one is flipped/rotated.
  // Only asymmetric icons are used so the flip is actually visible.
  if (cfg.mode === 'mirror') {
    const MIRROR_ICONS = [
      'oo_folder',
      'oo_folder_open',
      'oo_page',
      'oo_page_curl',
      'oo_clock3',
      'oo_arrow_ne',
      'oo_arrow_w',
      'oo_arrow_se',
      'oo_arrow_sw',
    ];
    const icon = MIRROR_ICONS[Math.floor(Math.random() * MIRROR_ICONS.length)];
    const oddIdx = Math.floor(Math.random() * cfg.gridSize);
    return {
      gridSize: cfg.gridSize,
      cols: cfg.cols,
      normal: icon,
      odd: icon,
      oddIdx,
      oddIdxs: [oddIdx],
      mono: false,
      flipKind: Math.random() < 0.5 ? 'mirror' : 'rotate',
    };
  }

  const pool = cfg.tier === 1 ? EASY_PAIRS : cfg.tier === 2 ? MEDIUM_PAIRS : HARD_PAIRS;
  const pair = pool[Math.floor(Math.random() * pool.length)];
  const flip = Math.random() < 0.5;
  const oddIdx = Math.floor(Math.random() * cfg.gridSize);
  let oddIdxs = [oddIdx];
  if (cfg.mode === 'twin') {
    let second = Math.floor(Math.random() * cfg.gridSize);
    if (second === oddIdx) second = (oddIdx + 1 + Math.floor(Math.random() * (cfg.gridSize - 1))) % cfg.gridSize;
    oddIdxs = [oddIdx, second];
  }
  return {
    gridSize: cfg.gridSize,
    cols: cfg.cols,
    normal: flip ? pair.a : pair.b,
    odd: flip ? pair.b : pair.a,
    oddIdx,
    oddIdxs,
    mono: Boolean(pair.mono),
    flipKind: null,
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
  const mode = cfg.mode;
  const variantKey = `oddG${Math.min(9, Math.max(7, grade))}` as const;
  const roundMs = Math.round(
    (cfg.tier === 1 ? 7000 : cfg.mode === 'twin' ? 8500 : cfg.tier === 2 ? 5800 : 4800) *
      Math.max(0.7, modifiers.timeMultiplier),
  );
  const [roundIdx, setRoundIdx] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [combo, setCombo] = useState(0);
  const [round, setRound] = useState<GridRound>(() => makeRound(grade));
  const [cellFlash, setCellFlash] = useState<{ idx: number; kind: 'ok' | 'err' } | null>(null);
  const [foundOdds, setFoundOdds] = useState<Set<number>>(new Set());
  const foundOddsRef = useRef<Set<number>>(new Set());
  const wrongsThisRoundRef = useRef(0);
  const [timeLeft, setTimeLeft] = useState(roundMs);
  const [stars, setStars] = useState(0);
  const [starBonus, setStarBonus] = useState(0);
  const { bursts, burst, callouts, callout } = useArcadeFx();
  const feverOn = useFever(combo, translate(language, 'ui.calloutFever'), callout, 50, 20);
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

      const score = Math.min(
        100,
        Math.max(
          0,
          Math.round((nextCorrect / cfg.rounds) * 100 - nextMistakes * cfg.mistakePenalty)
        ) + starBonus
      );
      onScoreChange(score);

      if (nextRound >= cfg.rounds) {
        onComplete(score);
        return;
      }
      setFoundOdds(new Set());
      foundOddsRef.current = new Set();
      wrongsThisRoundRef.current = 0;
      setRound(makeRound(grade));
    },
    [roundIdx, correct, mistakes, cfg.rounds, cfg.mistakePenalty, onScoreChange, onComplete, grade, starBonus]
  );

  const handleTimeout = useCallback(() => {
    if (paused) return;
    if (modifiers.mistakeShields > 0) {
      onConsumeShield();
      burst('gold', 50, 50);
      onActionFeedback?.('ok');
      advance(true);
    } else {
      soundFx.wrong();
      burst('err', 50, 50);
      onActionFeedback?.('err');
      advance(false);
    }
  }, [paused, modifiers.mistakeShields, onConsumeShield, onActionFeedback, advance, burst]);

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
      burst('gold', 50, 50);
      onActionFeedback?.('ok');
      advance(true);
    }
  }, [cheatSignal, advance, onActionFeedback, burst]);

  const handleCellTap = (idx: number) => {
    if (paused) return;
    const cols = round.cols;
    const rows = Math.ceil(round.gridSize / cols);
    const px = (((idx % cols) + 0.5) / cols) * 100;
    const py = ((Math.floor(idx / cols) + 0.5) / rows) * 100;
    // Twin Glitch (Grade 9): find BOTH different cells in the same round.
    if (mode === 'twin') {
      if (foundOddsRef.current.has(idx)) return;
      if (round.oddIdxs.includes(idx)) {
        foundOddsRef.current.add(idx);
        const nextFound = new Set(foundOddsRef.current);
        setFoundOdds(nextFound);
        setCellFlash({ idx, kind: 'ok' });
        const nextCombo = combo + 1;
        if (nextCombo >= 2) soundFx.streak(nextCombo);
        else soundFx.correct();
        burst('ok', px, py);
        callout(
          translate(language, nextCombo >= 3 ? 'ui.calloutPerfect' : 'ui.calloutNice'),
          nextCombo >= 3 ? 'perfect' : 'ok',
          px,
          Math.max(14, py - 8),
        );
        onActionFeedback?.('ok');
        if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
        flashTimerRef.current = window.setTimeout(() => setCellFlash(null), 200);
        if (nextFound.size >= round.oddIdxs.length) {
          advance(wrongsThisRoundRef.current === 0);
        }
        return;
      }
      wrongsThisRoundRef.current += 1;
      soundFx.wrong();
      burst('err', px, py);
      onActionFeedback?.('err');
      setCellFlash({ idx, kind: 'err' });
      if (modifiers.mistakeShields > 0) {
        onConsumeShield();
      } else {
        const nextMistakes = mistakes + 1;
        setMistakes(nextMistakes);
        setCombo(0);
        onScoreChange(
          Math.min(
            100,
            Math.max(0, Math.round((correct / cfg.rounds) * 100 - nextMistakes * cfg.mistakePenalty)) +
              starBonus,
          ),
        );
      }
      if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
      flashTimerRef.current = window.setTimeout(() => setCellFlash(null), 200);
      return;
    }
    const isHit = idx === round.oddIdx;
    if (isHit) {
      const nextCombo = combo + 1;
      if (nextCombo >= 2) soundFx.streak(nextCombo);
      else soundFx.correct();
      burst(nextCombo >= 3 ? 'perfect' : 'ok', px, py);
      callout(
        translate(language, nextCombo >= 3 ? 'ui.calloutPerfect' : 'ui.calloutNice'),
        nextCombo >= 3 ? 'perfect' : 'ok',
        px,
        Math.max(14, py - 8),
      );
      onActionFeedback?.('ok');
      setCellFlash({ idx, kind: 'ok' });
      advance(true);
    } else if (modifiers.mistakeShields > 0) {
      onConsumeShield();
      burst('gold', px, py);
      advance(true);
    } else {
      soundFx.wrong();
      burst('err', px, py);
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
        <span className={styles.waveChip}>
          {translate(language, 'ui.waveLabel', {
            current: Math.min(cfg.rounds, roundIdx + 1),
            total: cfg.rounds,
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

      <div className={styles.roundTimerTrack} aria-hidden="true">
        <div
          className={styles.roundTimerFill}
          style={{ width: `${Math.max(0, Math.min(100, (timeLeft / roundMs) * 100))}%` }}
        />
        <span className={styles.signalBars}>
          <span />
          <span />
          <span />
          <span />
        </span>
      </div>

      <div className={`${styles.monitor} ${feverOn ? feverStyles.feverGlow : ''}`}>
        <span className={styles.monitorBackdrop} aria-hidden="true" />
        <span className={styles.crtScan} aria-hidden="true" />
        <span className={styles.crtNoise} aria-hidden="true" />
        <span className={styles.monitorLed} aria-hidden="true" />
        <span className={styles.modeRibbon}>{translate(language, `minigames.variants.${variantKey}.name`)}</span>
        <BonusStar combo={combo} paused={paused} onCollect={handleStar} anchors={[{ x: 12, y: 6 }, { x: 88, y: 6 }]} />
        <div key={roundIdx} className={`${gridClass} ${styles.gridPop}`}>
          {Array.from({ length: round.gridSize }, (_, idx) => {
            const isFlashed = cellFlash?.idx === idx;
            const isOddCell = round.oddIdxs.includes(idx);
            const isFound = foundOdds.has(idx);
            const flipClass =
              mode === 'mirror' && idx === round.oddIdx
                ? round.flipKind === 'rotate'
                  ? styles.cellRotated
                  : styles.cellMirrored
                : '';
            return (
              <button
                key={`${roundIdx}-${idx}`}
                type="button"
                className={`${styles.cell} ${styles.cellPop} ${round.mono ? styles.cellMono : ''} ${
                  isFound ? styles.cellFound : ''
                } ${
                  isFlashed
                    ? cellFlash.kind === 'ok'
                      ? styles.cellOk
                      : styles.cellErr
                    : ''
                }`}
                style={{ animationDelay: `${idx * 18}ms` }}
                onClick={() => handleCellTap(idx)}
              >
                <span className={styles.cellGlow} aria-hidden="true" />
                {round.mono ? (
                  isOddCell ? round.odd : round.normal
                ) : (
                  <GameArtIcon
                    id={mode === 'mirror' ? round.normal : isOddCell ? round.odd : round.normal}
                    className={`${styles.cellArt} ${flipClass}`}
                  />
                )}
                {isFound && <span className={styles.foundRing} aria-hidden="true" />}
              </button>
            );
          })}
          <FxLayer bursts={bursts} callouts={callouts} />
        </div>
      </div>
      <div className={styles.monitorFooter} aria-hidden="true">
        <span className={styles.footerDot} />
        <span>SCAN {String(Math.min(cfg.rounds, roundIdx + 1)).padStart(2, '0')}/{cfg.rounds}</span>
        <span className={styles.footerBlink}>{mode === 'twin' ? 'DUAL GLITCH' : mode === 'mirror' ? 'MIRROR' : 'ODD'}</span>
      </div>
    </div>
  );
}

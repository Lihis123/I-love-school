import { useCallback, useEffect, useRef, useState } from 'react';
import { soundFx } from '../engine/audio';
import { translate } from '../engine/i18n';
import type { GradeLevel } from '../engine/types';
import { GameArtIcon } from '../components/GameArt';
import { FxLayer, useArcadeFx, useFever } from './arcade/ArcadeFx';
import { BonusStar, StarTally, starPointsFor } from './arcade/BonusStar';
import feverStyles from './arcade/Fever.module.css';
import styles from './OperatorBlitzGame.module.css';
import type { MiniGameProps } from './types';

type OpSymbol = '+' | '−' | '×' | '÷';
const OPS: OpSymbol[] = ['+', '−', '×', '÷'];

export interface OpQuestion {
  kind: 'op';
  prompt: string;
  answer: OpSymbol;
  result: number;
  leftLabel: string;
  rightLabel: string;
}

export interface TrueFalseQuestion {
  kind: 'truefalse';
  prompt: string;
  isTrue: boolean;
}

export type BlitzQuestion = OpQuestion | TrueFalseQuestion;
export type OperatorMode = 'hunt' | 'truefalse' | 'double';

function randInt(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1));
}

export function getOpConfig(grade: GradeLevel) {
  if (grade <= 7) {
    return { target: 9, twoStepChance: 0, mistakePenalty: 0, mode: 'hunt' as OperatorMode };
  }
  if (grade === 8) {
    return { target: 12, twoStepChance: 0.35, mistakePenalty: 3, mode: 'truefalse' as OperatorMode };
  }
  return { target: 15, twoStepChance: 0.65, mistakePenalty: 5, mode: 'double' as OperatorMode };
}

export function generateTrueFalseQuestion(grade: GradeLevel): TrueFalseQuestion {
  const fmt = (n: number) => (n < 0 ? `(${n})` : `${n}`);
  const op = OPS[randInt(0, OPS.length - 1)];
  let a = randInt(2, grade >= 9 ? 18 : 14);
  let b = randInt(2, grade >= 9 ? 12 : 10);
  if (op === '÷') {
    const q = randInt(2, 12);
    a = b * q;
  }
  const result =
    op === '+' ? a + b : op === '−' ? a - b : op === '×' ? a * b : a / b;
  const isTrue = Math.random() < 0.5;
  const shown = isTrue ? result : result + (Math.random() < 0.5 ? randInt(1, 4) : -randInt(1, 4));
  return { kind: 'truefalse', prompt: `${fmt(a)} ${op} ${fmt(b)} = ${shown}`, isTrue };
}

export function makeNumberOptions(result: number): number[] {
  const set = new Set<number>([result]);
  const offsets = [1, -1, 2, -2, 10, -10, 3, -3, 5, -5];
  let guard = 0;
  while (set.size < 4 && guard < 40) {
    guard++;
    set.add(result + offsets[randInt(0, offsets.length - 1)]);
  }
  while (set.size < 4) set.add(result + set.size + 1);
  const arr = Array.from(set);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function generateOpQuestion(grade: GradeLevel): OpQuestion {
  const cfg = getOpConfig(grade);
  const fmt = (n: number) => (n < 0 ? `(${n})` : `${n}`);

  // Ensure the chosen operator produces a unique result among +, −, ×, ÷
  for (let guard = 0; guard < 40; guard++) {
    const op = OPS[randInt(0, OPS.length - 1)];

    if (Math.random() < cfg.twoStepChance) {
      const firstIsMul = Math.random() < 0.7;
      let left = randInt(2, grade >= 9 ? 9 : 7);
      let mid = randInt(2, grade >= 9 ? 8 : 6);
      if (grade >= 9 && Math.random() < 0.35) left = -left;

      let exprPrefix = '';
      let lhsVal = 0;
      if (firstIsMul) {
        lhsVal = left * mid;
        exprPrefix = `${fmt(left)} × ${fmt(mid)}`;
      } else {
        const q = randInt(2, 9) * (grade >= 9 && Math.random() < 0.35 ? -1 : 1);
        left = q * mid;
        lhsVal = q;
        exprPrefix = `${fmt(left)} ÷ ${fmt(mid)}`;
      }

      let right = randInt(2, grade >= 9 ? 12 : 9);
      if (op === '÷') {
        const divisors = [2, 3, 4, 5, 6].filter((d) => lhsVal % d === 0);
        if (divisors.length === 0) continue;
        right = divisors[randInt(0, divisors.length - 1)];
      } else if (grade >= 9 && Math.random() < 0.3) {
        right = -right;
      }

      const results: Record<OpSymbol, number | null> = {
        '+': lhsVal + right,
        '−': lhsVal - right,
        '×': lhsVal * right,
        '÷': right !== 0 && lhsVal % right === 0 ? lhsVal / right : null,
      };
      const targetVal = results[op];
      if (targetVal === null) continue;
      const matches = OPS.filter((o) => results[o] === targetVal);
      if (matches.length === 1) {
        return {
          kind: 'op',
          prompt: `${exprPrefix} ? ${fmt(right)} = ${targetVal}`,
          answer: op,
          result: targetVal,
          leftLabel: exprPrefix,
          rightLabel: fmt(right),
        };
      }
      continue;
    }

    let a = randInt(2, grade >= 9 ? 18 : grade === 8 ? 15 : 11);
    let b = randInt(2, grade >= 9 ? 12 : grade === 8 ? 10 : 8);
    if (op === '÷') {
      const q = randInt(2, grade >= 9 ? 12 : 9);
      a = b * q;
    }
    if (grade >= 8 && Math.random() < (grade >= 9 ? 0.5 : 0.35) && op !== '÷') {
      a = -a;
    }
    if (grade >= 8 && Math.random() < (grade >= 9 ? 0.35 : 0.2) && op !== '÷') {
      b = -b;
    }

    const results: Record<OpSymbol, number | null> = {
      '+': a + b,
      '−': a - b,
      '×': a * b,
      '÷': b !== 0 && a % b === 0 ? a / b : null,
    };
    const targetVal = results[op];
    if (targetVal === null) continue;
    const matches = OPS.filter((o) => results[o] === targetVal);
    if (matches.length === 1) {
      return {
        kind: 'op',
        prompt: `${fmt(a)} ? ${fmt(b)} = ${targetVal}`,
        answer: op,
        result: targetVal,
        leftLabel: fmt(a),
        rightLabel: fmt(b),
      };
    }
  }
  return { kind: 'op', prompt: '6 ? 4 = 24', answer: '×', result: 24, leftLabel: '6', rightLabel: '4' };
}

export function generateBlitzQuestion(grade: GradeLevel, mode: OperatorMode): BlitzQuestion {
  if (mode === 'truefalse' && Math.random() < 0.5) {
    return generateTrueFalseQuestion(grade);
  }
  return generateOpQuestion(grade);
}

export function OperatorBlitzGame({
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
  const cfg = getOpConfig(grade);
  const target = cfg.target;
  const mode = cfg.mode;
  const variantKey = `opG${Math.min(9, Math.max(7, grade))}` as const;
  const questionMs = Math.round(
    (grade <= 7 ? 12000 : grade === 8 ? 10000 : 8200) * Math.max(0.7, modifiers.timeMultiplier),
  );
  const [question, setQuestion] = useState<BlitzQuestion>(() => generateBlitzQuestion(grade, mode));
  const [stage, setStage] = useState<1 | 2>(1);
  const [chosenOp, setChosenOp] = useState<OpSymbol | null>(null);
  const [numberOptions, setNumberOptions] = useState<number[]>([]);
  const opQuestion = question.kind === 'op' ? question : null;
  const [answered, setAnswered] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [combo, setCombo] = useState(0);
  const [flash, setFlash] = useState<'ok' | 'err' | null>(null);
  const [timeLeft, setTimeLeft] = useState(questionMs);
  const [stars, setStars] = useState(0);
  const [starBonus, setStarBonus] = useState(0);
  const { bursts, burst, callouts, callout } = useArcadeFx();
  const feverOn = useFever(combo, translate(language, 'ui.calloutFever'), callout, 50, 30);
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
      const nextAnswered = answered + 1;
      const nextCorrect = correct + (wasCorrect ? 1 : 0);
      const nextMistakes = mistakes + (wasCorrect ? 0 : 1);
      setAnswered(nextAnswered);
      setCorrect(nextCorrect);
      setMistakes(nextMistakes);
      setCombo((c) => (wasCorrect ? c + 1 : 0));

      const completion = Math.min(1, nextCorrect / target);
      const accuracy = nextAnswered > 0 ? nextCorrect / nextAnswered : 1;
      const score = Math.min(
        100,
        Math.max(
          0,
          Math.round(completion * 80 + accuracy * 20 * completion - nextMistakes * cfg.mistakePenalty)
        ) + starBonus
      );
      onScoreChange(score);

      if (nextCorrect >= target || nextAnswered >= target + 3) {
        onComplete(score);
        return;
      }
      setStage(1);
      setChosenOp(null);
      setQuestion(generateBlitzQuestion(grade, mode));
    },
    [answered, correct, mistakes, target, cfg.mistakePenalty, onScoreChange, onComplete, grade, mode, starBonus]
  );

  const handleTimeout = useCallback(() => {
    if (paused) return;
    if (modifiers.mistakeShields > 0) {
      onConsumeShield();
      soundFx.tap();
      burst('gold', 50, 50);
      triggerFlash('ok');
      onActionFeedback?.('ok');
      advance(true);
    } else {
      soundFx.wrong();
      burst('err', 50, 50);
      triggerFlash('err');
      onActionFeedback?.('err');
      advance(false);
    }
  }, [paused, modifiers.mistakeShields, onConsumeShield, onActionFeedback, advance, triggerFlash, burst]);

  // Per-question rush timer
  useEffect(() => {
    setTimeLeft(questionMs);
    if (paused) return;
    const t0 = performance.now();
    const iv = window.setInterval(() => {
      const left = questionMs - (performance.now() - t0);
      if (left <= 0) {
        window.clearInterval(iv);
        setTimeLeft(0);
        handleTimeout();
      } else {
        setTimeLeft(left);
      }
    }, 100);
    return () => window.clearInterval(iv);
  }, [answered, paused, questionMs, handleTimeout, stage]);

  useEffect(() => {
    if (cheatSignal > prevCheatRef.current) {
      prevCheatRef.current = cheatSignal;
      soundFx.correct();
      burst('gold', 50, 50);
      triggerFlash('ok');
      onActionFeedback?.('ok');
      advance(true);
    }
  }, [cheatSignal, advance, triggerFlash, onActionFeedback, burst]);

  const handlePick = (op: OpSymbol) => {
    if (paused || !opQuestion) return;
    if (op === opQuestion.answer) {
      const nextCombo = combo + 1;
      if (nextCombo >= 2) soundFx.streak(nextCombo);
      else soundFx.correct();
      burst('ok', 50, 62);
      callout(
        translate(language, nextCombo >= 3 ? 'ui.calloutPerfect' : 'ui.calloutNice'),
        nextCombo >= 3 ? 'perfect' : 'ok',
        50,
        26,
      );
      triggerFlash('ok');
      onActionFeedback?.('ok');
      // Double Trouble (Grade 9): correct operator opens the number stage.
      if (mode === 'double' && stage === 1) {
        setChosenOp(op);
        setNumberOptions(makeNumberOptions(opQuestion.result));
        setStage(2);
        return;
      }
      advance(true);
    } else if (modifiers.mistakeShields > 0) {
      onConsumeShield();
      burst('gold', 50, 62);
      triggerFlash('ok');
      if (mode === 'double' && stage === 1) {
        setChosenOp(opQuestion.answer);
        setNumberOptions(makeNumberOptions(opQuestion.result));
        setStage(2);
        return;
      }
      advance(true);
    } else {
      soundFx.wrong();
      burst('err', 50, 62);
      triggerFlash('err');
      onActionFeedback?.('err');
      advance(false);
    }
  };

  const handlePickBool = (value: boolean) => {
    if (paused || question.kind !== 'truefalse') return;
    if (value === question.isTrue) {
      const nextCombo = combo + 1;
      if (nextCombo >= 2) soundFx.streak(nextCombo);
      else soundFx.correct();
      burst('ok', 50, 62);
      callout(
        translate(language, nextCombo >= 3 ? 'ui.calloutPerfect' : 'ui.calloutNice'),
        nextCombo >= 3 ? 'perfect' : 'ok',
        50,
        26,
      );
      triggerFlash('ok');
      onActionFeedback?.('ok');
      advance(true);
    } else if (modifiers.mistakeShields > 0) {
      onConsumeShield();
      burst('gold', 50, 62);
      triggerFlash('ok');
      advance(true);
    } else {
      soundFx.wrong();
      burst('err', 50, 62);
      triggerFlash('err');
      onActionFeedback?.('err');
      advance(false);
    }
  };

  const handlePickNumber = (value: number) => {
    if (paused || !opQuestion) return;
    if (value === opQuestion.result) {
      const nextCombo = combo + 1;
      if (nextCombo >= 2) soundFx.streak(nextCombo);
      else soundFx.correct();
      burst(nextCombo >= 3 ? 'perfect' : 'ok', 50, 62);
      callout(
        translate(language, nextCombo >= 3 ? 'ui.calloutPerfect' : 'ui.calloutNice'),
        nextCombo >= 3 ? 'perfect' : 'ok',
        50,
        26,
      );
      triggerFlash('ok');
      onActionFeedback?.('ok');
      advance(true);
    } else if (modifiers.mistakeShields > 0) {
      onConsumeShield();
      burst('gold', 50, 62);
      triggerFlash('ok');
      advance(true);
    } else {
      soundFx.wrong();
      burst('err', 50, 62);
      triggerFlash('err');
      onActionFeedback?.('err');
      advance(false);
    }
  };

  const displayPrompt =
    mode === 'double' && stage === 2 && opQuestion && chosenOp
      ? `${opQuestion.leftLabel} ${chosenOp} ${opQuestion.rightLabel} = ?`
      : question.prompt;

  return (
    <div className={styles.wrap}>
      <div className={styles.statusRow}>
        <span className={styles.waveChip}>
          {translate(language, 'ui.waveLabel', {
            current: Math.min(target, correct + 1),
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
        className={`${styles.promptBox} ${
          flash === 'ok' ? styles.flashOk : flash === 'err' ? styles.flashErr : ''
        } ${feverOn ? feverStyles.feverGlow : ''}`}
      >
        <span className={styles.consoleGlow} aria-hidden="true" />
        <span className={styles.consoleRivets} aria-hidden="true" />
        <span className={styles.modeRibbon}>{translate(language, `minigames.variants.${variantKey}.name`)}</span>
        <span className={styles.displayScan} aria-hidden="true" />
        <span className={styles.warningLampA} aria-hidden="true" />
        <span className={styles.warningLampB} aria-hidden="true" />
        {mode === 'double' && (
          <span className={styles.stepChip}>
            {translate(language, 'ui.stepLabel', { current: stage })}
          </span>
        )}
        <span key={`${answered}-${stage}`} className={styles.promptPop}>
          {displayPrompt}
        </span>
        <div className={styles.opTimerTrack} aria-hidden="true">
          <div
            className={styles.opTimerFill}
            style={{ width: `${Math.max(0, Math.min(100, (timeLeft / questionMs) * 100))}%` }}
          />
          <span className={styles.timerGlow} />
        </div>
        <BonusStar combo={combo} paused={paused} onCollect={handleStar} anchors={[{ x: 12, y: 52 }, { x: 88, y: 52 }]} />
        <FxLayer bursts={bursts} callouts={callouts} />
      </div>

      {question.kind === 'truefalse' ? (
        <div className={styles.tfRow}>
          <button type="button" className={styles.tfTrue} onClick={() => handlePickBool(true)}>
            <span className={styles.tfIcon} aria-hidden="true">✓</span>
            <span className={styles.tfLabel}>{translate(language, 'ui.trueBtn')}</span>
            <span className={styles.tfSub} aria-hidden="true">TRUE</span>
          </button>
          <button type="button" className={styles.tfFalse} onClick={() => handlePickBool(false)}>
            <span className={styles.tfIcon} aria-hidden="true">✗</span>
            <span className={styles.tfLabel}>{translate(language, 'ui.falseBtn')}</span>
            <span className={styles.tfSub} aria-hidden="true">FALSE</span>
          </button>
        </div>
      ) : mode === 'double' && stage === 2 ? (
        <div className={styles.numGrid}>
          {numberOptions.map((value) => (
            <button
              key={value}
              type="button"
              className={styles.numBtn}
              onClick={() => handlePickNumber(value)}
            >
              {value}
            </button>
          ))}
        </div>
      ) : (
        <div className={styles.opRow}>
          {OPS.map((op) => (
            <button
              key={op}
              type="button"
              className={styles.opBtn}
              onClick={() => handlePick(op)}
            >
              {op}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

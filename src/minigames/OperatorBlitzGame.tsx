import { useCallback, useEffect, useRef, useState } from 'react';
import { soundFx } from '../engine/audio';
import { translate } from '../engine/i18n';
import type { GradeLevel } from '../engine/types';
import { GameArtIcon } from '../components/GameArt';
import styles from './OperatorBlitzGame.module.css';
import type { MiniGameProps } from './types';

type OpSymbol = '+' | '−' | '×' | '÷';
const OPS: OpSymbol[] = ['+', '−', '×', '÷'];

interface OpQuestion {
  prompt: string;
  answer: OpSymbol;
}

function randInt(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1));
}

export function getOpConfig(grade: GradeLevel) {
  if (grade <= 7) {
    return { target: 9, twoStepChance: 0, mistakePenalty: 0 };
  }
  if (grade === 8) {
    return { target: 12, twoStepChance: 0.35, mistakePenalty: 3 };
  }
  return { target: 15, twoStepChance: 0.65, mistakePenalty: 5 };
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
        return { prompt: `${exprPrefix} ? ${fmt(right)} = ${targetVal}`, answer: op };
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
      return { prompt: `${fmt(a)} ? ${fmt(b)} = ${targetVal}`, answer: op };
    }
  }
  return { prompt: '6 ? 4 = 24', answer: '×' };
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
  const questionMs = Math.round(
    (grade <= 7 ? 9500 : grade === 8 ? 8000 : 6500) * Math.max(0.7, modifiers.timeMultiplier),
  );
  const [question, setQuestion] = useState<OpQuestion>(() => generateOpQuestion(grade));
  const [answered, setAnswered] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [combo, setCombo] = useState(0);
  const [flash, setFlash] = useState<'ok' | 'err' | null>(null);
  const [timeLeft, setTimeLeft] = useState(questionMs);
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
      const score = Math.max(
        0,
        Math.round(completion * 80 + accuracy * 20 * completion - nextMistakes * cfg.mistakePenalty)
      );
      onScoreChange(score);

      if (nextCorrect >= target || nextAnswered >= target + 3) {
        onComplete(score);
        return;
      }
      setQuestion(generateOpQuestion(grade));
    },
    [answered, correct, mistakes, target, cfg.mistakePenalty, onScoreChange, onComplete, grade]
  );

  const handleTimeout = useCallback(() => {
    if (paused) return;
    if (modifiers.mistakeShields > 0) {
      onConsumeShield();
      soundFx.tap();
      triggerFlash('ok');
      onActionFeedback?.('ok');
      advance(true);
    } else {
      soundFx.wrong();
      triggerFlash('err');
      onActionFeedback?.('err');
      advance(false);
    }
  }, [paused, modifiers.mistakeShields, onConsumeShield, onActionFeedback, advance, triggerFlash]);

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
  }, [answered, paused, questionMs, handleTimeout]);

  useEffect(() => {
    if (cheatSignal > prevCheatRef.current) {
      prevCheatRef.current = cheatSignal;
      soundFx.correct();
      triggerFlash('ok');
      onActionFeedback?.('ok');
      advance(true);
    }
  }, [cheatSignal, advance, triggerFlash, onActionFeedback]);

  const handlePick = (op: OpSymbol) => {
    if (paused) return;
    if (op === question.answer) {
      const nextCombo = combo + 1;
      if (nextCombo >= 2) soundFx.streak(nextCombo);
      else soundFx.correct();
      triggerFlash('ok');
      onActionFeedback?.('ok');
      advance(true);
    } else if (modifiers.mistakeShields > 0) {
      onConsumeShield();
      triggerFlash('ok');
      advance(true);
    } else {
      soundFx.wrong();
      triggerFlash('err');
      onActionFeedback?.('err');
      advance(false);
    }
  };

  return (
    <div className={styles.wrap}>
      <div className={styles.statusRow}>
        <span>
          {translate(language, 'ui.waveLabel', {
            current: Math.min(target, correct + 1),
            total: target,
          })}
        </span>
        {combo >= 2 ? (
          <span className={styles.comboPill}>
            <GameArtIcon id="flame" className="game-art-inline" /> {translate(language, 'ui.comboLabel', { combo })}
          </span>
        ) : (
          <span>{translate(language, 'subjects.algebra_late.hint')}</span>
        )}
      </div>

      <div
        className={`${styles.promptBox} ${
          flash === 'ok' ? styles.flashOk : flash === 'err' ? styles.flashErr : ''
        }`}
      >
        <span key={answered} className={styles.promptPop}>
          {question.prompt}
        </span>
        <div className={styles.opTimerTrack} aria-hidden="true">
          <div
            className={styles.opTimerFill}
            style={{ width: `${Math.max(0, Math.min(100, (timeLeft / questionMs) * 100))}%` }}
          />
        </div>
      </div>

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
    </div>
  );
}

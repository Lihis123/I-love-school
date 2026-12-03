import { useCallback, useEffect, useRef, useState } from 'react';
import { soundFx } from '../engine/audio';
import { translate } from '../engine/i18n';
import type { GradeLevel } from '../engine/types';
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

function generateOpQuestion(grade: GradeLevel): OpQuestion {
  // Ensure the chosen operator produces a unique result among +, −, ×, ÷
  for (let guard = 0; guard < 30; guard++) {
    const op = OPS[randInt(0, OPS.length - 1)];
    let a = randInt(2, grade >= 8 ? 14 : 11);
    let b = randInt(2, grade >= 8 ? 10 : 8);
    if (op === '÷') {
      const q = randInt(2, 9);
      a = b * q;
    }
    if (grade >= 8 && Math.random() < 0.35 && op !== '÷') {
      a = -a;
    }

    const results: Record<OpSymbol, number | null> = {
      '+': a + b,
      '−': a - b,
      '×': a * b,
      '÷': a % b === 0 ? a / b : null,
    };
    const targetVal = results[op];
    if (targetVal === null) continue;
    const matches = OPS.filter((o) => results[o] === targetVal);
    if (matches.length === 1) {
      const aStr = a < 0 ? `(${a})` : `${a}`;
      return { prompt: `${aStr} ? ${b} = ${targetVal}`, answer: op };
    }
  }
  return { prompt: '6 ? 4 = 24', answer: '×' };
}

function getTargetCount(grade: GradeLevel): number {
  if (grade <= 7) return 9;
  if (grade === 8) return 11;
  return 12;
}

export function OperatorBlitzGame({
  grade,
  language,
  modifiers,
  cheatSignal,
  onConsumeShield,
  onActionFeedback,
  onScoreChange,
  onComplete,
}: MiniGameProps) {
  const target = getTargetCount(grade);
  const [question, setQuestion] = useState<OpQuestion>(() => generateOpQuestion(grade));
  const [answered, setAnswered] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [combo, setCombo] = useState(0);
  const [flash, setFlash] = useState<'ok' | 'err' | null>(null);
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
      setAnswered(nextAnswered);
      setCorrect(nextCorrect);
      setCombo((c) => (wasCorrect ? c + 1 : 0));

      const completion = Math.min(1, nextCorrect / target);
      const accuracy = nextAnswered > 0 ? nextCorrect / nextAnswered : 1;
      const score = Math.round(completion * 80 + accuracy * 20 * completion);
      onScoreChange(score);

      if (nextCorrect >= target || nextAnswered >= target + 3) {
        onComplete(score);
        return;
      }
      setQuestion(generateOpQuestion(grade));
    },
    [answered, correct, target, onScoreChange, onComplete, grade]
  );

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
            🔥 {translate(language, 'ui.comboLabel', { combo })}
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

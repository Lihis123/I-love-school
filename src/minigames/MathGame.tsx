import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundFx } from '../engine/audio';
import { translate } from '../engine/i18n';
import { shuffleArray } from '../engine/prng';
import type { GradeLevel } from '../engine/types';
import { GameArtIcon } from '../components/GameArt';
import styles from './MathGame.module.css';
import type { MiniGameProps } from './types';

interface MathQuestion {
  prompt: string;
  answer: number;
  options: number[];
}

export function getMathConfig(grade: GradeLevel) {
  if (grade <= 1) return { target: 7, showApples: true, mistakePenalty: 0 };
  if (grade === 2) return { target: 10, showApples: false, mistakePenalty: 3 };
  return { target: 13, showApples: false, mistakePenalty: 5 };
}

function randInt(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function generateQuestion(grade: GradeLevel): MathQuestion {
  let prompt = '';
  let answer = 0;
  const extraTraps: number[] = [];

  if (grade <= 1) {
    const a = randInt(1, 9);
    const b = randInt(1, 9);
    if (Math.random() < 0.55) {
      prompt = `${a} + ${b} = ?`;
      answer = a + b;
    } else {
      const hi = Math.max(a, b);
      const lo = Math.min(a, b);
      prompt = `${hi} − ${lo} = ?`;
      answer = hi - lo;
    }
  } else if (grade === 2) {
    const mode = Math.random();
    if (mode < 0.38) {
      if (Math.random() < 0.55) {
        const a = randInt(14, 49);
        const b = randInt(8, 29);
        prompt = `${a} + ${b} = ?`;
        answer = a + b;
      } else {
        const a = randInt(25, 68);
        const b = randInt(9, 24);
        prompt = `${a} − ${b} = ?`;
        answer = a - b;
      }
      extraTraps.push(answer + 10, answer - 10);
    } else if (mode < 0.75) {
      const a = randInt(3, 9);
      const b = randInt(3, 9);
      prompt = `${a} × ${b} = ?`;
      answer = a * b;
      extraTraps.push(answer + a, answer - b);
    } else if (Math.random() < 0.5) {
      const a = randInt(4, 16);
      const b = randInt(5, 19);
      prompt = `? + ${b} = ${a + b}`;
      answer = a;
    } else {
      const a = randInt(3, 9);
      const x = randInt(3, 9);
      prompt = `${a} × ? = ${a * x}`;
      answer = x;
    }
  } else if (grade === 3) {
    const mode = Math.random();
    if (mode < 0.38) {
      const a = randInt(3, 9);
      const b = randInt(3, 9);
      const c = randInt(2, 15);
      if (Math.random() < 0.5 || a * b <= c) {
        prompt = `${a} × ${b} + ${c} = ?`;
        answer = a * b + c;
        extraTraps.push(a * (b + c));
      } else {
        prompt = `${a} × ${b} − ${c} = ?`;
        answer = a * b - c;
        extraTraps.push(a * Math.max(1, b - c));
      }
      extraTraps.push(answer + 10, Math.max(0, answer - 10));
    } else if (mode < 0.72) {
      if (Math.random() < 0.5) {
        const a = randInt(6, 12);
        const b = randInt(4, 12);
        prompt = `${a} × ${b} = ?`;
        answer = a * b;
        extraTraps.push(answer + a, answer - b, answer + 10);
      } else {
        const b = randInt(4, 12);
        const ans = randInt(4, 14);
        prompt = `${b * ans} ÷ ${b} = ?`;
        answer = ans;
      }
    } else {
      const a = randInt(2, 7);
      const x = randInt(2, 9);
      const c = randInt(2, 12);
      const total = a * x + c;
      prompt = `${a} × ? + ${c} = ${total}`;
      answer = x;
    }
  } else if (grade <= 7) {
    if (Math.random() < 0.5) {
      const a = randInt(-12, 12);
      const b = randInt(2, 15);
      prompt = `${a} − ${b} = ?`;
      answer = a - b;
    } else {
      const pcts = [10, 20, 25, 50];
      const pct = pcts[randInt(0, pcts.length - 1)];
      const base = randInt(2, 12) * (pct === 25 ? 4 : 10);
      prompt = `${pct}% × ${base} = ?`;
      answer = (pct / 100) * base;
    }
  } else {
    if (Math.random() < 0.6) {
      const x = randInt(-6, 10);
      const a = randInt(2, 5);
      const b = randInt(-10, 12);
      const c = a * x + b;
      const bStr = b >= 0 ? `+ ${b}` : `− ${Math.abs(b)}`;
      prompt = `${a}x ${bStr} = ${c}, x = ?`;
      answer = x;
    } else {
      const a = randInt(-9, -2);
      const b = randInt(-8, 9);
      prompt = `${a} × (${b}) = ?`;
      answer = a * b;
    }
  }

  const distractors = new Set<number>([answer]);
  for (const trap of extraTraps) {
    if (distractors.size < 4 && (grade > 5 || trap >= 0)) {
      distractors.add(trap);
    }
  }
  const offsets = grade >= 2 ? [-2, -1, 1, 2, -3, 3, -4, 4] : [-3, -2, -1, 1, 2, 3, 4, -4];
  let guard = 0;
  while (distractors.size < 4 && guard < 40) {
    guard++;
    const delta = offsets[randInt(0, offsets.length - 1)];
    const candidate = answer + delta;
    if (grade <= 5 && candidate < 0) continue;
    distractors.add(candidate);
  }
  while (distractors.size < 4) {
    distractors.add(answer + distractors.size + 1);
  }

  const options = shuffleArray(Array.from(distractors));
  return { prompt, answer, options };
}

/* ---------------- Bubble Pop redesign ---------------- */

interface Bubble {
  id: number;
  value: number;
  x: number; // percent left
  y: number; // percent from bottom (-15..115)
  drift: number; // wobble amplitude %
}

let bubbleSeq = 0;
function spawnBubbles(q: MathQuestion): Bubble[] {
  const slots = [13, 38, 63, 86];
  return q.options.map((value, i) => ({
    id: ++bubbleSeq,
    value,
    x: slots[i % slots.length] + (Math.random() * 4 - 2),
    y: -16 - i * 20,
    drift: Math.random() * Math.PI * 2,
  }));
}

function bubbleSpeedFor(grade: GradeLevel, timeMultiplier: number): number {
  const base = grade <= 1 ? 15 : grade === 2 ? 21 : grade === 3 ? 28 : 34;
  return base / Math.max(0.6, timeMultiplier);
}

export function MathGame({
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
  const cfg = getMathConfig(grade);
  const target = cfg.target;
  const [question, setQuestion] = useState<MathQuestion>(() => generateQuestion(grade));
  const [bubbles, setBubbles] = useState<Bubble[]>(() => spawnBubbles(question));
  const [answered, setAnswered] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [combo, setCombo] = useState(0);
  const [flash, setFlash] = useState<'ok' | 'err' | null>(null);
  const [shieldPop, setShieldPop] = useState(false);
  const [popId, setPopId] = useState<number | null>(null);
  const prevCheatRef = useRef(cheatSignal);
  const flashTimerRef = useRef<number | null>(null);
  const stateRef = useRef({ answered: 0, correct: 0, mistakes: 0, question });
  stateRef.current = { answered, correct, mistakes, question };
  const doneRef = useRef(false);

  const isBonusWave = answered === 3;

  const triggerFlash = useCallback((kind: 'ok' | 'err') => {
    setFlash(kind);
    if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
    flashTimerRef.current = window.setTimeout(() => {
      setFlash(null);
      setShieldPop(false);
      setPopId(null);
      flashTimerRef.current = null;
    }, 320);
  }, []);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
    };
  }, []);

  const computeScore = useCallback(
    (corr: number, att: number, miss: number) => {
      const completion = Math.min(1, corr / target);
      const accuracy = att > 0 ? corr / att : 1;
      const base = completion * 80 + accuracy * 20 * completion;
      return Math.max(0, Math.round(base - miss * cfg.mistakePenalty));
    },
    [target, cfg.mistakePenalty]
  );

  const advance = useCallback(
    (wasCorrect: boolean, weight = 1) => {
      if (doneRef.current) return;
      const s = stateRef.current;
      const nextAnswered = s.answered + 1;
      const nextCorrect = s.correct + (wasCorrect ? weight : 0);
      const nextMistakes = s.mistakes + (wasCorrect ? 0 : 1);
      setAnswered(nextAnswered);
      setCorrect(nextCorrect);
      setMistakes(nextMistakes);
      setCombo((c) => (wasCorrect ? c + 1 : 0));

      const score = computeScore(nextCorrect, nextAnswered, nextMistakes);
      onScoreChange(score);

      if (nextCorrect >= target || nextAnswered >= target + 3) {
        doneRef.current = true;
        onComplete(score);
        return;
      }
      const nextQ = generateQuestion(grade);
      stateRef.current = { answered: nextAnswered, correct: nextCorrect, mistakes: nextMistakes, question: nextQ };
      setQuestion(nextQ);
      setBubbles(spawnBubbles(nextQ));
    },
    [computeScore, onScoreChange, target, onComplete, grade]
  );

  const handlePick = useCallback(
    (bubble: Bubble) => {
      if (paused || doneRef.current) return;
      const isAnswer = bubble.value === stateRef.current.question.answer;
      if (isAnswer) {
        const nextCombo = combo + 1;
        if (nextCombo >= 2) soundFx.streak(nextCombo);
        else soundFx.correct();
        setPopId(bubble.id);
        triggerFlash('ok');
        onActionFeedback?.('ok');
        window.setTimeout(() => advance(true, isBonusWave ? 2 : 1), 190);
      } else if (modifiers.mistakeShields > 0) {
        onConsumeShield();
        setShieldPop(true);
        setPopId(bubble.id);
        triggerFlash('ok');
        onActionFeedback?.('ok');
        window.setTimeout(() => advance(true, 1), 190);
      } else {
        soundFx.wrong();
        setPopId(bubble.id);
        triggerFlash('err');
        onActionFeedback?.('err');
        window.setTimeout(() => advance(false), 190);
      }
    },
    [paused, combo, modifiers.mistakeShields, onConsumeShield, onActionFeedback, advance, isBonusWave, triggerFlash]
  );

  // Bubble rise loop
  useEffect(() => {
    if (paused) return;
    const speed = bubbleSpeedFor(grade, modifiers.timeMultiplier);
    const gauge = { last: performance.now() };
    const timer = window.setInterval(() => {
      const now = performance.now();
      const dt = Math.min(0.1, (now - gauge.last) / 1000);
      gauge.last = now;
      setBubbles((prev) => {
        if (doneRef.current) return prev;
        const answer = stateRef.current.question.answer;
        let missedCorrect = false;
        const next = prev.map((b) => {
          const y = b.y + speed * dt * (0.9 + ((b.id * 37) % 10) / 50);
          if (y > 112) {
            if (b.value === answer) missedCorrect = true;
            return { ...b, id: ++bubbleSeq, y: -18 - Math.random() * 14, x: 10 + Math.random() * 76 };
          }
          return { ...b, y };
        });
        if (missedCorrect) {
          // Correct bubble escaped: count as miss (shield saves it)
          window.setTimeout(() => {
            if (doneRef.current) return;
            if (modifiers.mistakeShields > 0) {
              onConsumeShield();
              setShieldPop(true);
              triggerFlash('ok');
              onActionFeedback?.('ok');
              advance(true, 1);
            } else {
              soundFx.wrong();
              triggerFlash('err');
              onActionFeedback?.('err');
              advance(false);
            }
          }, 0);
        }
        return next;
      });
    }, 50);
    return () => window.clearInterval(timer);
  }, [paused, grade, modifiers.timeMultiplier, modifiers.mistakeShields, onConsumeShield, onActionFeedback, advance, triggerFlash]);

  useEffect(() => {
    if (cheatSignal > prevCheatRef.current) {
      prevCheatRef.current = cheatSignal;
      soundFx.correct();
      triggerFlash('ok');
      onActionFeedback?.('ok');
      advance(true, isBonusWave ? 2 : 1);
    }
  }, [cheatSignal, advance, triggerFlash, isBonusWave, onActionFeedback]);

  const wobble = useMemo(() => grade >= 3, [grade]);

  return (
    <div className={styles.wrap}>
      <div className={styles.statusRow}>
        <span>
          {translate(language, 'ui.waveLabel', {
            current: Math.min(target, correct + 1),
            total: target,
          })}
        </span>
        {shieldPop ? (
          <span className={styles.comboPill}>
            <GameArtIcon id="shield_icon" className="game-art-inline" />
            <GameArtIcon id="bolt_icon" className="game-art-inline" />
          </span>
        ) : combo >= 2 ? (
          <span className={styles.comboPill}>
            <GameArtIcon id="flame" className="game-art-inline" /> {translate(language, 'ui.comboLabel', { combo })}
          </span>
        ) : (
          <span>{translate(language, 'subjects.math_early.hint')}</span>
        )}
      </div>

      <div
        className={`${styles.promptBox} ${
          flash === 'ok' ? styles.flashOk : flash === 'err' ? styles.flashErr : ''
        } ${combo >= 3 ? styles.onFire : ''} ${isBonusWave ? styles.bonusPrompt : ''}`}
      >
        {isBonusWave && (
          <span className={styles.bonusBadge}>
            <GameArtIcon id="bolt_icon" className="game-art-inline" /> {translate(language, 'ui.bonusQuestion')}
          </span>
        )}
        <span key={answered} className={styles.promptPop}>
          {question.prompt}
        </span>
        {cfg.showApples && question.answer >= 1 && question.answer <= 8 && (
          <span className={styles.appleRow} aria-hidden="true">
            {Array.from({ length: question.answer }, (_, i) => (
              <GameArtIcon key={i} id="item_apple" className={styles.appleIcon} />
            ))}
          </span>
        )}
      </div>

      <div
        className={`${styles.bubbleArena} ${flash === 'err' ? styles.arenaErr : ''}`}
        aria-label={question.prompt}
      >
        {bubbles.map((b) => (
          <button
            key={b.id}
            type="button"
            className={`${styles.bubble} ${popId === b.id ? styles.bubblePop : ''}`}
            style={{
              left: `${b.x}%`,
              bottom: `${b.y}%`,
              transform: wobble ? `translateX(${Math.sin(b.y * 0.35 + b.drift) * 7}px)` : undefined,
            }}
            onClick={() => handlePick(b)}
          >
            {b.value}
          </button>
        ))}
      </div>
    </div>
  );
}

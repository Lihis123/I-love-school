import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundFx } from '../engine/audio';
import { translate } from '../engine/i18n';
import { shuffleArray } from '../engine/prng';
import type { GradeLevel } from '../engine/types';
import { GameArtIcon } from '../components/GameArt';
import { eventPosition, FxLayer, useArcadeFx, useFever } from './arcade/ArcadeFx';
import { BonusStar, StarTally, starPointsFor } from './arcade/BonusStar';
import feverStyles from './arcade/Fever.module.css';
import styles from './MathGame.module.css';
import type { MiniGameProps } from './types';

interface MathQuestion {
  prompt: string;
  answer: number;
  options: number[];
}

export type MathMode = 'pop' | 'missing' | 'chain';

export function getMathConfig(grade: GradeLevel) {
  if (grade <= 1) return { target: 7, showApples: true, mistakePenalty: 0, mode: 'pop' as MathMode };
  if (grade === 2) return { target: 10, showApples: false, mistakePenalty: 3, mode: 'missing' as MathMode };
  return { target: 13, showApples: false, mistakePenalty: 5, mode: 'chain' as MathMode };
}

export interface ChainQuestion {
  stepPrompt: string;
  stepAnswer: number;
  stepOptions: number[];
  finalPrompt: string;
  answer: number;
  options: number[];
}

function makeOptions(answer: number, traps: number[] = []): number[] {
  const set = new Set<number>([answer]);
  for (const t of traps) {
    if (set.size < 4 && t >= 0 && t !== answer) set.add(t);
  }
  const offsets = [-4, -3, -2, -1, 1, 2, 3, 4, 10, -10];
  let guard = 0;
  while (set.size < 4 && guard < 40) {
    guard++;
    const cand = answer + offsets[randInt(0, offsets.length - 1)];
    if (cand >= 0) set.add(cand);
  }
  while (set.size < 4) set.add(answer + set.size + 1);
  return shuffleArray(Array.from(set));
}

export function generateChainQuestion(): ChainQuestion {
  const a = randInt(3, 9);
  const b = randInt(3, 9);
  const c = randInt(2, 15);
  const stepAnswer = a * b;
  const minus = Math.random() < 0.45 && stepAnswer > c;
  const answer = minus ? stepAnswer - c : stepAnswer + c;
  return {
    stepPrompt: `${a} × ${b} = ?`,
    stepAnswer,
    stepOptions: makeOptions(stepAnswer, [answer, stepAnswer + b]),
    finalPrompt: minus ? `${a} × ${b} − ${c} = ?` : `${a} × ${b} + ${c} = ?`,
    answer,
    options: makeOptions(answer, [a * (b + c), stepAnswer]),
  };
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
    // Grade 2 "Missing Number": mostly unknowns, some plain multiplication/addition.
    const mode = Math.random();
    if (mode < 0.2) {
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
    } else if (mode < 0.45) {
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
  const slots = [10, 36, 62, 84];
  return q.options.map((value, i) => ({
    id: ++bubbleSeq,
    value,
    x: slots[i % slots.length] + (Math.random() * 4 - 2),
    y: -16 - i * 20,
    drift: Math.random() * Math.PI * 2,
  }));
}

function bubbleSpeedFor(grade: GradeLevel, timeMultiplier: number): number {
  const base = grade <= 1 ? 11 : grade === 2 ? 16 : grade === 3 ? 22 : 29;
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
  const mode = cfg.mode;
  const variantKey = `mathG${Math.min(3, Math.max(1, grade))}` as const;
  const [question, setQuestion] = useState<MathQuestion>(() => generateQuestion(grade));
  const [chain, setChain] = useState<ChainQuestion>(() => generateChainQuestion());
  const [stage, setStage] = useState<1 | 2>(1);
  const initialOptions = mode === 'chain' ? chain.stepOptions : question.options;
  const [bubbles, setBubbles] = useState<Bubble[]>(() =>
    spawnBubbles({ prompt: '', answer: 0, options: initialOptions }),
  );
  const [answered, setAnswered] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [combo, setCombo] = useState(0);
  const [flash, setFlash] = useState<'ok' | 'err' | null>(null);
  const [shieldPop, setShieldPop] = useState(false);
  const [popId, setPopId] = useState<number | null>(null);
  const [stars, setStars] = useState(0);
  const [starBonus, setStarBonus] = useState(0);
  const { bursts, burst, callouts, callout } = useArcadeFx();
  const feverOn = useFever(combo, translate(language, 'ui.calloutFever'), callout);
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
  const arenaRef = useRef<HTMLDivElement | null>(null);
  const prevCheatRef = useRef(cheatSignal);
  const flashTimerRef = useRef<number | null>(null);
  const currentOptions = mode === 'chain' ? (stage === 1 ? chain.stepOptions : chain.options) : question.options;
  const currentPrompt =
    mode === 'chain' ? (stage === 1 ? chain.stepPrompt : chain.finalPrompt) : question.prompt;
  const stateRef = useRef({ answered: 0, correct: 0, mistakes: 0, question, chain, stage });
  stateRef.current = { answered, correct, mistakes, question, chain, stage };
  const doneRef = useRef(false);
  const pickingRef = useRef(false);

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
      pickingRef.current = false;
      if (doneRef.current) return;
      const s = stateRef.current;
      // Chain Quest (Grade 3): a correct step-1 answer only opens step 2.
      if (mode === 'chain' && s.stage === 1 && wasCorrect) {
        setStage(2);
        setCombo((c) => c + 1);
        stateRef.current = { ...s, stage: 2 };
        setBubbles(spawnBubbles({ prompt: '', answer: 0, options: s.chain.options }));
        return;
      }
      const nextAnswered = s.answered + 1;
      const nextCorrect = s.correct + (wasCorrect ? weight : 0);
      const nextMistakes = s.mistakes + (wasCorrect ? 0 : 1);
      setAnswered(nextAnswered);
      setCorrect(nextCorrect);
      setMistakes(nextMistakes);
      setCombo((c) => (wasCorrect ? c + 1 : 0));
      if (mode === 'chain') setStage(1);

      const score = Math.min(100, computeScore(nextCorrect, nextAnswered, nextMistakes) + starBonus);
      onScoreChange(score);

      if (nextCorrect >= target || nextAnswered >= target + 3) {
        doneRef.current = true;
        onComplete(score);
        return;
      }
      if (mode === 'chain') {
        const nextChain = generateChainQuestion();
        stateRef.current = {
          answered: nextAnswered,
          correct: nextCorrect,
          mistakes: nextMistakes,
          question: s.question,
          chain: nextChain,
          stage: 1,
        };
        setChain(nextChain);
        setBubbles(spawnBubbles({ prompt: '', answer: 0, options: nextChain.stepOptions }));
        return;
      }
      const nextQ = generateQuestion(grade);
      stateRef.current = { answered: nextAnswered, correct: nextCorrect, mistakes: nextMistakes, question: nextQ, chain: s.chain, stage: 1 };
      setQuestion(nextQ);
      setBubbles(spawnBubbles(nextQ));
    },
    [computeScore, onScoreChange, target, onComplete, grade, mode, starBonus]
  );

  const handlePickValue = useCallback(
    (value: number, bubbleId?: number, point?: { x: number; y: number }) => {
      if (paused || doneRef.current || pickingRef.current) return;
      pickingRef.current = true;
      const s = stateRef.current;
      const answerNow =
        mode === 'chain' ? (s.stage === 1 ? s.chain.stepAnswer : s.chain.answer) : s.question.answer;
      const isAnswer = value === answerNow;
      const popPoint = point ?? { x: 50, y: 50 };
      if (isAnswer) {
        const nextCombo = combo + 1;
        if (nextCombo >= 2) soundFx.streak(nextCombo);
        else soundFx.correct();
        burst(nextCombo >= 3 ? 'perfect' : 'ok', popPoint.x, popPoint.y);
        callout(
          translate(language, nextCombo >= 3 ? 'ui.calloutPerfect' : 'ui.calloutNice'),
          nextCombo >= 3 ? 'perfect' : 'ok',
          Math.min(86, Math.max(14, popPoint.x)),
          Math.max(16, popPoint.y - 8),
        );
        if (bubbleId !== undefined) setPopId(bubbleId);
        triggerFlash('ok');
        onActionFeedback?.(nextCombo >= 3 ? 'perfect' : 'ok');
        window.setTimeout(() => advance(true, isBonusWave ? 2 : 1), 190);
      } else if (modifiers.mistakeShields > 0) {
        onConsumeShield();
        burst('gold', popPoint.x, popPoint.y);
        setShieldPop(true);
        if (bubbleId !== undefined) setPopId(bubbleId);
        triggerFlash('ok');
        onActionFeedback?.('ok');
        window.setTimeout(() => advance(true, 1), 190);
      } else {
        soundFx.wrong();
        burst('err', popPoint.x, popPoint.y);
        if (bubbleId !== undefined) setPopId(bubbleId);
        triggerFlash('err');
        onActionFeedback?.('err');
        window.setTimeout(() => advance(false), 190);
      }
    },
    [paused, combo, modifiers.mistakeShields, onConsumeShield, onActionFeedback, advance, isBonusWave, triggerFlash, mode, burst, callout, language]
  );

  const handlePick = useCallback(
    (bubble: Bubble, event?: { clientX: number; clientY: number }) => {
      const point = event ? eventPosition(event, arenaRef.current) : undefined;
      handlePickValue(bubble.value, bubble.id, point);
    },
    [handlePickValue],
  );

  // Bubble rise loop (pop + chain modes only; missing mode uses static cards)
  useEffect(() => {
    if (paused || mode === 'missing') return;
    const speed = bubbleSpeedFor(grade, modifiers.timeMultiplier);
    const gauge = { last: performance.now() };
    const timer = window.setInterval(() => {
      const now = performance.now();
      const dt = Math.min(0.1, (now - gauge.last) / 1000);
      gauge.last = now;
      setBubbles((prev) => {
        if (doneRef.current) return prev;
        const answer =
          mode === 'chain'
            ? stateRef.current.stage === 1
              ? stateRef.current.chain.stepAnswer
              : stateRef.current.chain.answer
            : stateRef.current.question.answer;
        let missedCorrect = false;
        const next = prev.map((b) => {
          const y = b.y + speed * dt * (0.9 + ((b.id * 37) % 10) / 50);
          if (y > 112) {
            if (b.value === answer) missedCorrect = true;
            return { ...b, id: ++bubbleSeq, y: -18 - Math.random() * 14, x: 8 + Math.random() * 78 };
          }
          return { ...b, y };
        });
        if (missedCorrect) {
          // Correct bubble escaped: count as miss (shield saves it)
          window.setTimeout(() => {
            if (doneRef.current) return;
            if (modifiers.mistakeShields > 0) {
              onConsumeShield();
              burst('gold', 50, 90);
              setShieldPop(true);
              triggerFlash('ok');
              onActionFeedback?.('ok');
              advance(true, 1);
            } else {
              soundFx.wrong();
              burst('err', 50, 92);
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
  }, [paused, grade, modifiers.timeMultiplier, modifiers.mistakeShields, onConsumeShield, onActionFeedback, advance, triggerFlash, mode]);

  useEffect(() => {
    if (cheatSignal > prevCheatRef.current) {
      prevCheatRef.current = cheatSignal;
      soundFx.correct();
      burst('gold', 50, 50);
      triggerFlash('ok');
      onActionFeedback?.('ok');
      advance(true, isBonusWave ? 2 : 1);
    }
  }, [cheatSignal, advance, triggerFlash, isBonusWave, onActionFeedback, burst]);

  const wobble = useMemo(() => grade >= 3, [grade]);
  const streakLit = Math.min(5, combo);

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
        <div className={styles.streakZone}>
          {shieldPop ? (
            <span className={styles.comboPill}>
              <GameArtIcon id="shield_icon" className="game-art-inline" />
              <GameArtIcon id="bolt_icon" className="game-art-inline" />
            </span>
          ) : combo >= 2 ? (
            <span className={`${styles.comboPill} ${combo >= 4 ? styles.comboHot : ''}`}>
              <GameArtIcon id="flame" className="game-art-inline" />
              {translate(language, 'ui.comboLabel', { combo })}
              <span className={styles.comboMult}>×{Math.min(3, 1 + Math.floor(combo / 3))}</span>
            </span>
          ) : (
            <span className={styles.hintText}>
              {translate(language, `minigames.variants.${variantKey}.how`)}
            </span>
          )}
          <span className={styles.streakTrack} aria-hidden="true">
            {Array.from({ length: 5 }, (_, i) => (
              <span key={i} className={i < streakLit ? styles.streakLit : ''} />
            ))}
          </span>
        </div>
      </div>

      <div
        className={`${styles.promptBox} ${
          flash === 'ok' ? styles.flashOk : flash === 'err' ? styles.flashErr : ''
        } ${combo >= 3 ? styles.onFire : ''} ${isBonusWave ? styles.bonusPrompt : ''}`}
      >
        <span className={styles.promptGlow} aria-hidden="true" />
        <span className={styles.modeRibbon}>{translate(language, `minigames.variants.${variantKey}.name`)}</span>
        <span className={styles.cornerMarkA} aria-hidden="true">+</span>
        <span className={styles.cornerMarkB} aria-hidden="true">×</span>
        <div className={styles.promptTopLine}>
          {isBonusWave && (
            <span className={styles.bonusBadge}>
              <GameArtIcon id="bolt_icon" className="game-art-inline" /> {translate(language, 'ui.bonusQuestion')}
            </span>
          )}
          {mode === 'chain' && (
            <span className={styles.stepChip}>{translate(language, 'ui.stepLabel', { current: stage })}</span>
          )}
        </div>
        <span key={`${answered}-${stage}`} className={styles.promptPop}>
          {currentPrompt}
        </span>
        {cfg.showApples && question.answer >= 1 && question.answer <= 8 && (
          <span className={styles.appleRow} aria-hidden="true">
            {Array.from({ length: question.answer }, (_, i) => (
              <GameArtIcon key={i} id="item_apple" className={styles.appleIcon} />
            ))}
          </span>
        )}
        <span className={styles.promptBolt} aria-hidden="true">
          <GameArtIcon id="bolt_icon" className={styles.promptBoltArt} />
        </span>
        {mode === 'missing' && (
          <BonusStar
            combo={combo}
            paused={paused}
            onCollect={handleStar}
            anchors={[{ x: 88, y: 27 }, { x: 12, y: 73 }]}
          />
        )}
      </div>

      {mode === 'missing' ? (
        <div className={`${styles.codePad} ${styles.answerGrid} ${flash === 'err' ? styles.arenaErr : ''} ${feverOn ? feverStyles.feverGlow : ''}`} aria-label={currentPrompt}>
          <span className={styles.keyPadGlow} aria-hidden="true" />
          {currentOptions.map((value, idx) => (
            <button
              key={value}
              type="button"
              data-code-key={idx}
              className={styles.optBtn}
              onClick={() => handlePickValue(value)}
            >
              {value}
            </button>
          ))}
          <FxLayer bursts={bursts} callouts={callouts} />
        </div>
      ) : (
        <div
          ref={arenaRef}
          className={`${styles.bubbleArena} ${flash === 'err' ? styles.arenaErr : ''} ${
            combo >= 4 ? styles.arenaHot : ''
          } ${feverOn ? feverStyles.feverGlow : ''}`}
          aria-label={currentPrompt}
        >
          <span className={styles.arenaSky} aria-hidden="true" />
          <span className={styles.arenaSun} aria-hidden="true" />
          <span className={styles.arenaHills} aria-hidden="true" />
          <span className={styles.arenaSchool} aria-hidden="true" />
          <span className={styles.cloudA} aria-hidden="true">
            <GameArtIcon id="vocab_cloud" className={styles.decoArt} />
          </span>
          <span className={styles.cloudB} aria-hidden="true">
            <GameArtIcon id="vocab_sun" className={styles.decoArt} />
          </span>
          <span className={styles.floatSymbolA} aria-hidden="true">÷</span>
          <span className={styles.floatSymbolB} aria-hidden="true">−</span>
          <span className={styles.floatSymbolC} aria-hidden="true">=</span>
          {bubbles.map((b, i) => (
            <button
              key={b.id}
              type="button"
              data-bubble={i}
              className={`${styles.bubble} ${popId === b.id ? styles.bubblePop : ''}`}
              style={{
                left: `${b.x}%`,
                bottom: `${b.y}%`,
                transform: wobble
                  ? `translateX(calc(-50% + ${Math.sin(b.y * 0.35 + b.drift) * 7}px))`
                  : 'translateX(-50%)',
              }}
              onClick={(e) => handlePick(b, e)}
            >
              <span className={styles.bubbleShine} aria-hidden="true" />
              <span className={styles.bubbleRim} aria-hidden="true" />
              {b.value}
            </button>
          ))}
          <BonusStar combo={combo} paused={paused} onCollect={handleStar} />
          <FxLayer bursts={bursts} callouts={callouts} />
        </div>
      )}
    </div>
  );
}

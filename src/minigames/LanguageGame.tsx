import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundFx } from '../engine/audio';
import { getWordBank, translate, type WordBankEntry } from '../engine/i18n';
import { shuffleArray } from '../engine/prng';
import type { GradeLevel } from '../engine/types';
import { GameArtIcon } from '../components/GameArt';
import { FxLayer, useArcadeFx, useFever } from './arcade/ArcadeFx';
import { BonusStar, StarTally, starPointsFor } from './arcade/BonusStar';
import feverStyles from './arcade/Fever.module.css';
import styles from './LanguageGame.module.css';
import type { MiniGameProps } from './types';

export type LanguageMode = 'fall' | 'drag' | 'spot';

export function getLanguageConfig(grade: GradeLevel) {
  if (grade <= 1) {
    return { target: 7, bankTier: 'tier1' as const, mistakePenalty: 0, mode: 'fall' as LanguageMode };
  }
  if (grade === 2) {
    return { target: 11, bankTier: 'tier2' as const, mistakePenalty: 3, mode: 'drag' as LanguageMode };
  }
  return { target: 15, bankTier: 'tier3' as const, mistakePenalty: 5, mode: 'spot' as LanguageMode };
}

export interface SpotRound {
  tiles: WordBankEntry[];
}

/** Grade 3 "Spot the Mistake": each round is 3 correct words + exactly 1 misspelling. */
export function buildSpotDeck(
  bank: readonly WordBankEntry[],
  count: number,
  rng: () => number = Math.random,
): SpotRound[] {
  const truePool = bank.filter((w) => w.isCorrect);
  const falsePool = bank.filter((w) => !w.isCorrect);
  const rounds: SpotRound[] = [];
  for (let i = 0; i < count; i++) {
    const fake = falsePool[Math.floor(rng() * falsePool.length)] ?? { word: 'techer', isCorrect: false };
    const goods = shuffleArray(truePool, rng).slice(0, 3);
    rounds.push({ tiles: shuffleArray([fake, ...goods], rng) });
  }
  return rounds;
}

export function buildBalancedLanguageDeck(
  bank: readonly WordBankEntry[],
  count: number,
  rng: () => number = Math.random
): WordBankEntry[] {
  const truePool = shuffleArray(
    bank.filter((w) => w.isCorrect),
    rng
  );
  const falsePool = shuffleArray(
    bank.filter((w) => !w.isCorrect),
    rng
  );

  const extraTrue = count % 2 === 1 && rng() < 0.5 ? 1 : 0;
  const wantTrue = Math.min(truePool.length, Math.floor(count / 2) + extraTrue);
  const wantFalse = Math.min(falsePool.length, count - wantTrue);
  const finalTrue = Math.min(
    truePool.length,
    wantTrue + Math.max(0, count - wantTrue - wantFalse)
  );

  const pickedTrue = truePool.slice(0, finalTrue);
  const pickedFalse = falsePool.slice(0, wantFalse);

  const deck: WordBankEntry[] = [];
  let ti = 0;
  let fi = 0;
  while (ti < pickedTrue.length || fi < pickedFalse.length) {
    const remT = pickedTrue.length - ti;
    const remF = pickedFalse.length - fi;
    let pickTrue: boolean;
    if (remT === 0) {
      pickTrue = false;
    } else if (remF === 0) {
      pickTrue = true;
    } else {
      const len = deck.length;
      const lastTwoTrue = len >= 2 && deck[len - 1].isCorrect && deck[len - 2].isCorrect;
      const lastTwoFalse = len >= 2 && !deck[len - 1].isCorrect && !deck[len - 2].isCorrect;
      if (lastTwoTrue) {
        pickTrue = false;
      } else if (lastTwoFalse) {
        pickTrue = true;
      } else if (remT - remF >= 2) {
        pickTrue = true;
      } else if (remF - remT >= 2) {
        pickTrue = false;
      } else {
        pickTrue = rng() < remT / (remT + remF);
      }
    }
    deck.push(pickTrue ? pickedTrue[ti++] : pickedFalse[fi++]);
  }
  return deck;
}

function fallMsFor(grade: GradeLevel, timeMultiplier: number): number {
  const base = grade <= 1 ? 3800 : grade === 2 ? 2900 : 2200;
  return Math.round(base * Math.max(0.7, timeMultiplier));
}

export function LanguageGame({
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
  const cfg = getLanguageConfig(grade);
  const target = cfg.target;
  const mode = cfg.mode;
  const variantKey = `languageG${Math.min(3, Math.max(1, grade))}` as const;
  const baseFallMs = fallMsFor(grade, modifiers.timeMultiplier);
  const fallMs =
    mode === 'spot'
      ? Math.round(5200 * Math.max(0.7, modifiers.timeMultiplier))
      : mode === 'drag'
        ? Math.round(baseFallMs * 1.7)
        : baseFallMs;

  const deck = useMemo(() => {
    const bank = getWordBank(language, cfg.bankTier);
    return buildBalancedLanguageDeck(bank, target);
  }, [language, cfg.bankTier, target]);

  const spotDeck = useMemo(() => {
    const bank = getWordBank(language, cfg.bankTier);
    return buildSpotDeck(bank, target);
  }, [language, cfg.bankTier, target]);

  const [index, setIndex] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [combo, setCombo] = useState(0);
  const [dragX, setDragX] = useState(0);
  const [flash, setFlash] = useState<'ok' | 'err' | null>(null);
  const [stamp, setStamp] = useState<'✓' | '✗' | null>(null);
  const [fall, setFall] = useState(0);
  const touchStartX = useRef<number | null>(null);
  const pointerStartX = useRef<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const prevCheatRef = useRef(cheatSignal);
  const flashTimerRef = useRef<number | null>(null);
  const doneRef = useRef(false);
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

  const triggerFlash = useCallback((kind: 'ok' | 'err') => {
    setFlash(kind);
    setStamp(kind === 'ok' ? '✓' : '✗');
    if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
    flashTimerRef.current = window.setTimeout(() => {
      setFlash(null);
      setStamp(null);
      flashTimerRef.current = null;
    }, 320);
  }, []);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
    };
  }, []);

  const currentCard = deck[Math.min(index, deck.length - 1)];

  const advance = useCallback(
    (wasCorrect: boolean) => {
      if (doneRef.current) return;
      const nextIdx = index + 1;
      const nextCorrect = correct + (wasCorrect ? 1 : 0);
      const nextMistakes = mistakes + (wasCorrect ? 0 : 1);
      setIndex(nextIdx);
      setCorrect(nextCorrect);
      setMistakes(nextMistakes);
      setCombo((c) => (wasCorrect ? c + 1 : 0));
      setFall(0);

      const score = Math.min(
        100,
        Math.max(0, Math.round((nextCorrect / target) * 100 - nextMistakes * cfg.mistakePenalty)) + starBonus
      );
      onScoreChange(score);

      if (nextIdx >= target) {
        doneRef.current = true;
        onComplete(score);
      }
    },
    [index, correct, mistakes, target, cfg.mistakePenalty, onScoreChange, onComplete, starBonus]
  );

  const handleChoice = useCallback(
    (claimedCorrect: boolean) => {
      if (paused || doneRef.current) return;
      const isHit = claimedCorrect === currentCard.isCorrect;
      if (isHit) {
        const nextCombo = combo + 1;
        if (nextCombo >= 2) soundFx.streak(nextCombo);
        else soundFx.correct();
        burst(nextCombo >= 3 ? 'perfect' : 'ok', 50, 38);
        callout(
          translate(language, nextCombo >= 3 ? 'ui.calloutPerfect' : 'ui.calloutNice'),
          nextCombo >= 3 ? 'perfect' : 'ok',
          50,
          30,
        );
        triggerFlash('ok');
        onActionFeedback?.('ok');
        advance(true);
      } else if (modifiers.mistakeShields > 0) {
        onConsumeShield();
        soundFx.tap();
        burst('gold', 50, 38);
        triggerFlash('ok');
        onActionFeedback?.('ok');
        advance(true);
      } else {
        soundFx.wrong();
        burst('err', 50, 38);
        triggerFlash('err');
        onActionFeedback?.('err');
        advance(false);
      }
    },
    [paused, currentCard, combo, modifiers.mistakeShields, onConsumeShield, onActionFeedback, advance, triggerFlash, burst, callout, language]
  );

  const handleSpotPick = useCallback(
    (entry: WordBankEntry) => {
      if (paused || doneRef.current) return;
      const isHit = entry.isCorrect === false;
      if (isHit) {
        const nextCombo = combo + 1;
        if (nextCombo >= 2) soundFx.streak(nextCombo);
        else soundFx.correct();
        burst(nextCombo >= 3 ? 'perfect' : 'ok', 50, 44);
        callout(
          translate(language, nextCombo >= 3 ? 'ui.calloutPerfect' : 'ui.calloutNice'),
          nextCombo >= 3 ? 'perfect' : 'ok',
          50,
          36,
        );
        triggerFlash('ok');
        onActionFeedback?.('ok');
        advance(true);
      } else if (modifiers.mistakeShields > 0) {
        onConsumeShield();
        soundFx.tap();
        burst('gold', 50, 44);
        triggerFlash('ok');
        onActionFeedback?.('ok');
        advance(true);
      } else {
        soundFx.wrong();
        burst('err', 50, 44);
        triggerFlash('err');
        onActionFeedback?.('err');
        advance(false);
      }
    },
    [paused, combo, modifiers.mistakeShields, onConsumeShield, onActionFeedback, advance, triggerFlash, burst, callout, language],
  );

  const handleTimeout = useCallback(() => {
    if (paused || doneRef.current) return;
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

  // Falling progress for the current word
  useEffect(() => {
    setFall(0);
    if (paused || doneRef.current) return;
    const t0 = performance.now();
    const iv = window.setInterval(() => {
      const p = (performance.now() - t0) / fallMs;
      if (p >= 1) {
        window.clearInterval(iv);
        setFall(1);
        handleTimeout();
      } else {
        setFall(p);
      }
    }, 50);
    return () => window.clearInterval(iv);
  }, [index, paused, fallMs, handleTimeout]);

  useEffect(() => {
    if (cheatSignal > prevCheatRef.current) {
      prevCheatRef.current = cheatSignal;
      soundFx.correct();
      burst('gold', 50, 42);
      triggerFlash('ok');
      onActionFeedback?.('ok');
      advance(true);
    }
  }, [cheatSignal, advance, triggerFlash, onActionFeedback, burst]);

  const dragStyle =
    dragX !== 0
      ? {
          transform: `translateX(calc(-50% + ${dragX}px)) rotate(${Math.max(-10, Math.min(10, dragX * 0.08))}deg)`,
          borderColor: dragX > 24 ? 'var(--accent-success)' : dragX < -24 ? 'var(--accent-danger)' : undefined,
        }
      : undefined;

  return (
    <div className={styles.wrap}>
      <div className={styles.statusRow}>
        <span className={styles.waveChip}>
          {translate(language, 'ui.waveLabel', {
            current: Math.min(target, index + 1),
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

      {mode === 'spot' ? (
        <div
          className={`${styles.spotArena} ${
            flash === 'ok' ? styles.flashOk : flash === 'err' ? styles.flashErr : ''
          } ${feverOn ? feverStyles.feverGlow : ''}`}
        >
          <span className={styles.spotCork} aria-hidden="true" />
          <span className={styles.modeRibbon}>{translate(language, `minigames.variants.${variantKey}.name`)}</span>
          <span className={styles.scanLine} aria-hidden="true" />
          <span className={styles.spotPinA} aria-hidden="true" />
          <span className={styles.spotPinB} aria-hidden="true" />
          <div className={styles.spotHeader} aria-hidden="true">
            <GameArtIcon id="eye_icon" className={styles.spotLabelArt} />
            <span className={styles.spotLabel}>EXAM PAPER</span>
            <span className={styles.spotScore}>?</span>
          </div>
          <div className={styles.spotGrid}>
            {(spotDeck[Math.min(index, spotDeck.length - 1)]?.tiles ?? []).map((tile) => (
              <button
                key={`${index}-${tile.word}`}
                type="button"
                className={styles.spotTile}
                onClick={() => handleSpotPick(tile)}
              >
                <span className={styles.tileRule} aria-hidden="true" />
                {tile.word}
              </button>
            ))}
          </div>
          <div className={styles.fallTimerTrack} aria-hidden="true">
            <div className={styles.fallTimerFill} style={{ width: `${Math.round((1 - fall) * 100)}%` }} />
          </div>
          <BonusStar combo={combo} paused={paused} onCollect={handleStar} anchors={[{ x: 87, y: 12 }, { x: 13, y: 12 }]} />
          <FxLayer bursts={bursts} callouts={callouts} />
        </div>
      ) : (
        <>
          <div
            className={`${styles.fallArena} ${
              flash === 'ok' ? styles.flashOk : flash === 'err' ? styles.flashErr : ''
            } ${mode === 'drag' ? styles.dragArena : ''} ${feverOn ? feverStyles.feverGlow : ''}`}
          >
            <span className={styles.boardGlow} aria-hidden="true" />
            <span className={styles.modeRibbon}>{translate(language, `minigames.variants.${variantKey}.name`)}</span>
            <span className={styles.boardDoodleA} aria-hidden="true">A</span>
            <span className={styles.boardDoodleB} aria-hidden="true">?</span>
            <span className={styles.boardDoodleC} aria-hidden="true">✓</span>
            <span className={styles.decoTopLeft} aria-hidden="true">
              <GameArtIcon id="sticker_owl" className={styles.decoArt} />
            </span>
            <span className={styles.decoTopRight} aria-hidden="true">
              <GameArtIcon id="sticker_star" className={styles.decoArt} />
            </span>
            <span className={styles.paperPlane} aria-hidden="true">
              <GameArtIcon id="chat_icon" className={styles.paperPlaneArt} />
            </span>
            <div
              className={`${styles.wordCard} ${styles.fallingWord} ${mode === 'drag' ? styles.rescueCard : ''} ${
                isDragging ? styles.cardDragging : ''
              } ${mode === 'fall' && fall > 0.68 && !flash ? styles.wordDanger : ''}`}
              style={{
                top: mode === 'drag' ? '22%' : `${fall * 62}%`,
                ...(dragStyle ?? {}),
              }}
              onTouchStart={(e) => {
                if (paused || mode === 'drag') return;
                touchStartX.current = e.touches[0]?.clientX ?? null;
              }}
              onTouchMove={(e) => {
                if (paused || mode === 'drag' || touchStartX.current === null) return;
                const x = e.touches[0]?.clientX ?? touchStartX.current;
                setDragX(Math.max(-90, Math.min(90, x - touchStartX.current)));
              }}
              onTouchEnd={(e) => {
                if (mode === 'drag' || touchStartX.current === null) return;
                const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
                const dx = endX - touchStartX.current;
                touchStartX.current = null;
                setDragX(0);
                if (paused) return;
                if (dx > 45) handleChoice(true);
                else if (dx < -45) handleChoice(false);
              }}
              onPointerDown={(e) => {
                if (paused || mode !== 'drag') return;
                pointerStartX.current = e.clientX;
                setIsDragging(true);
                (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
              }}
              onPointerMove={(e) => {
                if (paused || mode !== 'drag' || pointerStartX.current === null) return;
                setDragX(Math.max(-130, Math.min(130, e.clientX - pointerStartX.current)));
              }}
              onPointerUp={(e) => {
                if (mode !== 'drag' || pointerStartX.current === null) return;
                const dx = e.clientX - pointerStartX.current;
                pointerStartX.current = null;
                setIsDragging(false);
                setDragX(0);
                if (paused) return;
                if (dx > 55) handleChoice(true);
                else if (dx < -55) handleChoice(false);
              }}
              onPointerCancel={() => {
                pointerStartX.current = null;
                setIsDragging(false);
                setDragX(0);
              }}
            >
              <span className={styles.cardTape} aria-hidden="true" />
              <span className={styles.cardClip} aria-hidden="true" />
              <span className={styles.cardRule} aria-hidden="true" />
              <span className={styles.cardMarginLine} aria-hidden="true" />
              {stamp && (
                <span
                  className={`${styles.redPenStamp} ${
                    stamp === '✓' ? styles.stampOk : styles.stampErr
                  }`}
                  aria-hidden="true"
                >
                  {stamp}
                </span>
              )}
              <span key={index} className={styles.wordPop}>
                {currentCard.word}
              </span>
              <span className={styles.cardDots} aria-hidden="true">
                {Array.from({ length: 3 }, (_, i) => (
                  <span key={i} />
                ))}
              </span>
            </div>
            <div className={styles.fallTimerTrack} aria-hidden="true">
              <div className={styles.fallTimerFill} style={{ width: `${Math.round((1 - fall) * 100)}%` }} />
            </div>
            <BonusStar combo={combo} paused={paused} onCollect={handleStar} anchors={[{ x: 13, y: 85 }, { x: 87, y: 85 }]} />
            <FxLayer bursts={bursts} callouts={callouts} />
          </div>

          <div className={`${styles.btnRow} ${mode === 'drag' ? styles.binRow : ''}`}>
            <button
              type="button"
              className={`${styles.wrongBtn} ${mode === 'drag' ? styles.binBtn : ''} ${
                mode === 'drag' && dragX < -24 ? styles.binHot : ''
              }`}
              onClick={() => handleChoice(false)}
            >
              <span className={styles.btnIcon} aria-hidden="true">✗</span>
              <span className={styles.btnLabel}>{translate(language, 'ui.wrongBtn')}</span>
              <span className={styles.btnSub} aria-hidden="true">SPELLING</span>
            </button>
            <button
              type="button"
              className={`${styles.correctBtn} ${mode === 'drag' ? styles.binBtn : ''} ${
                mode === 'drag' && dragX > 24 ? styles.binHot : ''
              }`}
              onClick={() => handleChoice(true)}
            >
              <span className={styles.btnIcon} aria-hidden="true">✓</span>
              <span className={styles.btnLabel}>{translate(language, 'ui.correctBtn')}</span>
              <span className={styles.btnSub} aria-hidden="true">SPELLING</span>
            </button>
          </div>
        </>
      )}
    </div>
  );
}

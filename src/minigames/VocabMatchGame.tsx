import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundFx } from '../engine/audio';
import { translate } from '../engine/i18n';
import { shuffleArray } from '../engine/prng';
import type { GradeLevel } from '../engine/types';
import { GameArtIcon } from '../components/GameArt';
import { FxLayer, useArcadeFx, useFever } from './arcade/ArcadeFx';
import { BonusStar, StarTally, starPointsFor } from './arcade/BonusStar';
import feverStyles from './arcade/Fever.module.css';
import styles from './VocabMatchGame.module.css';
import type { MiniGameProps } from './types';

interface VocabPair {
  fi: string;
  en: string;
  art?: string;
  group?: string;
}

const VOCAB_TIER1: VocabPair[] = [
  { fi: 'omena', en: 'apple', art: 'item_apple' },
  { fi: 'koira', en: 'dog', art: 'vocab_dog' },
  { fi: 'kissa', en: 'cat', art: 'vocab_cat' },
  { fi: 'kirja', en: 'book', art: 'item_study_guide' },
  { fi: 'koulu', en: 'school', art: 'app_logo' },
  { fi: 'aurinko', en: 'sun', art: 'vocab_sun' },
  { fi: 'vesi', en: 'water', art: 'vocab_droplet' },
  { fi: 'pyörä', en: 'bicycle', art: 'vocab_bicycle' },
  { fi: 'talo', en: 'house', art: 'vocab_house' },
  { fi: 'puu', en: 'tree', art: 'vocab_tree' },
  { fi: 'kala', en: 'fish', art: 'vocab_fish' },
  { fi: 'tähti', en: 'star', art: 'sticker_star' },
  { fi: 'avain', en: 'key', art: 'vocab_key' },
  { fi: 'juna', en: 'train', art: 'vocab_train' },
  { fi: 'kello', en: 'clock', art: 'vocab_clock' },
  { fi: 'silta', en: 'bridge', art: 'vocab_bridge' },
  { fi: 'pilvi', en: 'cloud', art: 'vocab_cloud' },
  { fi: 'reppu', en: 'backpack', art: 'phase_alakoulu' },
];

const VOCAB_TIER2: VocabPair[] = [
  { fi: 'seikkailu', en: 'adventure', art: 'vocab2_adventure' },
  { fi: 'kirjasto', en: 'library', art: 'vocab2_library' },
  { fi: 'sateenvarjo', en: 'umbrella', art: 'vocab2_umbrella' },
  { fi: 'naapuri', en: 'neighbor', art: 'vocab2_neighbor' },
  { fi: 'peili', en: 'mirror', art: 'vocab2_mirror' },
  { fi: 'lupaus', en: 'promise', art: 'vocab2_promise' },
  { fi: 'muisto', en: 'memory', art: 'vocab2_memory' },
  { fi: 'rohkeus', en: 'courage', art: 'vocab2_courage' },
  { fi: 'varjo', en: 'shadow' },
  { fi: 'matka', en: 'journey', art: 'vocab2_journey' },
  { fi: 'vaara', en: 'danger', art: 'vocab2_danger' },
  { fi: 'kuiskaus', en: 'whisper' },
  { fi: 'hiljaisuus', en: 'silence' },
  { fi: 'salaisuus', en: 'secret', art: 'vocab2_secret' },
  { fi: 'tarina', en: 'story', art: 'vocab2_story' },
  { fi: 'haaste', en: 'challenge', art: 'vocab2_challenge' },
  { fi: 'saari', en: 'island', art: 'vocab2_island' },
  { fi: 'kompassi', en: 'compass', art: 'vocab2_compass' },
];

const VOCAB_TIER3: VocabPair[] = [
  { fi: 'ympäristö', en: 'environment', group: 'noun' },
  { fi: 'mahdollisuus', en: 'opportunity', group: 'noun' },
  { fi: 'kokemus', en: 'experience', group: 'noun' },
  { fi: 'ratkaisu', en: 'solution', group: 'noun' },
  { fi: 'tieto', en: 'knowledge', group: 'noun2' },
  { fi: 'mielipide', en: 'opinion', group: 'noun2' },
  { fi: 'varusteet', en: 'equipment', group: 'noun2' },
  { fi: 'tutkimus', en: 'research', group: 'noun2' },
  { fi: 'välttämätön', en: 'necessary', group: 'adj' },
  { fi: 'itsenäinen', en: 'independent', group: 'adj' },
  { fi: 'vastuullinen', en: 'responsible', group: 'adj' },
  { fi: 'tavallinen', en: 'ordinary', group: 'adj' },
  { fi: 'juhlia', en: 'celebrate', group: 'verb' },
  { fi: 'kadota', en: 'disappear', group: 'verb' },
  { fi: 'selittää', en: 'explain', group: 'verb' },
  { fi: 'parantaa', en: 'improve', group: 'verb' },
  { fi: 'välittömästi', en: 'immediately', group: 'adv' },
  { fi: 'yhtäkkiä', en: 'suddenly', group: 'adv' },
  { fi: 'todennäköisesti', en: 'probably', group: 'adv' },
  { fi: 'huolimatta', en: 'despite', group: 'adv' },
];

export type VocabMode = 'memory' | 'pairs' | 'quiz';

export function getVocabConfig(grade: GradeLevel) {
  if (grade <= 4) {
    return { target: 7, tier: 1 as const, showEmoji: true, mistakePenalty: 0, mode: 'memory' as VocabMode };
  }
  if (grade === 5) {
    return { target: 10, tier: 2 as const, showEmoji: false, mistakePenalty: 3, mode: 'pairs' as VocabMode };
  }
  return { target: 14, tier: 3 as const, showEmoji: false, mistakePenalty: 5, mode: 'quiz' as VocabMode };
}

export interface QuizRound {
  promptWord: string;
  answerWord: string;
  answerFi: string;
  options: string[];
}

/** Grade 6 "Speed Quiz" round: one prompt word + four translation choices. */
export function buildQuizRound(bank: readonly VocabPair[], language: string, rng: () => number = Math.random): QuizRound {
  const shuffled = shuffleArray(bank, rng);
  const answer = shuffled[0];
  const distractors = shuffled.slice(1, 4);
  const promptWord = language === 'fi' ? answer.en : answer.fi;
  const answerWord = language === 'fi' ? answer.fi : answer.en;
  return {
    promptWord,
    answerWord,
    answerFi: answer.fi,
    options: shuffleArray([answerWord, ...distractors.map((d) => (language === 'fi' ? d.fi : d.en))], rng),
  };
}

interface SnapCard {
  key: string;
  pairId: string;
  kind: 'pic' | 'word';
  art?: string;
  word: string;
}

function wavePairCounts(target: number): number[] {
  const waves = Math.max(1, Math.ceil(target / 6));
  const counts: number[] = [];
  let remaining = target;
  for (let w = 0; w < waves; w++) {
    const left = waves - w;
    const c = Math.ceil(remaining / left);
    counts.push(c);
    remaining -= c;
  }
  return counts;
}

export function VocabMatchGame({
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
  const cfg = getVocabConfig(grade);
  const target = cfg.target;
  const mode = cfg.mode;
  const variantKey = `vocabG${Math.min(6, Math.max(4, grade))}` as const;
  const bank = cfg.tier === 1 ? VOCAB_TIER1 : cfg.tier === 2 ? VOCAB_TIER2 : VOCAB_TIER3;
  const waveCounts = useMemo(() => wavePairCounts(target), [target]);

  const buildWave = useCallback(
    (waveIdx: number): SnapCard[] => {
      const shuffled = shuffleArray(bank);
      const pairs = shuffled.slice(0, waveCounts[waveIdx] ?? 0);
      const cards: SnapCard[] = [];
      for (const item of pairs) {
        const promptWord = language === 'fi' ? item.en : item.fi;
        const answerWord = language === 'fi' ? item.fi : item.en;
        if (item.art) {
          cards.push({ key: `pic-${item.fi}`, pairId: item.fi, kind: 'pic', art: item.art, word: promptWord });
        } else {
          cards.push({ key: `pic-${item.fi}`, pairId: item.fi, kind: 'pic', word: promptWord });
        }
        cards.push({ key: `word-${item.fi}`, pairId: item.fi, kind: 'word', word: answerWord });
      }
      return shuffleArray(cards);
    },
    [bank, waveCounts, language]
  );

  const [wave, setWave] = useState(0);
  const [cards, setCards] = useState<SnapCard[]>(() => buildWave(0));
  const [flipped, setFlipped] = useState<string[]>([]);
  const [matched, setMatched] = useState<Set<string>>(new Set());
  const [pairsFound, setPairsFound] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [combo, setCombo] = useState(0);
  const [flash, setFlash] = useState<'ok' | 'err' | null>(null);
  const [lock, setLock] = useState(false);
  // Pair Hunt (Grade 5) + Speed Quiz (Grade 6) state
  const [huntPromptKey, setHuntPromptKey] = useState<string | null>(null);
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizRound, setQuizRound] = useState<QuizRound>(() => buildQuizRound(bank, language));
  const [quizTimeLeft, setQuizTimeLeft] = useState(8000);
  const quizMs = Math.round(8000 * Math.max(0.7, modifiers.timeMultiplier));
  const prevCheatRef = useRef(cheatSignal);
  const flashTimerRef = useRef<number | null>(null);
  const lockTimerRef = useRef<number | null>(null);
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
  const stateRef = useRef({ pairsFound: 0, mistakes: 0, wave: 0, matched: new Set<string>() });
  stateRef.current = { pairsFound, mistakes, wave, matched };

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
      if (lockTimerRef.current !== null) window.clearTimeout(lockTimerRef.current);
    };
  }, []);

  const scoreFor = useCallback(
    (found: number, miss: number) =>
      Math.min(100, Math.max(0, Math.round((found / target) * 100 - miss * cfg.mistakePenalty)) + starBonus),
    [target, cfg.mistakePenalty, starBonus]
  );

  const registerMatch = useCallback(() => {
    const s = stateRef.current;
    const nextFound = s.pairsFound + 1;
    setPairsFound(nextFound);
    stateRef.current = { ...s, pairsFound: nextFound };
    const score = scoreFor(nextFound, s.mistakes);
    onScoreChange(score);
    if (nextFound >= target) {
      doneRef.current = true;
      onComplete(score);
      return;
    }
    // Wave cleared? (`s.matched` already includes the pair that just matched.)
    const waveTotal = waveCounts[s.wave] ?? 0;
    const matchedInWave = [...s.matched].filter((id) =>
      cards.some((c) => c.pairId === id)
    ).length;
    if (matchedInWave >= waveTotal && s.wave + 1 < waveCounts.length) {
      const nextWave = s.wave + 1;
      setWave(nextWave);
      setCards(buildWave(nextWave));
      setMatched(new Set());
      setFlipped([]);
      setHuntPromptKey(null);
      stateRef.current = { ...stateRef.current, wave: nextWave, matched: new Set() };
    }
  }, [scoreFor, onScoreChange, onComplete, target, waveCounts, cards, buildWave]);

  const handleCard = (card: SnapCard) => {
    if (paused || doneRef.current || lock) return;
    if (matched.has(card.pairId) || flipped.includes(card.key)) return;
    soundFx.tap();
    const nextFlipped = [...flipped, card.key];
    if (nextFlipped.length < 2) {
      setFlipped(nextFlipped);
      return;
    }
    const first = cards.find((c) => c.key === nextFlipped[0]);
    setFlipped(nextFlipped);
    if (first && first.pairId === card.pairId && first.kind !== card.kind) {
      const nextCombo = combo + 1;
      if (nextCombo >= 2) soundFx.streak(nextCombo);
      else soundFx.correct();
      setCombo(nextCombo);
      burst(nextCombo >= 3 ? 'perfect' : 'ok', 50, 46);
      callout(
        translate(language, nextCombo >= 3 ? 'ui.calloutPerfect' : 'ui.calloutNice'),
        nextCombo >= 3 ? 'perfect' : 'ok',
        50,
        38,
      );
      triggerFlash('ok');
      onActionFeedback?.('ok');
      const nextMatched = new Set(stateRef.current.matched);
      nextMatched.add(card.pairId);
      setMatched(nextMatched);
      stateRef.current = { ...stateRef.current, matched: nextMatched };
      setFlipped([]);
      registerMatch();
    } else {
      setLock(true);
      lockTimerRef.current = window.setTimeout(() => {
        setFlipped([]);
        setLock(false);
        lockTimerRef.current = null;
      }, 650);
      if (modifiers.mistakeShields > 0) {
        onConsumeShield();
        burst('gold', 50, 46);
        triggerFlash('ok');
        onActionFeedback?.('ok');
      } else {
        soundFx.wrong();
        burst('err', 50, 46);
        triggerFlash('err');
        onActionFeedback?.('err');
        const nextMistakes = mistakes + 1;
        setMistakes(nextMistakes);
        setCombo(0);
        stateRef.current = { ...stateRef.current, mistakes: nextMistakes };
        onScoreChange(scoreFor(pairsFound, nextMistakes));
      }
    }
  };

  const handleHuntCard = (card: SnapCard) => {
    if (paused || doneRef.current) return;
    if (matched.has(card.pairId)) return;
    soundFx.tap();
    if (card.kind === 'pic') {
      setHuntPromptKey(card.key);
      return;
    }
    if (!huntPromptKey) return;
    const prompt = cards.find((c) => c.key === huntPromptKey);
    if (prompt && prompt.pairId === card.pairId) {
      const nextCombo = combo + 1;
      if (nextCombo >= 2) soundFx.streak(nextCombo);
      else soundFx.correct();
      setCombo(nextCombo);
      burst(nextCombo >= 3 ? 'perfect' : 'ok', 50, 46);
      callout(
        translate(language, nextCombo >= 3 ? 'ui.calloutPerfect' : 'ui.calloutNice'),
        nextCombo >= 3 ? 'perfect' : 'ok',
        50,
        38,
      );
      triggerFlash('ok');
      onActionFeedback?.('ok');
      const nextMatched = new Set(stateRef.current.matched);
      nextMatched.add(card.pairId);
      setMatched(nextMatched);
      stateRef.current = { ...stateRef.current, matched: nextMatched };
      setHuntPromptKey(null);
      registerMatch();
    } else if (modifiers.mistakeShields > 0) {
      onConsumeShield();
      burst('gold', 50, 46);
      triggerFlash('ok');
      onActionFeedback?.('ok');
      setHuntPromptKey(null);
    } else {
      soundFx.wrong();
      burst('err', 50, 46);
      triggerFlash('err');
      onActionFeedback?.('err');
      const nextMistakes = mistakes + 1;
      setMistakes(nextMistakes);
      setCombo(0);
      stateRef.current = { ...stateRef.current, mistakes: nextMistakes };
      onScoreChange(scoreFor(pairsFound, nextMistakes));
      setHuntPromptKey(null);
    }
  };

  const advanceQuiz = useCallback(
    (wasCorrect: boolean) => {
      if (doneRef.current) return;
      const nextQ = quizIdx + 1;
      const nextCorrect = pairsFound + (wasCorrect ? 1 : 0);
      const nextMistakes = mistakes + (wasCorrect ? 0 : 1);
      setPairsFound(nextCorrect);
      setMistakes(nextMistakes);
      setCombo((c) => (wasCorrect ? c + 1 : 0));
      setQuizIdx(nextQ);
      stateRef.current = { ...stateRef.current, pairsFound: nextCorrect, mistakes: nextMistakes };
      const score = scoreFor(nextCorrect, nextMistakes);
      onScoreChange(score);
      if (nextQ >= target) {
        doneRef.current = true;
        onComplete(score);
        return;
      }
      setQuizRound(buildQuizRound(bank, language));
    },
    [quizIdx, pairsFound, mistakes, scoreFor, onScoreChange, onComplete, target, bank, language],
  );

  const handleQuizPick = (option: string) => {
    if (paused || doneRef.current) return;
    if (option === quizRound.answerWord) {
      const nextCombo = combo + 1;
      if (nextCombo >= 2) soundFx.streak(nextCombo);
      else soundFx.correct();
      burst(nextCombo >= 3 ? 'perfect' : 'ok', 50, 46);
      callout(
        translate(language, nextCombo >= 3 ? 'ui.calloutPerfect' : 'ui.calloutNice'),
        nextCombo >= 3 ? 'perfect' : 'ok',
        50,
        34,
      );
      triggerFlash('ok');
      onActionFeedback?.('ok');
      advanceQuiz(true);
    } else if (modifiers.mistakeShields > 0) {
      onConsumeShield();
      burst('gold', 50, 46);
      triggerFlash('ok');
      onActionFeedback?.('ok');
      advanceQuiz(true);
    } else {
      soundFx.wrong();
      burst('err', 50, 46);
      triggerFlash('err');
      onActionFeedback?.('err');
      advanceQuiz(false);
    }
  };

  // Speed Quiz per-question timer
  useEffect(() => {
    if (mode !== 'quiz' || paused) return;
    setQuizTimeLeft(quizMs);
    const t0 = performance.now();
    const iv = window.setInterval(() => {
      const left = quizMs - (performance.now() - t0);
      if (left <= 0) {
        window.clearInterval(iv);
        setQuizTimeLeft(0);
        if (doneRef.current) return;
        if (modifiers.mistakeShields > 0) {
          onConsumeShield();
          burst('gold', 50, 46);
          triggerFlash('ok');
          advanceQuiz(true);
        } else {
          soundFx.wrong();
          burst('err', 50, 46);
          triggerFlash('err');
          onActionFeedback?.('err');
          advanceQuiz(false);
        }
      } else {
        setQuizTimeLeft(left);
      }
    }, 100);
    return () => window.clearInterval(iv);
  }, [mode, quizIdx, paused, quizMs, advanceQuiz, modifiers.mistakeShields, onConsumeShield, triggerFlash, onActionFeedback, burst]);

  useEffect(() => {
    if (cheatSignal > prevCheatRef.current) {
      prevCheatRef.current = cheatSignal;
      soundFx.correct();
      burst('gold', 50, 46);
      triggerFlash('ok');
      onActionFeedback?.('ok');
      if (mode === 'quiz') {
        advanceQuiz(true);
        return;
      }
      const nextMatched = new Set(stateRef.current.matched);
      const pair = cards.find((c) => !nextMatched.has(c.pairId));
      if (pair) {
        nextMatched.add(pair.pairId);
        setMatched(nextMatched);
        stateRef.current = { ...stateRef.current, matched: nextMatched };
        setCombo((c) => c + 1);
        registerMatch();
      }
    }
  }, [cheatSignal, cards, registerMatch, triggerFlash, onActionFeedback, mode, advanceQuiz, burst]);

  return (
    <div className={styles.wrap}>
      <div className={styles.statusRow}>
        <span className={styles.waveChip}>
          {translate(language, 'ui.waveLabel', {
            current: Math.min(target, (mode === 'quiz' ? quizIdx : pairsFound) + 1),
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

      {mode === 'quiz' ? (
        <div className={`${styles.quizArena} ${flash === 'ok' ? styles.flashOk : flash === 'err' ? styles.flashErr : ''} ${feverOn ? feverStyles.feverGlow : ''}`}>
          <span className={styles.quizBackdrop} aria-hidden="true" />
          <span className={styles.modeRibbon}>{translate(language, `minigames.variants.${variantKey}.name`)}</span>
          <div className={styles.quizTimerTrack} aria-hidden="true">
            <div
              className={styles.quizTimerFill}
              style={{ width: `${Math.max(0, Math.min(100, (quizTimeLeft / quizMs) * 100))}%` }}
            />
            <span className={styles.quizFuse} />
          </div>
          <div key={quizIdx} className={styles.promptCard}>
            <span className={styles.promptLights} aria-hidden="true" />
            <span className={styles.quizPrompt}>
              <span className={styles.quizPromptWord}>{quizRound.promptWord}</span>
            </span>
            <span className={styles.promptArrow} aria-hidden="true">▼</span>
          </div>
          <div className={styles.quizOptions}>
            {quizRound.options.map((option, idx) => (
              <button
                key={option}
                type="button"
                className={styles.quizOption}
                onClick={() => handleQuizPick(option)}
              >
                <span className={styles.optionKey} aria-hidden="true">
                  {String.fromCharCode(65 + idx)}
                </span>
                <span className={styles.optionText}>{option}</span>
              </button>
            ))}
          </div>
          <BonusStar combo={combo} paused={paused} onCollect={handleStar} anchors={[{ x: 13, y: 9 }, { x: 87, y: 9 }]} />
          <FxLayer bursts={bursts} callouts={callouts} />
        </div>
      ) : mode === 'pairs' ? (
        <div className={`${styles.huntBoard} ${flash === 'ok' ? styles.flashOk : flash === 'err' ? styles.flashErr : ''} ${feverOn ? feverStyles.feverGlow : ''}`}>
          <span className={styles.deskBackdrop} aria-hidden="true" />
          <span className={styles.modeRibbon}>{translate(language, `minigames.variants.${variantKey}.name`)}</span>
          <span className={styles.huntLabelLeft} aria-hidden="true">PICTURE</span>
          <span className={styles.huntLabelRight} aria-hidden="true">WORD</span>
          <div className={styles.huntCols}>
            <div className={styles.huntCol}>
              {cards
                .filter((c) => c.kind === 'pic')
                .map((card) => {
                  const isMatched = matched.has(card.pairId);
                  const isSelected = huntPromptKey === card.key;
                  return (
                    <button
                      key={card.key}
                      type="button"
                      className={`${styles.huntCard} ${isSelected ? styles.huntSelected : ''} ${isMatched ? styles.matched : ''}`}
                      onClick={() => handleHuntCard(card)}
                      aria-label={card.word}
                      aria-pressed={isSelected}
                    >
                      <span className={styles.cardTape} aria-hidden="true" />
                      {card.art ? (
                        <GameArtIcon id={card.art} className={styles.snapArt} />
                      ) : (
                        <span className={styles.snapWord}>{card.word}</span>
                      )}
                      {isMatched && <span className={styles.matchGlow} aria-hidden="true" />}
                    </button>
                  );
                })}
            </div>
            <div className={styles.huntCol}>
              {cards
                .filter((c) => c.kind === 'word')
                .map((card) => {
                  const isMatched = matched.has(card.pairId);
                  return (
                    <button
                      key={card.key}
                      type="button"
                      className={`${styles.huntCard} ${styles.huntAnswer} ${isMatched ? styles.matched : ''}`}
                      onClick={() => handleHuntCard(card)}
                      aria-label={card.word}
                    >
                      <span className={styles.snapWord}>{card.word}</span>
                      {isMatched && <span className={styles.matchCheck} aria-hidden="true">✓</span>}
                    </button>
                  );
                })}
            </div>
          </div>
          <BonusStar combo={combo} paused={paused} onCollect={handleStar} anchors={[{ x: 13, y: 9 }, { x: 87, y: 9 }]} />
          <FxLayer bursts={bursts} callouts={callouts} />
        </div>
      ) : (
        <div
          className={`${styles.snapGrid} ${flash === 'ok' ? styles.flashOk : flash === 'err' ? styles.flashErr : ''} ${feverOn ? feverStyles.feverGlow : ''}`}
        >
          <span className={styles.deskBackdrop} aria-hidden="true" />
          <span className={styles.modeRibbon}>{translate(language, `minigames.variants.${variantKey}.name`)}</span>
          {cards.map((card) => {
            const isMatched = matched.has(card.pairId);
            const isFaceUp = isMatched || flipped.includes(card.key);
            return (
              <button
                key={card.key}
                type="button"
                className={`${styles.snapCard} ${isFaceUp ? styles.faceUp : ''} ${isMatched ? styles.matched : ''}`}
                onClick={() => handleCard(card)}
                aria-label={isFaceUp ? card.word : undefined}
              >
                {isFaceUp ? (
                  <>
                    {card.kind === 'pic' && card.art ? (
                      <GameArtIcon id={card.art} className={styles.snapArt} />
                    ) : (
                      <span className={styles.snapWord}>{card.word}</span>
                    )}
                    {isMatched && <span className={styles.matchGlow} aria-hidden="true" />}
                  </>
                ) : (
                  <span className={styles.cardBack} aria-hidden="true">
                    <span className={styles.backStars}>✦ ✦ ✦</span>
                    <span className={styles.backLogo}>ILS</span>
                    <span className={styles.backRule} />
                  </span>
                )}
              </button>
            );
          })}
          <BonusStar combo={combo} paused={paused} onCollect={handleStar} anchors={[{ x: 13, y: 9 }, { x: 87, y: 9 }]} />
          <FxLayer bursts={bursts} callouts={callouts} />
        </div>
      )}
    </div>
  );
}

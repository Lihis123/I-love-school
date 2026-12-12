import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundFx } from '../engine/audio';
import { translate } from '../engine/i18n';
import { shuffleArray } from '../engine/prng';
import type { GradeLevel } from '../engine/types';
import { GameArtIcon } from '../components/GameArt';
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
  { fi: 'seikkailu', en: 'adventure' },
  { fi: 'kirjasto', en: 'library' },
  { fi: 'sateenvarjo', en: 'umbrella' },
  { fi: 'naapuri', en: 'neighbor' },
  { fi: 'peili', en: 'mirror' },
  { fi: 'lupaus', en: 'promise' },
  { fi: 'muisto', en: 'memory' },
  { fi: 'rohkeus', en: 'courage' },
  { fi: 'varjo', en: 'shadow' },
  { fi: 'matka', en: 'journey' },
  { fi: 'vaara', en: 'danger' },
  { fi: 'kuiskaus', en: 'whisper' },
  { fi: 'hiljaisuus', en: 'silence' },
  { fi: 'salaisuus', en: 'secret' },
  { fi: 'tarina', en: 'story' },
  { fi: 'haaste', en: 'challenge' },
  { fi: 'saari', en: 'island' },
  { fi: 'kompassi', en: 'compass' },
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

export function getVocabConfig(grade: GradeLevel) {
  if (grade <= 4) {
    return { target: 7, tier: 1 as const, showEmoji: true, mistakePenalty: 0 };
  }
  if (grade === 5) {
    return { target: 10, tier: 2 as const, showEmoji: false, mistakePenalty: 3 };
  }
  return { target: 14, tier: 3 as const, showEmoji: false, mistakePenalty: 5 };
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
        if (cfg.tier === 1 && item.art) {
          cards.push({ key: `pic-${item.fi}`, pairId: item.fi, kind: 'pic', art: item.art, word: item.art });
        } else {
          cards.push({ key: `pic-${item.fi}`, pairId: item.fi, kind: 'pic', word: promptWord });
        }
        cards.push({ key: `word-${item.fi}`, pairId: item.fi, kind: 'word', word: answerWord });
      }
      return shuffleArray(cards);
    },
    [bank, waveCounts, language, cfg.tier]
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
  const prevCheatRef = useRef(cheatSignal);
  const flashTimerRef = useRef<number | null>(null);
  const lockTimerRef = useRef<number | null>(null);
  const doneRef = useRef(false);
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
      Math.max(0, Math.round((found / target) * 100 - miss * cfg.mistakePenalty)),
    [target, cfg.mistakePenalty]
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
    // Wave cleared?
    const waveTotal = waveCounts[s.wave] ?? 0;
    const matchedInWave = [...s.matched].filter((id) =>
      cards.some((c) => c.pairId === id)
    ).length;
    if (matchedInWave + 1 >= waveTotal && s.wave + 1 < waveCounts.length) {
      const nextWave = s.wave + 1;
      setWave(nextWave);
      setCards(buildWave(nextWave));
      setMatched(new Set());
      setFlipped([]);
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
        triggerFlash('ok');
        onActionFeedback?.('ok');
      } else {
        soundFx.wrong();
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

  useEffect(() => {
    if (cheatSignal > prevCheatRef.current) {
      prevCheatRef.current = cheatSignal;
      soundFx.correct();
      triggerFlash('ok');
      onActionFeedback?.('ok');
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
  }, [cheatSignal, cards, registerMatch, triggerFlash, onActionFeedback]);

  return (
    <div className={styles.wrap}>
      <div className={styles.statusRow}>
        <span>
          {translate(language, 'ui.waveLabel', {
            current: Math.min(target, pairsFound + 1),
            total: target,
          })}
        </span>
        {combo >= 2 ? (
          <span className={styles.comboPill}>
            <GameArtIcon id="flame" className="game-art-inline" /> {translate(language, 'ui.comboLabel', { combo })}
          </span>
        ) : (
          <span>{translate(language, 'subjects.english_mid.hint')}</span>
        )}
      </div>

      <div
        className={`${styles.snapGrid} ${flash === 'ok' ? styles.flashOk : flash === 'err' ? styles.flashErr : ''}`}
      >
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
                card.kind === 'pic' && card.art ? (
                  <GameArtIcon id={card.art} className={styles.snapArt} />
                ) : (
                  <span className={styles.snapWord}>{card.word}</span>
                )
              ) : (
                <span className={styles.cardBack} aria-hidden="true">
                  ?
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

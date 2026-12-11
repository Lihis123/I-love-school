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

  const questions = useMemo(() => {
    const bank =
      cfg.tier === 1 ? VOCAB_TIER1 : cfg.tier === 2 ? VOCAB_TIER2 : VOCAB_TIER3;
    const shuffled = shuffleArray(bank);
    return Array.from({ length: target + 3 }, (_, i) => {
      const item = shuffled[i % shuffled.length];
      const promptWord = language === 'fi' ? item.en : item.fi;
      const answerWord = language === 'fi' ? item.fi : item.en;
      const sameGroup = item.group
        ? bank.filter((p) => p.fi !== item.fi && p.group === item.group)
        : [];
      const fallback = bank.filter((p) => p.fi !== item.fi && p.group !== item.group);
      const distractorPool = [
        ...shuffleArray(sameGroup),
        ...shuffleArray(fallback),
      ];
      const distractors = distractorPool
        .slice(0, 3)
        .map((p) => (language === 'fi' ? p.fi : p.en));
      const options = shuffleArray([answerWord, ...distractors]);
      return { promptWord, answerWord, art: item.art, options };
    });
  }, [language, target, cfg.tier]);

  const [answered, setAnswered] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [combo, setCombo] = useState(0);
  const [flash, setFlash] = useState<'ok' | 'err' | null>(null);
  const prevCheatRef = useRef(cheatSignal);
  const flashTimerRef = useRef<number | null>(null);

  const current = questions[answered % questions.length];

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

      const score = Math.max(
        0,
        Math.round((nextCorrect / target) * 100 - nextMistakes * cfg.mistakePenalty)
      );
      onScoreChange(score);

      if (nextAnswered >= target) {
        onComplete(score);
      }
    },
    [answered, correct, mistakes, target, cfg.mistakePenalty, onScoreChange, onComplete]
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

  const handlePick = (opt: string) => {
    if (paused) return;
    if (opt === current.answerWord) {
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
            current: Math.min(target, answered + 1),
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
        className={`${styles.promptCard} ${
          flash === 'ok' ? styles.flashOk : flash === 'err' ? styles.flashErr : ''
        }`}
      >
        {cfg.showEmoji && current.art && (
          <GameArtIcon id={current.art} className={styles.promptArt} />
        )}
        <span key={answered} className={styles.promptWord}>
          {current.promptWord}
        </span>
      </div>

      <div className={styles.grid}>
        {current.options.map((opt, idx) => (
          <button
            key={`${idx}-${opt}`}
            type="button"
            className={styles.optBtn}
            onClick={() => handlePick(opt)}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}

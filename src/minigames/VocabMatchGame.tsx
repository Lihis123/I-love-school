import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundFx } from '../engine/audio';
import { translate } from '../engine/i18n';
import type { GradeLevel } from '../engine/types';
import styles from './VocabMatchGame.module.css';
import type { MiniGameProps } from './types';

interface VocabPair {
  fi: string;
  en: string;
  emoji: string;
}

const VOCAB_PAIRS: VocabPair[] = [
  { fi: 'omena', en: 'apple', emoji: '🍎' },
  { fi: 'koira', en: 'dog', emoji: '🐶' },
  { fi: 'kissa', en: 'cat', emoji: '🐱' },
  { fi: 'kirja', en: 'book', emoji: '📘' },
  { fi: 'koulu', en: 'school', emoji: '🏫' },
  { fi: 'aurinko', en: 'sun', emoji: '☀️' },
  { fi: 'vesi', en: 'water', emoji: '💧' },
  { fi: 'pyörä', en: 'bicycle', emoji: '🚲' },
  { fi: 'talo', en: 'house', emoji: '🏠' },
  { fi: 'puu', en: 'tree', emoji: '🌳' },
  { fi: 'kala', en: 'fish', emoji: '🐟' },
  { fi: 'tähti', en: 'star', emoji: '⭐' },
  { fi: 'avain', en: 'key', emoji: '🔑' },
  { fi: 'juna', en: 'train', emoji: '🚆' },
  { fi: 'kello', en: 'clock', emoji: '⏰' },
  { fi: 'silta', en: 'bridge', emoji: '🌉' },
  { fi: 'pilvi', en: 'cloud', emoji: '☁️' },
  { fi: 'reppu', en: 'backpack', emoji: '🎒' },
];

function getTargetCount(grade: GradeLevel): number {
  if (grade <= 4) return 7;
  if (grade === 5) return 8;
  return 10;
}

export function VocabMatchGame({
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

  const questions = useMemo(() => {
    const shuffled = [...VOCAB_PAIRS].sort(() => Math.random() - 0.5);
    return Array.from({ length: target + 3 }, (_, i) => {
      const item = shuffled[i % shuffled.length];
      const promptWord = language === 'fi' ? item.en : item.fi;
      const answerWord = language === 'fi' ? item.fi : item.en;
      const distractors = VOCAB_PAIRS.filter((p) => p.fi !== item.fi)
        .sort(() => Math.random() - 0.5)
        .slice(0, 3)
        .map((p) => (language === 'fi' ? p.fi : p.en));
      const options = [answerWord, ...distractors].sort(() => Math.random() - 0.5);
      return { promptWord, answerWord, emoji: item.emoji, options };
    });
  }, [language, target]);

  const [answered, setAnswered] = useState(0);
  const [correct, setCorrect] = useState(0);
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
      setAnswered(nextAnswered);
      setCorrect(nextCorrect);
      setCombo((c) => (wasCorrect ? c + 1 : 0));

      const score = Math.round((nextCorrect / target) * 100);
      onScoreChange(score);

      if (nextAnswered >= target) {
        onComplete(score);
      }
    },
    [answered, correct, target, onScoreChange, onComplete]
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
            🔥 {translate(language, 'ui.comboLabel', { combo })}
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
        <span style={{ fontSize: '2rem' }} aria-hidden="true">
          {current.emoji}
        </span>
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

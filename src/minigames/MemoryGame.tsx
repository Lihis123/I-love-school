import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AssetIcon } from '../components/AssetIcon';
import { soundFx } from '../engine/audio';
import { getSubjectTier } from '../engine/grading';
import { translate } from '../engine/i18n';
import type { GradeLevel } from '../engine/types';
import styles from './MemoryGame.module.css';
import type { MiniGameProps } from './types';

function getMemoryConfig(grade: GradeLevel) {
  if (grade === 1) {
    return { gridSize: 4, waveLengths: [3, 3, 4], flashMs: 460, hasDecoy: false };
  }
  if (grade === 2) {
    return { gridSize: 4, waveLengths: [3, 4, 4], flashMs: 380, hasDecoy: false };
  }
  return { gridSize: 9, waveLengths: [4, 4, 5], flashMs: 340, hasDecoy: false };
}

function makeSequence(gridSize: number, len: number): number[] {
  const seq: number[] = [];
  for (let i = 0; i < len; i++) {
    seq.push(Math.floor(Math.random() * gridSize));
  }
  return seq;
}

export function MemoryGame({
  grade,
  language,
  paused,
  cheatSignal,
  onActionFeedback,
  onScoreChange,
  onComplete,
}: MiniGameProps) {
  const cfg = getMemoryConfig(grade);
  const tier = getSubjectTier(grade);

  const [waveIdx, setWaveIdx] = useState(0);
  const [wavesCleared, setWavesCleared] = useState(0);
  const [mode, setMode] = useState<'watch' | 'input'>('watch');
  const [sequence, setSequence] = useState<number[]>(() =>
    makeSequence(cfg.gridSize, cfg.waveLengths[0])
  );
  const [inputStep, setInputStep] = useState(0);
  const [litTile, setLitTile] = useState<number | null>(null);
  const [decoyTile, setDecoyTile] = useState<number | null>(null);
  const [hitTile, setHitTile] = useState<number | null>(null);
  const [missRevealTile, setMissRevealTile] = useState<number | null>(null);
  const [waveClearedBanner, setWaveClearedBanner] = useState(false);
  const prevCheatRef = useRef(cheatSignal);
  const bannerTimerRef = useRef<number | null>(null);
  const hitTimerRef = useRef<number | null>(null);
  const missTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (bannerTimerRef.current !== null) window.clearTimeout(bannerTimerRef.current);
      if (hitTimerRef.current !== null) window.clearTimeout(hitTimerRef.current);
      if (missTimerRef.current !== null) window.clearTimeout(missTimerRef.current);
    };
  }, []);

  const tiles = useMemo(
    () =>
      Array.from({ length: cfg.gridSize }, (_, idx) => ({
        idx,
        assetId: `memory_t${tier}_${idx}`,
      })),
    [cfg.gridSize, tier]
  );

  // Playback sequence when in 'watch' mode
  useEffect(() => {
    if (mode !== 'watch' || paused) return;
    let cancelled = false;

    const runPlayback = async () => {
      const wait = (ms: number) => new Promise((r) => window.setTimeout(r, ms));
      await wait(320);

      const decoyPos = cfg.hasDecoy
        ? Math.floor(Math.random() * sequence.length)
        : -1;

      for (let i = 0; i < sequence.length; i++) {
        if (cancelled) return;
        setLitTile(sequence[i]);
        soundFx.note(sequence[i]);
        await wait(cfg.flashMs);
        if (cancelled) return;
        setLitTile(null);
        await wait(140);

        if (i === decoyPos) {
          const decoyIdx = (sequence[i] + 1) % cfg.gridSize;
          setDecoyTile(decoyIdx);
          await wait(280);
          if (cancelled) return;
          setDecoyTile(null);
          await wait(140);
        }
      }

      if (!cancelled) {
        setInputStep(0);
        setMode('input');
      }
    };

    runPlayback();
    return () => {
      cancelled = true;
      setLitTile(null);
      setDecoyTile(null);
    };
  }, [mode, paused, sequence, cfg.flashMs, cfg.hasDecoy, cfg.gridSize]);

  const finishWave = useCallback(
    (cleared: boolean) => {
      const nextWavesCleared = wavesCleared + (cleared ? 1 : 0);
      const nextWaveIdx = waveIdx + 1;
      setWavesCleared(nextWavesCleared);

      const score = Math.round((nextWavesCleared / cfg.waveLengths.length) * 100);
      onScoreChange(score);

      if (nextWaveIdx >= cfg.waveLengths.length) {
        onComplete(score);
        return;
      }

      if (cleared) {
        setWaveClearedBanner(true);
        if (bannerTimerRef.current !== null) window.clearTimeout(bannerTimerRef.current);
        bannerTimerRef.current = window.setTimeout(() => {
          setWaveClearedBanner(false);
          bannerTimerRef.current = null;
        }, 380);
      }
      setWaveIdx(nextWaveIdx);
      setSequence(makeSequence(cfg.gridSize, cfg.waveLengths[nextWaveIdx]));
      setInputStep(0);
      setMode('watch');
    },
    [wavesCleared, waveIdx, cfg.waveLengths, cfg.gridSize, onScoreChange, onComplete]
  );

  useEffect(() => {
    if (cheatSignal > prevCheatRef.current) {
      prevCheatRef.current = cheatSignal;
      soundFx.correct();
      onActionFeedback?.('ok');
      finishWave(true);
    }
  }, [cheatSignal, finishWave, onActionFeedback]);

  const handleTileTap = (idx: number) => {
    if (mode !== 'input' || missRevealTile !== null) return;
    if (idx === sequence[inputStep]) {
      soundFx.note(idx);
      setHitTile(idx);
      if (hitTimerRef.current !== null) window.clearTimeout(hitTimerRef.current);
      hitTimerRef.current = window.setTimeout(() => {
        setHitTile(null);
        hitTimerRef.current = null;
      }, 160);

      const nextStep = inputStep + 1;
      if (nextStep >= sequence.length) {
        soundFx.correct();
        onActionFeedback?.('ok');
        finishWave(true);
      } else {
        setInputStep(nextStep);
        // Partial progress credit
        const base = (wavesCleared / cfg.waveLengths.length) * 100;
        const partial =
          (nextStep / sequence.length) * (100 / cfg.waveLengths.length) * 0.7;
        onScoreChange(Math.round(base + partial));
      }
    } else {
      soundFx.wrong();
      onActionFeedback?.('err');
      setMissRevealTile(sequence[inputStep]);
      if (missTimerRef.current !== null) window.clearTimeout(missTimerRef.current);
      missTimerRef.current = window.setTimeout(() => {
        missTimerRef.current = null;
        setMissRevealTile(null);
        finishWave(false);
      }, 420);
    }
  };

  return (
    <div className={styles.wrap}>
      <div className={styles.statusRow}>
        <span>
          {translate(language, 'ui.waveLabel', {
            current: waveIdx + 1,
            total: cfg.waveLengths.length,
          })}
        </span>
        <span>{translate(language, 'subjects.memory.hint')}</span>
      </div>

      <div className={`${styles.banner} ${waveClearedBanner ? styles.bannerOk : ''}`}>
        {waveClearedBanner
          ? translate(language, 'ui.waveCleared')
          : mode === 'watch'
            ? translate(language, 'ui.watchPattern')
            : translate(language, 'ui.repeatPattern')}
      </div>

      {cfg.hasDecoy && (
        <div className={styles.decoyNote}>
          📱 {translate(language, 'ui.decoyWarning')}
        </div>
      )}

      <div className={cfg.gridSize === 4 ? styles.grid2 : styles.grid3}>
        {tiles.map((tile) => (
          <button
            key={tile.idx}
            type="button"
            disabled={mode !== 'input'}
            className={`${styles.tile} ${litTile === tile.idx ? styles.tileLit : ''} ${
              decoyTile === tile.idx ? styles.tileDecoy : ''
            } ${hitTile === tile.idx ? styles.tileHit : ''} ${
              missRevealTile === tile.idx ? styles.tileMissReveal : ''
            }`}
            onClick={() => handleTileTap(tile.idx)}
          >
            <AssetIcon id={tile.assetId} size="md" />
          </button>
        ))}
      </div>
    </div>
  );
}

import { useCallback, useEffect, useRef, useState } from 'react';
import { soundFx } from '../engine/audio';
import { clamp } from '../engine/grading';
import { translate } from '../engine/i18n';
import type { GradeLevel } from '../engine/types';
import { GameArtIcon } from '../components/GameArt';
import styles from './PeGame.module.css';
import type { MiniGameProps } from './types';

export function getPeConfig(grade: GradeLevel) {
  if (grade <= 4) {
    return { reps: 6, baseWidth: 22, shrinkPerRep: 0, speed: 0.95, fakeOut: false };
  }
  if (grade === 5) {
    return { reps: 9, baseWidth: 15, shrinkPerRep: 0.35, speed: 1.32, fakeOut: true };
  }
  return { reps: 12, baseWidth: 11.5, shrinkPerRep: 0.3, speed: 1.62, fakeOut: true };
}

function randomZoneStart(width: number): number {
  const minStart = 12;
  const maxStart = Math.max(minStart, 88 - width);
  return minStart + Math.random() * (maxStart - minStart);
}

export function PeGame({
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
  const cfg = getPeConfig(grade);
  const [rep, setRep] = useState(0);
  const [hits, setHits] = useState(0);
  const zoneWidth = clamp(
    (cfg.baseWidth - rep * cfg.shrinkPerRep) * modifiers.zoneMultiplier,
    7.5,
    60
  );
  const [zoneStart, setZoneStart] = useState(() => randomZoneStart(zoneWidth));
  const [markerPos, setMarkerPos] = useState(10);
  const [feedback, setFeedback] = useState<'perfect' | 'ok' | 'err' | null>(null);
  const [hitSpot, setHitSpot] = useState<{ pos: number; ok: boolean } | null>(null);

  const posRef = useRef(10);
  const dirRef = useRef(1);
  const prevCheatRef = useRef(cheatSignal);
  const feedbackTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (paused) return;
    let rafId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      let speedFactor = 1.0;
      if (cfg.fakeOut) {
        const wave = Math.sin(now * 0.0085);
        speedFactor = wave > 0.72 ? 0.38 : wave < -0.45 ? 1.52 : 1.08;
      }

      let next = posRef.current + dirRef.current * cfg.speed * 100 * speedFactor * dt;
      if (next >= 98) {
        next = 98;
        dirRef.current = -1;
      } else if (next <= 2) {
        next = 2;
        dirRef.current = 1;
      }
      posRef.current = next;
      setMarkerPos(next);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [paused, cfg.speed, cfg.fakeOut]);

  const recordRep = useCallback(
    (isHit: boolean, isPerfect = false, spotPos?: number) => {
      const nextRep = rep + 1;
      const nextHits = hits + (isHit ? 1 : 0);
      setRep(nextRep);
      setHits(nextHits);
      setFeedback(isHit ? (isPerfect ? 'perfect' : 'ok') : 'err');
      onActionFeedback?.(isHit ? (isPerfect ? 'perfect' : 'ok') : 'err');
      if (spotPos !== undefined) {
        setHitSpot({ pos: spotPos, ok: isHit });
      }
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
      }
      feedbackTimerRef.current = window.setTimeout(() => {
        setFeedback(null);
        setHitSpot(null);
        feedbackTimerRef.current = null;
      }, 360);

      const score = Math.round((nextHits / cfg.reps) * 100);
      onScoreChange(score);

      if (nextRep >= cfg.reps) {
        onComplete(score);
        return;
      }
      const nextWidth = clamp(
        (cfg.baseWidth - nextRep * cfg.shrinkPerRep) * modifiers.zoneMultiplier,
        7.5,
        60
      );
      setZoneStart(randomZoneStart(nextWidth));
    },
    [
      rep,
      hits,
      cfg.reps,
      cfg.baseWidth,
      cfg.shrinkPerRep,
      modifiers.zoneMultiplier,
      onScoreChange,
      onComplete,
      onActionFeedback,
    ]
  );

  useEffect(() => {
    if (cheatSignal > prevCheatRef.current) {
      prevCheatRef.current = cheatSignal;
      soundFx.correct();
      recordRep(true, true);
    }
  }, [cheatSignal, recordRep]);

  const handleTap = () => {
    const pos = posRef.current;
    const isHit = pos >= zoneStart && pos <= zoneStart + zoneWidth;
    const center = zoneStart + zoneWidth / 2;
    const isPerfect = isHit && Math.abs(pos - center) <= zoneWidth * 0.22;

    if (isPerfect) {
      soundFx.whistle();
      recordRep(true, true, pos);
    } else if (isHit) {
      soundFx.correct();
      recordRep(true, false, pos);
    } else if (modifiers.mistakeShields > 0) {
      onConsumeShield();
      recordRep(true, false, pos);
    } else {
      soundFx.wrong();
      recordRep(false, false, pos);
    }
  };

  const runnerPct = Math.min(92, Math.round((hits / cfg.reps) * 90));
  const stageGoalArt = grade <= 3 ? 'pe_startblock' : grade <= 6 ? 'subject_pe_t2' : 'pe_flag';

  return (
    <div className={styles.wrap}>
      <div className={styles.statusRow}>
        <span>
          {translate(language, 'ui.waveLabel', {
            current: Math.min(cfg.reps, rep + 1),
            total: cfg.reps,
          })}
        </span>
        <span>{translate(language, 'ui.tapInZone')}</span>
      </div>

      <div className={styles.stageTrack} aria-hidden="true">
        <span className={styles.stageRunner} style={{ left: `${runnerPct}%` }}>
          {feedback === 'err' ? (
            <GameArtIcon id="sweat_drop" className={styles.stageArtSm} />
          ) : (
            <GameArtIcon id="pe_runner" className={styles.stageArt} />
          )}
        </span>
        <span className={styles.stageGoal}>
          <GameArtIcon id={stageGoalArt} className={styles.stageArt} />
        </span>
      </div>

      <div className={styles.trackArea}>
        <div
          className={`${styles.track} ${
            feedback === 'perfect' || feedback === 'ok'
              ? styles.trackOk
              : feedback === 'err'
                ? styles.trackErr
                : ''
          }`}
        >
          <div
            className={styles.targetZone}
            style={{ left: `${zoneStart}%`, width: `${zoneWidth}%` }}
          />
          {hitSpot && (
            <div
              className={`${styles.ghostMarker} ${
                hitSpot.ok ? styles.ghostOk : styles.ghostErr
              }`}
              style={{ left: `${hitSpot.pos}%` }}
            />
          )}
          <div className={styles.marker} style={{ left: `${markerPos}%` }} />
        </div>

        <div
          className={`${styles.feedback} ${
            feedback === 'perfect' || feedback === 'ok'
              ? styles.ok
              : feedback === 'err'
                ? styles.err
                : ''
          }`}
        >
          {feedback === 'perfect'
            ? translate(language, 'ui.perfectHit')
            : feedback === 'ok'
              ? translate(language, 'ui.correctBtn')
              : feedback === 'err'
                ? translate(language, 'ui.wrongBtn')
                : ''}
        </div>
      </div>

      <button type="button" className={`btn-primary ${styles.tapBtn}`} onClick={handleTap}>
        {translate(language, 'ui.tapInZone')}
      </button>
    </div>
  );
}

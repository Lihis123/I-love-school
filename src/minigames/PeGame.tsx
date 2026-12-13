import { useCallback, useEffect, useRef, useState } from 'react';
import { soundFx } from '../engine/audio';
import { clamp } from '../engine/grading';
import { translate } from '../engine/i18n';
import type { GradeLevel } from '../engine/types';
import { GameArtIcon } from '../components/GameArt';
import { FxLayer, useArcadeFx } from './arcade/ArcadeFx';
import styles from './PeGame.module.css';
import type { MiniGameProps } from './types';

export type PeMode = 'hurdles' | 'stars' | 'duck';

export function getPeConfig(grade: GradeLevel) {
  if (grade <= 4) {
    return { reps: 6, baseWidth: 22, shrinkPerRep: 0, speed: 0.78, fakeOut: false, mode: 'hurdles' as PeMode };
  }
  if (grade === 5) {
    return { reps: 9, baseWidth: 15, shrinkPerRep: 0.35, speed: 1.08, fakeOut: true, mode: 'stars' as PeMode };
  }
  return { reps: 12, baseWidth: 11.5, shrinkPerRep: 0.3, speed: 1.34, fakeOut: true, mode: 'duck' as PeMode };
}

interface Hurdle {
  id: number;
  x: number; // percent of arena width
  resolved: boolean;
  kind: 'jump' | 'duck';
  star: boolean;
}

const RUNNER_X = 14; // percent
const JUMP_MS = 560;

let hurdleSeq = 0;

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
  const mode = cfg.mode;
  const variantKey = `peG${Math.min(6, Math.max(4, grade))}` as const;
  const [ducking, setDucking] = useState(false);
  const [resolved, setResolved] = useState(0);
  const [hits, setHits] = useState(0);
  const [hurdles, setHurdles] = useState<Hurdle[]>([]);
  const [feedback, setFeedback] = useState<'perfect' | 'ok' | 'err' | null>(null);
  const [jumpY, setJumpY] = useState(0);
  const [crashKey, setCrashKey] = useState(0);
  const [dist, setDist] = useState(0);

  const jumpStartRef = useRef<number | null>(null);
  const duckStartRef = useRef<number | null>(null);
  const stateRef = useRef({ resolved: 0, hits: 0 });
  const doneRef = useRef(false);
  const prevCheatRef = useRef(cheatSignal);
  const feedbackTimerRef = useRef<number | null>(null);
  const distRef = useRef(0);
  const { bursts, burst } = useArcadeFx();

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current !== null) window.clearTimeout(feedbackTimerRef.current);
    };
  }, []);

  const showFeedback = useCallback((kind: 'perfect' | 'ok' | 'err') => {
    setFeedback(kind);
    if (feedbackTimerRef.current !== null) window.clearTimeout(feedbackTimerRef.current);
    feedbackTimerRef.current = window.setTimeout(() => {
      setFeedback(null);
      setCrashKey(0);
    }, 420);
  }, []);

  const recordResolve = useCallback(
    (wasHit: boolean, wasPerfect = false) => {
      if (doneRef.current) return;
      const s = stateRef.current;
      const nextResolved = s.resolved + 1;
      const nextHits = s.hits + (wasHit ? 1 : 0);
      stateRef.current = { resolved: nextResolved, hits: nextHits };
      setResolved(nextResolved);
      setHits(nextHits);
      if (wasHit) burst(wasPerfect ? 'perfect' : 'ok', 26, 58);
      else burst('err', 26, 58);
      const score = Math.round((nextHits / cfg.reps) * 100);
      onScoreChange(score);
      if (nextResolved >= cfg.reps) {
        doneRef.current = true;
        onComplete(score);
      }
    },
    [cfg.reps, onScoreChange, onComplete, burst]
  );

  const doJump = useCallback(() => {
    if (paused || doneRef.current) return;
    const now = performance.now();
    if (jumpStartRef.current !== null && now - jumpStartRef.current < JUMP_MS) return;
    jumpStartRef.current = now;
    soundFx.tap();
  }, [paused]);

  const doDuck = useCallback(() => {
    if (paused || doneRef.current) return;
    const now = performance.now();
    if (duckStartRef.current !== null && now - duckStartRef.current < JUMP_MS) return;
    duckStartRef.current = now;
    setDucking(true);
    soundFx.tap();
    window.setTimeout(() => {
      if (duckStartRef.current === now) {
        duckStartRef.current = null;
        setDucking(false);
      }
    }, JUMP_MS);
  }, [paused]);

  useEffect(() => {
    if (cheatSignal > prevCheatRef.current) {
      prevCheatRef.current = cheatSignal;
      soundFx.correct();
      showFeedback('perfect');
      onActionFeedback?.('perfect');
      recordResolve(true, true);
    }
  }, [cheatSignal, recordResolve, showFeedback, onActionFeedback]);

  // Main runner loop: move hurdles, animate jump, resolve crossings.
  // Interval (not rAF) so the game keeps running in background/occluded tabs like other minigames.
  useEffect(() => {
    if (paused) return;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      // Jump arc
      let jumpT: number | null = null;
      if (jumpStartRef.current !== null) {
        const t = (now - jumpStartRef.current) / JUMP_MS;
        if (t >= 1) {
          jumpStartRef.current = null;
          setJumpY(0);
        } else {
          jumpT = t;
          setJumpY(-Math.sin(Math.PI * t) * 54);
        }
      }

      // Duck pose (Grade 6)
      let duckT: number | null = null;
      if (duckStartRef.current !== null) {
        const t = (now - duckStartRef.current) / JUMP_MS;
        if (t >= 1) {
          duckStartRef.current = null;
          setDucking(false);
        } else {
          duckT = t;
        }
      }

      // Speed with optional fake-out surges
      let speedFactor = 1.0;
      if (cfg.fakeOut) {
        const wave = Math.sin(now * 0.0085);
        speedFactor = wave > 0.72 ? 0.38 : wave < -0.45 ? 1.52 : 1.08;
      }
      const speedPct = cfg.speed * 26 * speedFactor * modifiers.zoneMultiplier;
      distRef.current += speedPct * dt * 6;
      setDist(distRef.current);

      setHurdles((prev) => {
        if (doneRef.current) return prev;
        let next = prev.map((h) => ({ ...h, x: h.x - speedPct * dt }));
        // Spawn the next hurdle once the most recently spawned hurdle (max x) has
        // travelled far enough in, keeping ~34% spacing between hurdles.
        const newest = next.reduce((m, h) => Math.max(m, h.x), -999);
        if (
          stateRef.current.resolved + next.filter((h) => !h.resolved).length < cfg.reps &&
          (next.length === 0 || newest < 72)
        ) {
          next = [
            ...next,
            {
              id: ++hurdleSeq,
              x: 106,
              resolved: false,
              kind: mode === 'duck' && Math.random() < 0.45 ? 'duck' : 'jump',
              star: mode === 'stars' && Math.random() < 0.5,
            },
          ];
        }
        // Resolve crossings
        for (const h of next) {
          if (h.resolved) continue;
          if (h.x <= RUNNER_X + 1) {
            h.resolved = true;
            const perfectWindow = clamp(cfg.baseWidth * modifiers.zoneMultiplier, 8, 40);
            const jt = jumpT;
            const airborne = jt !== null && jt > 0.1 && jt < 0.92;
            const duckPose = duckT !== null;
            const poseOk = h.kind === 'duck' ? duckPose : airborne;
            const perfectWindowHit =
              airborne &&
              jt !== null &&
              jt > 0.5 - perfectWindow / 220 &&
              jt < 0.5 + perfectWindow / 220;
            const perfect =
              (h.kind === 'duck' && duckT !== null && duckT > 0.2 && duckT < 0.85) ||
              perfectWindowHit ||
              (mode === 'stars' && h.star && airborne);
            window.setTimeout(() => {
              if (doneRef.current) return;
              if (poseOk) {
                if (perfect) {
                  soundFx.whistle();
                  showFeedback('perfect');
                  onActionFeedback?.('perfect');
                } else {
                  soundFx.correct();
                  showFeedback('ok');
                  onActionFeedback?.('ok');
                }
                recordResolve(true, perfect);
              } else if (modifiers.mistakeShields > 0) {
                onConsumeShield();
                setCrashKey(Date.now());
                showFeedback('ok');
                onActionFeedback?.('ok');
                recordResolve(true);
              } else {
                soundFx.wrong();
                setCrashKey(Date.now());
                showFeedback('err');
                onActionFeedback?.('err');
                recordResolve(false);
              }
            }, 0);
          }
        }
        return next.filter((h) => h.x > -8);
      });
    };
    const iv = window.setInterval(() => tick(performance.now()), 50);
    return () => window.clearInterval(iv);
  }, [
    paused,
    mode,
    cfg.fakeOut,
    cfg.speed,
    cfg.baseWidth,
    cfg.reps,
    modifiers.zoneMultiplier,
    modifiers.mistakeShields,
    onConsumeShield,
    onActionFeedback,
    recordResolve,
    showFeedback,
  ]);

  const runnerPct = Math.min(92, Math.round((hits / cfg.reps) * 90));
  const stageGoalArt = grade <= 3 ? 'pe_startblock' : grade <= 6 ? 'subject_pe_t2' : 'pe_flag';

  return (
    <div className={styles.wrap}>
      <div className={styles.statusRow}>
        <span className={styles.waveChip}>
          {translate(language, 'ui.waveLabel', {
            current: Math.min(cfg.reps, resolved + 1),
            total: cfg.reps,
          })}
        </span>
        <span className={styles.hintText}>
          {translate(language, `minigames.variants.${variantKey}.how`)}
        </span>
      </div>

      <div className={styles.trackArea}>
        <div className={styles.stageTrack} aria-hidden="true">
          <span className={styles.stageStart} />
          <span className={styles.stageRunner} style={{ left: `${runnerPct}%` }}>
            <GameArtIcon id="pe_runner" className={styles.stageArt} />
          </span>
          <span className={styles.stageGoal}>
            <GameArtIcon id={stageGoalArt} className={styles.stageArt} />
          </span>
          <span className={styles.stageFinish} />
        </div>
      </div>

      <div
        className={`${styles.runArena} ${
          feedback === 'perfect' || feedback === 'ok'
            ? styles.trackOk
            : feedback === 'err'
              ? styles.trackErr
              : ''
        } ${grade >= 5 ? styles.arenaFast : ''}`}
        onPointerDown={doJump}
        role="presentation"
      >
        <span className={styles.modeRibbon}>{translate(language, `minigames.variants.${variantKey}.name`)}</span>
        <span className={styles.skyLayer} aria-hidden="true" />
        <span className={styles.runSun} aria-hidden="true" />
        <span className={styles.cloudDriftA} aria-hidden="true" />
        <span className={styles.cloudDriftB} aria-hidden="true" />
        <span className={styles.skyline} aria-hidden="true" />
        <span className={styles.fence} aria-hidden="true" />
        <div className={styles.runCrowd} aria-hidden="true">
          {Array.from({ length: 14 }, (_, i) => (
            <span key={i} className={styles.crowdDot} style={{ animationDelay: `${i * 0.13}s` }} />
          ))}
        </div>
        <span className={styles.speedLineA} aria-hidden="true" />
        <span className={styles.speedLineB} aria-hidden="true" />
        <span className={styles.speedLineC} aria-hidden="true" />
        <div
          className={`${styles.runner} ${ducking ? styles.runnerDuck : ''}`}
          key={crashKey}
          style={{
            left: `${RUNNER_X}%`,
            transform: `translateY(${jumpY}px) scaleY(${ducking ? 0.58 : 1})`,
            transformOrigin: 'bottom center',
          }}
        >
          <span className={styles.runnerShadow} aria-hidden="true" />
          <span className={styles.dustA} aria-hidden="true" />
          <span className={styles.dustB} aria-hidden="true" />
          <span className={styles.dustC} aria-hidden="true" />
          <GameArtIcon id="pe_runner" className={styles.runnerArt} />
        </div>
        {crashKey > 0 && feedback === 'err' && (
          <span className={styles.crashBurst} aria-hidden="true">
            <GameArtIcon id="sweat_drop" className={styles.stageArtSm} />
          </span>
        )}
        {hurdles.map((h) =>
          h.kind === 'duck' ? (
            <div
              key={h.id}
              className={`${styles.hurdle} ${styles.hurdleDuck}`}
              style={{ left: `${h.x}%` }}
              aria-hidden="true"
            >
              <div className={styles.duckHangers}>
                <span />
                <span />
              </div>
              <div className={styles.duckBar}>
                <span className={styles.cautionStripe} />
              </div>
              <span className={styles.duckSign}>▼</span>
            </div>
          ) : (
            <div key={h.id} className={styles.hurdle} style={{ left: `${h.x}%` }} aria-hidden="true">
              {h.star && (
                <span className={styles.hurdleStar}>
                  <GameArtIcon id="sticker_star" className={styles.hurdleStarArt} />
                </span>
              )}
              <div className={styles.hurdleBar}>
                <span className={styles.cautionStripe} />
              </div>
              <div className={styles.hurdleLegs}>
                <span />
                <span />
              </div>
            </div>
          ),
        )}
        <div
          className={styles.runTrack}
          style={{ backgroundPositionX: `${-dist}px` }}
          aria-hidden="true"
        />
        <FxLayer bursts={bursts} />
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
        {feedback === 'perfect' ? (
          <span className={styles.perfectBadge}>
            <GameArtIcon id="sticker_star" className="game-art-inline" />
            {translate(language, 'ui.perfectHit')}
          </span>
        ) : feedback === 'ok' ? (
          <span className={styles.okBadge}>✓ {translate(language, 'ui.correctBtn')}</span>
        ) : feedback === 'err' ? (
          <span className={styles.errBadge}>✗ {translate(language, 'ui.wrongBtn')}</span>
        ) : (
          <span className={styles.idleHint}>READY, SET…</span>
        )}
      </div>

      {mode === 'duck' ? (
        <div className={styles.actionRow}>
          <button type="button" className={`btn-primary ${styles.tapBtn} ${styles.jumpBtn}`} onClick={doJump}>
            <span aria-hidden="true">▲</span> {translate(language, 'ui.jumpBtn')}
          </button>
          <button type="button" className={`${styles.tapBtn} ${styles.duckBtn}`} onClick={doDuck}>
            <span aria-hidden="true">▼</span> {translate(language, 'ui.duckBtn')}
          </button>
        </div>
      ) : (
        <button type="button" className={`btn-primary ${styles.tapBtn} ${styles.jumpBtn}`} onClick={doJump}>
          {translate(language, 'ui.jumpBtn')}
        </button>
      )}
    </div>
  );
}

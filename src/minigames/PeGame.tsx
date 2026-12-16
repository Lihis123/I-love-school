import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { soundFx } from '../engine/audio';
import { clamp } from '../engine/grading';
import { translate } from '../engine/i18n';
import type { GradeLevel } from '../engine/types';
import { GameArtIcon } from '../components/GameArt';
import { FxLayer, useArcadeFx, useFever } from './arcade/ArcadeFx';
import { BonusStar, StarTally, starPointsFor } from './arcade/BonusStar';
import feverStyles from './arcade/Fever.module.css';
import styles from './PeGame.module.css';
import type { MiniGameProps } from './types';

export type PeMode = 'easy-slope' | 'forest-run' | 'jump-ridge';

export interface PeConfig {
  /** Number of slalom gates to clear in the lesson. */
  gates: number;
  /** Downhill scroll speed in field units per second. */
  speed: number;
  /** Half-width of the scoring opening of each gate. */
  gateHalfWidth: number;
  /** Distance between consecutive gates along the course. */
  gateSpacing: number;
  /** Obstacles (pine trees / rocks) placed between gates. */
  treesPerSegment: number;
  /** Whether snow jumps (ramps) launch the skier airborne. */
  jumps: boolean;
  mode: PeMode;
}

export function getPeConfig(grade: GradeLevel): PeConfig {
  if (grade <= 4) {
    return {
      gates: 6,
      speed: 112,
      gateHalfWidth: 64,
      gateSpacing: 250,
      treesPerSegment: 0,
      jumps: false,
      mode: 'easy-slope',
    };
  }
  if (grade === 5) {
    return {
      gates: 7,
      speed: 138,
      gateHalfWidth: 56,
      gateSpacing: 235,
      treesPerSegment: 1,
      jumps: false,
      mode: 'forest-run',
    };
  }
  return {
    gates: 8,
    speed: 166,
    gateHalfWidth: 50,
    gateSpacing: 220,
    treesPerSegment: 1,
    jumps: true,
    mode: 'jump-ridge',
  };
}

export type ObstacleKind = 'gate' | 'tree' | 'rock' | 'ramp';

export interface CourseObstacle {
  id: number;
  kind: ObstacleKind;
  /** Distance along the course (field units). */
  dist: number;
  /** Horizontal centre position in field units. */
  x: number;
  gateIndex?: number;
  resolved?: boolean;
  outcome?: 'cleared' | 'missed' | 'shield';
}

const FIELD_W = 480;
const FIELD_H = 270;
const SKIER_Y = 196;
const SKIER_MIN_X = 36;
const SKIER_MAX_X = 444;
const FIRST_GATE_DIST = 300;
const AIRBORNE_MS = 900;

export function buildCourse(cfg: PeConfig, rng: () => number = Math.random): CourseObstacle[] {
  const obstacles: CourseObstacle[] = [];
  let id = 0;
  let prevGateX = FIELD_W / 2;
  let prevGateDist = FIRST_GATE_DIST - cfg.gateSpacing;

  for (let i = 0; i < cfg.gates; i++) {
    const gateDist = FIRST_GATE_DIST + i * cfg.gateSpacing;
    const delta = (rng() * 2 - 1) * 165;
    const gateX = clamp(prevGateX + delta, 84, FIELD_W - 84);
    let rampX: number | null = null;
    if (cfg.jumps && i % 2 === 1) {
      rampX = gateX;
      obstacles.push({ id: id++, kind: 'ramp', dist: gateDist - 150, x: rampX });
    }
    obstacles.push({ id: id++, kind: 'gate', dist: gateDist, x: gateX, gateIndex: i });

    for (let t = 0; t < cfg.treesPerSegment; t++) {
      const treeDist = prevGateDist + cfg.gateSpacing * 0.52;
      let treeX = 50 + rng() * (FIELD_W - 100);
      for (let attempt = 0; attempt < 8; attempt++) {
        if (Math.abs(treeX - gateX) >= 95 && (rampX === null || Math.abs(treeX - rampX) >= 70)) break;
        treeX = 50 + rng() * (FIELD_W - 100);
      }
      const kind: ObstacleKind = cfg.jumps && rng() < 0.35 ? 'rock' : 'tree';
      obstacles.push({ id: id++, kind, dist: treeDist, x: treeX });
    }

    prevGateX = gateX;
    prevGateDist = gateDist;
  }

  return obstacles.sort((a, b) => a.dist - b.dist);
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
  const cfg = useMemo(() => getPeConfig(grade), [grade]);
  const target = cfg.gates;
  const variantKey = `peG${Math.min(6, Math.max(4, grade))}` as const;

  const [obstacles, setObstacles] = useState<CourseObstacle[]>(() => buildCourse(cfg));
  const [dist, setDist] = useState(0);
  const [skierX, setSkierX] = useState(FIELD_W / 2);
  const [lean, setLean] = useState(0);
  const [airborne, setAirborne] = useState(false);
  const [crashKey, setCrashKey] = useState(0);
  const [gatesDone, setGatesDone] = useState(0);
  const [cleared, setCleared] = useState(0);
  const [combo, setCombo] = useState(0);
  const [steerDir, setSteerDir] = useState<-1 | 0 | 1>(0);
  const [flash, setFlash] = useState<'ok' | 'err' | null>(null);
  const [feedback, setFeedback] = useState<'gate' | 'miss' | 'crash' | 'air' | null>(null);
  const [stars, setStars] = useState(0);
  const { bursts, burst, callouts, callout } = useArcadeFx();
  const feverOn = useFever(combo, translate(language, 'ui.calloutFever'), callout, 50, 24);
  const starsRef = useRef(0);
  const starBonusRef = useRef(0);
  const handleStar = useCallback(
    (x: number, y: number) => {
      starsRef.current += 1;
      setStars(starsRef.current);
      starBonusRef.current += starPointsFor(feverOn);
      burst(feverOn ? 'perfect' : 'gold', x, y);
      callout(
        translate(language, feverOn ? 'ui.calloutFeverStar' : 'ui.calloutStar'),
        feverOn ? 'fever' : 'gold',
        x,
        Math.max(14, y - 10),
      );
    },
    [burst, callout, language, feverOn],
  );

  const stageRef = useRef<HTMLDivElement | null>(null);
  const cfgRef = useRef(cfg);
  cfgRef.current = cfg;
  const obstaclesRef = useRef(obstacles);
  const distRef = useRef(0);
  const skierXRef = useRef(FIELD_W / 2);
  const targetXRef = useRef(FIELD_W / 2);
  const steerDirRef = useRef<-1 | 0 | 1>(0);
  const keysDownRef = useRef<Set<string>>(new Set());
  const airUntilRef = useRef(0);
  const airborneRef = useRef(false);
  const slowUntilRef = useRef(0);
  const pointerActiveRef = useRef(false);
  const pausedRef = useRef(paused);
  const doneRef = useRef(false);
  const countersRef = useRef({ done: 0, cleared: 0, combo: 0 });
  const prevCheatRef = useRef(cheatSignal);
  const flashTimerRef = useRef<number | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);
  const timeoutsRef = useRef<number[]>([]);
  const propsRef = useRef({ onConsumeShield, onActionFeedback, onScoreChange, onComplete, modifiers });
  propsRef.current = { onConsumeShield, onActionFeedback, onScoreChange, onComplete, modifiers };

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    return () => {
      for (const t of timeoutsRef.current) window.clearTimeout(t);
      timeoutsRef.current = [];
      if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
      if (feedbackTimerRef.current !== null) window.clearTimeout(feedbackTimerRef.current);
    };
  }, []);

  const later = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timeoutsRef.current.push(id);
    return id;
  }, []);

  const triggerFlash = useCallback((kind: 'ok' | 'err') => {
    setFlash(kind);
    if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
    flashTimerRef.current = window.setTimeout(() => {
      setFlash(null);
      flashTimerRef.current = null;
    }, 380);
  }, []);

  const showFeedback = useCallback((kind: 'gate' | 'miss' | 'crash' | 'air') => {
    setFeedback(kind);
    if (feedbackTimerRef.current !== null) window.clearTimeout(feedbackTimerRef.current);
    feedbackTimerRef.current = window.setTimeout(() => {
      setFeedback(null);
      feedbackTimerRef.current = null;
    }, 800);
  }, []);

  const screenPos = (obs: CourseObstacle) => ({
    xPct: (obs.x / FIELD_W) * 100,
    yPct: ((SKIER_Y - (obs.dist - distRef.current)) / FIELD_H) * 100,
  });

  const markResolved = useCallback((obs: CourseObstacle, outcome?: CourseObstacle['outcome']) => {
    const next = obstaclesRef.current.map((o) =>
      o.id === obs.id ? { ...o, resolved: true, outcome: outcome ?? o.outcome } : o,
    );
    obstaclesRef.current = next;
    setObstacles(next);
  }, []);

  const finishLesson = useCallback(
    (score: number) => {
      if (doneRef.current) return;
      doneRef.current = true;
      later(() => propsRef.current.onComplete(score), 750);
    },
    [later],
  );

  const completeGate = useCallback(
    (obs: CourseObstacle, outcome: 'cleared' | 'missed' | 'shield') => {
      const c = countersRef.current;
      c.done += 1;
      if (outcome !== 'missed') c.cleared += 1;
      c.combo = outcome === 'missed' ? 0 : c.combo + 1;
      setGatesDone(c.done);
      setCleared(c.cleared);
      setCombo(c.combo);
      markResolved(obs, outcome);
      const score = Math.min(
        100,
        Math.round((c.cleared / cfgRef.current.gates) * 100) + starBonusRef.current,
      );
      propsRef.current.onScoreChange(score);
      const pos = screenPos(obs);
      if (outcome === 'cleared') {
        if (c.combo >= 2) soundFx.streak(c.combo);
        else soundFx.correct();
        soundFx.coin();
        burst('perfect', pos.xPct, Math.min(96, Math.max(4, pos.yPct)));
        callout(
          translate(language, c.combo >= 3 ? 'ui.calloutPerfect' : 'ui.calloutNice'),
          c.combo >= 3 ? 'perfect' : 'ok',
          pos.xPct,
          Math.max(18, Math.min(90, pos.yPct - 10)),
        );
        propsRef.current.onActionFeedback?.('perfect');
        triggerFlash('ok');
        showFeedback('gate');
      } else if (outcome === 'shield') {
        soundFx.correct();
        burst('gold', pos.xPct, Math.min(96, Math.max(4, pos.yPct)));
        propsRef.current.onActionFeedback?.('shield');
        triggerFlash('ok');
        showFeedback('gate');
      } else {
        soundFx.wrong();
        burst('err', pos.xPct, Math.min(96, Math.max(4, pos.yPct)));
        propsRef.current.onActionFeedback?.('err');
        triggerFlash('err');
        showFeedback('miss');
      }
      if (c.done >= cfgRef.current.gates) finishLesson(score);
    },
    [burst, finishLesson, markResolved, showFeedback, triggerFlash, callout, language],
  );
  const completeGateRef = useRef(completeGate);
  completeGateRef.current = completeGate;

  const crashInto = useCallback(
    (obs: CourseObstacle) => {
      const now = performance.now();
      markResolved(obs);
      const skierPct = (skierXRef.current / FIELD_W) * 100;
      const skierYPct = (SKIER_Y / FIELD_H) * 100;
      if (propsRef.current.modifiers.mistakeShields > 0) {
        propsRef.current.onConsumeShield();
        soundFx.tap();
        burst('gold', skierPct, skierYPct);
        propsRef.current.onActionFeedback?.('shield');
        triggerFlash('ok');
        slowUntilRef.current = now + 600;
        return;
      }
      countersRef.current.combo = 0;
      setCombo(0);
      setCrashKey(now);
      soundFx.wrong();
      burst('err', skierPct, skierYPct);
      propsRef.current.onActionFeedback?.('err');
      triggerFlash('err');
      showFeedback('crash');
      slowUntilRef.current = now + 900;
    },
    [burst, markResolved, showFeedback, triggerFlash],
  );

  // Main downhill loop (interval, not rAF, so it survives background tabs).
  useEffect(() => {
    let last = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (pausedRef.current || doneRef.current) return;
      const c = cfgRef.current;
      const slowed = now < slowUntilRef.current;
      distRef.current += c.speed * (slowed ? 0.45 : 1) * dt;
      setDist(Math.round(distRef.current));

      const isAir = now < airUntilRef.current;
      if (isAir !== airborneRef.current) {
        airborneRef.current = isAir;
        setAirborne(isAir);
      }
      if (isAir) {
        targetXRef.current = skierXRef.current;
      } else {
        if (steerDirRef.current !== 0) {
          targetXRef.current = clamp(
            targetXRef.current + steerDirRef.current * 330 * dt,
            SKIER_MIN_X,
            SKIER_MAX_X,
          );
        }
        const prevX = skierXRef.current;
        skierXRef.current += (targetXRef.current - skierXRef.current) * Math.min(1, dt * 16);
        skierXRef.current = clamp(skierXRef.current, SKIER_MIN_X, SKIER_MAX_X);
        setSkierX(skierXRef.current);
        const velocity = dt > 0 ? (skierXRef.current - prevX) / dt : 0;
        const nextLean = Math.round(clamp(velocity / 260, -1, 1) * 14);
        setLean((prev) => (prev === nextLean ? prev : nextLean));
      }

      for (const obs of [...obstaclesRef.current]) {
        if (obs.resolved || distRef.current < obs.dist) continue;
        if (obs.kind === 'gate') {
          const within = Math.abs(skierXRef.current - obs.x) <= c.gateHalfWidth;
          if (within) {
            completeGateRef.current(obs, 'cleared');
          } else if (propsRef.current.modifiers.mistakeShields > 0) {
            propsRef.current.onConsumeShield();
            completeGateRef.current(obs, 'shield');
          } else {
            completeGateRef.current(obs, 'missed');
          }
        } else if (obs.kind === 'ramp') {
          markResolved(obs);
          if (Math.abs(skierXRef.current - obs.x) <= 38 && !airborneRef.current) {
            airUntilRef.current = now + AIRBORNE_MS;
            airborneRef.current = true;
            setAirborne(true);
            soundFx.whistle();
            const pos = screenPos(obs);
            burst('perfect', pos.xPct, Math.min(96, Math.max(4, pos.yPct)));
            callout(
              translate(language, 'ui.calloutAir'),
              'perfect',
              pos.xPct,
              Math.max(18, Math.min(90, pos.yPct - 10)),
            );
            propsRef.current.onActionFeedback?.('perfect');
            showFeedback('air');
          }
        } else {
          // tree / rock
          if (airborneRef.current) {
            markResolved(obs);
          } else if (Math.abs(skierXRef.current - obs.x) < 30) {
            crashInto(obs);
          } else {
            markResolved(obs);
          }
        }
        if (doneRef.current) break;
      }
    }, 50);
    return () => window.clearInterval(timer);
  }, [crashInto, markResolved, showFeedback, burst, callout, language]);

  // Cheat signal: auto-clear the next gate.
  useEffect(() => {
    if (cheatSignal > prevCheatRef.current) {
      prevCheatRef.current = cheatSignal;
      if (doneRef.current) return;
      const next = obstaclesRef.current.find((o) => o.kind === 'gate' && !o.resolved);
      if (next) completeGateRef.current(next, 'cleared');
    }
  }, [cheatSignal]);

  // Keyboard steering.
  useEffect(() => {
    const applyKeys = () => {
      const left = keysDownRef.current.has('left');
      const right = keysDownRef.current.has('right');
      const dir = left && !right ? -1 : right && !left ? 1 : 0;
      steerDirRef.current = dir as -1 | 0 | 1;
      setSteerDir(dir as -1 | 0 | 1);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysDownRef.current.add('left');
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysDownRef.current.add('right');
      else return;
      applyKeys();
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysDownRef.current.delete('left');
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysDownRef.current.delete('right');
      else return;
      applyKeys();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  const setTargetFromClientX = useCallback((clientX: number) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    targetXRef.current = clamp(
      ((clientX - rect.left) / rect.width) * FIELD_W,
      SKIER_MIN_X,
      SKIER_MAX_X,
    );
  }, []);

  const pointerSupported =
    typeof window !== 'undefined' && 'PointerEvent' in window;

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    try {
      event.currentTarget.setPointerCapture?.(event.pointerId);
    } catch {
      // Synthetic pointers may reject capture.
    }
    if (paused || doneRef.current) return;
    pointerActiveRef.current = true;
    setTargetFromClientX(event.clientX);
  };
  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!pointerActiveRef.current || paused) return;
    setTargetFromClientX(event.clientX);
  };
  const handlePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    pointerActiveRef.current = false;
    if (!paused) setTargetFromClientX(event.clientX);
  };
  const handleMouseDown = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (paused || doneRef.current) return;
    pointerActiveRef.current = true;
    setTargetFromClientX(event.clientX);
  };
  const handleMouseMove = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (!pointerActiveRef.current || paused) return;
    setTargetFromClientX(event.clientX);
  };
  const handleMouseUp = (event: ReactMouseEvent<HTMLDivElement>) => {
    pointerActiveRef.current = false;
    if (!paused) setTargetFromClientX(event.clientX);
  };

  const pressSteer = (dir: -1 | 1) => {
    steerDirRef.current = dir;
    setSteerDir(dir);
    soundFx.tap();
  };
  const releaseSteer = (dir: -1 | 1) => {
    if (steerDirRef.current === dir) {
      steerDirRef.current = 0;
      setSteerDir(0);
    }
  };

  const scoreNow = target > 0 ? Math.round((cleared / target) * 100) : 0;
  const skierLeft = (skierX / FIELD_W) * 100;
  const skierTop = (SKIER_Y / FIELD_H) * 100;
  const finishDist = FIRST_GATE_DIST + (cfg.gates - 1) * cfg.gateSpacing + 190;
  const finishY = SKIER_Y - (finishDist - dist);

  const visibleObstacles = obstacles.filter((obs) => {
    const y = SKIER_Y - (obs.dist - dist);
    return y > -50 && y < FIELD_H + 40 && !doneRef.current;
  });

  const feedbackText =
    feedback === 'gate'
      ? translate(language, 'ui.correctBtn')
      : feedback === 'miss' || feedback === 'crash'
        ? translate(language, 'ui.wrongBtn')
        : feedback === 'air'
          ? translate(language, 'ui.perfectHit')
          : '';

  return (
    <div className={styles.wrap}>
      <div className={styles.statusRow}>
        <span className={styles.waveChip}>
          {translate(language, 'ui.waveLabel', {
            current: Math.min(target, gatesDone + 1),
            total: target,
          })}
          <StarTally count={stars} />
        </span>
        <div className={styles.statusRight}>
          {combo >= 2 ? (
            <span className={`${styles.comboPill} ${combo >= 3 ? styles.comboHot : ''}`}>
              <GameArtIcon id="flame" className="game-art-inline" />{' '}
              {translate(language, 'ui.comboLabel', { combo })}
            </span>
          ) : (
            <span className={styles.hintText}>
              {translate(language, `minigames.variants.${variantKey}.how`)}
            </span>
          )}
          <span className={styles.streakDots} aria-hidden="true">
            {Array.from({ length: 5 }, (_, i) => (
              <span key={i} className={i < Math.min(5, combo) ? styles.dotLit : ''} />
            ))}
          </span>
        </div>
      </div>

      <div className={styles.trackArea}>
        <div className={styles.shotTrack} aria-hidden="true">
          {Array.from({ length: target }, (_, i) => (
            <span
              key={i}
              className={`${styles.shotPip} ${
                i < cleared ? styles.shotMade : i < gatesDone ? styles.shotMissed : ''
              }`}
            >
              <span className={styles.pipSeamA} />
              <span className={styles.pipSeamB} />
            </span>
          ))}
        </div>
        <span className={styles.scoreText} aria-hidden="true">
          {cleared}/{target} · {scoreNow}%
        </span>
      </div>

      <div
        ref={stageRef}
        className={`${styles.slopeStage} ${
          flash === 'ok' ? styles.slopeOk : flash === 'err' ? styles.slopeErr : ''
        } ${paused ? styles.slopePaused : ''} ${feverOn ? feverStyles.feverGlow : ''}`}
        data-slope="true"
        data-phase="ski"
        aria-label={translate(language, `minigames.variants.${variantKey}.how`)}
        role="application"
        onPointerDown={pointerSupported ? handlePointerDown : undefined}
        onPointerMove={pointerSupported ? handlePointerMove : undefined}
        onPointerUp={pointerSupported ? handlePointerUp : undefined}
        onPointerCancel={() => {
          pointerActiveRef.current = false;
        }}
        onMouseDown={!pointerSupported ? handleMouseDown : undefined}
        onMouseMove={!pointerSupported ? handleMouseMove : undefined}
        onMouseUp={!pointerSupported ? handleMouseUp : undefined}
        onMouseLeave={!pointerSupported ? () => (pointerActiveRef.current = false) : undefined}
      >
        <span className={styles.modeRibbon}>
          {translate(language, `minigames.variants.${variantKey}.name`)}
        </span>
        <span className={styles.slopeBg} aria-hidden="true">
          <GameArtIcon id="pe_slope_bg" className={styles.slopeBgImg} />
        </span>
        <span
          className={styles.snowScroll}
          aria-hidden="true"
          style={{ backgroundPositionY: `${-dist}px` }}
        />
        <span className={styles.slopeShade} aria-hidden="true" />

        {finishY > -30 && finishY < FIELD_H + 20 && (
          <span
            className={styles.finishStrip}
            style={{ top: `${(finishY / FIELD_H) * 100}%` }}
            aria-hidden="true"
          >
            <GameArtIcon id="pe_gate_flag" className={styles.finishFlag} />
            <GameArtIcon id="pe_gate_flag" className={`${styles.finishFlag} ${styles.finishFlagRight}`} />
          </span>
        )}

        {visibleObstacles.map((obs) => {
          const y = SKIER_Y - (obs.dist - dist);
          const top = `${(y / FIELD_H) * 100}%`;
          if (obs.kind === 'gate') {
            const left = ((obs.x - cfg.gateHalfWidth) / FIELD_W) * 100;
            const width = ((cfg.gateHalfWidth * 2) / FIELD_W) * 100;
            return (
              <span
                key={obs.id}
                data-gate={obs.gateIndex}
                className={`${styles.gate} ${obs.resolved ? (obs.outcome === 'missed' ? styles.gateMissed : styles.gatePassed) : ''}`}
                style={{ left: `${left}%`, width: `${width}%`, top }}
                aria-hidden="true"
              >
                <span className={styles.gatePole} />
                <span className={styles.gateBanner} />
                <span className={styles.gatePole} />
              </span>
            );
          }
          if (obs.kind === 'ramp') {
            return (
              <span
                key={obs.id}
                className={styles.obstacleRamp}
                style={{ left: `${(obs.x / FIELD_W) * 100}%`, top }}
                aria-hidden="true"
              >
                <GameArtIcon id="pe_ramp" className={styles.obstacleArt} />
              </span>
            );
          }
          return (
            <span
              key={obs.id}
              className={styles.obstacle}
              style={{ left: `${(obs.x / FIELD_W) * 100}%`, top }}
              aria-hidden="true"
            >
              <GameArtIcon id={obs.kind === 'rock' ? 'pe_rock' : 'pe_pine'} className={styles.obstacleArt} />
            </span>
          );
        })}

        <span
          className={styles.skierShadow}
          style={{
            left: `${skierLeft}%`,
            top: `${skierTop + 4.5}%`,
            transform: `translateX(-50%) scale(${airborne ? 0.6 : 1})`,
            opacity: airborne ? 0.22 : 0.4,
          }}
          aria-hidden="true"
        />
        <span
          className={styles.skier}
          style={{
            left: `${skierLeft}%`,
            top: `${skierTop}%`,
            transform: `translate(-50%, -88%) rotate(${lean}deg) scale(${airborne ? 1.16 : 1})`,
          }}
          data-skier="true"
          aria-hidden="true"
        >
          <span key={crashKey} className={crashKey ? styles.skierCrash : undefined}>
            <GameArtIcon id="pe_skier" className={styles.skierArt} />
          </span>
        </span>

        <BonusStar combo={combo} paused={paused} onCollect={handleStar} anchors={[{ x: 13, y: 16 }, { x: 87, y: 16 }]} />
        <FxLayer bursts={bursts} callouts={callouts} />
      </div>

      <div
        className={`${styles.feedback} ${
          feedback === 'gate' || feedback === 'air'
            ? styles.feedbackOk
            : feedback
              ? styles.feedbackErr
              : ''
        }`}
        aria-live="polite"
      >
        {feedbackText}
      </div>

      <div className={styles.steerRow}>
        <button
          type="button"
          className={`${styles.steerBtn} ${styles.steerLeftBtn} ${steerDir === -1 ? styles.steerActive : ''}`}
          aria-label={translate(language, 'ui.steerLeftBtn')}
          onPointerDown={() => pressSteer(-1)}
          onPointerUp={() => releaseSteer(-1)}
          onPointerLeave={() => releaseSteer(-1)}
          onPointerCancel={() => releaseSteer(-1)}
          onMouseDown={() => pressSteer(-1)}
          onMouseUp={() => releaseSteer(-1)}
          onMouseLeave={() => releaseSteer(-1)}
        >
          <span aria-hidden="true"> ◀ </span>
          {translate(language, 'ui.steerLeftBtn')}
        </button>
        <button
          type="button"
          className={`${styles.steerBtn} ${styles.steerRightBtn} ${steerDir === 1 ? styles.steerActive : ''}`}
          aria-label={translate(language, 'ui.steerRightBtn')}
          onPointerDown={() => pressSteer(1)}
          onPointerUp={() => releaseSteer(1)}
          onPointerLeave={() => releaseSteer(1)}
          onPointerCancel={() => releaseSteer(1)}
          onMouseDown={() => pressSteer(1)}
          onMouseUp={() => releaseSteer(1)}
          onMouseLeave={() => releaseSteer(1)}
        >
          {translate(language, 'ui.steerRightBtn')}
          <span aria-hidden="true"> ▶ </span>
        </button>
      </div>
    </div>
  );
}

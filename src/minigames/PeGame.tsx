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
import { FxLayer, useArcadeFx } from './arcade/ArcadeFx';
import styles from './PeGame.module.css';
import type { MiniGameProps } from './types';

export type PeMode = 'rookie' | 'moving' | 'wind';

export interface PeConfig {
  /** Total shot attempts in the lesson. */
  reps: number;
  /** Half-width of the scoring window around the rim centre. */
  rimHalfWidth: number;
  /** Vertical glide speed of the hoop (0 = static). */
  hoopSpeed: number;
  /** Vertical glide distance of the hoop. */
  hoopRange: number;
  /** Seconds allowed per shot before it is a miss. */
  shotClockMs: number;
  /** Maximum horizontal wind acceleration in field units/s². */
  windStrength: number;
  mode: PeMode;
}

export function getPeConfig(grade: GradeLevel): PeConfig {
  if (grade <= 4) {
    return {
      reps: 4,
      rimHalfWidth: 24,
      hoopSpeed: 0,
      hoopRange: 0,
      shotClockMs: 7000,
      windStrength: 0,
      mode: 'rookie',
    };
  }
  if (grade === 5) {
    return {
      reps: 5,
      rimHalfWidth: 20,
      hoopSpeed: 1.15,
      hoopRange: 16,
      shotClockMs: 6400,
      windStrength: 0,
      mode: 'moving',
    };
  }
  return {
    reps: 6,
    rimHalfWidth: 17,
    hoopSpeed: 1.65,
    hoopRange: 23,
    shotClockMs: 5800,
    windStrength: 46,
    mode: 'wind',
  };
}

const FIELD_W = 480;
const FIELD_H = 270;
const BALL_START = { x: 88, y: 212 };
const HOOP_X = 398;
const HOOP_BASE_Y = 78;
const BACKBOARD_X = 438;
const GRAVITY = 780;
const MAX_DRAG_PX = 150;
const MIN_DRAG_PX = 14;

interface Vec {
  x: number;
  y: number;
}

interface AimState {
  power: number;
  vx: number;
  vy: number;
  dxPx: number;
  dyPx: number;
}

function shotVelocity(dxField: number, dyField: number, dragPx: number): Vec {
  // Clamp to a sensible basketball arc so a swipe toward the hoop still
  // produces an upward shot. Power still decides whether it reaches.
  const rawAngle = Math.atan2(-dyField, Math.max(1, dxField));
  const angle = clamp(rawAngle, (38 * Math.PI) / 180, (62 * Math.PI) / 180);
  const power = clamp((dragPx - 8) / MAX_DRAG_PX, 0, 1);
  const speed = 380 + power * 470;
  return {
    x: Math.cos(angle) * speed,
    y: -Math.sin(angle) * speed,
  };
}

function aimIsValid(dxField: number, dyField: number): boolean {
  return dxField > 8 && dyField < -8;
}

function simulateArc(vx: number, vy: number, windAccel: number): Vec[] {
  let x = BALL_START.x;
  let y = BALL_START.y;
  let vX = vx;
  let vY = vy;
  const points: Vec[] = [{ x, y }];
  for (let i = 0; i < 38; i++) {
    const dt = 0.032;
    vX += windAccel * dt;
    vY += GRAVITY * dt;
    x += vX * dt;
    y += vY * dt;
    points.push({ x, y });
    if (y > FIELD_H - 6 || x > FIELD_W + 20 || x < -20) break;
  }
  return points;
}

function courtPoint(points: Vec[]): string {
  return points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
}

const CROWD_COLORS = ['#fbbf24', '#f472b6', '#60a5fa', '#34d399', '#a78bfa', '#fb923c'];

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
  const target = cfg.reps;
  const variantKey = `peG${Math.min(6, Math.max(4, grade))}` as const;

  const [shots, setShots] = useState(0);
  const [made, setMade] = useState(0);
  const [combo, setCombo] = useState(0);
  const [phase, setPhase] = useState<'aim' | 'flight' | 'result'>('aim');
  const [ball, setBall] = useState<Vec>({ ...BALL_START });
  const [hoopY, setHoopY] = useState(HOOP_BASE_Y);
  const [aim, setAim] = useState<AimState | null>(null);
  const [preview, setPreview] = useState<Vec[]>([]);
  const [result, setResult] = useState<'score' | 'miss' | null>(null);
  const [netKey, setNetKey] = useState(0);
  const [shotMsLeft, setShotMsLeft] = useState(cfg.shotClockMs);
  const [wind, setWind] = useState(() =>
    cfg.windStrength > 0 ? Math.random() * 2 - 1 : 0
  );
  const [flash, setFlash] = useState<'ok' | 'err' | null>(null);
  const { bursts, burst } = useArcadeFx();

  const stageRef = useRef<HTMLDivElement | null>(null);
  const ballRef = useRef({ x: BALL_START.x, y: BALL_START.y, vx: 0, vy: 0 });
  const hoopYRef = useRef(HOOP_BASE_Y);
  const hoopTimeRef = useRef(0);
  const windRef = useRef((cfg.windStrength > 0 ? wind : 0) * cfg.windStrength);
  const shotsRef = useRef(0);
  const madeRef = useRef(0);
  const comboRef = useRef(0);
  const phaseRef = useRef<'aim' | 'flight' | 'result'>('aim');
  const pausedRef = useRef(paused);
  const shotClockRef = useRef(cfg.shotClockMs);
  const resolvedRef = useRef(false);
  const doneRef = useRef(false);
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);
  const prevCheatRef = useRef(cheatSignal);
  const flashTimerRef = useRef<number | null>(null);
  const timeoutsRef = useRef<number[]>([]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    return () => {
      for (const t of timeoutsRef.current) window.clearTimeout(t);
      timeoutsRef.current = [];
      if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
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

  const pickWind = useCallback(() => {
    const value = cfg.windStrength > 0 ? Math.random() * 2 - 1 : 0;
    setWind(value);
    windRef.current = value * cfg.windStrength;
    return windRef.current;
  }, [cfg.windStrength]);

  const startNextShot = useCallback(() => {
    if (doneRef.current) return;
    resolvedRef.current = false;
    pointerStartRef.current = null;
    phaseRef.current = 'aim';
    setPhase('aim');
    setResult(null);
    setAim(null);
    setPreview([]);
    ballRef.current = { x: BALL_START.x, y: BALL_START.y, vx: 0, vy: 0 };
    setBall({ x: BALL_START.x, y: BALL_START.y });
    shotClockRef.current = cfg.shotClockMs;
    setShotMsLeft(cfg.shotClockMs);
    pickWind();
  }, [cfg.shotClockMs, pickWind]);

  const resolveShot = (scored: boolean) => {
    if (resolvedRef.current || doneRef.current) return;
    resolvedRef.current = true;

    const savedByShield = !scored && modifiers.mistakeShields > 0;
    if (savedByShield) onConsumeShield();
    const madeShot = scored || savedByShield;

    const nextShots = shotsRef.current + 1;
    const nextMade = madeRef.current + (madeShot ? 1 : 0);
    shotsRef.current = nextShots;
    madeRef.current = nextMade;
    setShots(nextShots);
    setMade(nextMade);

    const nextCombo = madeShot ? comboRef.current + 1 : 0;
    comboRef.current = nextCombo;
    setCombo(nextCombo);

    phaseRef.current = 'result';
    setPhase('result');
    setResult(madeShot ? 'score' : 'miss');

    const score = Math.round((nextMade / target) * 100);
    onScoreChange(score);

    if (madeShot) {
      if (savedByShield) {
        soundFx.correct();
        burst('gold', (HOOP_X / FIELD_W) * 100, (hoopYRef.current / FIELD_H) * 100);
        onActionFeedback?.('shield');
      } else {
        soundFx.whistle();
        soundFx.coin();
        if (nextCombo >= 2) soundFx.streak(nextCombo);
        burst('perfect', (HOOP_X / FIELD_W) * 100, (hoopYRef.current / FIELD_H) * 100);
        onActionFeedback?.('perfect');
      }
      setNetKey((key) => key + 1);
      ballRef.current = { ...ballRef.current, x: HOOP_X, y: hoopYRef.current + 8 };
      setBall({ x: HOOP_X, y: hoopYRef.current + 8 });
      triggerFlash('ok');
    } else {
      soundFx.wrong();
      burst('err', (ballRef.current.x / FIELD_W) * 100, (ballRef.current.y / FIELD_H) * 100);
      onActionFeedback?.('err');
      triggerFlash('err');
    }

    if (nextShots >= target) {
      doneRef.current = true;
      later(() => onComplete(score), 1000);
    } else {
      later(startNextShot, 1050);
    }
  };
  const resolveRef = useRef(resolveShot);
  resolveRef.current = resolveShot;

  // Hoop glide (frozen while paused).
  useEffect(() => {
    if (cfg.hoopSpeed === 0) {
      hoopYRef.current = HOOP_BASE_Y;
      setHoopY(HOOP_BASE_Y);
      return;
    }
    let last = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const dt = Math.min(0.08, (now - last) / 1000);
      last = now;
      if (!pausedRef.current) hoopTimeRef.current += dt;
      const nextY =
        HOOP_BASE_Y + Math.sin(hoopTimeRef.current * cfg.hoopSpeed) * cfg.hoopRange;
      hoopYRef.current = nextY;
      setHoopY(nextY);
    }, 40);
    return () => window.clearInterval(timer);
  }, [cfg.hoopSpeed, cfg.hoopRange]);

  // Per-shot clock freezes on pause and during flight/result.
  useEffect(() => {
    let last = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const dt = now - last;
      last = now;
      if (pausedRef.current || phaseRef.current !== 'aim' || doneRef.current) return;
      const next = shotClockRef.current - dt;
      if (next <= 0) {
        shotClockRef.current = 0;
        setShotMsLeft(0);
        resolveRef.current(false);
      } else {
        shotClockRef.current = next;
        setShotMsLeft(next);
      }
    }, 80);
    return () => window.clearInterval(timer);
  }, []);

  // Ball physics.
  useEffect(() => {
    if (paused || phase !== 'flight') return;
    let last = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const dt = Math.min(0.045, (now - last) / 1000);
      last = now;
      const b = ballRef.current;
      b.vy += GRAVITY * dt;
      b.vx += windRef.current * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;

      // Backboard bank shots.
      if (
        b.x + 9 >= BACKBOARD_X &&
        b.x < BACKBOARD_X + 22 &&
        b.y > 18 &&
        b.y < 138 &&
        b.vx > 0
      ) {
        b.x = BACKBOARD_X - 9;
        b.vx = -Math.abs(b.vx) * 0.52;
        b.vy *= 0.92;
        soundFx.tap();
      }

      // Descending near the rim counts as a basket (arcade-forgiving).
      if (b.vy > 0) {
        const rimDist = Math.hypot(b.x - HOOP_X, b.y - hoopYRef.current);
        if (rimDist <= cfg.rimHalfWidth) {
          setBall({ x: b.x, y: b.y });
          resolveRef.current(true);
          return;
        }
      }

      if (b.y > FIELD_H - 6) {
        setBall({ x: b.x, y: b.y });
        resolveRef.current(false);
        return;
      }
      if (b.x > FIELD_W + 24 || b.x < -24) {
        resolveRef.current(false);
        return;
      }
      setBall({ x: b.x, y: b.y });
    }, 30);
    return () => window.clearInterval(timer);
  }, [paused, phase, cfg.rimHalfWidth]);

  useEffect(() => {
    if (cheatSignal > prevCheatRef.current) {
      prevCheatRef.current = cheatSignal;
      if (!doneRef.current && phaseRef.current !== 'result') {
        resolveRef.current(true);
      }
    }
  }, [cheatSignal]);

  const pointerSupported =
    typeof window !== 'undefined' && 'PointerEvent' in window;

  const toFieldDelta = (clientX: number, clientY: number, start: { x: number; y: number }) => {
    const rect = stageRef.current?.getBoundingClientRect();
    const scaleX = rect && rect.width > 0 ? FIELD_W / rect.width : 1;
    const scaleY = rect && rect.height > 0 ? FIELD_H / rect.height : 1;
    const dxPx = clientX - start.x;
    const dyPx = clientY - start.y;
    return { dxPx, dyPx, dx: dxPx * scaleX, dy: dyPx * scaleY };
  };

  const beginAim = (clientX: number, clientY: number) => {
    if (paused || phase !== 'aim' || doneRef.current) return;
    pointerStartRef.current = { x: clientX, y: clientY };
    setAim({ power: 0, vx: 0, vy: 0, dxPx: 0, dyPx: 0 });
    setPreview([]);
  };

  const moveAim = (clientX: number, clientY: number) => {
    const start = pointerStartRef.current;
    if (!start || paused || phase !== 'aim') return;
    const { dxPx, dyPx, dx, dy } = toFieldDelta(clientX, clientY, start);
    const dragPx = Math.hypot(dxPx, dyPx);
    const power = clamp((dragPx - 8) / MAX_DRAG_PX, 0, 1);
    if (!aimIsValid(dx, dy)) {
      setAim({ power, vx: 0, vy: 0, dxPx, dyPx });
      setPreview([]);
      return;
    }
    const velocity = shotVelocity(dx, dy, dragPx);
    setAim({ power, vx: velocity.x, vy: velocity.y, dxPx, dyPx });
    setPreview(simulateArc(velocity.x, velocity.y, windRef.current));
  };

  const endAim = (clientX: number, clientY: number) => {
    const start = pointerStartRef.current;
    if (!start) return;
    pointerStartRef.current = null;
    if (paused || phase !== 'aim') {
      setAim(null);
      setPreview([]);
      return;
    }
    const { dxPx, dyPx, dx, dy } = toFieldDelta(clientX, clientY, start);
    const dragPx = Math.hypot(dxPx, dyPx);
    if (dragPx < MIN_DRAG_PX || !aimIsValid(dx, dy)) {
      setAim(null);
      setPreview([]);
      return;
    }
    const velocity = shotVelocity(dx, dy, dragPx);
    setAim(null);
    setPreview([]);
    resolvedRef.current = false;
    ballRef.current = { x: BALL_START.x, y: BALL_START.y, vx: velocity.x, vy: velocity.y };
    setBall({ x: BALL_START.x, y: BALL_START.y });
    shotClockRef.current = cfg.shotClockMs;
    setShotMsLeft(cfg.shotClockMs);
    phaseRef.current = 'flight';
    setPhase('flight');
    soundFx.whistle();
  };

  const cancelAim = () => {
    pointerStartRef.current = null;
    setAim(null);
    setPreview([]);
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    try {
      event.currentTarget.setPointerCapture?.(event.pointerId);
    } catch {
      // Synthetic pointers (and some browsers) may reject capture.
    }
    beginAim(event.clientX, event.clientY);
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    moveAim(event.clientX, event.clientY);
  };

  const handlePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    endAim(event.clientX, event.clientY);
  };

  const handleMouseDown = (event: ReactMouseEvent<HTMLDivElement>) => {
    beginAim(event.clientX, event.clientY);
  };

  const handleMouseMove = (event: ReactMouseEvent<HTMLDivElement>) => {
    moveAim(event.clientX, event.clientY);
  };

  const handleMouseUp = (event: ReactMouseEvent<HTMLDivElement>) => {
    endAim(event.clientX, event.clientY);
  };

  const clockSeconds = Math.max(0, Math.ceil(shotMsLeft / 1000));
  const clockUrgent = clockSeconds <= 2;
  const ballLeft = (ball.x / FIELD_W) * 100;
  const ballTop = (ball.y / FIELD_H) * 100;
  const ballSpin = ball.x * 4;
  const showHint = phase === 'aim' && shots === 0 && !aim;
  const windBars = Math.min(3, Math.ceil(Math.abs(wind) * 3));
  const scoreNow = target > 0 ? Math.round((made / target) * 100) : 0;

  let previewDist: number | null = null;
  if (preview.length > 1) {
    let nearestIdx = 0;
    for (let i = 1; i < preview.length; i++) {
      if (Math.abs(preview[i].x - HOOP_X) < Math.abs(preview[nearestIdx].x - HOOP_X)) {
        nearestIdx = i;
      }
    }
    const timeToHoop = nearestIdx * 0.032;
    const predictedHoopY =
      cfg.hoopSpeed === 0
        ? HOOP_BASE_Y
        : HOOP_BASE_Y +
          Math.sin((hoopTimeRef.current + timeToHoop) * cfg.hoopSpeed) * cfg.hoopRange;
    previewDist = Math.hypot(
      preview[nearestIdx].x - HOOP_X,
      preview[nearestIdx].y - predictedHoopY
    );
  }
  const previewOnTarget = previewDist !== null && previewDist <= cfg.rimHalfWidth;
  const previewNear = previewDist !== null && previewDist <= cfg.rimHalfWidth + 16;
  const previewColor = previewOnTarget
    ? '#4ade80'
    : previewNear
      ? '#fde047'
      : 'rgba(248, 113, 113, 0.9)';
  const previewQuality = previewOnTarget ? 'on' : previewNear ? 'near' : 'off';

  return (
    <div className={styles.wrap}>
      <div className={styles.statusRow}>
        <span className={styles.waveChip}>
          {translate(language, 'ui.waveLabel', {
            current: Math.min(target, shots + 1),
            total: target,
          })}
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
                i < made ? styles.shotMade : i < shots ? styles.shotMissed : ''
              }`}
            >
              <span className={styles.pipSeamA} />
              <span className={styles.pipSeamB} />
            </span>
          ))}
        </div>
        <span className={styles.scoreText} aria-hidden="true">
          {made}/{target} · {scoreNow}%
        </span>
      </div>

      <div
        ref={stageRef}
        className={`${styles.court} ${
          flash === 'ok' ? styles.courtOk : flash === 'err' ? styles.courtErr : ''
        } ${paused ? styles.courtPaused : ''}`}
        data-court="true"
        data-phase={phase}
        data-aim={aim ? 'true' : undefined}
        data-preview={preview.length > 1 ? 'true' : undefined}
        data-quality={preview.length > 1 ? previewQuality : undefined}
        aria-label={translate(language, `minigames.variants.${variantKey}.how`)}
        role="application"
        onPointerDown={pointerSupported ? handlePointerDown : undefined}
        onPointerMove={pointerSupported ? handlePointerMove : undefined}
        onPointerUp={pointerSupported ? handlePointerUp : undefined}
        onPointerCancel={pointerSupported ? cancelAim : undefined}
        onMouseDown={!pointerSupported ? handleMouseDown : undefined}
        onMouseMove={!pointerSupported ? handleMouseMove : undefined}
        onMouseUp={!pointerSupported ? handleMouseUp : undefined}
        onMouseLeave={!pointerSupported ? cancelAim : undefined}
      >
        <span className={styles.modeRibbon}>
          {translate(language, `minigames.variants.${variantKey}.name`)}
        </span>
        <svg className={styles.scene} viewBox={`0 0 ${FIELD_W} ${FIELD_H}`} aria-hidden="true">          <defs>
            <linearGradient id="peWall" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0f172a" />
              <stop offset="45%" stopColor="#172554" />
              <stop offset="100%" stopColor="#1e3a8a" />
            </linearGradient>
            <linearGradient id="peFloor" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f59e0b" />
              <stop offset="55%" stopColor="#b45309" />
              <stop offset="100%" stopColor="#7c2d12" />
            </linearGradient>
            <linearGradient id="pePole" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#cbd5e1" />
              <stop offset="55%" stopColor="#64748b" />
              <stop offset="100%" stopColor="#334155" />
            </linearGradient>
            <linearGradient id="peBoard" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="100%" stopColor="#cbd5e1" />
            </linearGradient>
            <radialGradient id="peSpot" cx="50%" cy="0%" r="80%">
              <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#fbbf24" stopOpacity="0" />
            </radialGradient>
          </defs>

          <rect width={FIELD_W} height={FIELD_H} fill="url(#peWall)" />
          <rect y="0" width={FIELD_W} height="206" fill="url(#peSpot)" opacity="0.55" />

          {Array.from({ length: 18 }, (_, i) => (
            <circle
              key={i}
              cx={12 + i * 26}
              cy={34 + (i % 3) * 12}
              r={7}
              fill={CROWD_COLORS[i % CROWD_COLORS.length]}
              opacity="0.75"
              className={i % 3 === 0 ? styles.crowdBounce : undefined}
              style={{ animationDelay: `${(i % 6) * 0.16}s` }}
            />
          ))}
          {Array.from({ length: 14 }, (_, i) => (
            <circle
              key={`b-${i}`}
              cx={26 + i * 33}
              cy={72 + ((i + 1) % 2) * 10}
              r={5}
              fill={CROWD_COLORS[(i + 2) % CROWD_COLORS.length]}
              opacity="0.45"
            />
          ))}

          <rect y="196" width={FIELD_W} height={FIELD_H - 196} fill="url(#peFloor)" />
          <line x1="0" y1="196" x2={FIELD_W} y2="196" stroke="#fde68a" strokeWidth="3" />
          <line x1="0" y1="232" x2={FIELD_W} y2="232" stroke="rgba(255,255,255,0.35)" strokeWidth="2" />
          <line x1="0" y1="256" x2={FIELD_W} y2="256" stroke="rgba(255,255,255,0.22)" strokeWidth="2" />
          <path d="M120 270 Q170 210 260 210 Q350 210 400 270" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="2" />
          <rect x="242" y="210" width="116" height="60" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="2" />

          <rect x="454" y="20" width="10" height="186" rx="5" fill="url(#pePole)" />
          <rect x="446" y="198" width="26" height="10" rx="4" fill="#334155" />

          <g data-hoop="true" transform={`translate(0 ${hoopY - HOOP_BASE_Y})`}>
            <rect x="438" y={HOOP_BASE_Y - 6} width="22" height="9" rx="4" fill="#64748b" />
            <rect
              x="436"
              y={HOOP_BASE_Y - 54}
              width="10"
              height="108"
              rx="3"
              fill="url(#peBoard)"
              stroke="#475569"
              strokeWidth="2.5"
            />
            <rect x="437" y={HOOP_BASE_Y - 14} width="8" height="28" rx="2" fill="#ef4444" opacity="0.9" />
            <line
              x1={HOOP_X}
              y1={HOOP_BASE_Y}
              x2="440"
              y2={HOOP_BASE_Y}
              stroke="#ef4444"
              strokeWidth="6"
              strokeLinecap="round"
            />
            <circle cx={HOOP_X} cy={HOOP_BASE_Y} r="4" fill="#fca5a5" />
            <g key={netKey} className={netKey > 0 ? styles.netSwish : undefined}>
              <path
                d={`M400 ${HOOP_BASE_Y + 2} L437 ${HOOP_BASE_Y + 2} L424 ${HOOP_BASE_Y + 40} L412 ${HOOP_BASE_Y + 40} Z`}
                fill="rgba(255,255,255,0.16)"
                stroke="rgba(255,255,255,0.75)"
                strokeWidth="1.2"
              />
              <path
                d={`M406 ${HOOP_BASE_Y + 4} L416 ${HOOP_BASE_Y + 38} M414 ${HOOP_BASE_Y + 4} L420 ${HOOP_BASE_Y + 38} M422 ${HOOP_BASE_Y + 4} L424 ${HOOP_BASE_Y + 38} M430 ${HOOP_BASE_Y + 4} L428 ${HOOP_BASE_Y + 38}`}
                stroke="rgba(255,255,255,0.55)"
                strokeWidth="1"
                fill="none"
              />
              <path
                d={`M403 ${HOOP_BASE_Y + 18} Q418 ${HOOP_BASE_Y + 24} 434 ${HOOP_BASE_Y + 18} M408 ${HOOP_BASE_Y + 31} Q418 ${HOOP_BASE_Y + 36} 428 ${HOOP_BASE_Y + 31}`}
                stroke="rgba(255,255,255,0.45)"
                strokeWidth="1"
                fill="none"
              />
            </g>
          </g>

          {showHint && (
            <path
              d="M92 208 Q210 34 396 78"
              fill="none"
              stroke="rgba(253,224,71,0.75)"
              strokeWidth="2.5"
              strokeDasharray="6 9"
              strokeLinecap="round"
              className={styles.hintArc}
            />
          )}
        </svg>

        <span className={styles.shooter} aria-hidden="true">
          <GameArtIcon id="pe_runner" className={styles.shooterArt} />
        </span>

        {preview.length > 1 && (
          <svg className={styles.previewLayer} viewBox={`0 0 ${FIELD_W} ${FIELD_H}`} aria-hidden="true">
            <polyline
              points={courtPoint(preview)}
              fill="none"
              stroke={previewColor}
              strokeWidth="2.8"
              strokeDasharray="4 7"
              strokeLinecap="round"
            />
            {preview
              .filter((_, i) => i % 5 === 0)
              .map((p, i) => (
                <circle key={i} cx={p.x} cy={p.y} r="3.2" fill={previewColor} opacity="0.9" />
              ))}
            <circle
              cx={preview[preview.length - 1].x}
              cy={preview[preview.length - 1].y}
              r="5"
              fill="none"
              stroke={previewColor}
              strokeWidth="2"
            />
          </svg>
        )}

        <span
          className={`${styles.ballWrap} ${phase === 'flight' ? styles.ballFlight : ''}`}
          style={{ left: `${ballLeft}%`, top: `${ballTop}%` }}
          data-ball="true"
          aria-hidden="true"
        >
          <span className={styles.ball} style={{ rotate: `${ballSpin}deg` }}>
            <span className={styles.ballSeamA} />
            <span className={styles.ballSeamB} />
            <span className={styles.ballCurve} />
          </span>
        </span>

        <span className={`${styles.shotClock} ${clockUrgent ? styles.shotClockUrgent : ''}`}>
          <GameArtIcon id="item_stopwatch" className={styles.clockIcon} />
          <span>{clockSeconds}s</span>
        </span>

        {cfg.windStrength > 0 && (
          <span className={styles.windIndicator} data-wind="true">
            <span className={styles.windLabel}>WIND</span>
            <span className={`${styles.windArrow} ${wind >= 0 ? styles.windRight : styles.windLeft}`}>
              {wind >= 0 ? '➜' : '➜'}
            </span>
            <span className={styles.windBars} aria-hidden="true">
              {Array.from({ length: 3 }, (_, i) => (
                <span key={i} className={i < windBars ? styles.windBarOn : ''} />
              ))}
            </span>
          </span>
        )}

        {aim && (
          <span className={styles.powerMeter} data-power>
            <span className={styles.powerFill} style={{ width: `${Math.round(aim.power * 100)}%` }} />
            <span className={styles.powerLabel}>{Math.round(aim.power * 100)}%</span>
          </span>
        )}

        {result && (
          <span
            key={`${shots}-${result}`}
            className={`${styles.resultPop} ${result === 'score' ? styles.resultScore : styles.resultMiss}`}
            aria-live="polite"
          >
            {result === 'score' ? translate(language, 'ui.swish') : translate(language, 'ui.missLabel')}
            {result === 'score' && combo >= 2 ? <span className={styles.comboX}>×{combo}</span> : null}
          </span>
        )}

        {showHint && (
          <span className={styles.dragHint}>
            <span className={styles.dragHintBall} aria-hidden="true" />
            {translate(language, 'ui.dragShootHint')}
          </span>
        )}

        <FxLayer bursts={bursts} />
      </div>
    </div>
  );
}

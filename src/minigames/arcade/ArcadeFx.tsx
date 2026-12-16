import { useCallback, useEffect, useRef, useState } from 'react';
import { gameMusic, soundFx } from '../../engine/audio';
import { GameArtIcon } from '../../components/GameArt';
import styles from './ArcadeFx.module.css';

export type FxKind = 'ok' | 'perfect' | 'err' | 'gold';

export type CalloutTone = 'ok' | 'perfect' | 'gold' | 'err' | 'fever';

/** Floating praise text hook signature: `callout('NICE!', 'ok', 50, 40)`. */
export type CalloutFn = (text: string, tone?: CalloutTone, x?: number, y?: number) => void;

/** Streak length at which a game enters FEVER mode. */
export const FEVER_COMBO = 4;

interface BurstData {
  id: number;
  x: number;
  y: number;
  kind: FxKind;
}

interface CalloutData {
  id: number;
  text: string;
  tone: CalloutTone;
  x: number;
  y: number;
}

interface Particle {
  tx: number;
  ty: number;
  size: number;
  delay: number;
  rotate: number;
}

const COLORS: Record<FxKind, string[]> = {
  ok: ['#FDE68A', '#FBBF24', '#7DD3FC', '#FFFFFF', '#34D399'],
  perfect: ['#FDE68A', '#F59E0B', '#F472B6', '#A78BFA', '#FFFFFF'],
  err: ['#FCA5A5', '#EF4444', '#FB923C', '#94A3B8'],
  gold: ['#FEF08A', '#FBBF24', '#D97706', '#FFFFFF'],
};

function makeParticles(id: number, kind: FxKind): Particle[] {
  const count = kind === 'perfect' ? 16 : kind === 'err' ? 8 : 12;
  return Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2 + (id % 9) * 0.19;
    const distance = (kind === 'err' ? 26 : 34) + ((i * 29 + id * 13) % 46);
    return {
      tx: Math.cos(angle) * distance,
      ty: Math.sin(angle) * distance + (kind === 'err' ? 18 : 0),
      size: 5 + ((i * 7 + id * 3) % 8),
      delay: (i % 4) * 18,
      rotate: (i * 47 + id * 11) % 360,
    };
  });
}

function Burst({ id, x, y, kind }: BurstData) {
  const colors = COLORS[kind];
  const particles = makeParticles(id, kind);
  const showSparkleArt = kind === 'perfect' || kind === 'gold';
  return (
    <span
      className={styles.burst}
      style={{ left: `${x}%`, top: `${y}%` }}
      data-kind={kind}
    >
      <span className={styles.ring} />
      {showSparkleArt && (
        <GameArtIcon
          id="fx_sparkle"
          className={`${styles.burstSparkle} ${kind === 'perfect' ? styles.burstSparkleBig : ''}`}
        />
      )}
      {particles.map((p, i) => (
        <span
          key={i}
          className={p.size > 9 ? styles.spark : styles.dot}
          style={{
            ['--tx' as string]: `${p.tx}px`,
            ['--ty' as string]: `${p.ty}px`,
            ['--s' as string]: `${p.size}px`,
            ['--c' as string]: colors[i % colors.length],
            ['--r' as string]: `${p.rotate}deg`,
            animationDelay: `${p.delay}ms`,
          }}
        />
      ))}
    </span>
  );
}

function Callout({ text, tone, x, y }: Omit<CalloutData, 'id'>) {
  return (
    <span
      className={styles.callout}
      data-tone={tone}
      style={{ left: `${x}%`, top: `${y}%` }}
      data-callout={tone}
    >
      {text}
    </span>
  );
}

/**
 * Tiny deterministic particle + callout system for the minigames. Call `burst`
 * when something satisfying happens and `callout` to float praise text, then
 * render `<FxLayer bursts={bursts} callouts={callouts} />` inside a
 * `position: relative` stage.
 */
export function useArcadeFx() {
  const [bursts, setBursts] = useState<BurstData[]>([]);
  const [callouts, setCallouts] = useState<CalloutData[]>([]);
  const seq = useRef(0);
  const calloutSeq = useRef(0);
  const timers = useRef<number[]>([]);
  const calloutTimers = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      for (const t of timers.current) window.clearTimeout(t);
      timers.current = [];
      for (const t of calloutTimers.current) window.clearTimeout(t);
      calloutTimers.current = [];
    };
  }, []);

  const burst = useCallback((kind: FxKind, x = 50, y = 50) => {
    const id = ++seq.current;
    setBursts((prev) => [...prev.slice(-4), { id, x, y, kind }]);
    const timer = window.setTimeout(() => {
      setBursts((prev) => prev.filter((b) => b.id !== id));
    }, 900);
    timers.current.push(timer);
  }, []);

  const callout = useCallback<CalloutFn>((text, tone = 'ok', x = 50, y = 40) => {
    const id = ++calloutSeq.current;
    // Keep praise text fully inside the stage so it never clips at the edges.
    const cx = Math.min(76, Math.max(24, x));
    const cy = Math.min(84, Math.max(16, y));
    setCallouts((prev) => [...prev.slice(-3), { id, text, tone, x: cx, y: cy }]);
    const timer = window.setTimeout(() => {
      setCallouts((prev) => prev.filter((c) => c.id !== id));
    }, 1050);
    calloutTimers.current.push(timer);
  }, []);

  return { bursts, burst, callouts, callout };
}

/**
 * Fires a one-time FEVER callout + jingle whenever the combo streak crosses
 * FEVER_COMBO. Returns whether fever is currently active.
 */
export function useFever(combo: number, feverText: string, callout: CalloutFn, x = 50, y = 34): boolean {
  const prevRef = useRef(0);
  const fever = combo >= FEVER_COMBO;
  useEffect(() => {
    if (fever && prevRef.current < FEVER_COMBO) {
      callout(feverText, 'fever', x, y);
      soundFx.fever();
    }
    prevRef.current = combo;
  }, [combo, fever, feverText, callout, x, y]);
  useEffect(() => {
    gameMusic.setFever(fever);
    return () => gameMusic.setFever(false);
  }, [fever]);
  return fever;
}

export function FxLayer({ bursts, callouts = [] }: { bursts: BurstData[]; callouts?: CalloutData[] }) {
  return (
    <span className={styles.layer} aria-hidden="true">
      {bursts.map((b) => (
        <Burst key={b.id} {...b} />
      ))}
      {callouts.map((c) => (
        <Callout key={c.id} text={c.text} tone={c.tone} x={c.x} y={c.y} />
      ))}
    </span>
  );
}

/** Convert a pointer event into percentages inside the given stage. */
export function eventPosition(
  event: { clientX: number; clientY: number },
  element: HTMLElement | null
): { x: number; y: number } {
  if (!element) return { x: 50, y: 50 };
  const rect = element.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return { x: 50, y: 50 };
  return {
    x: Math.max(4, Math.min(96, ((event.clientX - rect.left) / rect.width) * 100)),
    y: Math.max(4, Math.min(96, ((event.clientY - rect.top) / rect.height) * 100)),
  };
}

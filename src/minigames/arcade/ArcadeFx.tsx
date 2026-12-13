import { useCallback, useEffect, useRef, useState } from 'react';
import styles from './ArcadeFx.module.css';

export type FxKind = 'ok' | 'perfect' | 'err' | 'gold';

interface BurstData {
  id: number;
  x: number;
  y: number;
  kind: FxKind;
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
  return (
    <span
      className={styles.burst}
      style={{ left: `${x}%`, top: `${y}%` }}
      data-kind={kind}
    >
      <span className={styles.ring} />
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

/**
 * Tiny deterministic particle system for the minigames. Call `burst` whenever
 * something satisfying happens, then render `<FxLayer bursts={bursts} />`
 * inside a `position: relative` stage.
 */
export function useArcadeFx() {
  const [bursts, setBursts] = useState<BurstData[]>([]);
  const seq = useRef(0);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      for (const t of timers.current) window.clearTimeout(t);
      timers.current = [];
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

  return { bursts, burst };
}

export function FxLayer({ bursts }: { bursts: BurstData[] }) {
  return (
    <span className={styles.layer} aria-hidden="true">
      {bursts.map((b) => (
        <Burst key={b.id} {...b} />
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

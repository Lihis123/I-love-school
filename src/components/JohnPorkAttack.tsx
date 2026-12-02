import { useEffect, useRef, useState } from 'react';
import { soundFx } from '../engine/audio';
import styles from './JohnPorkAttack.module.css';
import { drawJohnPorkFrame, JOHN_PORK_DURATION_MS } from './johnPorkRenderer';

interface JohnPorkAttackProps {
  badgeText: string;
}

const LOGICAL_W = 420;
const LOGICAL_H = 236;

export function JohnPorkAttack({ badgeText }: JohnPorkAttackProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [runKey, setRunKey] = useState(0);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext('2d');
    } catch {
      ctx = null;
    }
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = LOGICAL_W * dpr;
    canvas.height = LOGICAL_H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const reducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion) {
      drawJohnPorkFrame(ctx, LOGICAL_W, LOGICAL_H, JOHN_PORK_DURATION_MS, badgeText);
      setFinished(true);
      return;
    }

    setFinished(false);
    let rafId = 0;
    const start = performance.now();

    const loop = (now: number) => {
      const elapsed = now - start;
      drawJohnPorkFrame(ctx!, LOGICAL_W, LOGICAL_H, elapsed, badgeText);
      if (elapsed < JOHN_PORK_DURATION_MS) {
        rafId = requestAnimationFrame(loop);
      } else {
        setFinished(true);
      }
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [badgeText, runKey]);

  return (
    <div className={styles.stage} role="img" aria-label={badgeText}>
      <canvas ref={canvasRef} className={styles.canvas} />
      {finished && (
        <button
          type="button"
          className={styles.replayBtn}
          onClick={(e) => {
            e.stopPropagation();
            soundFx.pigChomp();
            setRunKey((k) => k + 1);
          }}
        >
          ↻
        </button>
      )}
    </div>
  );
}

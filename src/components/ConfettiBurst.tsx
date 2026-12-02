import styles from './ConfettiBurst.module.css';

const PIECES = [
  { left: '8%', delay: '0ms', color: '#F59E0B', rot: '18deg' },
  { left: '18%', delay: '90ms', color: '#10B981', rot: '-25deg' },
  { left: '29%', delay: '40ms', color: '#3B82F6', rot: '32deg' },
  { left: '41%', delay: '130ms', color: '#EC4899', rot: '-14deg' },
  { left: '53%', delay: '20ms', color: '#8B5CF6', rot: '22deg' },
  { left: '64%', delay: '110ms', color: '#EF4444', rot: '-30deg' },
  { left: '76%', delay: '60ms', color: '#F59E0B', rot: '12deg' },
  { left: '88%', delay: '150ms', color: '#10B981', rot: '-20deg' },
];

export function ConfettiBurst() {
  return (
    <div className={styles.layer} aria-hidden="true">
      {PIECES.map((p, idx) => (
        <span
          key={idx}
          className={styles.piece}
          style={{
            left: p.left,
            animationDelay: p.delay,
            backgroundColor: p.color,
            transform: `rotate(${p.rot})`,
          }}
        />
      ))}
    </div>
  );
}

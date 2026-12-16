import styles from './ConfettiBurst.module.css';

interface ConfettiPiece {
  left: string;
  delay: string;
  color: string;
  rot: string;
  shape: 'rect' | 'round' | 'star';
  size: 'sm' | 'md' | 'lg';
}

const PIECES: ConfettiPiece[] = [
  { left: '5%', delay: '0ms', color: '#F59E0B', rot: '18deg', shape: 'star', size: 'md' },
  { left: '12%', delay: '90ms', color: '#10B981', rot: '-25deg', shape: 'rect', size: 'sm' },
  { left: '19%', delay: '40ms', color: '#3B82F6', rot: '32deg', shape: 'round', size: 'md' },
  { left: '27%', delay: '130ms', color: '#EC4899', rot: '-14deg', shape: 'rect', size: 'lg' },
  { left: '36%', delay: '20ms', color: '#8B5CF6', rot: '22deg', shape: 'star', size: 'sm' },
  { left: '44%', delay: '110ms', color: '#EF4444', rot: '-30deg', shape: 'rect', size: 'md' },
  { left: '52%', delay: '60ms', color: '#F59E0B', rot: '12deg', shape: 'round', size: 'sm' },
  { left: '60%', delay: '150ms', color: '#10B981', rot: '-20deg', shape: 'rect', size: 'lg' },
  { left: '68%', delay: '10ms', color: '#38BDF8', rot: '28deg', shape: 'star', size: 'md' },
  { left: '76%', delay: '100ms', color: '#F472B6', rot: '-18deg', shape: 'rect', size: 'sm' },
  { left: '84%', delay: '50ms', color: '#FBBF24', rot: '20deg', shape: 'round', size: 'md' },
  { left: '91%', delay: '140ms', color: '#A78BFA', rot: '-26deg', shape: 'star', size: 'sm' },
  { left: '23%', delay: '180ms', color: '#FDE047', rot: '8deg', shape: 'round', size: 'sm' },
  { left: '71%', delay: '210ms', color: '#34D399', rot: '-8deg', shape: 'rect', size: 'sm' },
];

export function ConfettiBurst() {
  return (
    <div className={styles.layer} aria-hidden="true">
      {PIECES.map((p, idx) => (
        <span
          key={idx}
          className={`${styles.piece} ${styles[p.shape]} ${styles[p.size]}`}
          style={{
            left: p.left,
            animationDelay: p.delay,
            backgroundColor: p.color,
            transform: `rotate(${p.rot})`,
            ...(p.shape === 'star' ? { ['--star-color' as string]: p.color } : {}),
          }}
        />
      ))}
    </div>
  );
}

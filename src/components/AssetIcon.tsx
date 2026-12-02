import assetsData from '../data/assets.json';
import type { AssetEntry } from '../engine/types';
import styles from './AssetIcon.module.css';

const manifest = assetsData as Record<string, AssetEntry>;

interface AssetIconProps {
  id: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  label?: string;
  className?: string;
}

export function AssetIcon({ id, size = 'md', label, className }: AssetIconProps) {
  const entry = manifest[id] ?? { type: 'emoji', value: '❔', bg: '#E2E8F0' };

  return (
    <span
      className={`${styles.badge} ${styles[size]} ${className ?? ''}`}
      style={{ backgroundColor: entry.bg }}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {entry.type === 'image' ? (
        <img className={styles.img} src={entry.value} alt={label ?? ''} loading="lazy" />
      ) : (
        <span>{entry.value}</span>
      )}
    </span>
  );
}

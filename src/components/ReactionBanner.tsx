import type { CharacterProfile } from '../engine/types';
import { FunnyScene, type FunnySceneId } from './FunnyScene';
import styles from './ReactionBanner.module.css';

export interface ReactionDelta {
  label: string;
  positive: boolean;
}

export interface ReactionBannerProps {
  scene: FunnySceneId;
  character?: CharacterProfile;
  title: string;
  subtitle?: string;
  tone: 'pos' | 'neg' | 'warn';
  deltas?: ReactionDelta[];
  onDismiss?: () => void;
}

export function ReactionBanner({
  scene,
  character,
  title,
  subtitle,
  tone,
  deltas,
  onDismiss,
}: ReactionBannerProps) {
  return (
    <div
      className={`${styles.banner} ${styles[tone]}`}
      role="status"
      aria-live="polite"
      onClick={onDismiss}
    >
      <FunnyScene scene={scene} character={character} size="sm" />
      <div className={styles.body}>
        <div className={styles.title}>{title}</div>
        {subtitle && <div className={styles.subtitle}>{subtitle}</div>}
        {deltas && deltas.length > 0 && (
          <div className={styles.deltas}>
            {deltas.map((d, idx) => (
              <span
                key={idx}
                className={`${styles.deltaPill} ${
                  d.positive ? styles.deltaPos : styles.deltaNeg
                }`}
              >
                {d.label}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

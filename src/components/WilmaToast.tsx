import type { CharacterProfile } from '../engine/types';
import { FunnyScene } from './FunnyScene';
import styles from './WilmaToast.module.css';

interface WilmaToastProps {
  title: string;
  message: string;
  character?: CharacterProfile;
}

export function WilmaToast({ title, message, character }: WilmaToastProps) {
  return (
    <div className={styles.toast} role="status" aria-live="polite">
      <FunnyScene scene="teacher_angry" character={character} size="sm" />
      <div className={styles.body}>
        <div className={styles.title}>{title}</div>
        <div className={styles.msg}>{message}</div>
      </div>
    </div>
  );
}

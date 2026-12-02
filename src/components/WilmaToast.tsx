import styles from './WilmaToast.module.css';

interface WilmaToastProps {
  title: string;
  message: string;
}

export function WilmaToast({ title, message }: WilmaToastProps) {
  return (
    <div className={styles.toast} role="status" aria-live="polite">
      <span className={styles.bell} aria-hidden="true">
        🔔
      </span>
      <div className={styles.body}>
        <div className={styles.title}>{title}</div>
        <div className={styles.msg}>{message}</div>
      </div>
    </div>
  );
}

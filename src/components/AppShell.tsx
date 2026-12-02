import type { ReactNode } from 'react';
import type { SchoolPhase } from '../engine/types';
import styles from './AppShell.module.css';

interface AppShellProps {
  schoolPhase: SchoolPhase;
  header?: ReactNode;
  children: ReactNode;
}

export function AppShell({ schoolPhase, header, children }: AppShellProps) {
  return (
    <div className={styles.outer} data-school-phase={schoolPhase}>
      <div className={styles.frame}>
        {header}
        <main className={styles.main}>{children}</main>
      </div>
    </div>
  );
}

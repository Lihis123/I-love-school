import type { ReactNode } from 'react';
import type { EnvironmentId } from '../engine/environments';
import type { SchoolPhase } from '../engine/types';
import styles from './AppShell.module.css';

interface AppShellProps {
  schoolPhase: SchoolPhase;
  environmentId?: EnvironmentId;
  header?: ReactNode;
  children: ReactNode;
}

export function AppShell({
  schoolPhase,
  environmentId = 'school_exterior',
  header,
  children,
}: AppShellProps) {
  return (
    <div
      className={styles.outer}
      data-school-phase={schoolPhase}
      data-environment={environmentId}
    >
      <div className={styles.frame}>
        {header}
        <main className={styles.main}>{children}</main>
      </div>
    </div>
  );
}

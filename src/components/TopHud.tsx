import { getSchoolPhase } from '../engine/grading';
import { translate } from '../engine/i18n';
import type { GradeLevel, Language } from '../engine/types';
import { AssetIcon } from './AssetIcon';
import styles from './TopHud.module.css';

interface TopHudProps {
  grade: GradeLevel;
  credits: number;
  teacherRep: number;
  classRep: number;
  language: Language;
  onOpenSettings: () => void;
  onOpenMenu: () => void;
}

export function TopHud({
  grade,
  credits,
  teacherRep,
  classRep,
  language,
  onOpenSettings,
  onOpenMenu,
}: TopHudProps) {
  const phase = getSchoolPhase(grade);

  return (
    <header className={styles.hud}>
      <div className={styles.topRow}>
        <div className={styles.gradeBadge}>
          <AssetIcon id={`phase_${phase}`} size="sm" />
          <span>{translate(language, 'ui.gradeLabel', { grade })}</span>
          <span className={styles.phasePill}>{translate(language, `ui.${phase}`)}</span>
        </div>
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.iconBtn}
            onClick={onOpenMenu}
            aria-label={translate(language, 'ui.backToMenu')}
          >
            {translate(language, 'ui.backToMenu')}
          </button>
          <button
            type="button"
            className={styles.iconBtn}
            onClick={onOpenSettings}
            aria-label={translate(language, 'ui.settings')}
          >
            <AssetIcon id="ui_settings" size="sm" />
          </button>
        </div>
      </div>

      <div className={styles.statsRow}>
        <div className={styles.statBox}>
          <div className={styles.statTop}>
            <span>{translate(language, 'ui.credits')}</span>
            <AssetIcon id="stat_credits" size="sm" />
          </div>
          <div className={styles.statValue}>{credits}</div>
        </div>

        <div className={styles.statBox}>
          <div className={styles.statTop}>
            <span>{translate(language, 'ui.teacherRep')}</span>
            <span className={styles.statValue}>{teacherRep}</span>
          </div>
          <div className={styles.barTrack}>
            <div className={styles.barFillTeacher} style={{ width: `${teacherRep}%` }} />
          </div>
        </div>

        <div className={styles.statBox}>
          <div className={styles.statTop}>
            <span>{translate(language, 'ui.classRep')}</span>
            <span className={styles.statValue}>{classRep}</span>
          </div>
          <div className={styles.barTrack}>
            <div className={styles.barFillClass} style={{ width: `${classRep}%` }} />
          </div>
        </div>
      </div>
    </header>
  );
}

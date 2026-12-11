import { translate } from '../engine/i18n';
import type { Language, RoomId, SchoolPeriod, SubjectId } from '../engine/types';
import { GameArtIcon } from './GameArt';
import styles from './PeriodClockBar.module.css';

interface PeriodClockBarProps {
  language: Language;
  period: SchoolPeriod;
  targetRoom: RoomId;
  targetSubject?: SubjectId;
  remainingMs: number;
  stamina: number;
  hungryDebuff: boolean;
  campusSprintBoostActive: boolean;
  mapOpen: boolean;
  onToggleMap?: () => void;
  onGoToDiploma?: () => void;
}

export function PeriodClockBar({
  language,
  period,
  targetRoom,
  targetSubject,
  remainingMs,
  stamina,
  hungryDebuff,
  campusSprintBoostActive,
  mapOpen,
  onToggleMap,
  onGoToDiploma,
}: PeriodClockBarProps) {
  const seconds = Math.ceil(Math.max(0, remainingMs) / 1000);
  const isTimed = period !== 'MORNING_ARRIVAL' && period !== 'DISMISSAL';
  const isUrgent = isTimed && seconds <= 5;

  const targetText =
    period.startsWith('PASSING_') && targetSubject
      ? `${translate(language, `subjects.${targetSubject}.name`)} (${translate(language, `rooms.${targetRoom}.short`)})`
      : translate(language, `rooms.${targetRoom}.name`);

  return (
    <div className={styles.bar}>
      <div className={styles.left}>
        <span className={styles.periodTitle}>
          {translate(language, `periods.${period}`)}
          {hungryDebuff ? (
            <>
              {' · '}
              <GameArtIcon id="lunch_tray" className="game-art-inline" />
            </>
          ) : (
            ''
          )}
          {campusSprintBoostActive ? (
            <>
              {' · '}
              <GameArtIcon id="bolt_icon" className="game-art-inline" />
            </>
          ) : (
            ''
          )}
        </span>
        <span className={styles.targetText}>➜ {targetText}</span>
      </div>

      <div className={styles.center}>
        <div className={styles.staminaWrap} title={translate(language, 'ui.staminaLabel')}>
          <span className={styles.staminaLabel}>
            {campusSprintBoostActive ? (
              <>
                <GameArtIcon id="bolt_icon" className="game-art-inline" />∞
              </>
            ) : (
              <>
                <GameArtIcon id="subject_pe_t1" className="game-art-inline" /> {Math.round(stamina)}%
              </>
            )}
          </span>
          <div className={styles.staminaTrack}>
            <div
              className={`${styles.staminaFill} ${hungryDebuff ? styles.staminaHungry : ''}`}
              style={{ width: `${campusSprintBoostActive ? 100 : Math.max(0, Math.min(100, stamina))}%` }}
            />
          </div>
        </div>

        {isTimed && (
          <span className={`${styles.timerPill} ${isUrgent ? styles.timerUrgent : ''}`}>
            {seconds}s
          </span>
        )}
      </div>

      <div className={styles.actions}>
        {period === 'DISMISSAL' && onGoToDiploma && (
          <button
            type="button"
            className={`btn-primary ${styles.goBtn}`}
            onClick={onGoToDiploma}
          >
            <GameArtIcon id="diploma_doc" className="game-art-inline" /> {translate(language, 'ui.scheduleDiploma')}
          </button>
        )}
        {onToggleMap && (
          <button
            type="button"
            className={styles.mapBtn}
            aria-pressed={mapOpen}
            aria-label={translate(language, 'ui.miniMapToggle')}
            title={translate(language, 'ui.miniMapToggle')}
            onClick={onToggleMap}
          >
            <GameArtIcon id="map_icon" className="game-art-inline" />
          </button>
        )}
      </div>
    </div>
  );
}

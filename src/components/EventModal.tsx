import { translate } from '../engine/i18n';
import { getEventById } from '../engine/schedule';
import type { EventOutcomeSummary, Language } from '../engine/types';
import { AssetIcon } from './AssetIcon';
import styles from './EventModal.module.css';

interface EventModalProps {
  eventId: string;
  language: Language;
  outcome?: EventOutcomeSummary;
  onChoose: (choiceIndex: number) => void;
  onContinue: () => void;
}

function formatDelta(val: number): string {
  return val > 0 ? `+${val}` : `${val}`;
}

export function EventModal({
  eventId,
  language,
  outcome,
  onChoose,
  onContinue,
}: EventModalProps) {
  const evt = getEventById(eventId);

  return (
    <div className={styles.wrap}>
      <div className="card">
        <div className={styles.header}>
          <AssetIcon id={evt.assetId} size="lg" />
          <h2>{translate(language, `events.${eventId}.title`)}</h2>
        </div>
        <p className={styles.desc} style={{ marginTop: 12 }}>
          {translate(language, `events.${eventId}.desc`)}
        </p>
      </div>

      {!outcome ? (
        <div className={styles.choices}>
          {evt.choices.map((_, idx) => (
            <button
              key={idx}
              type="button"
              className={styles.choiceBtn}
              onClick={() => onChoose(idx)}
            >
              {translate(language, `events.${eventId}.choices.${idx}`)}
            </button>
          ))}
        </div>
      ) : (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className={styles.deltas}>
            {outcome.teacherRepDelta !== 0 && (
              <span
                className={`${styles.deltaPill} ${
                  outcome.teacherRepDelta > 0 ? styles.pos : styles.neg
                }`}
              >
                {translate(language, 'ui.deltaTeacher', {
                  delta: formatDelta(outcome.teacherRepDelta),
                })}
              </span>
            )}
            {outcome.classRepDelta !== 0 && (
              <span
                className={`${styles.deltaPill} ${
                  outcome.classRepDelta > 0 ? styles.pos : styles.neg
                }`}
              >
                {translate(language, 'ui.deltaClass', {
                  delta: formatDelta(outcome.classRepDelta),
                })}
              </span>
            )}
            {outcome.behaviorDelta !== 0 && (
              <span
                className={`${styles.deltaPill} ${
                  outcome.behaviorDelta > 0 ? styles.pos : styles.neg
                }`}
              >
                {translate(language, 'ui.deltaBehavior', {
                  delta: formatDelta(outcome.behaviorDelta),
                })}
              </span>
            )}
            {outcome.creditsDelta !== 0 && (
              <span
                className={`${styles.deltaPill} ${
                  outcome.creditsDelta > 0 ? styles.pos : styles.neg
                }`}
              >
                {translate(language, 'ui.deltaCredits', {
                  delta: formatDelta(outcome.creditsDelta),
                })}
              </span>
            )}
          </div>
          <button type="button" className="btn-primary" onClick={onContinue}>
            {translate(language, 'ui.continue')}
          </button>
        </div>
      )}
    </div>
  );
}

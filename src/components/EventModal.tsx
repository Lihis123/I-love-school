import { soundFx } from '../engine/audio';
import { getEventConfrontationNpc } from '../engine/character';
import { getEventEnvironment } from '../engine/environments';
import { translate } from '../engine/i18n';
import { getEventById } from '../engine/schedule';
import type { CharacterProfile, EventOutcomeSummary, GearItemId, Language } from '../engine/types';
import { AssetIcon } from './AssetIcon';
import { EnvironmentStage } from './EnvironmentStage';
import { GameArtIcon } from './GameArt';
import styles from './EventModal.module.css';

/** AI-generated wide illustrations per event asset (ComfyUI pipeline). */
const EVENT_IMAGE_MODULES = import.meta.glob('../assets/events/*.jpg', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

const EVENT_IMAGES: Record<string, string> = {};
for (const [path, url] of Object.entries(EVENT_IMAGE_MODULES)) {
  const match = path.match(/\/([^/]+)\.jpg$/);
  if (match) EVENT_IMAGES[match[1]] = url;
}

interface EventModalProps {
  eventId: string;
  language: Language;
  character?: CharacterProfile;
  ownedGear?: GearItemId[];
  outcome?: EventOutcomeSummary;
  onChoose: (choiceIndex: number) => void;
  onContinue: () => void;
}

function formatDelta(val: number): string {
  return val > 0 ? `+${val}` : `${val}`;
}

function getOutcomeTone(outcome: EventOutcomeSummary): 'pos' | 'neg' | 'mixed' {
  const vals = [
    outcome.teacherRepDelta,
    outcome.classRepDelta,
    outcome.behaviorDelta,
    outcome.creditsDelta,
  ];
  const hasPos = vals.some((v) => v > 0);
  const hasNeg = vals.some((v) => v < 0);
  if (hasPos && !hasNeg) return 'pos';
  if (hasNeg && !hasPos) return 'neg';
  return 'mixed';
}

export function EventModal({
  eventId,
  language,
  character,
  ownedGear,
  outcome,
  onChoose,
  onContinue,
}: EventModalProps) {
  const evt = getEventById(eventId);
  const choiceDef = evt.choices;
  const npc = getEventConfrontationNpc(evt.assetId);
  const eventImage = EVENT_IMAGES[evt.assetId];

  const handleChoiceClick = (idx: number) => {
    const c = choiceDef[idx];
    const sum =
      (c?.teacherRepDelta ?? 0) +
      (c?.classRepDelta ?? 0) +
      (c?.behaviorDelta ?? 0) * 5 +
      (c?.creditsDelta ?? 0);
    if (sum > 0) soundFx.correct();
    else if (sum < 0) soundFx.wrong();
    else soundFx.click();
    onChoose(idx);
  };

  const tone = outcome ? getOutcomeTone(outcome) : 'mixed';
  const reactionKey =
    tone === 'pos'
      ? 'ui.eventReactionPositive'
      : tone === 'neg'
        ? 'ui.eventReactionNegative'
        : 'ui.eventReactionMixed';
  const customOutcomeKey = outcome
    ? `events.${eventId}.outcomes.${outcome.choiceIndex}`
    : '';
  const customOutcomeText = outcome ? translate(language, customOutcomeKey) : '';
  const outcomeMessage =
    outcome && customOutcomeText !== customOutcomeKey
      ? customOutcomeText
      : translate(language, reactionKey);

  return (
    <div className={styles.wrap}>
      <EnvironmentStage
        environment={getEventEnvironment(evt.assetId)}
        playerMood={outcome ? (tone === 'neg' ? 'stressed' : 'happy') : 'focus'}
        character={character}
        ownedGear={ownedGear}
        confrontation={{
          npc,
          mood: outcome ? (tone === 'neg' ? 'angry' : 'happy') : 'neutral',
        }}
        compact
      />
      {eventImage && (
        <img className={styles.eventBanner} src={eventImage} alt="" loading="lazy" draggable={false} />
      )}
      <div className="card">
        <div className={styles.header}>
          <AssetIcon id={evt.assetId} size="md" />
          <GameArtIcon id={`npc_${npc}`} className={styles.npcPortrait} />
          <h2>{translate(language, `events.${eventId}.title`)}</h2>
        </div>
        <p className={styles.desc} style={{ marginTop: 8 }}>
          {translate(language, `events.${eventId}.desc`)}
        </p>
      </div>

      {!outcome ? (
        <div className={styles.choices}>
          {evt.choices.map((_, idx) => (
            <button
              key={idx}
              type="button"
              className={`${styles.choiceBtn} card-rise`}
              style={{ animationDelay: `${60 + idx * 55}ms` }}
              onClick={() => handleChoiceClick(idx)}
            >
              {translate(language, `events.${eventId}.choices.${idx}`)}
            </button>
          ))}
        </div>
      ) : (
        <div
          key={`outcome-${outcome.choiceIndex}`}
          className={`card ${tone === 'neg' ? 'shake-x' : 'pop-in'}`}
          style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
        >
          <p className={styles.desc} style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
            {outcomeMessage}
          </p>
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
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              soundFx.click();
              onContinue();
            }}
          >
            {translate(language, 'ui.continue')}
          </button>
        </div>
      )}
    </div>
  );
}

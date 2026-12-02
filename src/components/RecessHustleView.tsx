import { useEffect, useRef, useState } from 'react';
import { soundFx } from '../engine/audio';
import { getHustleMultiplier, HUSTLES } from '../engine/economy';
import { translate } from '../engine/i18n';
import type {
  GearItemId,
  HustleId,
  HustleOutcomeSummary,
  Language,
} from '../engine/types';
import { AssetIcon } from './AssetIcon';
import styles from './RecessHustleView.module.css';

interface RecessHustleViewProps {
  classRep: number;
  ownedGear: GearItemId[];
  language: Language;
  outcome?: HustleOutcomeSummary;
  onSelectHustle: (id: HustleId) => void;
  onContinue: () => void;
}

function formatDelta(val: number): string {
  return val > 0 ? `+${val}` : `${val}`;
}

export function RecessHustleView({
  classRep,
  ownedGear,
  language,
  outcome,
  onSelectHustle,
  onContinue,
}: RecessHustleViewProps) {
  const mult = getHustleMultiplier(ownedGear);
  const bonusPct = Math.round((mult - 1) * 100);
  const [rolling, setRolling] = useState(false);
  const timerRef = useRef<number | null>(null);
  const playedOutcomeRef = useRef(false);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (outcome && !playedOutcomeRef.current) {
      playedOutcomeRef.current = true;
      if (outcome.busted) soundFx.busted();
      else if (outcome.creditsDelta > 0) soundFx.coin();
      else soundFx.click();
    } else if (!outcome) {
      playedOutcomeRef.current = false;
    }
  }, [outcome]);

  const handlePickHustle = (hustleId: HustleId, riskChance: number) => {
    if (rolling) return;
    soundFx.click();
    if (riskChance > 0) {
      setRolling(true);
      timerRef.current = window.setTimeout(() => {
        setRolling(false);
        timerRef.current = null;
        onSelectHustle(hustleId);
      }, 520);
    } else {
      onSelectHustle(hustleId);
    }
  };

  return (
    <div className={styles.wrap}>
      <div className="card">
        <div className={styles.header}>
          <AssetIcon id="hustle_recess" size="lg" />
          <div>
            <h2>{translate(language, 'ui.recessTitle')}</h2>
          </div>
        </div>
        <p className={styles.sub}>{translate(language, 'ui.recessSubtitle')}</p>
        {bonusPct > 0 && (
          <p className={styles.bonus}>
            {translate(language, 'ui.recessBackpackBonus', { pct: bonusPct })}
          </p>
        )}
      </div>

      {rolling ? (
        <div
          className="card"
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 10,
            padding: 24,
            textAlign: 'center',
          }}
        >
          <div className="wobble">
            <AssetIcon id="hustle_recess" size="lg" />
          </div>
          <p style={{ margin: 0, fontWeight: 800 }}>
            {translate(language, 'ui.recessCheckingHallway')}
          </p>
        </div>
      ) : !outcome ? (
        <div className={styles.list}>
          {HUSTLES.map((hustle) => {
            const unlocked = classRep >= hustle.minClassRep;
            const scaledCredits = Math.round(hustle.baseCredits * mult);

            return (
              <button
                key={hustle.id}
                type="button"
                className={styles.hustleBtn}
                disabled={!unlocked}
                onClick={() => handlePickHustle(hustle.id, hustle.riskChance)}
              >
                <span className={styles.hustleTitle}>
                  {translate(language, `hustles.${hustle.id}.title`)}
                </span>
                <span className={styles.hustleDesc}>
                  {unlocked
                    ? translate(language, `hustles.${hustle.id}.desc`, {
                        credits: scaledCredits,
                      })
                    : translate(language, `hustles.${hustle.id}.lockedDesc`, {
                        minRep: hustle.minClassRep,
                      })}
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <div
          className={`card ${outcome.busted ? 'shake-x' : 'pop-in'}`}
          style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
        >
          <p
            style={{
              margin: 0,
              fontWeight: 800,
              color: outcome.busted ? 'var(--accent-danger)' : 'var(--accent-success)',
            }}
          >
            {outcome.busted
              ? translate(language, 'ui.recessBusted')
              : translate(language, 'ui.recessSuccess')}
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {outcome.creditsDelta !== 0 && (
              <span
                style={{
                  padding: '6px 12px',
                  borderRadius: 999,
                  fontWeight: 800,
                  fontSize: '0.85rem',
                  background: 'var(--accent-success-bg)',
                  color: 'var(--accent-success)',
                }}
              >
                {translate(language, 'ui.deltaCredits', {
                  delta: formatDelta(outcome.creditsDelta),
                })}
              </span>
            )}
            {outcome.teacherRepDelta !== 0 && (
              <span
                style={{
                  padding: '6px 12px',
                  borderRadius: 999,
                  fontWeight: 800,
                  fontSize: '0.85rem',
                  background:
                    outcome.teacherRepDelta > 0
                      ? 'var(--accent-success-bg)'
                      : 'var(--accent-danger-bg)',
                  color:
                    outcome.teacherRepDelta > 0
                      ? 'var(--accent-success)'
                      : 'var(--accent-danger)',
                }}
              >
                {translate(language, 'ui.deltaTeacher', {
                  delta: formatDelta(outcome.teacherRepDelta),
                })}
              </span>
            )}
            {outcome.classRepDelta !== 0 && (
              <span
                style={{
                  padding: '6px 12px',
                  borderRadius: 999,
                  fontWeight: 800,
                  fontSize: '0.85rem',
                  background:
                    outcome.classRepDelta > 0
                      ? 'var(--accent-success-bg)'
                      : 'var(--accent-danger-bg)',
                  color:
                    outcome.classRepDelta > 0
                      ? 'var(--accent-success)'
                      : 'var(--accent-danger)',
                }}
              >
                {translate(language, 'ui.deltaClass', {
                  delta: formatDelta(outcome.classRepDelta),
                })}
              </span>
            )}
            {outcome.behaviorDelta !== 0 && (
              <span
                style={{
                  padding: '6px 12px',
                  borderRadius: 999,
                  fontWeight: 800,
                  fontSize: '0.85rem',
                  background:
                    outcome.behaviorDelta > 0
                      ? 'var(--accent-success-bg)'
                      : 'var(--accent-danger-bg)',
                  color:
                    outcome.behaviorDelta > 0
                      ? 'var(--accent-success)'
                      : 'var(--accent-danger)',
                }}
              >
                {translate(language, 'ui.deltaBehavior', {
                  delta: formatDelta(outcome.behaviorDelta),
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

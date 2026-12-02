import { useEffect, useRef, useState } from 'react';
import { soundFx } from '../engine/audio';
import { getEffectiveHustleMultiplier, HUSTLES } from '../engine/economy';
import { translate } from '../engine/i18n';
import type {
  GearItemId,
  HustleId,
  HustleOutcomeSummary,
  Language,
  SeatingPosition,
} from '../engine/types';
import { AssetIcon } from './AssetIcon';
import styles from './RecessHustleView.module.css';

interface RecessHustleViewProps {
  classRep: number;
  ownedGear: GearItemId[];
  seating?: SeatingPosition;
  language: Language;
  outcome?: HustleOutcomeSummary;
  onSelectHustle: (id: HustleId) => void;
  onDoubleDown: () => void;
  onContinue: () => void;
}

function formatDelta(val: number): string {
  return val > 0 ? `+${val}` : `${val}`;
}

export function RecessHustleView({
  classRep,
  ownedGear,
  seating = 'middle',
  language,
  outcome,
  onSelectHustle,
  onDoubleDown,
  onContinue,
}: RecessHustleViewProps) {
  const mult = getEffectiveHustleMultiplier(ownedGear, seating);
  const bonusPct = Math.round((mult - 1) * 100);
  const [rolling, setRolling] = useState(false);
  const timerRef = useRef<number | null>(null);
  const lastOutcomeKeyRef = useRef('');

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (outcome) {
      const key = `${outcome.hustleId}-${outcome.busted}-${outcome.creditsDelta}-${outcome.doubledDown}`;
      if (key !== lastOutcomeKeyRef.current) {
        lastOutcomeKeyRef.current = key;
        if (outcome.busted) soundFx.busted();
        else if (outcome.creditsDelta > 0) soundFx.coin();
        else soundFx.click();
      }
    } else {
      lastOutcomeKeyRef.current = '';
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
      }, 480);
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
        <div className={`card ${styles.rollingCard}`}>
          <div className="wobble">
            <AssetIcon id="hustle_recess" size="lg" />
          </div>
          <p className={styles.rollingText}>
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
          key={`${outcome.busted}-${outcome.doubledDown}`}
          className={`card ${styles.outcomeCard} ${outcome.busted ? 'shake-x' : 'pop-in'}`}
        >
          <p className={`${styles.outcomeTitle} ${outcome.busted ? styles.outcomeDanger : styles.outcomeSuccess}`}>
            {outcome.busted
              ? translate(language, 'ui.recessBusted')
              : outcome.doubledDown
                ? translate(language, 'ui.recessDoubleSuccess')
                : translate(language, 'ui.recessSuccess')}
          </p>

          <div className={styles.pillRow}>
            {outcome.creditsDelta !== 0 && (
              <span className={`${styles.pill} ${styles.pillPos}`}>
                {translate(language, 'ui.deltaCredits', {
                  delta: formatDelta(outcome.creditsDelta),
                })}
              </span>
            )}
            {outcome.teacherRepDelta !== 0 && (
              <span
                className={`${styles.pill} ${
                  outcome.teacherRepDelta > 0 ? styles.pillPos : styles.pillNeg
                }`}
              >
                {translate(language, 'ui.deltaTeacher', {
                  delta: formatDelta(outcome.teacherRepDelta),
                })}
              </span>
            )}
            {outcome.classRepDelta !== 0 && (
              <span
                className={`${styles.pill} ${
                  outcome.classRepDelta > 0 ? styles.pillPos : styles.pillNeg
                }`}
              >
                {translate(language, 'ui.deltaClass', {
                  delta: formatDelta(outcome.classRepDelta),
                })}
              </span>
            )}
            {outcome.behaviorDelta !== 0 && (
              <span
                className={`${styles.pill} ${
                  outcome.behaviorDelta > 0 ? styles.pillPos : styles.pillNeg
                }`}
              >
                {translate(language, 'ui.deltaBehavior', {
                  delta: formatDelta(outcome.behaviorDelta),
                })}
              </span>
            )}
            {outcome.grantsStudyBoost && (
              <span className={`${styles.pill} ${styles.pillPos}`}>
                {translate(language, 'ui.recessStudyArmed')}
              </span>
            )}
            {outcome.clearsCrash && (
              <span className={`${styles.pill} ${styles.pillPos}`}>
                {translate(language, 'ui.recessFreshAir')}
              </span>
            )}
          </div>

          {outcome.canDoubleDown && (
            <button
              type="button"
              className={`btn-secondary ${styles.doubleDownBtn}`}
              onClick={() => {
                soundFx.click();
                onDoubleDown();
              }}
            >
              {translate(language, 'ui.recessDoubleDown', {
                credits: outcome.creditsDelta * 2,
              })}
            </button>
          )}

          <button type="button" className="btn-primary" onClick={onContinue}>
            {outcome.canDoubleDown
              ? translate(language, 'ui.recessCashOut')
              : translate(language, 'ui.continue')}
          </button>
        </div>
      )}
    </div>
  );
}

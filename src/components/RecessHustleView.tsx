import { useEffect, useRef, useState } from 'react';
import { soundFx } from '../engine/audio';
import { HUSTLES } from '../engine/economy';
import { translate } from '../engine/i18n';
import type {
  GearItemId,
  HustleId,
  HustleOutcomeSummary,
  Language,
  SeatingPosition,
} from '../engine/types';
import { AssetIcon } from './AssetIcon';
import { EnvironmentStage } from './EnvironmentStage';
import { FunnyScene } from './FunnyScene';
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

export function RecessHustleView({
  classRep,
  language,
  outcome,
  onSelectHustle,
  onDoubleDown,
  onContinue,
}: RecessHustleViewProps) {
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
      <EnvironmentStage
        environment="recess_yard"
        playerMood={outcome ? (outcome.busted ? 'busted' : 'happy') : 'sneaky'}
      />

      <div className="card">
        <div className={styles.header}>
          <AssetIcon id="hustle_recess" size="lg" />
          <div>
            <h2>{translate(language, 'ui.recessTitle')}</h2>
          </div>
        </div>
        <p className={styles.sub}>{translate(language, 'ui.recessSubtitle')}</p>
      </div>

      {rolling ? (
        <div className={`card ${styles.rollingCard}`}>
          <FunnyScene scene="sneaky_peek" size="lg" />
          <p className={styles.rollingText}>
            {translate(language, 'ui.recessCheckingHallway')}
          </p>
        </div>
      ) : !outcome ? (
        <div className={styles.list}>
          {HUSTLES.map((hustle) => {
            const unlocked = classRep >= hustle.minClassRep;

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
                    ? translate(language, `hustles.${hustle.id}.desc`)
                    : translate(language, `hustles.${hustle.id}.lockedDesc`)}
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
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <FunnyScene
              scene={
                outcome.busted
                  ? 'busted'
                  : outcome.creditsDelta > 0
                    ? 'prank_success'
                    : 'grade_ace'
              }
              size="lg"
            />
          </div>
          <p className={`${styles.outcomeTitle} ${outcome.busted ? styles.outcomeDanger : styles.outcomeSuccess}`}>
            {outcome.busted
              ? translate(language, 'ui.recessBusted')
              : outcome.doubledDown
                ? translate(language, 'ui.recessDoubleSuccess')
                : translate(language, 'ui.recessSuccess')}
          </p>

          {outcome.canDoubleDown && (
            <button
              type="button"
              className={`btn-secondary ${styles.doubleDownBtn}`}
              onClick={() => {
                soundFx.click();
                onDoubleDown();
              }}
            >
              {translate(language, 'ui.recessDoubleDown')}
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

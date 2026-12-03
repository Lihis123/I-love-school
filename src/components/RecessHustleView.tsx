import { useEffect, useMemo, useRef, useState } from 'react';
import { soundFx } from '../engine/audio';
import { HUSTLES } from '../engine/economy';
import { translate } from '../engine/i18n';
import { randomInt, shuffleWithSeed } from '../engine/prng';
import type {
  CharacterProfile,
  GearItemId,
  HustleDefinition,
  HustleId,
  HustleOutcomeSummary,
  Language,
  SeatingPosition,
} from '../engine/types';
import { AssetIcon } from './AssetIcon';
import { FunnyScene } from './FunnyScene';
import styles from './RecessHustleView.module.css';

interface RecessHustleViewProps {
  classRep: number;
  ownedGear: GearItemId[];
  character?: CharacterProfile;
  seating?: SeatingPosition;
  seed?: number;
  language: Language;
  outcome?: HustleOutcomeSummary;
  onSelectHustle: (id: HustleId) => void;
  onDoubleDown: () => void;
  onContinue: () => void;
}

export function selectRecessChoices(
  classRep: number,
  seed: number
): HustleDefinition[] {
  const unlocked = HUSTLES.filter((h) => classRep >= h.minClassRep);
  const { value: desiredCount, nextSeed: s1 } = randomInt(seed, 2, 4);
  const targetCount = Math.min(unlocked.length, desiredCount);

  const risky = unlocked.filter((h) => h.riskChance > 0);
  const safe = unlocked.filter((h) => h.riskChance === 0);

  let chosen: HustleDefinition[];
  if (risky.length > 0) {
    const rPick = shuffleWithSeed(risky, s1);
    const sPick = shuffleWithSeed(safe, rPick.nextSeed);
    const riskyCount = Math.min(rPick.items.length, targetCount >= 3 ? 2 : 1);
    const safeCount = targetCount - riskyCount;
    const combined = [
      ...rPick.items.slice(0, riskyCount),
      ...sPick.items.slice(0, safeCount),
    ];
    chosen = shuffleWithSeed(combined, sPick.nextSeed).items;
  } else {
    chosen = shuffleWithSeed(safe, s1).items.slice(0, targetCount);
  }

  return chosen;
}

export function RecessHustleView({
  classRep,
  ownedGear,
  character,
  seed = 0,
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

  const visibleHustles = useMemo(
    () => selectRecessChoices(classRep, seed),
    [classRep, seed]
  );

  return (
    <div className={styles.wrap}>
      <div className={`card ${styles.headerCard}`}>
        <div className={styles.header}>
          <AssetIcon id="hustle_recess" size="md" />
          <div>
            <h2>{translate(language, 'ui.recessTitle')}</h2>
            <p className={styles.sub}>{translate(language, 'ui.recessSubtitle')}</p>
          </div>
        </div>
      </div>

      {rolling ? (
        <div key="rolling" className={`card pop-in ${styles.rollingCard}`}>
          <FunnyScene scene="sneaky_peek" character={character} ownedGear={ownedGear} size="md" />
          <p className={styles.rollingText}>
            {translate(language, 'ui.recessCheckingHallway')}
          </p>
        </div>
      ) : !outcome ? (
        <div key="list" className={styles.list}>
          {visibleHustles.map((hustle, idx) => {
            const spanFull =
              visibleHustles.length === 3 && idx === visibleHustles.length - 1;
            return (
              <button
                key={hustle.id}
                type="button"
                className={`${styles.hustleBtn} card-rise ${spanFull ? styles.hustleSpan : ''}`}
                style={{ animationDelay: `${40 + idx * 50}ms` }}
                onClick={() => handlePickHustle(hustle.id, hustle.riskChance)}
              >
                <span className={styles.hustleTitle}>
                  {translate(language, `hustles.${hustle.id}.title`)}
                </span>
                <span className={styles.hustleDesc}>
                  {translate(language, `hustles.${hustle.id}.desc`)}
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
              character={character}
              ownedGear={ownedGear}
              size="md"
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

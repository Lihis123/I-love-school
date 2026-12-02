import { useEffect, useState } from 'react';
import chargeImg from '../assets/john-pork/charge.jpg';
import chompImg from '../assets/john-pork/chomp.jpg';
import satisfiedImg from '../assets/john-pork/satisfied.jpg';
import { soundFx } from '../engine/audio';
import styles from './JohnPorkAttack.module.css';

interface JohnPorkAttackProps {
  badgeText: string;
}

type Beat = 0 | 1 | 2;

export function JohnPorkAttack({ badgeText }: JohnPorkAttackProps) {
  const [beat, setBeat] = useState<Beat>(0);
  const [runKey, setRunKey] = useState(0);

  useEffect(() => {
    setBeat(0);
    const t1 = window.setTimeout(() => setBeat(1), 860);
    const t2 = window.setTimeout(() => setBeat(2), 2020);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [runKey]);

  const handleReplay = () => {
    soundFx.pigChomp();
    setRunKey((k) => k + 1);
  };

  const cameraClass =
    beat === 0
      ? styles.beatCharge
      : beat === 1
        ? styles.beatChomp
        : styles.beatAftermath;

  return (
    <div className={styles.stage} role="img" aria-label={badgeText}>
      <div key={`${runKey}-${beat}`} className={`${styles.camera} ${cameraClass}`}>
        <img
          src={chargeImg}
          alt=""
          className={`${styles.frame} ${beat === 0 ? styles.frameActive : ''}`}
          draggable={false}
        />
        <img
          src={chompImg}
          alt=""
          className={`${styles.frame} ${beat === 1 ? styles.frameActive : ''}`}
          draggable={false}
        />
        <img
          src={satisfiedImg}
          alt=""
          className={`${styles.frame} ${beat === 2 ? styles.frameActive : ''}`}
          draggable={false}
        />
      </div>

      {beat === 1 && <div key={`flash-${runKey}`} className={styles.flashOverlay} />}

      {/* Comic motion lines & flying paper shreds overlay */}
      <svg
        key={`fx-${runKey}-${beat}`}
        className={styles.fxOverlay}
        viewBox="0 0 360 202"
        fill="none"
        aria-hidden="true"
      >
        {beat === 0 && (
          <g stroke="#FEF08A" strokeWidth="2.5" strokeLinecap="round" opacity="0.65">
            <line x1="290" y1="36" x2="352" y2="30" />
            <line x1="304" y1="78" x2="356" y2="78" />
            <line x1="296" y1="138" x2="354" y2="146" />
          </g>
        )}

        {beat === 1 && (
          <g>
            <g className={styles.shred1}>
              <rect x="172" y="88" width="16" height="11" rx="2" fill="#FFFBEB" stroke="#B45309" strokeWidth="1.5" />
            </g>
            <g className={styles.shred2}>
              <polygon points="184,114 198,104 194,122" fill="#FFFBEB" stroke="#B45309" strokeWidth="1.5" />
            </g>
            <g className={styles.shred3}>
              <rect x="206" y="76" width="13" height="10" rx="1.5" fill="#FACC15" stroke="#B45309" strokeWidth="1.5" />
            </g>
            <g className={styles.shred4}>
              <rect x="196" y="118" width="12" height="8" rx="1.5" fill="#DC2626" stroke="#7F1D1D" strokeWidth="1.3" />
            </g>
          </g>
        )}
      </svg>

      {beat === 0 && (
        <div key={`oink-${runKey}`} className={styles.comicCallout}>
          OINK!! 🐷
        </div>
      )}

      {beat === 1 && (
        <div key={`chomp-${runKey}`} className={styles.stampBadge}>
          {badgeText}
        </div>
      )}

      {beat === 2 && (
        <>
          <div key={`done-${runKey}`} className={styles.stampBadge}>
            {badgeText}
          </div>
          <button
            type="button"
            className={styles.replayBtn}
            onClick={(e) => {
              e.stopPropagation();
              handleReplay();
            }}
          >
            ↻
          </button>
        </>
      )}
    </div>
  );
}

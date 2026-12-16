import { useEffect } from 'react';
import { soundFx } from '../engine/audio';
import { getSubjectAssetId } from '../engine/grading';
import { translate } from '../engine/i18n';
import type { CharacterProfile, GearItemId, GradeLevel, Language, LastMiniGameResult } from '../engine/types';
import { AssetIcon } from './AssetIcon';
import { ConfettiBurst } from './ConfettiBurst';
import { FunnyScene } from './FunnyScene';
import { GameArtIcon } from './GameArt';
import styles from './MiniGameResultView.module.css';

interface MiniGameResultViewProps {
  result: LastMiniGameResult;
  grade: GradeLevel;
  language: Language;
  character?: CharacterProfile;
  ownedGear?: GearItemId[];
  onContinue: () => void;
}

export function MiniGameResultView({
  result,
  grade,
  language,
  character,
  ownedGear,
  onContinue,
}: MiniGameResultViewProps) {
  const isFail = result.grade <= 4 || result.wasCaughtCheating;
  const isAce = !isFail && result.grade >= 9;
  const isBarely = !isFail && result.grade <= 6;

  useEffect(() => {
    if (isFail) soundFx.lessonFail();
    else if (isAce) soundFx.lessonAce();
    else soundFx.lessonPass();
  }, [isFail, isAce]);

  const bannerClass = isFail
    ? styles.bannerFail
    : isAce
      ? styles.bannerAce
      : isBarely
        ? styles.bannerBarely
        : styles.bannerPass;

  const bannerKey = isFail
    ? 'ui.lessonResultFail'
    : isAce
      ? 'ui.lessonResultAce'
      : isBarely
        ? 'ui.lessonResultBarely'
        : 'ui.lessonResultPass';

  const bannerIcon = isFail ? 'cross_badge' : isAce ? 'trophy' : isBarely ? 'sticker_warning' : 'check_badge';

  const fillColor = isFail
    ? 'var(--accent-danger)'
    : isBarely
      ? '#d97706'
      : 'var(--accent-success)';

  return (
    <div
      style={{ display: 'flex', flexDirection: 'column', gap: 14, cursor: 'pointer' }}
      onClick={onContinue}
    >
      <div className={`card ${styles.card} ${isAce ? styles.cardAce : ''} ${isFail ? 'shake-x' : ''}`}>
        {isAce && <ConfettiBurst />}
        {!isFail && (
          <GameArtIcon id={isAce ? 'mascot_star' : 'mascot_owl'} className={styles.cornerMascot} />
        )}
        {isAce && (
          <>
            <GameArtIcon
              id="fx_sparkle"
              className={`${styles.resultSparkle} ${styles.resultSparkleA}`}
            />
            <GameArtIcon
              id="fx_sparkle"
              className={`${styles.resultSparkle} ${styles.resultSparkleB}`}
            />
          </>
        )}
        <div className={`${styles.banner} ${bannerClass}`}>
          <GameArtIcon id={bannerIcon} className="game-art-icon-md" />
          <span>{translate(language, bannerKey)}</span>
        </div>

        {result.wasCaughtCheating || result.gearCaughtItemId ? (
          <FunnyScene scene="teacher_angry" character={character} ownedGear={ownedGear} size="md" />
        ) : result.grade <= 4 ? (
          <FunnyScene scene="grade_fail" character={character} ownedGear={ownedGear} size="md" />
        ) : isAce ? (
          <FunnyScene scene="grade_ace" character={character} ownedGear={ownedGear} size="md" />
        ) : (
          <AssetIcon id={getSubjectAssetId(result.subject, grade)} size="md" />
        )}

        <div className={styles.scoreWrap}>
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontWeight: 700 }}>
            {translate(language, 'ui.scoreLabel', { score: result.rawScore })}
          </p>
          <div className={styles.scoreTrack}>
            <div
              className={styles.scoreFill}
              style={{ width: `${result.rawScore}%`, background: fillColor }}
            />
            <div className={styles.passMarker} title={translate(language, 'ui.passMarkLabel')} />
          </div>
        </div>

        <div
          className={`stamp-slam ${styles.gradeStamp}`}
          style={{
            border: `3px solid ${fillColor}`,
            color: fillColor,
            background: isFail
              ? 'var(--accent-danger-bg)'
              : isBarely
                ? 'var(--accent-warning-bg)'
                : 'var(--accent-success-bg)',
          }}
        >
          {translate(language, 'ui.gradeEarned', { grade: result.grade })}
        </div>

        {result.gearCaughtItemId && (
          <p style={{ margin: 0, color: 'var(--accent-danger)', fontWeight: 700 }}>
            {translate(language, 'ui.gearCaughtAlert', {
              item: translate(language, `items.${result.gearCaughtItemId}.name`),
            })}
          </p>
        )}
        {result.wasCaughtCheating && (
          <p style={{ margin: 0, color: 'var(--accent-danger)', fontWeight: 700 }}>
            {translate(language, 'ui.caughtCheatingAlert')}
          </p>
        )}
        {result.wasTardy && (
          <p style={{ margin: 0, color: 'var(--accent-warning)', fontWeight: 700 }}>
            {translate(language, 'ui.reactionTardySub')}
          </p>
        )}
        {result.mutatorBonusCredits && (
          <p style={{ margin: 0, color: 'var(--accent-success)', fontWeight: 700 }}>
            {translate(language, 'ui.mutatorBonusAlert', {
              credits: result.mutatorBonusCredits,
            })}
          </p>
        )}
        {result.mutatorBonusTeacherRep && (
          <p style={{ margin: 0, color: 'var(--accent-success)', fontWeight: 700 }}>
            {translate(language, 'ui.deltaTeacher', {
              delta: `+${result.mutatorBonusTeacherRep}`,
            })}
          </p>
        )}
        {result.comebackTeacherRep && (
          <p style={{ margin: 0, color: 'var(--accent-success)', fontWeight: 700 }}>
            {translate(language, 'ui.comebackAlert', {
              delta: result.comebackTeacherRep,
            })}
          </p>
        )}
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { soundFx } from '../engine/audio';
import { buildRunSummary } from '../engine/endingMatcher';
import {
  ALL_SUBJECT_IDS,
  calculateBehaviorGrade,
  calculateGPA,
  getActiveSubjects,
  getDiplomaStickerAssetId,
  getSubjectAssetId,
  getTeacherRemarkKey,
} from '../engine/grading';
import { formatDecimal, translate } from '../engine/i18n';
import type { GradeValue, Language, RunState, SubjectId } from '../engine/types';
import { AssetIcon } from './AssetIcon';
import { CharacterAvatar } from './CharacterAvatar';
import { ConfettiBurst } from './ConfettiBurst';
import { JohnPorkAttack } from './JohnPorkAttack';
import { GameArtIcon } from './GameArt';
import styles from './DiplomaView.module.css';

interface DiplomaViewProps {
  run: RunState;
  language: Language;
  isGraduation?: boolean;
  onContinue: () => void;
}

const ALL_SUBJECTS = ALL_SUBJECT_IDS;

export function DiplomaView({
  run,
  language,
  isGraduation = false,
  onContinue,
}: DiplomaViewProps) {
  const activeSubjects = isGraduation ? ALL_SUBJECTS : getActiveSubjects(run.grade);
  const summary = isGraduation ? buildRunSummary(run) : null;

  const subjectGrades: Partial<Record<SubjectId, GradeValue | number>> = isGraduation && summary
    ? summary.avgSubjectGrades
    : run.gradeState.subjectGrades;

  const gpa = isGraduation && summary
    ? summary.finalGPA
    : calculateGPA(run.gradeState.subjectGrades, activeSubjects);

  const behaviorGrade = isGraduation && summary
    ? summary.avgBehavior
    : calculateBehaviorGrade(
        run.teacherRep,
        run.gradeState.behaviorDelta,
        run.gradeState.caughtCheating
      );

  const showStickers = !isGraduation && run.grade <= 3;
  const summerSub = !isGraduation ? run.gradeState.summerSchoolSubject : undefined;
  const johnPorkAte = !isGraduation && Boolean(run.gradeState.johnPorkAteDiploma);

  const remarkKey = getTeacherRemarkKey({
    grade: run.grade,
    gpa,
    caughtCheating: run.gradeState.caughtCheating,
    mercyPassed: run.gradeState.mercyPassed,
  });

  const [revealedCount, setRevealedCount] = useState(0);
  const totalRows = activeSubjects.length;
  const summaryReady = revealedCount >= totalRows;
  const johnPorkActive = johnPorkAte && summaryReady;

  useEffect(() => {
    setRevealedCount(0);
    let step = 0;
    const interval = window.setInterval(() => {
      step += 1;
      setRevealedCount(step);
      if (step <= totalRows) {
        soundFx.tick();
      } else {
        window.clearInterval(interval);
        if (johnPorkAte) soundFx.pigChomp();
        else if (isGraduation) soundFx.fanfare();
        else if ((run.gradeState.lastAllowanceEarned ?? 0) > 0 && !summerSub) soundFx.coin();
      }
    }, 95);

    return () => window.clearInterval(interval);
  }, [totalRows, isGraduation, run.grade, run.gradeState.lastAllowanceEarned, summerSub, johnPorkAte]);

  return (
    <div className={styles.wrap}>
      <div
        className={`card ${run.grade >= 7 ? styles.cardFormal : ''} ${johnPorkActive ? 'shake-x' : ''}`}
        style={{ position: 'relative', overflow: 'hidden' }}
      >
        {isGraduation && summaryReady && <ConfettiBurst />}

        <div className={styles.header}>
          <CharacterAvatar
            character={run.character}
            expression={johnPorkActive ? 'shocked' : 'happy'}
            size="sm"
          />
          <div style={{ minWidth: 0 }}>
            <h2 style={{ margin: 0 }}>
              {isGraduation
                ? translate(language, 'ui.graduationDiplomaTitle')
                : translate(language, 'ui.diplomaTitle', { grade: run.grade })}
            </h2>
            {run.character.name && (
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 700 }}>
                {run.character.name}
              </div>
            )}
          </div>
        </div>

        {johnPorkActive && (
          <div style={{ marginTop: 8 }}>
            <JohnPorkAttack badgeText={translate(language, 'ui.johnPorkBadge')} />
            <div className={`${styles.johnPorkAlert} pop-in`}>
              <h3>{translate(language, 'ui.johnPorkTitle')}</h3>
              <p>{translate(language, 'ui.johnPorkDesc', { grade: run.grade })}</p>
            </div>
          </div>
        )}

        <div className={`${styles.rows} ${activeSubjects.length > 4 ? styles.rowsGrid : ''}`}>
          {activeSubjects.map((sub, idx) => {
            const val = subjectGrades[sub] ?? 4;
            const display = isGraduation ? formatDecimal(val, language, 2) : String(val);
            const isFail = val < 5;
            const visible = idx < revealedCount;

            return (
              <div
                key={sub}
                className={`${styles.row} ${visible ? 'pop-in' : ''}`}
                style={{ opacity: visible ? 1 : 0.15 }}
              >
                <div className={styles.rowLeft}>
                  <AssetIcon id={getSubjectAssetId(sub, run.grade)} size="sm" />
                  <span>{translate(language, `subjects.${sub}.name`)}</span>
                </div>
                <div className={styles.rowRight}>
                  {visible && showStickers && (
                    <AssetIcon id={getDiplomaStickerAssetId(val as GradeValue)} size="sm" />
                  )}
                  <span className={`${styles.gradeNum} ${isFail ? styles.gradeFail : ''}`}>
                    {visible ? display : '–'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        <div className={`${styles.summaryBox} ${summaryReady ? 'pop-in' : ''}`}>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>{translate(language, 'ui.gpa')}</div>
            <div className={styles.statVal}>
              {summaryReady ? formatDecimal(gpa, language, 2) : '–'}
            </div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>{translate(language, 'ui.behavior')}</div>
            <div className={styles.statVal}>
              {summaryReady
                ? isGraduation
                  ? formatDecimal(behaviorGrade, language, 1)
                  : behaviorGrade
                : '–'}
            </div>
          </div>
        </div>

        {!isGraduation && (
          <div className={styles.remarkBox}>
            <div className={styles.remarkLabel}>
              {translate(language, 'ui.teacherRemarkLabel')}
            </div>
            <p className={styles.remarkText}>{translate(language, remarkKey)}</p>
          </div>
        )}

        {summaryReady && !isGraduation && !johnPorkAte && run.gradeState.dareId && (
          <div
            className={`pop-in ${styles.dareRow} ${
              run.gradeState.dareCompleted ? styles.dareDone : styles.dareMissed
            }`}
          >
            {run.gradeState.dareCompleted ? (
              <GameArtIcon id="check_badge" className="game-art-inline" />
            ) : (
              <GameArtIcon id="cross_badge" className="game-art-inline" />
            )}{' '}
            {translate(language, `dares.${run.gradeState.dareId}`)}
          </div>
        )}

        {summaryReady && !isGraduation && !johnPorkAte && !summerSub && (run.gradeState.lastAllowanceEarned ?? 0) > 0 && (
          <div className={`${styles.allowance} pop-in`}>
            {translate(language, 'ui.allowanceEarned', {
              credits: run.gradeState.lastAllowanceEarned ?? 0,
            })}
          </div>
        )}
      </div>

      <button
        type="button"
        className={johnPorkActive ? 'btn-danger' : 'btn-primary'}
        onClick={() => {
          soundFx.click();
          onContinue();
        }}
      >
        {isGraduation
          ? translate(language, 'ui.revealCareer')
          : johnPorkAte
            ? translate(language, 'ui.repeatGradeBtn', { grade: run.grade })
            : summerSub
              ? translate(language, 'ui.goToSummerSchool', {
                  subject: translate(language, `subjects.${summerSub}.name`),
                })
              : run.grade === 9
                ? translate(language, 'ui.continue')
                : translate(language, 'ui.nextGradeBtn', { grade: run.grade + 1 })}
      </button>
    </div>
  );
}

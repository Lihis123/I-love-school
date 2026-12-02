import { buildRunSummary } from '../engine/endingMatcher';
import {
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
import styles from './DiplomaView.module.css';

interface DiplomaViewProps {
  run: RunState;
  language: Language;
  isGraduation?: boolean;
  onContinue: () => void;
}

const ALL_SUBJECTS: SubjectId[] = ['math', 'language', 'pe', 'memory', 'homeEcChem'];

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

  const remarkKey = getTeacherRemarkKey({
    grade: run.grade,
    gpa,
    caughtCheating: run.gradeState.caughtCheating,
    mercyPassed: run.gradeState.mercyPassed,
  });

  return (
    <div className={styles.wrap}>
      <div className={`card ${run.grade >= 7 ? styles.cardFormal : ''}`}>
        <div className={styles.header}>
          <AssetIcon id="diploma_doc" size="lg" />
          <h2>
            {isGraduation
              ? translate(language, 'ui.graduationDiplomaTitle')
              : translate(language, 'ui.diplomaTitle', { grade: run.grade })}
          </h2>
        </div>

        <div className={styles.rows}>
          {activeSubjects.map((sub) => {
            const val = subjectGrades[sub] ?? 4;
            const display = isGraduation ? formatDecimal(val, language, 2) : String(val);
            const isFail = val < 5;
            return (
              <div key={sub} className={styles.row}>
                <div className={styles.rowLeft}>
                  <AssetIcon id={getSubjectAssetId(sub, run.grade)} size="sm" />
                  <span>{translate(language, `subjects.${sub}.name`)}</span>
                </div>
                <div className={styles.rowRight}>
                  {showStickers && (
                    <AssetIcon id={getDiplomaStickerAssetId(val as GradeValue)} size="sm" />
                  )}
                  <span className={`${styles.gradeNum} ${isFail ? styles.gradeFail : ''}`}>
                    {display}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        <div className={styles.summaryBox}>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>{translate(language, 'ui.gpa')}</div>
            <div className={styles.statVal}>{formatDecimal(gpa, language, 2)}</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>{translate(language, 'ui.behavior')}</div>
            <div className={styles.statVal}>
              {isGraduation ? formatDecimal(behaviorGrade, language, 1) : behaviorGrade}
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

        {!isGraduation && !summerSub && (run.gradeState.lastAllowanceEarned ?? 0) > 0 && (
          <div className={styles.allowance}>
            {translate(language, 'ui.allowanceEarned', {
              credits: run.gradeState.lastAllowanceEarned ?? 0,
            })}
          </div>
        )}
      </div>

      <button type="button" className="btn-primary" onClick={onContinue}>
        {isGraduation
          ? translate(language, 'ui.revealCareer')
          : summerSub
            ? translate(language, 'ui.goToSummerSchool', {
                subject: translate(language, `subjects.${summerSub}.name`),
              })
            : run.grade === 9
              ? translate(language, 'ui.continue')
              : translate(language, 'ui.goToShop')}
      </button>
    </div>
  );
}

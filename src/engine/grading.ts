import subjectsData from '../data/subjects.json';
import type {
  GradeLevel,
  GradeValue,
  SchoolPhase,
  SubjectCategory,
  SubjectDefinition,
  SubjectId,
} from './types';

export const SUBJECT_DEFINITIONS = subjectsData as SubjectDefinition[];
export const ALL_SUBJECT_IDS: SubjectId[] = SUBJECT_DEFINITIONS.map((s) => s.id);
export const ALL_SUBJECT_CATEGORIES: SubjectCategory[] = [
  'stem',
  'verbal',
  'action',
  'practical',
];

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function getSchoolPhase(grade: GradeLevel): SchoolPhase {
  return grade >= 7 ? 'ylakoulu' : 'alakoulu';
}

export function getSubjectDefinition(subject: SubjectId): SubjectDefinition {
  const found = SUBJECT_DEFINITIONS.find((s) => s.id === subject);
  if (!found) {
    throw new Error(`Unknown subject: ${subject}`);
  }
  return found;
}

export function getSubjectCategory(subject: SubjectId): SubjectCategory {
  return getSubjectDefinition(subject).category;
}

export function getActiveSubjects(grade: GradeLevel): SubjectId[] {
  return SUBJECT_DEFINITIONS.filter(
    (s) => grade >= s.minGrade && grade <= s.maxGrade
  ).map((s) => s.id);
}

export function getSubjectTier(grade: GradeLevel): 1 | 2 | 3 {
  if (grade <= 3) return 1;
  if (grade <= 6) return 2;
  return 3;
}

export function getSubjectAssetId(subject: SubjectId, grade: GradeLevel): string {
  const def = getSubjectDefinition(subject);
  const tier = String(getSubjectTier(grade)) as '1' | '2' | '3';
  return def.tierAssets[tier];
}

export function scoreToGrade(score: number): GradeValue {
  const rounded = clamp(Math.round(score), 0, 100);
  if (rounded <= 24) return 4;
  if (rounded <= 39) return 5;
  if (rounded <= 54) return 6;
  if (rounded <= 69) return 7;
  if (rounded <= 82) return 8;
  if (rounded <= 92) return 9;
  return 10;
}

export function calculateGPA(
  subjectGrades: Partial<Record<SubjectId, GradeValue>>,
  subjects: SubjectId[]
): number {
  if (subjects.length === 0) return 4.0;
  const sum = subjects.reduce((acc, sub) => acc + (subjectGrades[sub] ?? 4), 0);
  return Number((sum / subjects.length).toFixed(2));
}

export function calculateBehaviorGrade(
  teacherRep: number,
  behaviorDelta: number,
  caughtCheating: boolean
): GradeValue {
  if (caughtCheating) return 4;
  const clampedRep = clamp(teacherRep, 0, 100);
  const base = Math.round(5 + (clampedRep / 100) * 5);
  return clamp(base + behaviorDelta, 4, 10) as GradeValue;
}

export function getFailedSubjects(
  subjectGrades: Partial<Record<SubjectId, GradeValue>>,
  subjects: SubjectId[]
): SubjectId[] {
  return subjects.filter((s) => subjectGrades[s] === 4);
}

export function shouldTriggerSummerSchool(
  subjectGrades: Partial<Record<SubjectId, GradeValue>>,
  subjects: SubjectId[],
  behaviorGrade: GradeValue,
  gpa: number
): boolean {
  const failed = getFailedSubjects(subjectGrades, subjects);
  if (failed.length >= 2) return true;
  if (behaviorGrade === 4 && gpa < 5.0 && failed.length >= 1) return true;
  return false;
}

export function bumpFailedGradesToFive(
  subjectGrades: Partial<Record<SubjectId, GradeValue>>,
  subjects: SubjectId[]
): Partial<Record<SubjectId, GradeValue>> {
  const updated: Partial<Record<SubjectId, GradeValue>> = { ...subjectGrades };
  for (const sub of subjects) {
    if (updated[sub] === 4) {
      updated[sub] = 5;
    }
  }
  return updated;
}

export function getDiplomaStickerAssetId(gradeVal: GradeValue): string {
  if (gradeVal >= 9) return 'sticker_star';
  if (gradeVal >= 7) return 'sticker_owl';
  if (gradeVal >= 5) return 'sticker_smile';
  return 'sticker_warning';
}

export function getTeacherRemarkKey(params: {
  grade: GradeLevel;
  gpa: number;
  caughtCheating: boolean;
  mercyPassed?: boolean;
}): string {
  if (params.caughtCheating) return 'remarks.caughtCheating';
  if (params.mercyPassed) return 'remarks.mercyPass';

  const phaseGroup =
    params.grade <= 3 ? 'early' : params.grade <= 6 ? 'upper' : 'ylakoulu';

  const bracket =
    params.gpa < 5.2
      ? 'low'
      : params.gpa < 7.0
        ? 'mid'
        : params.gpa < 8.5
          ? 'high'
          : 'top';

  return `remarks.${phaseGroup}.${bracket}`;
}

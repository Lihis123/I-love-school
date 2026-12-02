import endingsData from '../data/endings.json';
import { formatDecimal, translate } from './i18n';
import type {
  EndingCondition,
  EndingDefinition,
  Language,
  RunState,
  RunSummaryForEnding,
  ShopItemId,
  SubjectId,
} from './types';

export const ALL_ENDINGS = endingsData as EndingDefinition[];

const ALL_SUBJECTS: SubjectId[] = ['math', 'language', 'pe', 'memory', 'homeEcChem'];

export function buildRunSummary(run: RunState): RunSummaryForEnding {
  const subjectTotals: Record<SubjectId, { sum: number; count: number }> = {
    math: { sum: 0, count: 0 },
    language: { sum: 0, count: 0 },
    pe: { sum: 0, count: 0 },
    memory: { sum: 0, count: 0 },
    homeEcChem: { sum: 0, count: 0 },
  };

  let allGradesSum = 0;
  let allGradesCount = 0;
  let behaviorSum = 0;

  for (const record of run.history.gradeRecords) {
    behaviorSum += record.behaviorGrade;
    for (const sub of ALL_SUBJECTS) {
      const val = record.subjectGrades[sub];
      if (typeof val === 'number') {
        subjectTotals[sub].sum += val;
        subjectTotals[sub].count += 1;
        allGradesSum += val;
        allGradesCount += 1;
      }
    }
  }

  const avgSubjectGrades = {} as Record<SubjectId, number>;
  for (const sub of ALL_SUBJECTS) {
    const { sum, count } = subjectTotals[sub];
    avgSubjectGrades[sub] = count > 0 ? Number((sum / count).toFixed(2)) : 4.0;
  }

  let bestSubject: SubjectId = 'math';
  let worstSubject: SubjectId = 'math';
  for (const sub of ALL_SUBJECTS) {
    if (avgSubjectGrades[sub] > avgSubjectGrades[bestSubject]) {
      bestSubject = sub;
    }
    if (avgSubjectGrades[sub] < avgSubjectGrades[worstSubject]) {
      worstSubject = sub;
    }
  }

  const finalGPA =
    allGradesCount > 0 ? Number((allGradesSum / allGradesCount).toFixed(2)) : 4.0;
  const avgBehavior =
    run.history.gradeRecords.length > 0
      ? Number((behaviorSum / run.history.gradeRecords.length).toFixed(2))
      : 7.0;

  let favoriteItem: ShopItemId | null = null;
  let maxUses = 0;
  for (const [itemId, count] of Object.entries(run.itemUseCounts)) {
    if (count > maxUses) {
      maxUses = count;
      favoriteItem = itemId as ShopItemId;
    }
  }

  return {
    finalGPA,
    avgSubjectGrades,
    bestSubject,
    worstSubject,
    finalTeacherRep: run.teacherRep,
    finalClassRep: run.classRep,
    avgBehavior,
    timesCaughtCheating: run.history.timesCaughtCheating,
    cheatSheetsUsed: run.history.cheatSheetsUsed,
    energyDrinksConsumed: run.history.energyDrinksConsumed,
    timesRepeated: run.history.repeatedGrades.length,
    totalCreditsEarned: run.totalCreditsEarned,
    favoriteItem,
  };
}

export function matchesEndingCondition(
  summary: RunSummaryForEnding,
  cond: EndingCondition
): boolean {
  if (cond.minFinalGPA !== undefined && summary.finalGPA < cond.minFinalGPA) return false;
  if (cond.maxFinalGPA !== undefined && summary.finalGPA > cond.maxFinalGPA) return false;
  if (cond.minTeacherRep !== undefined && summary.finalTeacherRep < cond.minTeacherRep) return false;
  if (cond.maxTeacherRep !== undefined && summary.finalTeacherRep > cond.maxTeacherRep) return false;
  if (cond.minClassRep !== undefined && summary.finalClassRep < cond.minClassRep) return false;
  if (cond.maxClassRep !== undefined && summary.finalClassRep > cond.maxClassRep) return false;
  if (cond.minAvgBehavior !== undefined && summary.avgBehavior < cond.minAvgBehavior) return false;
  if (cond.maxAvgBehavior !== undefined && summary.avgBehavior > cond.maxAvgBehavior) return false;
  if (cond.minTimesRepeated !== undefined && summary.timesRepeated < cond.minTimesRepeated) return false;
  if (cond.minEnergyDrinks !== undefined && summary.energyDrinksConsumed < cond.minEnergyDrinks) return false;
  if (cond.minCheatSheetsUsed !== undefined && summary.cheatSheetsUsed < cond.minCheatSheetsUsed) return false;
  if (cond.exactCaughtCheating !== undefined && summary.timesCaughtCheating !== cond.exactCaughtCheating) return false;
  if (cond.minTotalCredits !== undefined && summary.totalCreditsEarned < cond.minTotalCredits) return false;
  if (cond.bestSubject !== undefined && summary.bestSubject !== cond.bestSubject) return false;

  if (cond.subjectMinAvg) {
    for (const [sub, minVal] of Object.entries(cond.subjectMinAvg)) {
      if (minVal !== undefined && summary.avgSubjectGrades[sub as SubjectId] < minVal) {
        return false;
      }
    }
  }
  if (cond.subjectMaxAvg) {
    for (const [sub, maxVal] of Object.entries(cond.subjectMaxAvg)) {
      if (maxVal !== undefined && summary.avgSubjectGrades[sub as SubjectId] > maxVal) {
        return false;
      }
    }
  }

  return true;
}

export function matchEnding(summary: RunSummaryForEnding): EndingDefinition {
  for (const ending of ALL_ENDINGS) {
    if (matchesEndingCondition(summary, ending.condition)) {
      return ending;
    }
  }
  return ALL_ENDINGS[ALL_ENDINGS.length - 1];
}

export function getEndingStoryVars(
  summary: RunSummaryForEnding,
  language: Language
): Record<string, string | number> {
  const favoriteItemName = summary.favoriteItem
    ? translate(language, `items.${summary.favoriteItem}.name`)
    : translate(language, 'endingsShared.defaultFavoriteItem');

  return {
    finalGPA: formatDecimal(summary.finalGPA, language, 2),
    bestSubject: translate(language, `subjects.${summary.bestSubject}.name`),
    worstSubject: translate(language, `subjects.${summary.worstSubject}.name`),
    timesRepeated: summary.timesRepeated,
    timesCaughtCheating: summary.timesCaughtCheating,
    energyDrinksConsumed: summary.energyDrinksConsumed,
    favoriteItem: favoriteItemName,
  };
}

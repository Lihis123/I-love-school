import endingsData from '../data/endings.json';
import {
  ALL_SUBJECT_CATEGORIES,
  ALL_SUBJECT_IDS,
  getSubjectCategory,
} from './grading';
import { formatDecimal, translate } from './i18n';
import type {
  EndingCondition,
  EndingDefinition,
  Language,
  RunState,
  RunSummaryForEnding,
  ShopItemId,
  SubjectCategory,
  SubjectId,
} from './types';

export const ALL_ENDINGS = endingsData as EndingDefinition[];

export function buildRunSummary(run: RunState): RunSummaryForEnding {
  const subjectTotals: Partial<Record<SubjectId, { sum: number; count: number }>> = {};
  for (const sub of ALL_SUBJECT_IDS) {
    subjectTotals[sub] = { sum: 0, count: 0 };
  }

  const categoryTotals: Record<SubjectCategory, { sum: number; count: number }> = {
    stem: { sum: 0, count: 0 },
    verbal: { sum: 0, count: 0 },
    action: { sum: 0, count: 0 },
    practical: { sum: 0, count: 0 },
  };

  let allGradesSum = 0;
  let allGradesCount = 0;
  let behaviorSum = 0;

  for (const record of run.history.gradeRecords) {
    behaviorSum += record.behaviorGrade;
    for (const sub of ALL_SUBJECT_IDS) {
      const val = record.subjectGrades[sub];
      if (typeof val === 'number') {
        const st = subjectTotals[sub]!;
        st.sum += val;
        st.count += 1;

        const cat = getSubjectCategory(sub);
        categoryTotals[cat].sum += val;
        categoryTotals[cat].count += 1;

        allGradesSum += val;
        allGradesCount += 1;
      }
    }
  }

  const avgSubjectGrades: Partial<Record<SubjectId, number>> = {};
  let bestSubject: SubjectId = ALL_SUBJECT_IDS[0];
  let worstSubject: SubjectId = ALL_SUBJECT_IDS[0];
  let bestSubVal = -1;
  let worstSubVal = 11;

  for (const sub of ALL_SUBJECT_IDS) {
    const st = subjectTotals[sub]!;
    if (st.count > 0) {
      const avg = Number((st.sum / st.count).toFixed(2));
      avgSubjectGrades[sub] = avg;
      if (avg > bestSubVal) {
        bestSubVal = avg;
        bestSubject = sub;
      }
      if (avg < worstSubVal) {
        worstSubVal = avg;
        worstSubject = sub;
      }
    }
  }

  const avgCategoryGrades = {} as Record<SubjectCategory, number>;
  let bestCategory: SubjectCategory = 'stem';
  for (const cat of ALL_SUBJECT_CATEGORIES) {
    const { sum, count } = categoryTotals[cat];
    avgCategoryGrades[cat] = count > 0 ? Number((sum / count).toFixed(2)) : 4.0;
    if (avgCategoryGrades[cat] > avgCategoryGrades[bestCategory]) {
      bestCategory = cat;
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
    avgCategoryGrades,
    bestSubject,
    worstSubject,
    bestCategory,
    finalTeacherRep: run.teacherRep,
    finalClassRep: run.classRep,
    avgBehavior,
    timesCaughtCheating: run.history.timesCaughtCheating,
    cheatSheetsUsed: run.history.cheatSheetsUsed,
    energyDrinksConsumed: run.history.energyDrinksConsumed,
    timesRepeated: run.history.repeatedGrades.length,
    totalCreditsEarned: run.totalCreditsEarned,
    hustlesSucceeded: run.history.hustlesSucceeded ?? 0,
    hustleCreditsEarned: run.history.hustleCreditsEarned ?? 0,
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
  if (cond.minHustlesSucceeded !== undefined && summary.hustlesSucceeded < cond.minHustlesSucceeded) return false;
  if (cond.minHustleCredits !== undefined && summary.hustleCreditsEarned < cond.minHustleCredits) return false;
  if (cond.bestSubject !== undefined && summary.bestSubject !== cond.bestSubject) return false;
  if (cond.bestCategory !== undefined && summary.bestCategory !== cond.bestCategory) return false;

  if (cond.subjectMinAvg) {
    for (const [sub, minVal] of Object.entries(cond.subjectMinAvg)) {
      const actual = summary.avgSubjectGrades[sub as SubjectId] ?? 4.0;
      if (minVal !== undefined && actual < minVal) {
        return false;
      }
    }
  }
  if (cond.subjectMaxAvg) {
    for (const [sub, maxVal] of Object.entries(cond.subjectMaxAvg)) {
      const actual = summary.avgSubjectGrades[sub as SubjectId] ?? 4.0;
      if (maxVal !== undefined && actual > maxVal) {
        return false;
      }
    }
  }
  if (cond.categoryMinAvg) {
    for (const [cat, minVal] of Object.entries(cond.categoryMinAvg)) {
      if (minVal !== undefined && summary.avgCategoryGrades[cat as SubjectCategory] < minVal) {
        return false;
      }
    }
  }
  if (cond.categoryMaxAvg) {
    for (const [cat, maxVal] of Object.entries(cond.categoryMaxAvg)) {
      if (maxVal !== undefined && summary.avgCategoryGrades[cat as SubjectCategory] > maxVal) {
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

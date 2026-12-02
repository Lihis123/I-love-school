import { describe, expect, it } from 'vitest';
import {
  ALL_ENDINGS,
  getEndingStoryVars,
  matchEnding,
} from '../engine/endingMatcher';
import { translate } from '../engine/i18n';
import type { RunSummaryForEnding, SubjectId } from '../engine/types';

function baseSummary(overrides: Partial<RunSummaryForEnding> = {}): RunSummaryForEnding {
  return {
    finalGPA: 7.0,
    avgSubjectGrades: {
      math: 7.0,
      language: 7.0,
      pe: 7.0,
      memory: 7.0,
      homeEcChem: 7.0,
    },
    bestSubject: 'math',
    worstSubject: 'pe',
    finalTeacherRep: 50,
    finalClassRep: 50,
    avgBehavior: 7.5,
    timesCaughtCheating: 0,
    cheatSheetsUsed: 0,
    energyDrinksConsumed: 0,
    timesRepeated: 0,
    totalCreditsEarned: 150,
    favoriteItem: 'item_calculator',
    ...overrides,
  };
}

describe('endingMatcher', () => {
  it('can reach every single one of the 20 career endings', () => {
    const fixtures: Array<[string, RunSummaryForEnding]> = [
      [
        'ending_skatepark_legend',
        baseSummary({
          avgSubjectGrades: { math: 4.5, language: 6, pe: 9.2, memory: 6, homeEcChem: 6 },
          bestSubject: 'pe',
          finalClassRep: 85,
          finalTeacherRep: 20,
        }),
      ],
      [
        'ending_energy_reviewer',
        baseSummary({ energyDrinksConsumed: 4, avgBehavior: 5.5 }),
      ],
      [
        'ending_con_artist',
        baseSummary({ timesCaughtCheating: 0, cheatSheetsUsed: 3, finalClassRep: 75 }),
      ],
      ['ending_eternal_student', baseSummary({ timesRepeated: 2 })],
      [
        'ending_principal',
        baseSummary({ finalTeacherRep: 92, finalClassRep: 25, finalGPA: 8.8 }),
      ],
      [
        'ending_crypto_hustler',
        baseSummary({
          totalCreditsEarned: 360,
          avgSubjectGrades: { math: 7.0, language: 7, pe: 7, memory: 7, homeEcChem: 7 },
          finalClassRep: 80,
        }),
      ],
      [
        'ending_nuclear_physicist',
        baseSummary({
          finalGPA: 8.0,
          avgSubjectGrades: { math: 9.0, language: 7, pe: 7, memory: 7, homeEcChem: 7 },
          bestSubject: 'math',
        }),
      ],
      [
        'ending_grammar_pedant',
        baseSummary({
          avgSubjectGrades: { math: 7, language: 9.0, pe: 7, memory: 7, homeEcChem: 7 },
          bestSubject: 'language',
        }),
      ],
      [
        'ending_pro_athlete',
        baseSummary({
          avgSubjectGrades: { math: 7, language: 7, pe: 9.0, memory: 7, homeEcChem: 7 },
          bestSubject: 'pe',
        }),
      ],
      [
        'ending_abstract_artist',
        baseSummary({
          avgSubjectGrades: { math: 7, language: 7, pe: 7, memory: 9.0, homeEcChem: 7 },
          bestSubject: 'memory',
        }),
      ],
      [
        'ending_chaos_chef',
        baseSummary({
          avgSubjectGrades: { math: 7, language: 7, pe: 7, memory: 7, homeEcChem: 9.0 },
          bestSubject: 'homeEcChem',
        }),
      ],
      [
        'ending_industrial_chemist',
        baseSummary({
          avgSubjectGrades: { math: 8.2, language: 7, pe: 7, memory: 7, homeEcChem: 8.1 },
          bestSubject: 'math',
          finalGPA: 7.2,
          finalClassRep: 40,
        }),
      ],
      [
        'ending_overworked_ceo',
        baseSummary({
          finalGPA: 8.9,
          finalTeacherRep: 70,
          finalClassRep: 60,
          avgSubjectGrades: { math: 8.2, language: 8.2, pe: 8.2, memory: 8.2, homeEcChem: 8.2 },
        }),
      ],
      [
        'ending_municipal_politician',
        baseSummary({ finalGPA: 7.6, finalClassRep: 72, finalTeacherRep: 65 }),
      ],
      [
        'ending_reality_tv',
        baseSummary({ finalClassRep: 80, finalGPA: 6.5 }),
      ],
      [
        'ending_garage_rocker',
        baseSummary({ finalTeacherRep: 25, avgBehavior: 5.8 }),
      ],
      [
        'ending_cafe_owner',
        baseSummary({ finalGPA: 7.0, finalClassRep: 60 }),
      ],
      [
        'ending_archive_curator',
        baseSummary({ finalGPA: 7.0, finalClassRep: 40, finalTeacherRep: 60 }),
      ],
      [
        'ending_municipal_worker',
        baseSummary({ finalGPA: 5.8, finalClassRep: 40, finalTeacherRep: 45 }),
      ],
      [
        'ending_lottery_winner',
        baseSummary({ finalGPA: 4.8, finalClassRep: 40, finalTeacherRep: 45 }),
      ],
    ];

    expect(fixtures).toHaveLength(ALL_ENDINGS.length);
    for (const [expectedId, summary] of fixtures) {
      expect(matchEnding(summary).id).toBe(expectedId);
    }
  });

  it('maps 10,000 randomized stat profiles without failing', () => {
    const subs: SubjectId[] = ['math', 'language', 'pe', 'memory', 'homeEcChem'];
    for (let i = 0; i < 10000; i++) {
      const randGPA = 4 + ((i * 73) % 600) / 100;
      const best = subs[i % subs.length];
      const worst = subs[(i + 2) % subs.length];
      const result = matchEnding(
        baseSummary({
          finalGPA: randGPA,
          bestSubject: best,
          worstSubject: worst,
          finalTeacherRep: (i * 17) % 101,
          finalClassRep: (i * 31) % 101,
          avgBehavior: 4 + ((i * 11) % 60) / 10,
          timesRepeated: i % 4,
          energyDrinksConsumed: i % 6,
          cheatSheetsUsed: i % 5,
          timesCaughtCheating: i % 3,
          totalCreditsEarned: (i * 23) % 500,
        })
      );
      expect(result.id).toBeTruthy();
    }
  });

  it('interpolates all dynamic story tokens cleanly in fi and en', () => {
    const summary = baseSummary({ favoriteItem: null, finalGPA: 8.25 });
    const varsFi = getEndingStoryVars(summary, 'fi');
    const storyFi = translate('fi', 'endings.ending_municipal_worker.story', varsFi);
    expect(storyFi).toContain('8,25');
    expect(storyFi).toContain('koulun pinaattiletut');
    expect(storyFi).not.toContain('{{');

    const varsEn = getEndingStoryVars(summary, 'en');
    const storyEn = translate('en', 'endings.ending_municipal_worker.story', varsEn);
    expect(storyEn).toContain('8.25');
    expect(storyEn).not.toContain('{{');
  });
});

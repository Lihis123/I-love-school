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
      math_early: 7.0,
      language_early: 7.0,
      memory_early: 7.0,
      pe_mid: 7.0,
      english_mid: 7.0,
      crafts_mid: 7.0,
      bio_music_late: 7.0,
      algebra_late: 7.0,
      it_late: 7.0,
    },
    avgCategoryGrades: {
      stem: 7.0,
      verbal: 7.0,
      action: 7.0,
      practical: 7.0,
    },
    bestSubject: 'math_early',
    worstSubject: 'pe_mid',
    bestCategory: 'stem',
    finalTeacherRep: 50,
    finalClassRep: 50,
    avgBehavior: 7.5,
    timesCaughtCheating: 0,
    cheatSheetsUsed: 0,
    energyDrinksConsumed: 0,
    timesRepeated: 0,
    totalCreditsEarned: 150,
    hustlesSucceeded: 0,
    hustleCreditsEarned: 0,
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
          avgCategoryGrades: { stem: 4.5, verbal: 6, action: 9.2, practical: 6 },
          bestCategory: 'action',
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
          hustlesSucceeded: 5,
          hustleCreditsEarned: 90,
          totalCreditsEarned: 270,
          avgCategoryGrades: { stem: 7.0, verbal: 7, action: 7, practical: 7 },
          finalClassRep: 80,
        }),
      ],
      [
        'ending_nuclear_physicist',
        baseSummary({
          finalGPA: 8.0,
          avgCategoryGrades: { stem: 9.0, verbal: 7, action: 7, practical: 7 },
          bestCategory: 'stem',
        }),
      ],
      [
        'ending_grammar_pedant',
        baseSummary({
          avgCategoryGrades: { stem: 7, verbal: 9.0, action: 7, practical: 7 },
          bestCategory: 'verbal',
        }),
      ],
      [
        'ending_pro_athlete',
        baseSummary({
          avgSubjectGrades: { pe_mid: 9.0, math_early: 7, language_early: 7 },
          avgCategoryGrades: { stem: 7, verbal: 7, action: 9.0, practical: 7 },
          bestCategory: 'action',
        }),
      ],
      [
        'ending_abstract_artist',
        baseSummary({
          avgSubjectGrades: { memory_early: 9.0, bio_music_late: 7.2 },
          avgCategoryGrades: { stem: 7, verbal: 7, action: 7, practical: 8.1 },
          bestCategory: 'practical',
        }),
      ],
      [
        'ending_chaos_chef',
        baseSummary({
          avgSubjectGrades: { memory_early: 8.2, bio_music_late: 9.0 },
          avgCategoryGrades: { stem: 7, verbal: 7, action: 7, practical: 8.7 },
          bestCategory: 'practical',
        }),
      ],
      [
        'ending_industrial_chemist',
        baseSummary({
          avgCategoryGrades: { stem: 8.2, verbal: 7, action: 7, practical: 8.1 },
          bestCategory: 'stem',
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
          avgCategoryGrades: { stem: 8.2, verbal: 8.2, action: 8.2, practical: 8.2 },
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

  it('does not assign ending_crypto_hustler to a normal non-hustling student even with high Class Rep and Credits', () => {
    const nonHustler = baseSummary({
      finalGPA: 8.2,
      finalClassRep: 85,
      finalTeacherRep: 68,
      totalCreditsEarned: 280,
      hustlesSucceeded: 0,
      hustleCreditsEarned: 0,
    });
    expect(matchEnding(nonHustler).id).not.toBe('ending_crypto_hustler');
  });

  it('maps 10,000 randomized stat profiles without failing', () => {
    const subs: SubjectId[] = [
      'math_early',
      'language_early',
      'memory_early',
      'pe_mid',
      'english_mid',
      'crafts_mid',
      'bio_music_late',
      'algebra_late',
      'it_late',
    ];
    const cats = ['stem', 'verbal', 'action', 'practical'] as const;
    for (let i = 0; i < 10000; i++) {
      const randGPA = 4 + ((i * 73) % 600) / 100;
      const best = subs[i % subs.length];
      const worst = subs[(i + 2) % subs.length];
      const result = matchEnding(
        baseSummary({
          finalGPA: randGPA,
          bestSubject: best,
          worstSubject: worst,
          bestCategory: cats[i % cats.length],
          finalTeacherRep: (i * 17) % 101,
          finalClassRep: (i * 31) % 101,
          avgBehavior: 4 + ((i * 11) % 60) / 10,
          timesRepeated: i % 4,
          energyDrinksConsumed: i % 6,
          cheatSheetsUsed: i % 5,
          timesCaughtCheating: i % 3,
          totalCreditsEarned: (i * 23) % 400,
          hustlesSucceeded: i % 7,
          hustleCreditsEarned: (i * 13) % 120,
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

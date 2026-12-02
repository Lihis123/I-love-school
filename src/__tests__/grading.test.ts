import { describe, expect, it } from 'vitest';
import {
  bumpFailedGradesToFive,
  calculateBehaviorGrade,
  calculateGPA,
  getActiveSubjects,
  scoreToGrade,
  shouldTriggerSummerSchool,
} from '../engine/grading';

describe('grading engine', () => {
  it('maps normalized 0-100 scores to Finnish 4-10 scale accurately', () => {
    expect(scoreToGrade(-5)).toBe(4);
    expect(scoreToGrade(0)).toBe(4);
    expect(scoreToGrade(24)).toBe(4);
    expect(scoreToGrade(25)).toBe(5);
    expect(scoreToGrade(39)).toBe(5);
    expect(scoreToGrade(40)).toBe(6);
    expect(scoreToGrade(54)).toBe(6);
    expect(scoreToGrade(55)).toBe(7);
    expect(scoreToGrade(69)).toBe(7);
    expect(scoreToGrade(70)).toBe(8);
    expect(scoreToGrade(82)).toBe(8);
    expect(scoreToGrade(83)).toBe(9);
    expect(scoreToGrade(92)).toBe(9);
    expect(scoreToGrade(93)).toBe(10);
    expect(scoreToGrade(100)).toBe(10);
    expect(scoreToGrade(120)).toBe(10);
  });

  it('assigns exactly 3 distinct subjects per grade band (1-3, 4-6, 7-9)', () => {
    expect(getActiveSubjects(1)).toEqual(['math_early', 'language_early', 'memory_early']);
    expect(getActiveSubjects(3)).toEqual(['math_early', 'language_early', 'memory_early']);
    expect(getActiveSubjects(4)).toEqual(['pe_mid', 'english_mid', 'crafts_mid']);
    expect(getActiveSubjects(6)).toEqual(['pe_mid', 'english_mid', 'crafts_mid']);
    expect(getActiveSubjects(7)).toEqual(['bio_music_late', 'algebra_late', 'it_late']);
    expect(getActiveSubjects(9)).toEqual(['bio_music_late', 'algebra_late', 'it_late']);
  });

  it('calculates Behavior grade with clamping and forces 4 if caught cheating', () => {
    expect(calculateBehaviorGrade(50, 0, false)).toBe(8);
    expect(calculateBehaviorGrade(100, 2, false)).toBe(10);
    expect(calculateBehaviorGrade(0, -3, false)).toBe(4);
    expect(calculateBehaviorGrade(100, 5, true)).toBe(4);
  });

  it('triggers Summer School on 2+ fours or Behavior=4 with GPA < 5.0', () => {
    const subs = getActiveSubjects(5);
    expect(
      shouldTriggerSummerSchool(
        { pe_mid: 4, english_mid: 4, crafts_mid: 8 },
        subs,
        8,
        5.33
      )
    ).toBe(true);

    expect(
      shouldTriggerSummerSchool(
        { pe_mid: 4, english_mid: 7, crafts_mid: 8 },
        subs,
        8,
        6.33
      )
    ).toBe(false);

    expect(
      shouldTriggerSummerSchool(
        { pe_mid: 4, english_mid: 5, crafts_mid: 5 },
        subs,
        4,
        4.67
      )
    ).toBe(true);
  });

  it('bumps failed 4s to 5s and recalculates GPA', () => {
    const subs = getActiveSubjects(4);
    const bumped = bumpFailedGradesToFive(
      { pe_mid: 4, english_mid: 7, crafts_mid: 7 },
      subs
    );
    expect(bumped).toEqual({ pe_mid: 5, english_mid: 7, crafts_mid: 7 });
    expect(calculateGPA(bumped, subs)).toBe(6.33);
  });
});

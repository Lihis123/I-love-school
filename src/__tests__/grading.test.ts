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

  it('unlocks Home Ec / Chemistry at Grade 7', () => {
    expect(getActiveSubjects(6)).toEqual(['math', 'language', 'pe', 'memory']);
    expect(getActiveSubjects(7)).toEqual([
      'math',
      'language',
      'pe',
      'memory',
      'homeEcChem',
    ]);
  });

  it('calculates Behavior grade with clamping and forces 4 if caught cheating', () => {
    expect(calculateBehaviorGrade(50, 0, false)).toBe(8);
    expect(calculateBehaviorGrade(100, 2, false)).toBe(10);
    expect(calculateBehaviorGrade(0, -3, false)).toBe(4);
    expect(calculateBehaviorGrade(100, 5, true)).toBe(4);
  });

  it('triggers Summer School on 3+ fours or Behavior=4 with GPA < 5.0', () => {
    const subs = getActiveSubjects(5);
    expect(
      shouldTriggerSummerSchool(
        { math: 4, language: 4, pe: 4, memory: 8 },
        subs,
        8,
        5.0
      )
    ).toBe(true);

    expect(
      shouldTriggerSummerSchool(
        { math: 4, language: 4, pe: 7, memory: 8 },
        subs,
        8,
        5.75
      )
    ).toBe(false);

    expect(
      shouldTriggerSummerSchool(
        { math: 4, language: 5, pe: 5, memory: 5 },
        subs,
        4,
        4.75
      )
    ).toBe(true);
  });

  it('bumps failed 4s to 5s and recalculates GPA', () => {
    const subs = getActiveSubjects(4);
    const bumped = bumpFailedGradesToFive(
      { math: 4, language: 4, pe: 7, memory: 9 },
      subs
    );
    expect(bumped).toEqual({ math: 5, language: 5, pe: 7, memory: 9 });
    expect(calculateGPA(bumped, subs)).toBe(6.5);
  });
});

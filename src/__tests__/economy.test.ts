import { describe, expect, it } from 'vitest';
import {
  calculateDiplomaAllowance,
  computeMiniGameModifiers,
  getMaxConsumables,
  getShopItem,
  resolveRecessHustle,
  rollInGameActionCatch,
} from '../engine/economy';
import { createNewRun, gameReducer } from '../engine/gameState';

describe('economy engine', () => {
  it('computes diploma allowance formula accurately', () => {
    expect(calculateDiplomaAllowance(4.0, 0)).toBe(15);
    expect(calculateDiplomaAllowance(8.0, 50)).toBe(40);
    expect(calculateDiplomaAllowance(10.0, 100)).toBe(55);
  });

  it('expands consumable belt from 2 to 3 with Cool Backpack', () => {
    expect(getMaxConsumables([])).toBe(2);
    expect(getMaxConsumables(['item_backpack'])).toBe(3);
  });

  it('applies 1.35x payout multiplier to Recess Side-Hustles with Backpack', () => {
    const base = resolveRecessHustle('hustle_candy', [], 123);
    expect(base.outcome.creditsDelta).toBe(15);

    const boosted = resolveRecessHustle('hustle_candy', ['item_backpack'], 123);
    expect(boosted.outcome.creditsDelta).toBe(20);
  });

  it('computes data-driven mini-game modifiers and disables confiscated gear bonus', () => {
    let run = createNewRun(123);
    run = {
      ...run,
      grade: 3,
      ownedGear: ['item_calculator', 'item_study_guide'],
      gearToggles: { item_calculator: true },
    };

    const normalMods = computeMiniGameModifiers(run, 'math');
    expect(normalMods.timeMultiplier).toBeCloseTo(1.3);
    expect(normalMods.mistakeShields).toBe(1);

    // If calculator was caught this lesson, its timeMultiplier must be disabled
    const caughtRun = {
      ...run,
      gradeState: { ...run.gradeState, gearCaughtThisLesson: 'item_calculator' },
    };
    const caughtMods = computeMiniGameModifiers(caughtRun, 'math');
    expect(caughtMods.timeMultiplier).toBeCloseTo(1.0);
    expect(caughtMods.mistakeShields).toBe(1);
  });

  it('increases Cheat Sheet catch rate when Teacher Rep < 30', () => {
    const cheatItem = getShopItem('item_cheat_sheet');
    let lowRepCatches = 0;
    let highRepCatches = 0;
    for (let seed = 1; seed <= 1000; seed++) {
      if (rollInGameActionCatch(cheatItem, 20, seed).caught) lowRepCatches++;
      if (rollInGameActionCatch(cheatItem, 60, seed).caught) highRepCatches++;
    }
    expect(lowRepCatches).toBeGreaterThan(highRepCatches);
  });

  it('only increments cheatSuccessCount when Cheat Sheet is uncaught', () => {
    let uncaughtSeen = false;
    let caughtSeen = false;

    for (let seed = 1; seed <= 50 && (!uncaughtSeen || !caughtSeen); seed++) {
      let run = createNewRun(seed);
      run = { ...run, consumables: ['item_cheat_sheet'], teacherRep: 20 };
      const after = gameReducer(run, { type: 'USE_IN_GAME_ACTION_ITEM' });
      if (after.gradeState.caughtCheatingThisLesson) {
        caughtSeen = true;
        expect(after.gradeState.cheatSuccessCount).toBe(0);
        expect(after.history.timesCaughtCheating).toBe(1);
      } else {
        uncaughtSeen = true;
        expect(after.gradeState.cheatSuccessCount).toBe(1);
        expect(after.history.timesCaughtCheating).toBe(0);
      }
    }

    expect(uncaughtSeen).toBe(true);
    expect(caughtSeen).toBe(true);
  });

  it('scales catch odds by seating, mutator, and teacher gaze', () => {
    const cheatItem = getShopItem('item_cheat_sheet');
    const backUnwatched = rollInGameActionCatch(cheatItem, 60, 1, 'back', 'substitute', false);
    expect(typeof backUnwatched.caught).toBe('boolean');

    let watchedCatches = 0;
    let unwatchedCatches = 0;
    for (let seed = 1; seed <= 1000; seed++) {
      if (rollInGameActionCatch(cheatItem, 50, seed, 'front', undefined, true).caught) {
        watchedCatches++;
      }
      if (rollInGameActionCatch(cheatItem, 50, seed, 'back', 'substitute', false).caught) {
        unwatchedCatches++;
      }
    }
    expect(watchedCatches).toBeGreaterThan(unwatchedCatches * 3);
  });

  it('applies seating, mutator, and star-student momentum modifiers declaratively', () => {
    let run = createNewRun(50);
    run = {
      ...run,
      gradeState: { ...run.gradeState, seating: 'front' },
      history: {
        ...run.history,
        gradeRecords: [
          { grade: 1, subjectGrades: { math: 9 }, behaviorGrade: 8, gpa: 9, allowanceEarned: 40, caughtCheating: false, mercyPassed: false },
          { grade: 2, subjectGrades: { math: 10 }, behaviorGrade: 8, gpa: 10, allowanceEarned: 45, caughtCheating: false, mercyPassed: false },
        ],
      },
    };
    const mods = computeMiniGameModifiers(run, 'math', 'pancake_day');
    // front (1.1) * pancake_day (1.15) * star (1.05) = 1.32825
    expect(mods.timeMultiplier).toBeCloseTo(1.1 * 1.15 * 1.05, 4);
    expect(mods.zoneMultiplier).toBeCloseTo(1.1 * 1.05, 4);
  });
});

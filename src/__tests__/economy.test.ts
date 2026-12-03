import { describe, expect, it } from 'vitest';
import {
  calculateDiplomaAllowance,
  computeMiniGameModifiers,
  getMaxConsumables,
  getShopItem,
  getShopRotation,
  resolveRecessHustle,
  rollInGameActionCatch,
  SHOP_ITEMS,
} from '../engine/economy';
import { createNewRun, gameReducer } from '../engine/gameState';

describe('economy engine', () => {
  it('computes tighter diploma allowance formula accurately', () => {
    expect(calculateDiplomaAllowance(4.0, 0)).toBe(6);
    expect(calculateDiplomaAllowance(8.0, 50)).toBe(21);
    expect(calculateDiplomaAllowance(10.0, 100)).toBe(29);
  });

  it('ships at least 24 shop items and strictly 3 items per shop rotation', () => {
    expect(SHOP_ITEMS.length).toBeGreaterThanOrEqual(24);
    const rot = getShopRotation([], 123, 5);
    expect(rot.items).toHaveLength(3);
    expect(rot.offers).toHaveLength(3);
  });

  it('expands consumable belt from 2 to 3 with Cool Backpack or Pencil Case', () => {
    expect(getMaxConsumables([])).toBe(2);
    expect(getMaxConsumables(['item_backpack'])).toBe(3);
    expect(getMaxConsumables(['item_backpack', 'item_pencil_case'])).toBe(4);
  });

  it('applies 1.20x payout multiplier to Recess Side-Hustles with Backpack', () => {
    const base = resolveRecessHustle('hustle_candy', [], 123);
    expect(base.outcome.creditsDelta).toBe(8);

    const boosted = resolveRecessHustle('hustle_candy', ['item_backpack'], 123);
    expect(boosted.outcome.creditsDelta).toBe(10);
  });

  it('computes category and all-subject gear modifiers and disables confiscated gear bonus', () => {
    let run = createNewRun(123);
    run = {
      ...run,
      grade: 3,
      ownedGear: ['item_calculator', 'item_study_guide'],
      gearToggles: { item_calculator: true },
      gradeState: { ...run.gradeState, seating: 'middle' },
    };

    const normalMods = computeMiniGameModifiers(run, 'math_early');
    expect(normalMods.timeMultiplier).toBeCloseTo(1.2);
    expect(normalMods.mistakeShields).toBe(1);

    const caughtRun = {
      ...run,
      gradeState: { ...run.gradeState, gearCaughtThisLesson: 'item_calculator' },
    };
    const caughtMods = computeMiniGameModifiers(caughtRun, 'math_early');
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

  it('enforces single-stock purchase per shop slot', () => {
    let run = createNewRun(50);
    run = {
      ...run,
      credits: 100,
      phase: 'ROOM_VIEW',
      gradeState: {
        ...run.gradeState,
        campus: {
          ...run.gradeState.campus,
          activeRoomId: 'kiosk_shop',
          activeVendor: 'kiosk',
          kioskOffers: [
            { itemId: 'item_apple', sold: false },
            { itemId: 'item_candy', sold: false },
            { itemId: 'item_salmiakki', sold: false },
          ],
        },
      },
    };
    const afterFirst = gameReducer(run, {
      type: 'BUY_VENDOR_ITEM',
      vendor: 'kiosk',
      itemId: 'item_apple',
    });
    expect(afterFirst.credits).toBe(72);
    expect(afterFirst.gradeState.campus.kioskOffers[0].sold).toBe(true);

    // Buying same single-stock slot again is blocked
    const afterSecond = gameReducer(afterFirst, {
      type: 'BUY_VENDOR_ITEM',
      vendor: 'kiosk',
      itemId: 'item_apple',
    });
    expect(afterSecond.credits).toBe(72);
  });

  it('applies seating, mutator, and star-student momentum modifiers declaratively', () => {
    let run = createNewRun(50);
    run = {
      ...run,
      gradeState: { ...run.gradeState, seating: 'front' },
      history: {
        ...run.history,
        gradeRecords: [
          { grade: 1, subjectGrades: { math_early: 9 }, behaviorGrade: 8, gpa: 9, allowanceEarned: 20, caughtCheating: false, mercyPassed: false },
          { grade: 2, subjectGrades: { math_early: 10 }, behaviorGrade: 8, gpa: 10, allowanceEarned: 25, caughtCheating: false, mercyPassed: false },
        ],
      },
    };
    const mods = computeMiniGameModifiers(run, 'math_early', 'pancake_day');
    // front (1.07) * pancake_day (1.1) * star (1.04)
    expect(mods.timeMultiplier).toBeCloseTo(1.07 * 1.1 * 1.04, 4);
    expect(mods.zoneMultiplier).toBeCloseTo(1.08 * 1.04, 4);
  });
});

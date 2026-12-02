import { describe, expect, it } from 'vitest';
import {
  calculateDiplomaAllowance,
  getMaxConsumables,
  resolveRecessHustle,
  rollCalculatorConfiscation,
  rollCheatCatch,
} from '../engine/economy';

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

  it('makes Calculator risk-free from Grade 5 onward', () => {
    for (let seed = 1; seed <= 50; seed++) {
      expect(rollCalculatorConfiscation(5, seed).caught).toBe(false);
      expect(rollCalculatorConfiscation(9, seed).caught).toBe(false);
    }
  });

  it('increases Cheat Sheet catch rate when Teacher Rep < 30', () => {
    let lowRepCatches = 0;
    let highRepCatches = 0;
    for (let seed = 1; seed <= 1000; seed++) {
      if (rollCheatCatch(20, seed).caught) lowRepCatches++;
      if (rollCheatCatch(60, seed).caught) highRepCatches++;
    }
    expect(lowRepCatches).toBeGreaterThan(highRepCatches);
  });
});

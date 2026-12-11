import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CraftsHammerGame,
  getCraftsConfig,
  getEffectiveCraftsDwellMs,
} from '../minigames/CraftsHammerGame';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('CraftsHammerGame timing & fairness', () => {
  it('enforces a >= 850ms dwell floor even under negative timeMultiplier debuffs', () => {
    const g6 = getCraftsConfig(6);
    expect(g6.spawnMs).toBe(1050);
    expect(getEffectiveCraftsDwellMs(g6.spawnMs, 0.7)).toBe(850);
    expect(getEffectiveCraftsDwellMs(getCraftsConfig(4).spawnMs, 1.0)).toBe(1450);
  });

  it('resets the dwell timer when clicking the first nail late in its window so the second nail does not vanish immediately', () => {
    vi.useFakeTimers();
    const onScoreChange = vi.fn();

    render(
      createElement(CraftsHammerGame, {
        grade: 4,
        language: 'en',
        paused: false,
        modifiers: {
          timeMultiplier: 1,
          zoneMultiplier: 1,
          mistakeShields: 0,
          scoreBonus: 0,
          sugarCrashActive: false,
        },
        cheatSignal: 0,
        onConsumeShield: vi.fn(),
        onScoreChange,
        onComplete: vi.fn(),
      })
    );

    // Advance 1200ms into the 1450ms window before tapping the first nail
    act(() => {
      vi.advanceTimersByTime(1200);
    });

    const findNailBtn = () =>
      screen.getAllByRole('button').find((b) => b.className.includes('slotNail'));
    const firstNailBtn = findNailBtn();
    expect(firstNailBtn).toBeTruthy();
    fireEvent.click(firstNailBtn!);

    // Second nail should now have a fresh 1450ms window:
    // At +400ms (total 1600ms > 1450ms!), the second nail MUST still be present in its spawned slot
    act(() => {
      vi.advanceTimersByTime(400);
    });
    const secondNailBtn = findNailBtn();
    expect(secondNailBtn).toBeTruthy();

    // Tapping it succeeds (hits = 2 -> score 20), rather than missing because of an un-reset interval
    fireEvent.click(secondNailBtn!);
    expect(onScoreChange).toHaveBeenLastCalledWith(20);
  });

  it('grants a brief 180ms grace window if a nail expires right before the tap lands', () => {
    vi.useFakeTimers();
    const onScoreChange = vi.fn();

    render(
      createElement(CraftsHammerGame, {
        grade: 4,
        language: 'en',
        paused: false,
        modifiers: {
          timeMultiplier: 1,
          zoneMultiplier: 1,
          mistakeShields: 0,
          scoreBonus: 0,
          sugarCrashActive: false,
        },
        cheatSignal: 0,
        onConsumeShield: vi.fn(),
        onScoreChange,
        onComplete: vi.fn(),
      })
    );

    const buttonsBefore = screen.getAllByRole('button');
    const prevNailIdx = buttonsBefore.findIndex((b) => b.className.includes('slotNail'));
    expect(prevNailIdx).toBeGreaterThanOrEqual(0);

    // Let the nail expire after 1450ms and advance 80ms into the grace window
    act(() => {
      vi.advanceTimersByTime(1530);
    });

    const buttonsAfter = screen.getAllByRole('button');
    // The old slot should not have a hazard, and tapping it within 180ms should NOT penalize score
    expect(buttonsAfter[prevNailIdx].className).not.toContain('slotHazard');
    fireEvent.click(buttonsAfter[prevNailIdx]);
    expect(onScoreChange).not.toHaveBeenCalled();
  });
});

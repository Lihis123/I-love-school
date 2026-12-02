import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PreMiniGameView } from '../components/PreMiniGameView';
import { createNewRun } from '../engine/gameState';
import { MiniGameHost } from '../minigames/MiniGameHost';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('MiniGameHost pause preservation', () => {
  it('keeps the active mini-game mounted and preserves progress across pause/resume', () => {
    const onComplete = vi.fn();
    render(
      createElement(MiniGameHost, {
        subject: 'language',
        grade: 1,
        language: 'en',
        modifiers: {
          timeMultiplier: 1,
          zoneMultiplier: 1,
          mistakeShields: 0,
          sugarCrashActive: false,
        },
        cheatSheetsOwned: 1,
        cheatSuccessCount: 0,
        caughtCheatingThisLesson: false,
        onUseCheatSheet: vi.fn(),
        onComplete,
      })
    );

    expect(screen.getByText('Wave 1/7')).toBeTruthy();

    // Answer first card -> Wave 2/7
    fireEvent.click(screen.getByRole('button', { name: 'Correct' }));
    expect(screen.getByText('Wave 2/7')).toBeTruthy();

    // Pause -> paused modal visible, mini-game hidden but mounted
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
    expect(screen.getByText('Class Paused')).toBeTruthy();

    // Resume -> still on Wave 2/7 (NOT reset to Wave 1/7!)
    fireEvent.click(screen.getAllByRole('button', { name: 'Resume' })[0]);
    expect(screen.getByText('Wave 2/7')).toBeTruthy();
  });

  it('auto-starts PreMiniGameView after countdown without a Start button and respects top-bar pause', () => {
    vi.useFakeTimers();
    const run = createNewRun(101);
    const onStart = vi.fn();

    const { rerender } = render(
      createElement(PreMiniGameView, {
        run,
        subject: 'math',
        language: 'en',
        paused: true,
        onToggleGear: vi.fn(),
        onUseConsumable: vi.fn(),
        onStart,
      })
    );

    expect(screen.getByText('3')).toBeTruthy();
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(onStart).not.toHaveBeenCalled();

    rerender(
      createElement(PreMiniGameView, {
        run,
        subject: 'math',
        language: 'en',
        paused: false,
        onToggleGear: vi.fn(),
        onUseConsumable: vi.fn(),
        onStart,
      })
    );

    for (let i = 0; i < 3; i++) {
      act(() => {
        vi.advanceTimersByTime(850);
      });
    }
    expect(onStart).toHaveBeenCalledTimes(1);
  });
});

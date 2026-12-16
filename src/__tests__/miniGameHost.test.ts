import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PreMiniGameView } from '../components/PreMiniGameView';
import { createNewRun } from '../engine/gameState';
import { MiniGameHost } from '../minigames/MiniGameHost';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('MiniGameHost pause preservation', () => {
  it('keeps the active mini-game mounted and preserves progress across pause/resume', () => {
    const onComplete = vi.fn();
    render(
      createElement(MiniGameHost, {
        subject: 'language_early',
        grade: 1,
        language: 'en',
        modifiers: {
          timeMultiplier: 1,
          zoneMultiplier: 1,
          mistakeShields: 0,
          scoreBonus: 0,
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

    fireEvent.click(screen.getByRole('button', { name: 'Correct' }));
    expect(screen.getByText('Wave 2/7')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
    expect(screen.getByText('Class Paused')).toBeTruthy();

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
        subject: 'math_early',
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
        subject: 'math_early',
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

  it('renders classroom secret note interrupts outside the minigame arena so they never block the game field', () => {
    vi.useFakeTimers();
    vi.spyOn(performance, 'now').mockImplementation(() => Date.now());
    const onClassroomInterrupt = vi.fn();

    const { container } = render(
      createElement(MiniGameHost, {
        subject: 'language_early',
        grade: 2,
        language: 'en',
        modifiers: {
          timeMultiplier: 1,
          zoneMultiplier: 1,
          mistakeShields: 0,
          scoreBonus: 0,
          sugarCrashActive: false,
        },
        cheatSheetsOwned: 0,
        cheatSuccessCount: 0,
        caughtCheatingThisLesson: false,
        onUseCheatSheet: vi.fn(),
        onClassroomInterrupt,
        onComplete: vi.fn(),
      })
    );

    // Advance past 45% of the 19s lesson (8.55s -> 8.8s = 110 ticks of 80ms)
    act(() => {
      vi.advanceTimersByTime(8800);
    });

    const noteText = screen.getByText(/A classmate slides you a secret note!/i);
    expect(noteText).toBeTruthy();

    // The note banner must live outside the game arena (.card) so the game field never shifts or gets blocked
    const arena = container.querySelector('.card');
    expect(arena).toBeTruthy();
    expect(arena?.contains(noteText)).toBe(false);

    // Minigame controls inside the arena remain present and interactive
    const correctBtn = screen.getByRole('button', { name: 'Correct' });
    expect(arena?.contains(correctBtn)).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'Peek' }));
    expect(onClassroomInterrupt).toHaveBeenCalledWith('peek');
  });

  it('marks announcement interrupts as passive and keeps them outside the minigame arena', () => {
    vi.useFakeTimers();
    vi.spyOn(performance, 'now').mockImplementation(() => Date.now());

    const { container } = render(
      createElement(MiniGameHost, {
        subject: 'language_early',
        grade: 1,
        language: 'en',
        modifiers: {
          timeMultiplier: 1,
          zoneMultiplier: 1,
          mistakeShields: 0,
          scoreBonus: 0,
          sugarCrashActive: false,
        },
        cheatSheetsOwned: 0,
        cheatSuccessCount: 0,
        caughtCheatingThisLesson: false,
        onUseCheatSheet: vi.fn(),
        onComplete: vi.fn(),
      })
    );

    act(() => {
      vi.advanceTimersByTime(9800);
    });

    const announcementEl = screen.getByText(/Principal announcement/i);
    const arena = container.querySelector('.card');
    expect(arena?.contains(announcementEl)).toBe(false);
    expect(announcementEl.parentElement?.className).toContain('interruptPassive');
  });

  it('enters FINAL SPRINT during the last five seconds and hides the banner while paused', () => {
    vi.useFakeTimers();
    vi.spyOn(performance, 'now').mockImplementation(() => Date.now());

    const { container, unmount } = render(
      createElement(MiniGameHost, {
        subject: 'language_early',
        grade: 1,
        language: 'en',
        modifiers: {
          timeMultiplier: 1,
          zoneMultiplier: 1,
          mistakeShields: 0,
          scoreBonus: 0,
          sugarCrashActive: false,
        },
        cheatSheetsOwned: 0,
        cheatSuccessCount: 0,
        caughtCheatingThisLesson: false,
        onUseCheatSheet: vi.fn(),
        onComplete: vi.fn(),
      })
    );

    // Subject theme is exposed for the adaptive soundtrack.
    expect(container.querySelector('[data-music-theme="bounce"]')).toBeTruthy();
    expect(screen.queryByText('FINAL SPRINT!')).toBeNull();

    // The 21-second Grade 1 lesson enters its final 5 seconds at 16s.
    act(() => {
      vi.advanceTimersByTime(16200);
    });

    expect(container.querySelector('[data-final-sprint="true"]')).toBeTruthy();
    expect(screen.getByText('FINAL SPRINT!')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
    expect(screen.queryByText('FINAL SPRINT!')).toBeNull();

    fireEvent.click(screen.getAllByRole('button', { name: 'Resume' })[0]);
    expect(screen.getByText('FINAL SPRINT!')).toBeTruthy();
    unmount();
  });
});

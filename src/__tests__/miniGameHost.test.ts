import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MiniGameHost } from '../minigames/MiniGameHost';

afterEach(() => {
  cleanup();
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
});

import { act, cleanup, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DiplomaView } from '../components/DiplomaView';
import { JohnPorkAttack } from '../components/JohnPorkAttack';
import {
  createNewRun,
  gameReducer,
  getScheduledTargetDestination,
  JOHN_PORK_CHANCE,
} from '../engine/gameState';
import type { RunState } from '../engine/types';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function reachDiplomaWithSeed(seed: number) {
  let state = createNewRun(seed);
  state = gameReducer(state, { type: 'BEGIN_GRADE_YEAR' });
  let guard = 0;
  while (state.phase !== 'DIPLOMA' && guard < 200) {
    guard++;
    if (state.phase === 'CAMPUS_ROAM') {
      const period = state.gradeState.campus.period;
      if (period === 'RECESS' || period === 'LUNCH') {
        state = gameReducer(state, { type: 'EXPIRE_PERIOD_BELL' });
      } else if (period === 'DISMISSAL') {
        state = gameReducer(state, { type: 'ENTER_ROOM', roomId: 'auditorium_ceremony' });
      } else {
        state = gameReducer(state, {
          type: 'ENTER_ROOM',
          roomId: getScheduledTargetDestination(state),
        });
      }
    } else if (state.phase === 'PRE_MINIGAME') {
      state = gameReducer(state, { type: 'START_MINIGAME' });
    } else if (state.phase === 'MINIGAME') {
      const cls =
        state.gradeState.campus.scheduledClasses[state.gradeState.campus.activeClassIndex];
      if (cls) {
        state = gameReducer(state, {
          type: 'COMPLETE_MINIGAME',
          subject: cls.subject,
          score: 90,
        });
      }
    } else if (state.phase === 'MINIGAME_RESULT') {
      state = gameReducer(state, { type: 'CONTINUE_AFTER_MINIGAME' });
    } else if (state.phase === 'SCHOOL_EVENT') {
      state = gameReducer(state, { type: 'CHOOSE_EVENT_OPTION', choiceIndex: 0 });
    }
  }
  return state;
}

describe('John Pork diploma-eating event', () => {
  it('has an exact 2% chance constant and triggers roughly 2% of end-of-year transitions', () => {
    expect(JOHN_PORK_CHANCE).toBe(0.02);

    let hits = 0;
    let firstHitState: RunState | null = null;
    const trials = 1200;
    for (let s = 1; s <= trials; s++) {
      const base = createNewRun(s * 97 + 13);
      let nearEnd: RunState = {
        ...base,
        phase: 'CAMPUS_ROAM',
        gradeState: {
          ...base.gradeState,
          subjectGrades: {
            math_early: 8 as const,
            language_early: 8 as const,
            memory_early: 8 as const,
          },
          campus: {
            ...base.gradeState.campus,
            period: 'DISMISSAL',
          },
        },
      };
      nearEnd = gameReducer(nearEnd, { type: 'ENTER_ROOM', roomId: 'auditorium_ceremony' });
      if (nearEnd.phase === 'DIPLOMA' && nearEnd.gradeState.johnPorkAteDiploma) {
        hits++;
        if (!firstHitState) firstHitState = nearEnd;
      }
    }

    expect(hits).toBeGreaterThanOrEqual(8);
    expect(hits).toBeLessThanOrEqual(48);
    expect(firstHitState).not.toBeNull();
  });

  it('forces repeating the same grade and clears johnPorkAteDiploma on CONTINUE_AFTER_DIPLOMA', () => {
    let base = reachDiplomaWithSeed(42);
    base = {
      ...base,
      grade: 4,
      ownedGear: ['item_calculator'],
      credits: 35,
      gradeState: {
        ...base.gradeState,
        johnPorkAteDiploma: true,
        lastAllowanceEarned: 0,
      },
    };

    const next = gameReducer(base, { type: 'CONTINUE_AFTER_DIPLOMA' });
    expect(next.phase).toBe('GRADE_INTRO');
    expect(next.grade).toBe(4);
    expect(next.ownedGear).toEqual(['item_calculator']);
    expect(next.credits).toBe(35);
    expect(next.history.repeatedGrades).toContain(4);
    expect(next.history.johnPorkEncounters).toBe(1);
    expect(next.gradeState.johnPorkAteDiploma).toBeUndefined();
  });

  it('renders JohnPorkAttack 60fps canvas animation and Repeat Grade prompt in DiplomaView', () => {
    vi.useFakeTimers();
    const { container } = render(createElement(JohnPorkAttack, { badgeText: 'CHOMP! 🐷' }));
    expect(screen.getByRole('img', { name: 'CHOMP! 🐷' })).toBeTruthy();
    expect(container.querySelector('canvas')).toBeTruthy();
    cleanup();

    const base = reachDiplomaWithSeed(42);
    const porkRun = {
      ...base,
      gradeState: {
        ...base.gradeState,
        johnPorkAteDiploma: true,
        lastAllowanceEarned: 0,
      },
    };

    render(
      createElement(DiplomaView, {
        run: porkRun,
        language: 'en',
        onContinue: vi.fn(),
      })
    );

    // Reveal all 3 subjects (3 * 95ms)
    act(() => {
      vi.advanceTimersByTime(400);
    });

    expect(screen.getByText('JOHN PORK ATE YOUR DIPLOMA!')).toBeTruthy();
    expect(screen.getByRole('img', { name: 'CHOMP! 🐷' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Repeat Grade 1' })).toBeTruthy();
  });
});

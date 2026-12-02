import { act, cleanup, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DiplomaView } from '../components/DiplomaView';
import { JohnPorkAttack } from '../components/JohnPorkAttack';
import {
  createNewRun,
  gameReducer,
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
  while (state.phase !== 'DIPLOMA') {
    if (state.phase === 'PRE_MINIGAME') {
      state = gameReducer(state, { type: 'START_MINIGAME' });
    } else if (state.phase === 'MINIGAME') {
      const step = state.gradeState.steps[state.gradeState.currentStepIndex];
      if (step && step.type === 'minigame') {
        state = gameReducer(state, {
          type: 'COMPLETE_MINIGAME',
          subject: step.subject,
          score: 90,
        });
      }
    } else if (state.phase === 'MINIGAME_RESULT') {
      state = gameReducer(state, { type: 'CONTINUE_AFTER_MINIGAME' });
    } else if (state.phase === 'SCHOOL_EVENT') {
      state = gameReducer(state, { type: 'CHOOSE_EVENT_OPTION', choiceIndex: 0 });
    } else if (state.phase === 'RECESS_HUSTLE') {
      state = gameReducer(state, {
        type: 'CHOOSE_RECESS_HUSTLE',
        hustleId: 'hustle_skip',
      });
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
      const lastStepIdx = base.gradeState.steps.length - 1;
      const lastStep = base.gradeState.steps[lastStepIdx];
      let nearEnd: RunState = {
        ...base,
        phase: 'RECESS_HUSTLE',
        gradeState: {
          ...base.gradeState,
          currentStepIndex: lastStepIdx,
          subjectGrades: {
            math_early: 8 as const,
            language_early: 8 as const,
            memory_early: 8 as const,
          },
        },
      };
      if (lastStep.type === 'hustle') {
        nearEnd = gameReducer(nearEnd, {
          type: 'CHOOSE_RECESS_HUSTLE',
          hustleId: 'hustle_skip',
        });
      } else {
        nearEnd = {
          ...nearEnd,
          phase: 'MINIGAME_RESULT',
        };
        nearEnd = gameReducer(nearEnd, { type: 'CONTINUE_AFTER_MINIGAME' });
      }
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

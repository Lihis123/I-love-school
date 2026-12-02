import { describe, expect, it } from 'vitest';
import { createNewRun, gameReducer } from '../engine/gameState';
import { loadRunState, saveRunState } from '../engine/storage';

describe('gameState full run simulation', () => {
  it('completes a full Grade 1 through Grade 9 playthrough cleanly with zero repeated events', () => {
    let state = createNewRun(42);
    const seenEvents = new Set<string>();
    let safety = 0;

    while (state.phase !== 'ENDING_REVEAL' && safety < 500) {
      safety++;
      switch (state.phase) {
        case 'GRADE_INTRO':
          state = gameReducer(state, { type: 'BEGIN_GRADE_YEAR' });
          break;
        case 'PRE_MINIGAME':
          state = gameReducer(state, { type: 'START_MINIGAME' });
          break;
        case 'MINIGAME': {
          const step = state.gradeState.steps[state.gradeState.currentStepIndex];
          if (step && step.type === 'minigame') {
            state = gameReducer(state, {
              type: 'COMPLETE_MINIGAME',
              subject: step.subject,
              score: 85,
            });
          }
          break;
        }
        case 'MINIGAME_RESULT':
          state = gameReducer(state, { type: 'CONTINUE_AFTER_MINIGAME' });
          break;
        case 'SCHOOL_EVENT': {
          const step = state.gradeState.steps[state.gradeState.currentStepIndex];
          if (step && step.type === 'event') {
            expect(seenEvents.has(step.eventId)).toBe(false);
            seenEvents.add(step.eventId);
          }
          state = gameReducer(state, { type: 'CHOOSE_EVENT_OPTION', choiceIndex: 0 });
          break;
        }
        case 'EVENT_OUTCOME':
          state = gameReducer(state, { type: 'CONTINUE_AFTER_EVENT' });
          break;
        case 'RECESS_HUSTLE':
          state = gameReducer(state, {
            type: 'CHOOSE_RECESS_HUSTLE',
            hustleId: 'hustle_candy',
          });
          expect(state.phase).toBe('RECESS_OUTCOME');
          break;
        case 'RECESS_OUTCOME':
          state = gameReducer(state, { type: 'CONTINUE_AFTER_RECESS' });
          break;
        case 'DIPLOMA':
          state = gameReducer(state, { type: 'CONTINUE_AFTER_DIPLOMA' });
          break;
        case 'SHOP':
          state = gameReducer(state, { type: 'ADVANCE_TO_NEXT_GRADE' });
          break;
        case 'GRADUATION_DIPLOMA':
          state = gameReducer(state, { type: 'CONTINUE_TO_ENDING_REVEAL' });
          break;
        default:
          break;
      }
    }

    expect(state.phase).toBe('ENDING_REVEAL');
    expect(state.grade).toBe(9);
    expect(state.history.gradeRecords).toHaveLength(9);
    expect(state.finalEndingId).toBeTruthy();
  });

  it('caps grade repeats at 1 per grade and never soft-locks on repeated Summer School failure', () => {
    let state = createNewRun(99);
    state = gameReducer(state, { type: 'BEGIN_GRADE_YEAR' });

    const failGrade = () => {
      while (state.phase !== 'DIPLOMA') {
        if (state.phase === 'PRE_MINIGAME') {
          state = gameReducer(state, { type: 'START_MINIGAME' });
        } else if (state.phase === 'MINIGAME') {
          const step = state.gradeState.steps[state.gradeState.currentStepIndex];
          if (step && step.type === 'minigame') {
            state = gameReducer(state, {
              type: 'COMPLETE_MINIGAME',
              subject: step.subject,
              score: 0,
            });
          }
        } else if (state.phase === 'MINIGAME_RESULT') {
          state = gameReducer(state, { type: 'CONTINUE_AFTER_MINIGAME' });
        } else if (state.phase === 'SCHOOL_EVENT') {
          state = gameReducer(state, { type: 'CHOOSE_EVENT_OPTION', choiceIndex: 0 });
        } else if (state.phase === 'EVENT_OUTCOME') {
          state = gameReducer(state, { type: 'CONTINUE_AFTER_EVENT' });
        } else if (state.phase === 'RECESS_HUSTLE') {
          state = gameReducer(state, {
            type: 'CHOOSE_RECESS_HUSTLE',
            hustleId: 'hustle_skip',
          });
        } else if (state.phase === 'RECESS_OUTCOME') {
          state = gameReducer(state, { type: 'CONTINUE_AFTER_RECESS' });
        }
      }
    };

    failGrade();
    const creditsBeforeFail = state.credits;
    state = gameReducer(state, { type: 'CONTINUE_AFTER_DIPLOMA' });
    expect(state.phase).toBe('SUMMER_SCHOOL');
    state = gameReducer(state, { type: 'RESOLVE_SUMMER_SCHOOL', score: 0 });
    expect(state.phase).toBe('HELD_BACK');
    expect(state.credits).toBe(creditsBeforeFail + 10);
    state = gameReducer(state, { type: 'ACKNOWLEDGE_HELD_BACK' });
    expect(state.grade).toBe(1);

    state = gameReducer(state, { type: 'BEGIN_GRADE_YEAR' });
    failGrade();
    state = gameReducer(state, { type: 'CONTINUE_AFTER_DIPLOMA' });
    expect(state.phase).toBe('SUMMER_SCHOOL');
    state = gameReducer(state, { type: 'RESOLVE_SUMMER_SCHOOL', score: 0 });
    expect(state.phase).toBe('SHOP');
    expect(state.history.gradeRecords[0].mercyPassed).toBe(true);
  });

  it('resets per-lesson confiscation and cheating flags between subjects', () => {
    let state = createNewRun(123);
    state = gameReducer(state, { type: 'BEGIN_GRADE_YEAR' });
    state = {
      ...state,
      gradeState: {
        ...state.gradeState,
        caughtCheating: true,
        caughtCheatingThisLesson: true,
        gearCaughtThisLesson: 'item_calculator',
      },
    };
    state = gameReducer(state, { type: 'START_MINIGAME' });
    expect(state.gradeState.caughtCheating).toBe(true);
    expect(state.gradeState.caughtCheatingThisLesson).toBe(false);
    expect(state.gradeState.gearCaughtThisLesson).toBeUndefined();
  });

  it('persists and restores run state cleanly in localStorage', () => {
    const run = createNewRun(777);
    saveRunState(run);
    const loaded = loadRunState();
    expect(loaded).toEqual(run);
  });
});

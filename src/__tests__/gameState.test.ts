import { describe, expect, it } from 'vitest';
import { createNewRun, gameReducer } from '../engine/gameState';
import { loadRunState, saveRunState } from '../engine/storage';

describe('gameState full run simulation', () => {
  it('completes a full Grade 1 through Grade 9 playthrough cleanly with zero repeated events and each game played 3 times', () => {
    let state = createNewRun(42);
    const seenEvents = new Set<string>();
    const subjectCounts: Record<string, number> = {};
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
            subjectCounts[step.subject] = (subjectCounts[step.subject] ?? 0) + 1;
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
          expect(state.phase).not.toBe('EVENT_OUTCOME');
          break;
        }
        case 'RECESS_HUSTLE':
          state = gameReducer(state, {
            type: 'CHOOSE_RECESS_HUSTLE',
            hustleId: 'recess_hangout',
          });
          expect(state.phase).not.toBe('RECESS_OUTCOME');
          break;
        case 'DIPLOMA':
          state = gameReducer(state, { type: 'CONTINUE_AFTER_DIPLOMA' });
          break;
        case 'SHOP':
          expect(state.gradeState.shopOffers).toHaveLength(3);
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
    expect(state.finalEndingId).not.toBe('ending_crypto_hustler');
    // Every single one of the 9 games played exactly 3 times
    expect(Object.keys(subjectCounts)).toHaveLength(9);
    for (const count of Object.values(subjectCounts)) {
      expect(count).toBe(3);
    }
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
    expect(state.credits).toBe(creditsBeforeFail + 5);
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

  it('applies seating choices, universal recess actions, and double-down hustles', () => {
    let run = createNewRun(321);
    run = gameReducer(run, { type: 'SET_SEATING', seating: 'front' });
    expect(run.gradeState.seating).toBe('front');
    run = gameReducer(run, { type: 'BEGIN_GRADE_YEAR' });
    expect(run.teacherRep).toBe(53);

    run = { ...run, pendingCrash: { timeMultiplier: 0.85, zoneMultiplier: 0.85 } };
    run = gameReducer(run, { type: 'CHOOSE_RECESS_HUSTLE', hustleId: 'recess_hangout' });
    expect(run.pendingCrash).toBeNull();
    expect(run.gradeState.lastHustleOutcome?.clearsCrash).toBe(true);

    run = gameReducer(run, { type: 'CHOOSE_RECESS_HUSTLE', hustleId: 'recess_study' });
    expect(run.activeBoostNext?.itemId).toBe('recess_study');
    expect(run.activeBoostNext?.crashTimeMultiplier).toBe(1);

    let foundDouble = false;
    for (let s = 1; s <= 40 && !foundDouble; s++) {
      let r = createNewRun(s);
      r = gameReducer(r, { type: 'CHOOSE_RECESS_HUSTLE', hustleId: 'hustle_homework' });
      if (r.gradeState.lastHustleOutcome?.canDoubleDown) {
        foundDouble = true;
        const doubled = gameReducer(r, { type: 'DOUBLE_DOWN_HUSTLE' });
        expect(doubled.gradeState.lastHustleOutcome?.doubledDown).toBe(true);
        expect(doubled.gradeState.lastHustleOutcome?.canDoubleDown).toBe(false);
      }
    }
    expect(foundDouble).toBe(true);
  });

  it('awards pop_quiz bonus credits and tracks classroom interrupts', () => {
    let run = createNewRun(555);
    run = {
      ...run,
      gradeState: {
        ...run.gradeState,
        steps: [{ type: 'minigame', subject: 'math_early', mutator: 'pop_quiz' }],
        currentStepIndex: 0,
      },
    };
    const startCredits = run.credits;
    run = gameReducer(run, { type: 'APPLY_CLASSROOM_INTERRUPT', choice: 'peek' });
    expect(run.classRep).toBe(54);
    expect(run.teacherRep).toBe(48);

    run = gameReducer(run, { type: 'COMPLETE_MINIGAME', subject: 'math_early', score: 85 });
    expect(run.credits).toBe(startCredits + 6);
    expect(run.gradeState.lastMiniGameResult?.mutatorBonusCredits).toBe(6);
  });

  it('preserves stronger Energy Drink boost when cramming at recess and rolls back totalCreditsEarned on double-down bust', () => {
    let run = createNewRun(900);
    run = {
      ...run,
      consumables: ['item_energy_drink'],
    };
    run = gameReducer(run, { type: 'USE_CONSUMABLE', itemId: 'item_energy_drink' });
    expect(run.activeBoostNext?.timeMultiplier).toBeCloseTo(1.2);

    run = gameReducer(run, { type: 'CHOOSE_RECESS_HUSTLE', hustleId: 'recess_study' });
    expect(run.activeBoostNext?.timeMultiplier).toBeCloseTo(1.2);

    let verifiedBustRollback = false;
    for (let s = 1; s <= 100 && !verifiedBustRollback; s++) {
      let r = createNewRun(s);
      const beforeTotal = r.totalCreditsEarned;
      r = gameReducer(r, { type: 'CHOOSE_RECESS_HUSTLE', hustleId: 'hustle_homework' });
      if (r.gradeState.lastHustleOutcome?.canDoubleDown) {
        const afterBust = gameReducer(r, { type: 'DOUBLE_DOWN_HUSTLE' });
        if (afterBust.gradeState.lastHustleOutcome?.busted) {
          verifiedBustRollback = true;
          expect(afterBust.totalCreditsEarned).toBe(beforeTotal);
          expect(afterBust.gradeState.hustledThisGrade).toBe(false);
          expect(afterBust.history.hustlesSucceeded).toBe(0);
        }
      }
    }
    expect(verifiedBustRollback).toBe(true);
  });
});

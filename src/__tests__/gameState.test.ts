import { describe, expect, it } from 'vitest';
import {
  createNewRun,
  gameReducer,
  getScheduledTargetDestination,
} from '../engine/gameState';
import { loadRunState, saveRunState } from '../engine/storage';

describe('gameState full RunState v3 simulation', () => {
  it('completes a full Grade 1 through Grade 9 playthrough (5 classes + recess + lunch per grade) with zero repeated events', () => {
    let state = createNewRun(42);
    const seenEvents = new Set<string>();
    const subjectCounts: Record<string, number> = {};
    let safety = 0;

    while (state.phase !== 'ENDING_REVEAL' && safety < 1500) {
      safety++;
      switch (state.phase) {
        case 'GRADE_INTRO':
          state = gameReducer(state, { type: 'BEGIN_GRADE_YEAR' });
          break;
        case 'CAMPUS_ROAM': {
          const period = state.gradeState.campus.period;
          if (period === 'RECESS') {
            state = gameReducer(state, { type: 'ENTER_ROOM', roomId: 'recess_yard' });
            if (state.phase === 'ROOM_VIEW') {
              state = gameReducer(state, { type: 'EXPIRE_PERIOD_BELL' });
            }
          } else if (period === 'LUNCH') {
            state = gameReducer(state, { type: 'ENTER_ROOM', roomId: 'cafeteria' });
            if (state.phase === 'ROOM_VIEW') {
              state = gameReducer(state, {
                type: 'TRIGGER_ROOM_HOTSPOT',
                actionId: 'cafeteria_eat_lunch',
              });
              state = gameReducer(state, { type: 'EXPIRE_PERIOD_BELL' });
            }
          } else if (period === 'DISMISSAL') {
            state = gameReducer(state, { type: 'ENTER_ROOM', roomId: 'auditorium_ceremony' });
          } else {
            const target = getScheduledTargetDestination(state);
            state = gameReducer(state, { type: 'ENTER_ROOM', roomId: target });
          }
          break;
        }
        case 'ROOM_VIEW': {
          const period = state.gradeState.campus.period;
          if (period === 'RECESS') {
            state = gameReducer(state, { type: 'EXPIRE_PERIOD_BELL' });
          } else if (period === 'LUNCH') {
            state = gameReducer(state, {
              type: 'TRIGGER_ROOM_HOTSPOT',
              actionId: 'cafeteria_eat_lunch',
            });
            state = gameReducer(state, { type: 'EXPIRE_PERIOD_BELL' });
          } else {
            state = gameReducer(state, { type: 'EXIT_ROOM' });
          }
          break;
        }
        case 'PRE_MINIGAME':
          state = gameReducer(state, { type: 'START_MINIGAME' });
          break;
        case 'MINIGAME': {
          const cls =
            state.gradeState.campus.scheduledClasses[state.gradeState.campus.activeClassIndex];
          if (cls) {
            subjectCounts[cls.subject] = (subjectCounts[cls.subject] ?? 0) + 1;
            state = gameReducer(state, {
              type: 'COMPLETE_MINIGAME',
              subject: cls.subject,
              score: 85,
            });
          }
          break;
        }
        case 'MINIGAME_RESULT':
          state = gameReducer(state, { type: 'CONTINUE_AFTER_MINIGAME' });
          break;
        case 'SCHOOL_EVENT': {
          const eid = state.gradeState.campus.pendingEventId;
          if (eid) {
            expect(seenEvents.has(eid)).toBe(false);
            seenEvents.add(eid);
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
          break;
        case 'DIPLOMA':
          state = gameReducer(state, { type: 'CONTINUE_AFTER_DIPLOMA' });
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
    expect(Object.keys(subjectCounts)).toHaveLength(9);
    // 5 classes per grade * 9 grades = 45 exams total
    const totalExams = Object.values(subjectCounts).reduce((a, b) => a + b, 0);
    expect(totalExams).toBeGreaterThanOrEqual(45);
  });

  it('caps grade repeats at 1 per grade and never soft-locks on repeated Summer School failure', () => {
    let state = createNewRun(99);
    state = gameReducer(state, { type: 'BEGIN_GRADE_YEAR' });

    const failGrade = () => {
      let guard = 0;
      while (state.phase !== 'DIPLOMA' && guard < 200) {
        guard++;
        if (state.phase === 'CAMPUS_ROAM') {
          const period = state.gradeState.campus.period;
          if (period === 'RECESS' || period === 'LUNCH') {
            state = gameReducer(state, { type: 'EXPIRE_PERIOD_BELL' });
          } else if (period === 'DISMISSAL') {
            state = gameReducer(state, { type: 'GO_TO_DIPLOMA_DIRECT' });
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
              score: 0,
            });
          }
        } else if (state.phase === 'MINIGAME_RESULT') {
          state = gameReducer(state, { type: 'CONTINUE_AFTER_MINIGAME' });
        } else if (state.phase === 'SCHOOL_EVENT') {
          state = gameReducer(state, { type: 'CHOOSE_EVENT_OPTION', choiceIndex: 0 });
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
    // Advances straight to Grade 2 with mercy pass
    expect(state.grade).toBe(2);
    expect(state.phase).toBe('GRADE_INTRO');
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

  it('persists and restores RunState v3 cleanly in localStorage', () => {
    const run = createNewRun(777);
    saveRunState(run);
    const loaded = loadRunState();
    expect(loaded).toEqual(run);
  });

  it('supports universal recess actions (once per grade) and double-down hustles from Recess Yard', () => {
    let run = createNewRun(321);
    run = gameReducer(run, { type: 'BEGIN_GRADE_YEAR' });
    run = { ...run, pendingCrash: { timeMultiplier: 0.85, zoneMultiplier: 0.85 } };
    run = gameReducer(run, { type: 'CHOOSE_RECESS_HUSTLE', hustleId: 'recess_hangout' });
    expect(run.pendingCrash).toBeNull();
    expect(run.gradeState.lastHustleOutcome?.clearsCrash).toBe(true);
    expect(run.gradeState.campus.recessUsedThisGrade).toBe(true);

    // Selecting a second recess option in the same grade is blocked
    const secondTry = gameReducer(run, { type: 'CHOOSE_RECESS_HUSTLE', hustleId: 'recess_study' });
    expect(secondTry).toBe(run);
    const reopenTry = gameReducer(run, { type: 'OPEN_RECESS_HUSTLE' });
    expect(reopenTry).toBe(run);

    let studyRun = gameReducer(createNewRun(321), { type: 'BEGIN_GRADE_YEAR' });
    studyRun = gameReducer(studyRun, { type: 'CHOOSE_RECESS_HUSTLE', hustleId: 'recess_study' });
    expect(studyRun.activeBoostNext?.itemId).toBe('recess_study');
    expect(studyRun.activeBoostNext?.crashTimeMultiplier).toBe(1);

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
        campus: {
          ...run.gradeState.campus,
          activeClassIndex: 0,
          scheduledClasses: [
            {
              slotIndex: 0,
              subject: 'math_early',
              roomId: 'classroom_desk',
              mutator: 'pop_quiz',
              completed: false,
            },
            ...run.gradeState.campus.scheduledClasses.slice(1),
          ],
        },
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

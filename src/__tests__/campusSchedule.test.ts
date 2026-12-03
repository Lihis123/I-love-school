import { describe, expect, it } from 'vitest';
import { computeMiniGameModifiers } from '../engine/economy';
import { createNewRun, gameReducer, getScheduledTargetDestination } from '../engine/gameState';
import { getActiveSubjects } from '../engine/grading';
import { generateFiveClassSchedule, rollRandomSeating } from '../engine/schedule';
import type { GradeLevel, RunState } from '../engine/types';

describe('5-class schedule, random seating & tardy penalties', () => {
  it('generates 5 classes covering all 3 core subjects in every grade 1-9', () => {
    const grades: GradeLevel[] = [1, 2, 3, 4, 5, 6, 7, 8, 9];
    for (const grade of grades) {
      const { scheduledClasses } = generateFiveClassSchedule(grade, grade * 97);
      expect(scheduledClasses).toHaveLength(5);
      const active = getActiveSubjects(grade);
      for (const sub of active) {
        expect(scheduledClasses.some((c) => c.subject === sub)).toBe(true);
      }
    }
  });

  it('rolls varied random seating positions deterministically without manual selection', () => {
    const seen = new Set<string>();
    let seed = 1;
    for (let i = 0; i < 40; i++) {
      const res = rollRandomSeating(seed);
      seen.add(res.seating);
      seed = res.nextSeed;
    }
    expect(seen.has('front')).toBe(true);
    expect(seen.has('middle')).toBe(true);
    expect(seen.has('back')).toBe(true);
  });

  it('applies tardy penalties when passing period bell expires outside class (front seat, -8 Teacher Rep, -10% timer, 2nd tardy -1 behavior)', () => {
    let state = createNewRun(123);
    state = gameReducer(state, { type: 'BEGIN_GRADE_YEAR' });
    expect(state.phase).toBe('CAMPUS_ROAM');
    expect(state.gradeState.campus.period).toBe('PASSING_1');

    const startRep = state.teacherRep;
    // Bell expires before player reaches Class 1
    state = gameReducer(state, { type: 'EXPIRE_PERIOD_BELL' });
    expect(state.phase).toBe('MINIGAME');
    expect(state.gradeState.seating).toBe('front');
    expect(state.teacherRep).toBe(startRep - 8);
    expect(state.gradeState.campus.tardyPenaltyActive).toBe(true);
    expect(state.gradeState.campus.tardiesThisGrade).toBe(1);
    expect(state.gradeState.behaviorDelta).toBe(0);

    const cls1 = state.gradeState.campus.scheduledClasses[0];
    const mods = computeMiniGameModifiers(state, cls1.subject, cls1.mutator);
    const baseMods = computeMiniGameModifiers(
      {
        ...state,
        gradeState: {
          ...state.gradeState,
          seating: 'middle',
          campus: { ...state.gradeState.campus, tardyPenaltyActive: false },
        },
      },
      cls1.subject,
      cls1.mutator
    );
    expect(mods.timeMultiplier).toBeCloseTo(baseMods.timeMultiplier * 0.9, 5);

    state = gameReducer(state, { type: 'COMPLETE_MINIGAME', subject: cls1.subject, score: 75 });
    state = gameReducer(state, { type: 'CONTINUE_AFTER_MINIGAME' });
    expect(state.gradeState.campus.period).toBe('PASSING_2');

    // Second tardy in same grade also drops Behavior by 1
    state = gameReducer(state, { type: 'EXPIRE_PERIOD_BELL' });
    expect(state.gradeState.campus.tardiesThisGrade).toBe(2);
    expect(state.gradeState.behaviorDelta).toBe(-1);
  });

  it('averages multiple scores when a subject occurs twice in the same 5-class grade', () => {
    let state = createNewRun(42);
    state = gameReducer(state, { type: 'BEGIN_GRADE_YEAR' });

    const targetSub = state.gradeState.campus.scheduledClasses[0].subject;
    // Complete first occurrence with 95, second with 55 -> avg 75 (Grade 8)
    state = gameReducer(state, { type: 'COMPLETE_MINIGAME', subject: targetSub, score: 95 });
    expect(state.gradeState.subjectScores[targetSub]).toBe(95);
    expect(state.gradeState.subjectGrades[targetSub]).toBe(10);

    state = gameReducer(state, { type: 'COMPLETE_MINIGAME', subject: targetSub, score: 55 });
    expect(state.gradeState.subjectScores[targetSub]).toBe(75);
    expect(state.gradeState.subjectGrades[targetSub]).toBe(8);
  });

  it('routes scheduled destinations across Passing, Recess, Lunch, and Dismissal', () => {
    let state = createNewRun(77);
    state = gameReducer(state, { type: 'BEGIN_GRADE_YEAR' });
    expect(getScheduledTargetDestination(state)).toBe(
      state.gradeState.campus.scheduledClasses[0].roomId
    );
    state = {
      ...state,
      gradeState: {
        ...state.gradeState,
        campus: { ...state.gradeState.campus, period: 'RECESS' },
      },
    };
    expect(getScheduledTargetDestination(state)).toBe('recess_yard');

    state = {
      ...state,
      gradeState: {
        ...state.gradeState,
        campus: { ...state.gradeState.campus, period: 'LUNCH' },
      },
    };
    expect(getScheduledTargetDestination(state)).toBe('cafeteria');

    state = {
      ...state,
      gradeState: {
        ...state.gradeState,
        campus: { ...state.gradeState.campus, period: 'DISMISSAL' },
      },
    };
    expect(getScheduledTargetDestination(state)).toBe('auditorium_ceremony');
  });

  it('marks LUNCH and RECESS done and advances to the next period when exiting the required room', () => {
    let base = gameReducer(createNewRun(77), { type: 'BEGIN_GRADE_YEAR' });
    base = {
      ...base,
      gradeState: {
        ...base.gradeState,
        campus: {
          ...base.gradeState.campus,
          reactiveEventFiredThisBreak: true,
        },
      },
    };

    // 1. During RECESS: visiting a non-required room keeps RECESS active; exiting recess_yard moves on to PASSING_3 (Class 3)
    let recessState: RunState = {
      ...base,
      gradeState: {
        ...base.gradeState,
        campus: {
          ...base.gradeState.campus,
          period: 'RECESS',
          periodDurationMs: 28000,
          periodRemainingMs: 20000,
          activeClassIndex: 2,
        },
      },
    };
    recessState = gameReducer(recessState, {
      type: 'ENTER_ROOM',
      roomId: 'library_study',
      periodRemainingMs: 18000,
    });
    recessState = gameReducer(recessState, {
      type: 'EXIT_ROOM',
      periodRemainingMs: 17000,
    });
    expect(recessState.gradeState.campus.period).toBe('RECESS');
    expect(getScheduledTargetDestination(recessState)).toBe('recess_yard');
    expect(recessState.gradeState.campus.periodRemainingMs).toBe(17000);

    recessState = gameReducer(recessState, {
      type: 'ENTER_ROOM',
      roomId: 'recess_yard',
      periodRemainingMs: 14000,
    });
    recessState = gameReducer(recessState, {
      type: 'EXIT_ROOM',
      periodRemainingMs: 12000,
    });
    expect(recessState.phase).toBe('CAMPUS_ROAM');
    expect(recessState.gradeState.campus.period).toBe('PASSING_3');
    expect(getScheduledTargetDestination(recessState)).toBe(
      recessState.gradeState.campus.scheduledClasses[2].roomId
    );

    // 2. During LUNCH: visiting a non-required room keeps LUNCH active; exiting cafeteria after eating moves on to PASSING_4 (Class 4)
    let lunchState: RunState = {
      ...base,
      gradeState: {
        ...base.gradeState,
        campus: {
          ...base.gradeState.campus,
          period: 'LUNCH',
          periodDurationMs: 28000,
          periodRemainingMs: 24000,
          activeClassIndex: 3,
        },
      },
    };
    lunchState = gameReducer(lunchState, {
      type: 'ENTER_ROOM',
      roomId: 'kiosk_shop',
      periodRemainingMs: 21000,
    });
    lunchState = gameReducer(lunchState, {
      type: 'EXIT_ROOM',
      periodRemainingMs: 19000,
    });
    expect(lunchState.gradeState.campus.period).toBe('LUNCH');
    expect(getScheduledTargetDestination(lunchState)).toBe('cafeteria');

    lunchState = gameReducer(lunchState, {
      type: 'ENTER_ROOM',
      roomId: 'cafeteria',
      periodRemainingMs: 16000,
    });
    lunchState = gameReducer(lunchState, {
      type: 'TRIGGER_ROOM_HOTSPOT',
      actionId: 'cafeteria_eat_lunch',
      periodRemainingMs: 16000,
    });
    lunchState = gameReducer(lunchState, {
      type: 'EXIT_ROOM',
      periodRemainingMs: 12500,
    });
    expect(lunchState.phase).toBe('CAMPUS_ROAM');
    expect(lunchState.gradeState.campus.period).toBe('PASSING_4');
    expect(lunchState.gradeState.campus.hungryDebuff).toBe(false);
    expect(lunchState.history.lunchesEaten).toBe(1);
    expect(getScheduledTargetDestination(lunchState)).toBe(
      lunchState.gradeState.campus.scheduledClasses[3].roomId
    );

    // 3. Exiting cafeteria during LUNCH without eating also moves on to PASSING_4 (no longer requiring cafeteria) and applies hungryDebuff
    let skippedLunchState: RunState = {
      ...base,
      gradeState: {
        ...base.gradeState,
        campus: {
          ...base.gradeState.campus,
          period: 'LUNCH',
          periodDurationMs: 28000,
          periodRemainingMs: 24000,
          activeClassIndex: 3,
        },
      },
    };
    skippedLunchState = gameReducer(skippedLunchState, {
      type: 'ENTER_ROOM',
      roomId: 'cafeteria',
      periodRemainingMs: 20000,
    });
    skippedLunchState = gameReducer(skippedLunchState, {
      type: 'EXIT_ROOM',
      periodRemainingMs: 18000,
    });
    expect(skippedLunchState.gradeState.campus.period).toBe('PASSING_4');
    expect(skippedLunchState.gradeState.campus.hungryDebuff).toBe(true);
    expect(skippedLunchState.history.lunchesSkipped).toBe(1);
    expect(getScheduledTargetDestination(skippedLunchState)).toBe(
      skippedLunchState.gradeState.campus.scheduledClasses[3].roomId
    );
  });
});

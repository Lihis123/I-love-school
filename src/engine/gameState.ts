import {
  calculateDiplomaAllowance,
  getMaxConsumables,
  getShopItem,
  isSocialConsumable,
  resolveRecessHustle,
  rollCalculatorConfiscation,
  rollCandyConfiscation,
  rollCheatCatch,
} from './economy';
import { buildRunSummary, matchEnding } from './endingMatcher';
import {
  bumpFailedGradesToFive,
  calculateBehaviorGrade,
  calculateGPA,
  clamp,
  getActiveSubjects,
  getFailedSubjects,
  scoreToGrade,
  shouldTriggerSummerSchool,
} from './grading';
import { randomInt } from './prng';
import { generateGradeSchedule, getEventById } from './schedule';
import type {
  ConsumableItemId,
  CurrentGradeState,
  GearItemId,
  GradeLevel,
  GradeRecord,
  GradeStep,
  HustleId,
  RunState,
  ShopItemId,
  SubjectId,
} from './types';

function createEmptyItemCounts(): Record<ShopItemId, number> {
  return {
    item_calculator: 0,
    item_sneakers: 0,
    item_study_guide: 0,
    item_backpack: 0,
    item_energy_drink: 0,
    item_cheat_sheet: 0,
    item_apple: 0,
    item_candy: 0,
  };
}

function createGradeState(steps: GradeStep[]): CurrentGradeState {
  return {
    steps,
    currentStepIndex: 0,
    subjectScores: {},
    subjectGrades: {},
    behaviorDelta: 0,
    caughtCheating: false,
    cheatUsedThisGrade: false,
    calculatorCaughtThisGrade: false,
  };
}

export function createNewRun(seed = Date.now()): RunState {
  const { steps, nextSeed } = generateGradeSchedule(1, [], 0, seed);
  const newEventIds = steps
    .filter((s): s is { type: 'event'; eventId: string } => s.type === 'event')
    .map((s) => s.eventId);

  return {
    version: 1,
    rngSeed: nextSeed,
    grade: 1,
    phase: 'GRADE_INTRO',
    credits: 10,
    totalCreditsEarned: 0,
    teacherRep: 50,
    classRep: 50,
    ownedGear: [],
    consumables: [],
    calculatorEnabled: true,
    itemUseCounts: createEmptyItemCounts(),
    energyDrinkActiveNext: false,
    pendingSugarCrash: false,
    gradeState: createGradeState(steps),
    history: {
      gradeRecords: [],
      seenEventIds: newEventIds,
      repeatedGrades: [],
      timesCaughtCheating: 0,
      cheatSheetsUsed: 0,
      energyDrinksConsumed: 0,
    },
  };
}

export type GameAction =
  | { type: 'BEGIN_GRADE_YEAR' }
  | { type: 'TOGGLE_CALCULATOR' }
  | { type: 'USE_CONSUMABLE'; itemId: ConsumableItemId }
  | { type: 'START_MINIGAME' }
  | { type: 'USE_CHEAT_SHEET_IN_GAME' }
  | { type: 'COMPLETE_MINIGAME'; subject: SubjectId; score: number }
  | { type: 'CONTINUE_AFTER_MINIGAME' }
  | { type: 'CHOOSE_EVENT_OPTION'; choiceIndex: number }
  | { type: 'CONTINUE_AFTER_EVENT' }
  | { type: 'CHOOSE_RECESS_HUSTLE'; hustleId: HustleId }
  | { type: 'CONTINUE_AFTER_DIPLOMA' }
  | { type: 'RESOLVE_SUMMER_SCHOOL'; score: number }
  | { type: 'ACKNOWLEDGE_HELD_BACK' }
  | { type: 'BUY_SHOP_ITEM'; itemId: ShopItemId }
  | { type: 'ADVANCE_TO_NEXT_GRADE' }
  | { type: 'CONTINUE_TO_ENDING_REVEAL' };

function advanceFromStep(state: RunState, nextIndex: number): RunState {
  const steps = state.gradeState.steps;
  if (nextIndex < steps.length) {
    const nextStep = steps[nextIndex];
    if (nextStep.type === 'minigame') {
      return {
        ...state,
        phase: 'PRE_MINIGAME',
        gradeState: { ...state.gradeState, currentStepIndex: nextIndex },
      };
    }
    if (nextStep.type === 'event') {
      return {
        ...state,
        phase: 'SCHOOL_EVENT',
        gradeState: { ...state.gradeState, currentStepIndex: nextIndex },
      };
    }
    // Recess hustle step: auto-skip if classRep < 55
    if (state.classRep < 55) {
      return advanceFromStep(state, nextIndex + 1);
    }
    return {
      ...state,
      phase: 'RECESS_HUSTLE',
      gradeState: { ...state.gradeState, currentStepIndex: nextIndex },
    };
  }

  // End of grade: calculate diploma
  const activeSubjects = getActiveSubjects(state.grade);
  const gpa = calculateGPA(state.gradeState.subjectGrades, activeSubjects);
  const behaviorGrade = calculateBehaviorGrade(
    state.teacherRep,
    state.gradeState.behaviorDelta,
    state.gradeState.caughtCheating
  );
  const needsSummer = shouldTriggerSummerSchool(
    state.gradeState.subjectGrades,
    activeSubjects,
    behaviorGrade,
    gpa
  );

  const failed = getFailedSubjects(state.gradeState.subjectGrades, activeSubjects);
  let nextSeed = state.rngSeed;
  let summerSubject: SubjectId | undefined;
  if (needsSummer && failed.length > 0) {
    const r = randomInt(nextSeed, 0, failed.length - 1);
    nextSeed = r.nextSeed;
    summerSubject = failed[r.value];
  }

  const allowance = needsSummer ? 0 : calculateDiplomaAllowance(gpa, state.teacherRep);

  return {
    ...state,
    rngSeed: nextSeed,
    phase: 'DIPLOMA',
    gradeState: {
      ...state.gradeState,
      currentStepIndex: nextIndex,
      summerSchoolSubject: summerSubject,
      lastAllowanceEarned: allowance,
    },
  };
}

function finalizePassingGrade(state: RunState, mercyPassed: boolean): RunState {
  const activeSubjects = getActiveSubjects(state.grade);
  const finalGrades = mercyPassed
    ? bumpFailedGradesToFive(state.gradeState.subjectGrades, activeSubjects)
    : state.gradeState.subjectGrades;
  const gpa = calculateGPA(finalGrades, activeSubjects);
  const behaviorGrade = calculateBehaviorGrade(
    state.teacherRep,
    state.gradeState.behaviorDelta,
    state.gradeState.caughtCheating
  );
  const allowance = calculateDiplomaAllowance(gpa, state.teacherRep);

  const record: GradeRecord = {
    grade: state.grade,
    subjectGrades: { ...finalGrades },
    behaviorGrade,
    gpa,
    allowanceEarned: allowance,
    caughtCheating: state.gradeState.caughtCheating,
    mercyPassed,
  };

  const nextPhase = state.grade === 9 ? 'GRADUATION_DIPLOMA' : 'SHOP';

  return {
    ...state,
    phase: nextPhase,
    credits: state.credits + allowance,
    totalCreditsEarned: state.totalCreditsEarned + allowance,
    gradeState: {
      ...state.gradeState,
      subjectGrades: finalGrades,
      mercyPassed,
      lastAllowanceEarned: allowance,
    },
    history: {
      ...state.history,
      gradeRecords: [...state.history.gradeRecords, record],
    },
  };
}

function setupGradeState(state: RunState, targetGrade: GradeLevel): RunState {
  const { steps, nextSeed } = generateGradeSchedule(
    targetGrade,
    state.history.seenEventIds,
    state.history.repeatedGrades.length,
    state.rngSeed
  );
  const newEvents = steps
    .filter((s): s is { type: 'event'; eventId: string } => s.type === 'event')
    .map((s) => s.eventId);

  return {
    ...state,
    rngSeed: nextSeed,
    grade: targetGrade,
    phase: 'GRADE_INTRO',
    gradeState: createGradeState(steps),
    history: {
      ...state.history,
      seenEventIds: [...state.history.seenEventIds, ...newEvents],
    },
  };
}

export function gameReducer(state: RunState, action: GameAction): RunState {
  switch (action.type) {
    case 'BEGIN_GRADE_YEAR': {
      return advanceFromStep(state, 0);
    }

    case 'TOGGLE_CALCULATOR': {
      if (!state.ownedGear.includes('item_calculator')) return state;
      return {
        ...state,
        calculatorEnabled: !state.calculatorEnabled,
      };
    }

    case 'USE_CONSUMABLE': {
      const idx = state.consumables.indexOf(action.itemId);
      if (idx === -1) return state;

      const nextConsumables = [...state.consumables];
      nextConsumables.splice(idx, 1);

      const nextCounts = {
        ...state.itemUseCounts,
        [action.itemId]: (state.itemUseCounts[action.itemId] ?? 0) + 1,
      };

      if (action.itemId === 'item_energy_drink') {
        if (state.energyDrinkActiveNext) return state;
        return {
          ...state,
          consumables: nextConsumables,
          itemUseCounts: nextCounts,
          energyDrinkActiveNext: true,
          gradeState: {
            ...state.gradeState,
            behaviorDelta: state.gradeState.behaviorDelta - 1,
          },
          history: {
            ...state.history,
            energyDrinksConsumed: state.history.energyDrinksConsumed + 1,
          },
        };
      }

      if (action.itemId === 'item_apple') {
        return {
          ...state,
          consumables: nextConsumables,
          itemUseCounts: nextCounts,
          teacherRep: clamp(state.teacherRep + 15, 0, 100),
          classRep: clamp(state.classRep - 10, 0, 100),
        };
      }

      if (action.itemId === 'item_candy') {
        const roll = rollCandyConfiscation(state.rngSeed);
        return {
          ...state,
          rngSeed: roll.nextSeed,
          consumables: nextConsumables,
          itemUseCounts: nextCounts,
          classRep: clamp(state.classRep + 15, 0, 100),
          teacherRep: roll.caught
            ? clamp(state.teacherRep - 5, 0, 100)
            : state.teacherRep,
        };
      }

      return state;
    }

    case 'START_MINIGAME': {
      const step = state.gradeState.steps[state.gradeState.currentStepIndex];
      if (!step || step.type !== 'minigame') return state;

      let nextSeed = state.rngSeed;
      let teacherRep = state.teacherRep;
      let behaviorDelta = state.gradeState.behaviorDelta;
      let calculatorCaught = false;

      if (
        step.subject === 'math' &&
        state.ownedGear.includes('item_calculator') &&
        (state.grade >= 5 || state.calculatorEnabled)
      ) {
        const roll = rollCalculatorConfiscation(state.grade, nextSeed);
        nextSeed = roll.nextSeed;
        if (roll.caught) {
          calculatorCaught = true;
          teacherRep = clamp(teacherRep - 15, 0, 100);
          behaviorDelta -= 1;
        }
      }

      return {
        ...state,
        rngSeed: nextSeed,
        phase: 'MINIGAME',
        teacherRep,
        gradeState: {
          ...state.gradeState,
          behaviorDelta,
          calculatorCaughtThisGrade:
            state.gradeState.calculatorCaughtThisGrade || calculatorCaught,
        },
      };
    }

    case 'USE_CHEAT_SHEET_IN_GAME': {
      const idx = state.consumables.indexOf('item_cheat_sheet');
      if (idx === -1) return state;

      const nextConsumables = [...state.consumables];
      nextConsumables.splice(idx, 1);

      const roll = rollCheatCatch(state.teacherRep, state.rngSeed);
      const nextCounts = {
        ...state.itemUseCounts,
        item_cheat_sheet: (state.itemUseCounts.item_cheat_sheet ?? 0) + 1,
      };

      if (roll.caught) {
        return {
          ...state,
          rngSeed: roll.nextSeed,
          consumables: nextConsumables,
          itemUseCounts: nextCounts,
          teacherRep: clamp(state.teacherRep - 25, 0, 100),
          gradeState: {
            ...state.gradeState,
            caughtCheating: true,
            cheatUsedThisGrade: true,
          },
          history: {
            ...state.history,
            cheatSheetsUsed: state.history.cheatSheetsUsed + 1,
            timesCaughtCheating: state.history.timesCaughtCheating + 1,
          },
        };
      }

      return {
        ...state,
        rngSeed: roll.nextSeed,
        consumables: nextConsumables,
        itemUseCounts: nextCounts,
        gradeState: {
          ...state.gradeState,
          cheatUsedThisGrade: true,
        },
        history: {
          ...state.history,
          cheatSheetsUsed: state.history.cheatSheetsUsed + 1,
        },
      };
    }

    case 'COMPLETE_MINIGAME': {
      const clampedScore = clamp(Math.round(action.score), 0, 100);
      const gradeVal = scoreToGrade(clampedScore);

      // Energy drink consumed now triggers sugar crash on the next mini-game
      const nextPendingCrash = state.energyDrinkActiveNext;

      return {
        ...state,
        phase: 'MINIGAME_RESULT',
        energyDrinkActiveNext: false,
        pendingSugarCrash: nextPendingCrash,
        gradeState: {
          ...state.gradeState,
          subjectScores: {
            ...state.gradeState.subjectScores,
            [action.subject]: clampedScore,
          },
          subjectGrades: {
            ...state.gradeState.subjectGrades,
            [action.subject]: gradeVal,
          },
          lastMiniGameResult: {
            subject: action.subject,
            rawScore: clampedScore,
            grade: gradeVal,
            wasCaughtCheating: state.gradeState.caughtCheating,
            calculatorCaught: state.gradeState.calculatorCaughtThisGrade,
          },
        },
      };
    }

    case 'CONTINUE_AFTER_MINIGAME': {
      return advanceFromStep(state, state.gradeState.currentStepIndex + 1);
    }

    case 'CHOOSE_EVENT_OPTION': {
      const step = state.gradeState.steps[state.gradeState.currentStepIndex];
      if (!step || step.type !== 'event') return state;
      const evt = getEventById(step.eventId);
      const choice = evt.choices[action.choiceIndex] ?? evt.choices[0];

      const nextCredits = Math.max(0, state.credits + choice.creditsDelta);
      const positiveCredits = choice.creditsDelta > 0 ? choice.creditsDelta : 0;

      return {
        ...state,
        phase: 'EVENT_OUTCOME',
        credits: nextCredits,
        totalCreditsEarned: state.totalCreditsEarned + positiveCredits,
        teacherRep: clamp(state.teacherRep + choice.teacherRepDelta, 0, 100),
        classRep: clamp(state.classRep + choice.classRepDelta, 0, 100),
        gradeState: {
          ...state.gradeState,
          behaviorDelta: state.gradeState.behaviorDelta + choice.behaviorDelta,
          lastEventOutcome: {
            eventId: step.eventId,
            choiceIndex: action.choiceIndex,
            teacherRepDelta: choice.teacherRepDelta,
            classRepDelta: choice.classRepDelta,
            behaviorDelta: choice.behaviorDelta,
            creditsDelta: choice.creditsDelta,
          },
        },
      };
    }

    case 'CONTINUE_AFTER_EVENT': {
      return advanceFromStep(state, state.gradeState.currentStepIndex + 1);
    }

    case 'CHOOSE_RECESS_HUSTLE': {
      const { outcome, nextSeed } = resolveRecessHustle(
        action.hustleId,
        state.ownedGear,
        state.rngSeed
      );
      const nextState: RunState = {
        ...state,
        rngSeed: nextSeed,
        credits: Math.max(0, state.credits + outcome.creditsDelta),
        totalCreditsEarned:
          state.totalCreditsEarned + Math.max(0, outcome.creditsDelta),
        teacherRep: clamp(state.teacherRep + outcome.teacherRepDelta, 0, 100),
        classRep: clamp(state.classRep + outcome.classRepDelta, 0, 100),
        gradeState: {
          ...state.gradeState,
          behaviorDelta: state.gradeState.behaviorDelta + outcome.behaviorDelta,
          lastHustleOutcome: outcome,
        },
      };
      return advanceFromStep(nextState, state.gradeState.currentStepIndex + 1);
    }

    case 'CONTINUE_AFTER_DIPLOMA': {
      if (state.gradeState.summerSchoolSubject) {
        return {
          ...state,
          phase: 'SUMMER_SCHOOL',
        };
      }
      return finalizePassingGrade(state, false);
    }

    case 'RESOLVE_SUMMER_SCHOOL': {
      const passed = action.score >= 25;
      if (passed) {
        const activeSubjects = getActiveSubjects(state.grade);
        const bumped = bumpFailedGradesToFive(
          state.gradeState.subjectGrades,
          activeSubjects
        );
        return finalizePassingGrade(
          {
            ...state,
            gradeState: {
              ...state.gradeState,
              subjectGrades: bumped,
              summerSchoolSubject: undefined,
            },
          },
          false
        );
      }

      // Failed Summer School
      const alreadyRepeated = state.history.repeatedGrades.includes(state.grade);
      if (alreadyRepeated) {
        // Anti-softlock cap: max 1 repeat per grade -> Mercy Pass
        return finalizePassingGrade(
          {
            ...state,
            gradeState: {
              ...state.gradeState,
              summerSchoolSubject: undefined,
            },
          },
          true
        );
      }

      return {
        ...state,
        phase: 'HELD_BACK',
        credits: state.credits + 10,
        totalCreditsEarned: state.totalCreditsEarned + 10,
        history: {
          ...state.history,
          repeatedGrades: [...state.history.repeatedGrades, state.grade],
        },
      };
    }

    case 'ACKNOWLEDGE_HELD_BACK': {
      return setupGradeState(state, state.grade);
    }

    case 'BUY_SHOP_ITEM': {
      const def = getShopItem(action.itemId);
      if (state.credits < def.cost) return state;

      if (def.type === 'gear') {
        const gearId = def.id as GearItemId;
        if (state.ownedGear.includes(gearId)) return state;
        let nextClassRep = state.classRep;
        if (gearId === 'item_sneakers') nextClassRep = clamp(nextClassRep + 15, 0, 100);
        if (gearId === 'item_study_guide') nextClassRep = clamp(nextClassRep - 5, 0, 100);

        return {
          ...state,
          credits: state.credits - def.cost,
          classRep: nextClassRep,
          ownedGear: [...state.ownedGear, gearId],
          itemUseCounts: {
            ...state.itemUseCounts,
            [gearId]: (state.itemUseCounts[gearId] ?? 0) + 1,
          },
        };
      }

      const consId = def.id as ConsumableItemId;
      if (isSocialConsumable(consId)) {
        // Social consumables activate immediately on purchase so players don't waste belt slots
        const nextCounts = {
          ...state.itemUseCounts,
          [consId]: (state.itemUseCounts[consId] ?? 0) + 1,
        };
        if (consId === 'item_apple') {
          return {
            ...state,
            credits: state.credits - def.cost,
            teacherRep: clamp(state.teacherRep + 15, 0, 100),
            classRep: clamp(state.classRep - 10, 0, 100),
            itemUseCounts: nextCounts,
          };
        }
        const roll = rollCandyConfiscation(state.rngSeed);
        return {
          ...state,
          rngSeed: roll.nextSeed,
          credits: state.credits - def.cost,
          classRep: clamp(state.classRep + 15, 0, 100),
          teacherRep: roll.caught
            ? clamp(state.teacherRep - 5, 0, 100)
            : state.teacherRep,
          itemUseCounts: nextCounts,
        };
      }

      const maxSlots = getMaxConsumables(state.ownedGear);
      if (state.consumables.length >= maxSlots) return state;

      return {
        ...state,
        credits: state.credits - def.cost,
        consumables: [...state.consumables, consId],
      };
    }

    case 'ADVANCE_TO_NEXT_GRADE': {
      const nextGrade = Math.min(9, state.grade + 1) as GradeLevel;
      return setupGradeState(state, nextGrade);
    }

    case 'CONTINUE_TO_ENDING_REVEAL': {
      const summary = buildRunSummary(state);
      const ending = matchEnding(summary);
      return {
        ...state,
        phase: 'ENDING_REVEAL',
        finalEndingId: ending.id,
      };
    }

    default:
      return state;
  }
}

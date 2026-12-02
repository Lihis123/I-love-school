import {
  calculateDiplomaAllowance,
  getInGameSkipConsumables,
  getMaxConsumables,
  getMinHustleUnlockRep,
  getShopItem,
  isGearActiveForSubject,
  isInstantConsumable,
  resolveRecessHustle,
  rollInGameActionCatch,
  rollProbability,
  SHOP_ITEMS,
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
  ShopItemDefinition,
  ShopItemId,
  SubjectId,
} from './types';

function createGradeState(steps: GradeStep[]): CurrentGradeState {
  return {
    steps,
    currentStepIndex: 0,
    subjectScores: {},
    subjectGrades: {},
    behaviorDelta: 0,
    caughtCheating: false,
    caughtCheatingThisLesson: false,
    cheatSuccessCount: 0,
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
    gearToggles: {},
    itemUseCounts: {},
    activeBoostNext: null,
    pendingCrash: null,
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
  | { type: 'TOGGLE_GEAR'; itemId: GearItemId }
  | { type: 'USE_CONSUMABLE'; itemId: ConsumableItemId }
  | { type: 'START_MINIGAME' }
  | { type: 'USE_IN_GAME_ACTION_ITEM'; itemId?: ConsumableItemId }
  | { type: 'COMPLETE_MINIGAME'; subject: SubjectId; score: number }
  | { type: 'CONTINUE_AFTER_MINIGAME' }
  | { type: 'CHOOSE_EVENT_OPTION'; choiceIndex: number }
  | { type: 'CONTINUE_AFTER_EVENT' }
  | { type: 'CHOOSE_RECESS_HUSTLE'; hustleId: HustleId }
  | { type: 'CONTINUE_AFTER_RECESS' }
  | { type: 'CONTINUE_AFTER_DIPLOMA' }
  | { type: 'RESOLVE_SUMMER_SCHOOL'; score: number }
  | { type: 'ACKNOWLEDGE_HELD_BACK' }
  | { type: 'BUY_SHOP_ITEM'; itemId: ShopItemId }
  | { type: 'ADVANCE_TO_NEXT_GRADE' }
  | { type: 'CONTINUE_TO_ENDING_REVEAL' };

function applyConsumableUse(
  state: RunState,
  def: ShopItemDefinition,
  removeFromBeltIndex: number | null,
  costPaid: number
): RunState {
  const effect = def.onUse;
  if (!effect) return state;

  if (effect.nextMiniGameBoost && state.activeBoostNext) {
    return state;
  }

  let nextConsumables = state.consumables;
  if (removeFromBeltIndex !== null) {
    nextConsumables = [...state.consumables];
    nextConsumables.splice(removeFromBeltIndex, 1);
  }

  let nextSeed = state.rngSeed;
  let teacherDelta = effect.teacherRepDelta ?? 0;
  const classDelta = effect.classRepDelta ?? 0;
  const behaviorDelta = effect.behaviorDelta ?? 0;
  let confiscated = false;

  if (effect.confiscationChance && effect.confiscationChance > 0) {
    const roll = rollProbability(effect.confiscationChance, nextSeed);
    nextSeed = roll.nextSeed;
    if (roll.hit) {
      confiscated = true;
      teacherDelta += effect.confiscationTeacherRepDelta ?? 0;
    }
  }

  const nextCounts = {
    ...state.itemUseCounts,
    [def.id]: (state.itemUseCounts[def.id] ?? 0) + 1,
  };

  const nextHistory =
    effect.tracksStat === 'energyDrinksConsumed'
      ? {
          ...state.history,
          energyDrinksConsumed: state.history.energyDrinksConsumed + 1,
        }
      : state.history;

  const nextBoost = effect.nextMiniGameBoost
    ? {
        itemId: def.id,
        ...effect.nextMiniGameBoost,
      }
    : state.activeBoostNext;

  return {
    ...state,
    rngSeed: nextSeed,
    credits: state.credits - costPaid,
    teacherRep: clamp(state.teacherRep + teacherDelta, 0, 100),
    classRep: clamp(state.classRep + classDelta, 0, 100),
    consumables: nextConsumables,
    itemUseCounts: nextCounts,
    activeBoostNext: nextBoost,
    gradeState: {
      ...state.gradeState,
      behaviorDelta: state.gradeState.behaviorDelta + behaviorDelta,
      lastShopFeedback:
        costPaid > 0
          ? {
              itemId: def.id,
              confiscated,
              teacherRepDelta: teacherDelta,
              classRepDelta: classDelta,
            }
          : state.gradeState.lastShopFeedback,
    },
    history: nextHistory,
  };
}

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
    // Recess hustle step: auto-skip if classRep below minimum hustle threshold
    if (state.classRep < getMinHustleUnlockRep()) {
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
      lastShopFeedback: undefined,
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

    case 'TOGGLE_GEAR': {
      if (!state.ownedGear.includes(action.itemId)) return state;
      const current = state.gearToggles[action.itemId] ?? true;
      return {
        ...state,
        gearToggles: {
          ...state.gearToggles,
          [action.itemId]: !current,
        },
      };
    }

    case 'USE_CONSUMABLE': {
      const idx = state.consumables.indexOf(action.itemId);
      if (idx === -1) return state;
      const def = getShopItem(action.itemId);
      return applyConsumableUse(state, def, idx, 0);
    }

    case 'START_MINIGAME': {
      const step = state.gradeState.steps[state.gradeState.currentStepIndex];
      if (!step || step.type !== 'minigame') return state;

      let nextSeed = state.rngSeed;
      let teacherRep = state.teacherRep;
      let behaviorDelta = state.gradeState.behaviorDelta;
      let gearCaughtThisLesson: GearItemId | undefined;

      for (const gearId of state.ownedGear) {
        const item = SHOP_ITEMS.find((i) => i.id === gearId);
        const mod = item?.passive?.subjectModifiers?.[step.subject];
        if (!item || !mod) continue;

        const isRiskyGrade =
          mod.toggleableUntilGrade !== undefined &&
          state.grade <= mod.toggleableUntilGrade;
        const isActive = isGearActiveForSubject(
          gearId,
          mod,
          state.grade,
          state.gearToggles
        );

        if (isRiskyGrade && isActive && mod.catchChance && mod.catchChance > 0) {
          const roll = rollProbability(mod.catchChance, nextSeed);
          nextSeed = roll.nextSeed;
          if (roll.hit) {
            gearCaughtThisLesson = gearId;
            teacherRep = clamp(teacherRep + (mod.catchTeacherRepDelta ?? 0), 0, 100);
            behaviorDelta += mod.catchBehaviorDelta ?? 0;
          }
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
          caughtCheatingThisLesson: false,
          gearCaughtThisLesson,
        },
      };
    }

    case 'USE_IN_GAME_ACTION_ITEM': {
      const available = getInGameSkipConsumables(state.consumables);
      const targetDef = action.itemId
        ? available.find((d) => d.id === action.itemId)
        : available[0];
      if (!targetDef || !targetDef.inGameAction) return state;

      const idx = state.consumables.indexOf(targetDef.id);
      if (idx === -1) return state;

      const nextConsumables = [...state.consumables];
      nextConsumables.splice(idx, 1);

      const roll = rollInGameActionCatch(targetDef, state.teacherRep, state.rngSeed);
      const nextCounts = {
        ...state.itemUseCounts,
        [targetDef.id]: (state.itemUseCounts[targetDef.id] ?? 0) + 1,
      };

      if (roll.caught) {
        return {
          ...state,
          rngSeed: roll.nextSeed,
          consumables: nextConsumables,
          itemUseCounts: nextCounts,
          teacherRep: clamp(
            state.teacherRep + targetDef.inGameAction.caughtTeacherRepDelta,
            0,
            100
          ),
          gradeState: {
            ...state.gradeState,
            caughtCheating: true,
            caughtCheatingThisLesson: true,
          },
          history: {
            ...state.history,
            cheatSheetsUsed: state.history.cheatSheetsUsed + 1,
            timesCaughtCheating: state.history.timesCaughtCheating + 1,
          },
        };
      }

      // Uncaught -> increment cheatSuccessCount so MiniGameHost awards skip credit
      return {
        ...state,
        rngSeed: roll.nextSeed,
        consumables: nextConsumables,
        itemUseCounts: nextCounts,
        gradeState: {
          ...state.gradeState,
          cheatSuccessCount: state.gradeState.cheatSuccessCount + 1,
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

      // Active boost now triggers its crash penalty on the next mini-game
      const nextPendingCrash = state.activeBoostNext
        ? {
            timeMultiplier: state.activeBoostNext.crashTimeMultiplier,
            zoneMultiplier: state.activeBoostNext.crashZoneMultiplier,
          }
        : null;

      return {
        ...state,
        phase: 'MINIGAME_RESULT',
        activeBoostNext: null,
        pendingCrash: nextPendingCrash,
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
            wasCaughtCheating: state.gradeState.caughtCheatingThisLesson,
            gearCaughtItemId: state.gradeState.gearCaughtThisLesson,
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
      return {
        ...state,
        rngSeed: nextSeed,
        phase: 'RECESS_OUTCOME',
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
    }

    case 'CONTINUE_AFTER_RECESS': {
      return advanceFromStep(state, state.gradeState.currentStepIndex + 1);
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

      const alreadyRepeated = state.history.repeatedGrades.includes(state.grade);
      if (alreadyRepeated) {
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
        if (state.ownedGear.includes(def.id)) return state;
        const teacherDelta = def.onPurchase?.teacherRepDelta ?? 0;
        const classDelta = def.onPurchase?.classRepDelta ?? 0;
        const behaviorDelta = def.onPurchase?.behaviorDelta ?? 0;

        return {
          ...state,
          credits: state.credits - def.cost,
          teacherRep: clamp(state.teacherRep + teacherDelta, 0, 100),
          classRep: clamp(state.classRep + classDelta, 0, 100),
          ownedGear: [...state.ownedGear, def.id],
          itemUseCounts: {
            ...state.itemUseCounts,
            [def.id]: (state.itemUseCounts[def.id] ?? 0) + 1,
          },
          gradeState: {
            ...state.gradeState,
            behaviorDelta: state.gradeState.behaviorDelta + behaviorDelta,
            lastShopFeedback: {
              itemId: def.id,
              confiscated: false,
              teacherRepDelta: teacherDelta,
              classRepDelta: classDelta,
            },
          },
        };
      }

      if (isInstantConsumable(def.id)) {
        return applyConsumableUse(state, def, null, def.cost);
      }

      const maxSlots = getMaxConsumables(state.ownedGear);
      if (state.consumables.length >= maxSlots) return state;

      return {
        ...state,
        credits: state.credits - def.cost,
        consumables: [...state.consumables, def.id],
        gradeState: {
          ...state.gradeState,
          lastShopFeedback: {
            itemId: def.id,
            confiscated: false,
            teacherRepDelta: 0,
            classRepDelta: 0,
          },
        },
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

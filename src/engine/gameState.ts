import {
  calculateDiplomaAllowance,
  computeMiniGameModifiers,
  getEffectiveGearCatchChance,
  getGearModifiersForSubject,
  getHustleById,
  getInGameActionConsumables,
  getMaxConsumables,
  getSeatingDefinition,
  getShopItem,
  getShopRotation,
  getSubjectMomentum,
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
  getSubjectCategory,
  scoreToGrade,
  shouldTriggerSummerSchool,
} from './grading';
import { nextRandom, randomInt } from './prng';
import {
  drawYearlyDare,
  generateGradeSchedule,
  getDareById,
  getEventById,
  getMutatorById,
} from './schedule';
import type {
  ConsumableItemId,
  CurrentGradeState,
  GearItemId,
  GradeLevel,
  GradeRecord,
  GradeStep,
  HustleId,
  RunState,
  SeatingPosition,
  ShopItemDefinition,
  ShopItemId,
  SubjectId,
  YearlyDareId,
} from './types';

function createGradeState(
  steps: GradeStep[],
  dareId?: YearlyDareId
): CurrentGradeState {
  return {
    steps,
    currentStepIndex: 0,
    seating: 'middle',
    dareId,
    dareCompleted: false,
    consumablesUsedThisGrade: 0,
    hustledThisGrade: false,
    subjectScores: {},
    subjectGrades: {},
    behaviorDelta: 0,
    caughtCheating: false,
    caughtCheatingThisLesson: false,
    cheatSuccessCount: 0,
    extraTimeSecondsAdded: 0,
  };
}

export function createNewRun(seed = Date.now()): RunState {
  const { steps, nextSeed: s1 } = generateGradeSchedule(1, [], 0, seed, []);
  const { dareId, nextSeed } = drawYearlyDare(s1);
  const newEventIds = steps
    .filter((s): s is { type: 'event'; eventId: string } => s.type === 'event')
    .map((s) => s.eventId);

  return {
    version: 2,
    rngSeed: nextSeed,
    grade: 1,
    phase: 'GRADE_INTRO',
    credits: 5,
    totalCreditsEarned: 0,
    teacherRep: 50,
    classRep: 50,
    ownedGear: [],
    consumables: [],
    gearToggles: {},
    itemUseCounts: {},
    activeBoostNext: null,
    pendingCrash: null,
    gradeState: createGradeState(steps, dareId),
    history: {
      gradeRecords: [],
      seenEventIds: newEventIds,
      repeatedGrades: [],
      timesCaughtCheating: 0,
      cheatSheetsUsed: 0,
      energyDrinksConsumed: 0,
      hustlesSucceeded: 0,
      hustleCreditsEarned: 0,
      unlockedTags: [],
    },
  };
}

export type GameAction =
  | { type: 'SET_SEATING'; seating: SeatingPosition }
  | { type: 'BEGIN_GRADE_YEAR' }
  | { type: 'TOGGLE_GEAR'; itemId: GearItemId }
  | { type: 'USE_CONSUMABLE'; itemId: ConsumableItemId }
  | { type: 'START_MINIGAME' }
  | { type: 'USE_IN_GAME_ACTION_ITEM'; itemId?: ConsumableItemId; teacherLooking?: boolean }
  | { type: 'APPLY_CLASSROOM_INTERRUPT'; choice: 'peek' | 'ignore' }
  | { type: 'COMPLETE_MINIGAME'; subject: SubjectId; score: number }
  | { type: 'CONTINUE_AFTER_MINIGAME' }
  | { type: 'CHOOSE_EVENT_OPTION'; choiceIndex: number }
  | { type: 'CONTINUE_AFTER_EVENT' }
  | { type: 'CHOOSE_RECESS_HUSTLE'; hustleId: HustleId }
  | { type: 'DOUBLE_DOWN_HUSTLE' }
  | { type: 'CONTINUE_AFTER_RECESS' }
  | { type: 'CONTINUE_AFTER_DIPLOMA' }
  | { type: 'RESOLVE_SUMMER_SCHOOL'; score: number }
  | { type: 'ACKNOWLEDGE_HELD_BACK' }
  | { type: 'BUY_SHOP_ITEM'; itemId: ShopItemId }
  | { type: 'ADVANCE_TO_NEXT_GRADE' }
  | { type: 'CONTINUE_TO_ENDING_REVEAL' }
  | { type: 'MARK_ENDING_RECORDED' };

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
        labelKey: `items.${def.id}.name`,
        ...effect.nextMiniGameBoost,
      }
    : state.activeBoostNext;

  const nextCrash = effect.clearsCrash ? null : state.pendingCrash;

  return {
    ...state,
    rngSeed: nextSeed,
    credits: state.credits - costPaid,
    teacherRep: clamp(state.teacherRep + teacherDelta, 0, 100),
    classRep: clamp(state.classRep + classDelta, 0, 100),
    consumables: nextConsumables,
    itemUseCounts: nextCounts,
    activeBoostNext: nextBoost,
    pendingCrash: nextCrash,
    gradeState: {
      ...state.gradeState,
      consumablesUsedThisGrade: (state.gradeState.consumablesUsedThisGrade ?? 0) + 1,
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

function evaluateYearlyDare(state: RunState, gpa: number): boolean {
  const dareId = state.gradeState.dareId;
  if (!dareId) return false;
  const def = getDareById(dareId);
  if (!def) return false;
  const { condition } = def;

  if (condition.subjectMinGrade) {
    const val = state.gradeState.subjectGrades[condition.subjectMinGrade.subject] ?? 4;
    if (val < condition.subjectMinGrade.minGrade) return false;
  }
  if (condition.categoryMinGrade) {
    const matching = Object.entries(state.gradeState.subjectGrades)
      .filter(([sub]) => getSubjectCategory(sub as SubjectId) === condition.categoryMinGrade!.category)
      .map(([, val]) => val ?? 4);
    if (matching.length === 0 || Math.max(...matching) < condition.categoryMinGrade.minGrade) {
      return false;
    }
  }
  if (condition.maxConsumablesUsed !== undefined) {
    if ((state.gradeState.consumablesUsedThisGrade ?? 0) > condition.maxConsumablesUsed) {
      return false;
    }
  }
  if (condition.requireHustle && !state.gradeState.hustledThisGrade) {
    return false;
  }
  if (condition.minGpa !== undefined && gpa < condition.minGpa) {
    return false;
  }
  return true;
}

export const JOHN_PORK_CHANCE = 0.02;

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
    return {
      ...state,
      phase: 'RECESS_HUSTLE',
      gradeState: { ...state.gradeState, currentStepIndex: nextIndex },
    };
  }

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

  // 2% chance John Pork appears at the end of the year and eats the diploma
  const porkRoll = rollProbability(JOHN_PORK_CHANCE, nextSeed);
  nextSeed = porkRoll.nextSeed;
  const johnPorkAteDiploma = porkRoll.hit;

  const allowance =
    needsSummer || johnPorkAteDiploma
      ? 0
      : calculateDiplomaAllowance(gpa, state.teacherRep);
  const dareCompleted = johnPorkAteDiploma ? false : evaluateYearlyDare(state, gpa);

  return {
    ...state,
    rngSeed: nextSeed,
    phase: 'DIPLOMA',
    gradeState: {
      ...state.gradeState,
      currentStepIndex: nextIndex,
      dareCompleted,
      summerSchoolSubject: johnPorkAteDiploma ? undefined : summerSubject,
      johnPorkAteDiploma: johnPorkAteDiploma || undefined,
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

  const dareCompleted = evaluateYearlyDare(state, gpa);
  const dareReward =
    dareCompleted && state.gradeState.dareId
      ? getDareById(state.gradeState.dareId)?.reward
      : undefined;
  const dareCredits = dareReward?.credits ?? 0;
  const dareTeacherRep = dareReward?.teacherRep ?? 0;
  const dareClassRep = dareReward?.classRep ?? 0;

  const record: GradeRecord = {
    grade: state.grade,
    subjectGrades: { ...finalGrades },
    behaviorGrade,
    gpa,
    allowanceEarned: allowance + dareCredits,
    caughtCheating: state.gradeState.caughtCheating,
    mercyPassed,
  };

  const nextPhase = state.grade === 9 ? 'GRADUATION_DIPLOMA' : 'SHOP';
  let nextSeed = state.rngSeed;
  let shopOffers = state.gradeState.shopOffers;

  if (nextPhase === 'SHOP') {
    const rot = getShopRotation(state.ownedGear, state.rngSeed, state.grade);
    shopOffers = rot.offers;
    nextSeed = rot.nextSeed;
  }

  return {
    ...state,
    rngSeed: nextSeed,
    phase: nextPhase,
    credits: state.credits + allowance + dareCredits,
    totalCreditsEarned: state.totalCreditsEarned + allowance + dareCredits,
    teacherRep: clamp(state.teacherRep + dareTeacherRep, 0, 100),
    classRep: clamp(state.classRep + dareClassRep, 0, 100),
    gradeState: {
      ...state.gradeState,
      dareCompleted,
      subjectGrades: finalGrades,
      mercyPassed,
      shopOffers,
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
  const { steps, nextSeed: s1 } = generateGradeSchedule(
    targetGrade,
    state.history.seenEventIds,
    state.history.repeatedGrades.length,
    state.rngSeed,
    state.history.unlockedTags ?? []
  );
  const { dareId, nextSeed } = drawYearlyDare(s1);
  const newEvents = steps
    .filter((s): s is { type: 'event'; eventId: string } => s.type === 'event')
    .map((s) => s.eventId);

  return {
    ...state,
    rngSeed: nextSeed,
    grade: targetGrade,
    phase: 'GRADE_INTRO',
    gradeState: createGradeState(steps, dareId),
    history: {
      ...state.history,
      seenEventIds: [...state.history.seenEventIds, ...newEvents],
    },
  };
}

export function gameReducer(state: RunState, action: GameAction): RunState {
  switch (action.type) {
    case 'SET_SEATING': {
      return {
        ...state,
        gradeState: {
          ...state.gradeState,
          seating: action.seating,
        },
      };
    }

    case 'BEGIN_GRADE_YEAR': {
      const seatingDef = getSeatingDefinition(state.gradeState.seating);
      const nextState: RunState = {
        ...state,
        teacherRep: clamp(state.teacherRep + seatingDef.teacherRepDelta, 0, 100),
      };
      return advanceFromStep(nextState, 0);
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
        if (!item) continue;
        const mods = getGearModifiersForSubject(item, step.subject);
        for (const mod of mods) {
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
            const effectiveChance = getEffectiveGearCatchChance(
              mod.catchChance,
              state.gradeState.seating,
              step.mutator,
              state.ownedGear
            );
            const roll = rollProbability(effectiveChance, nextSeed);
            nextSeed = roll.nextSeed;
            if (roll.hit) {
              gearCaughtThisLesson = gearId;
              teacherRep = clamp(teacherRep + (mod.catchTeacherRepDelta ?? 0), 0, 100);
              behaviorDelta += mod.catchBehaviorDelta ?? 0;
              break;
            }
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
          extraTimeSecondsAdded: 0,
          gearCaughtThisLesson,
        },
      };
    }

    case 'USE_IN_GAME_ACTION_ITEM': {
      const available = getInGameActionConsumables(state.consumables);
      const targetDef = action.itemId
        ? available.find((d) => d.id === action.itemId)
        : available[0];
      if (!targetDef || !targetDef.inGameAction) return state;

      const idx = state.consumables.indexOf(targetDef.id);
      if (idx === -1) return state;

      const nextConsumables = [...state.consumables];
      nextConsumables.splice(idx, 1);

      const step = state.gradeState.steps[state.gradeState.currentStepIndex];
      const mutator = step?.type === 'minigame' ? step.mutator : undefined;
      const roll = rollInGameActionCatch(
        targetDef,
        state.teacherRep,
        state.rngSeed,
        state.gradeState.seating ?? 'middle',
        mutator,
        action.teacherLooking,
        state.ownedGear
      );
      const nextCounts = {
        ...state.itemUseCounts,
        [targetDef.id]: (state.itemUseCounts[targetDef.id] ?? 0) + 1,
      };

      const isSkip = targetDef.inGameAction.type === 'skip_question';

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
            cheatSheetsUsed: state.history.cheatSheetsUsed + (isSkip ? 1 : 0),
            timesCaughtCheating: state.history.timesCaughtCheating + 1,
          },
        };
      }

      if (targetDef.inGameAction.type === 'add_time') {
        const extra = targetDef.inGameAction.extraSeconds ?? 4;
        return {
          ...state,
          rngSeed: roll.nextSeed,
          consumables: nextConsumables,
          itemUseCounts: nextCounts,
          gradeState: {
            ...state.gradeState,
            extraTimeSecondsAdded: (state.gradeState.extraTimeSecondsAdded ?? 0) + extra,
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
          cheatSuccessCount: state.gradeState.cheatSuccessCount + 1,
        },
        history: {
          ...state.history,
          cheatSheetsUsed: state.history.cheatSheetsUsed + 1,
        },
      };
    }

    case 'APPLY_CLASSROOM_INTERRUPT': {
      if (action.choice === 'peek') {
        return {
          ...state,
          classRep: clamp(state.classRep + 4, 0, 100),
          teacherRep: clamp(state.teacherRep - 2, 0, 100),
        };
      }
      return {
        ...state,
        teacherRep: clamp(state.teacherRep + 2, 0, 100),
      };
    }

    case 'COMPLETE_MINIGAME': {
      const step = state.gradeState.steps[state.gradeState.currentStepIndex];
      const mutator = step?.type === 'minigame' ? step.mutator : undefined;
      const mutDef = mutator ? getMutatorById(mutator) : undefined;
      const mods = computeMiniGameModifiers(state, action.subject, mutator);
      const bonus = action.score > 0 ? mods.scoreBonus : 0;
      const clampedScore = clamp(Math.round(action.score + bonus), 0, 100);
      const gradeVal = scoreToGrade(clampedScore);

      let mutatorBonusCredits = 0;
      let mutatorBonusTeacherRep = 0;
      if (mutDef && mutDef.bonusMinGrade !== undefined && gradeVal >= mutDef.bonusMinGrade) {
        mutatorBonusCredits = mutDef.bonusCredits ?? 0;
        mutatorBonusTeacherRep = mutDef.bonusTeacherRep ?? 0;
      }

      let comebackTeacherRep = 0;
      const momentum = getSubjectMomentum(state.history, action.subject);
      if (momentum === 'target' && gradeVal >= 7) {
        comebackTeacherRep = 8;
      }

      const nextPendingCrash =
        state.activeBoostNext &&
        (state.activeBoostNext.crashTimeMultiplier < 1 ||
          state.activeBoostNext.crashZoneMultiplier < 1)
          ? {
              timeMultiplier: state.activeBoostNext.crashTimeMultiplier,
              zoneMultiplier: state.activeBoostNext.crashZoneMultiplier,
            }
          : null;

      return {
        ...state,
        phase: 'MINIGAME_RESULT',
        credits: state.credits + mutatorBonusCredits,
        totalCreditsEarned: state.totalCreditsEarned + mutatorBonusCredits,
        teacherRep: clamp(
          state.teacherRep + mutatorBonusTeacherRep + comebackTeacherRep,
          0,
          100
        ),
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
            mutator,
            mutatorBonusCredits: mutatorBonusCredits || undefined,
            mutatorBonusTeacherRep: mutatorBonusTeacherRep || undefined,
            comebackTeacherRep: comebackTeacherRep || undefined,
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
      const prevTags = state.history.unlockedTags ?? [];
      const nextTags =
        choice.grantsTag && !prevTags.includes(choice.grantsTag)
          ? [...prevTags, choice.grantsTag]
          : prevTags;

      const updated: RunState = {
        ...state,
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
        history: {
          ...state.history,
          unlockedTags: nextTags,
        },
      };
      return advanceFromStep(updated, state.gradeState.currentStepIndex + 1);
    }

    case 'CONTINUE_AFTER_EVENT': {
      return advanceFromStep(state, state.gradeState.currentStepIndex + 1);
    }

    case 'CHOOSE_RECESS_HUSTLE': {
      const { outcome, nextSeed } = resolveRecessHustle(
        action.hustleId,
        state.ownedGear,
        state.rngSeed,
        state.gradeState.seating
      );
      const def = getHustleById(action.hustleId);
      const recessBoost = def.nextMiniGameBoost;
      const nextBoost = recessBoost
        ? state.activeBoostNext
          ? {
              ...state.activeBoostNext,
              timeMultiplier: Math.max(
                state.activeBoostNext.timeMultiplier,
                recessBoost.timeMultiplier
              ),
              zoneMultiplier: Math.max(
                state.activeBoostNext.zoneMultiplier,
                recessBoost.zoneMultiplier
              ),
            }
          : {
              itemId: def.id,
              labelKey: `hustles.${def.id}.title`,
              ...recessBoost,
            }
        : state.activeBoostNext;

      const succeededHustle = def.baseCredits > 0 && !outcome.busted;
      const earnedCredits = Math.max(0, outcome.creditsDelta);

      const updated: RunState = {
        ...state,
        rngSeed: nextSeed,
        phase: 'RECESS_OUTCOME',
        credits: Math.max(0, state.credits + outcome.creditsDelta),
        totalCreditsEarned: state.totalCreditsEarned + earnedCredits,
        teacherRep: clamp(state.teacherRep + outcome.teacherRepDelta, 0, 100),
        classRep: clamp(state.classRep + outcome.classRepDelta, 0, 100),
        activeBoostNext: nextBoost,
        pendingCrash: outcome.clearsCrash ? null : state.pendingCrash,
        gradeState: {
          ...state.gradeState,
          hustledThisGrade: state.gradeState.hustledThisGrade || succeededHustle,
          behaviorDelta: state.gradeState.behaviorDelta + outcome.behaviorDelta,
          lastHustleOutcome: outcome,
        },
        history: {
          ...state.history,
          hustlesSucceeded:
            (state.history.hustlesSucceeded ?? 0) + (succeededHustle ? 1 : 0),
          hustleCreditsEarned:
            (state.history.hustleCreditsEarned ?? 0) +
            (def.baseCredits > 0 ? earnedCredits : 0),
        },
      };

      if (outcome.canDoubleDown) {
        return updated;
      }
      return advanceFromStep(updated, state.gradeState.currentStepIndex + 1);
    }

    case 'DOUBLE_DOWN_HUSTLE': {
      const prev = state.gradeState.lastHustleOutcome;
      if (!prev || !prev.canDoubleDown || prev.doubledDown) return state;
      const def = getHustleById(prev.hustleId);
      const roll = nextRandom(state.rngSeed);
      const busted = roll.value < Math.min(0.8, def.riskChance + 0.18);

      if (busted) {
        const lostCredits = -prev.creditsDelta;
        const updated: RunState = {
          ...state,
          rngSeed: roll.nextSeed,
          credits: Math.max(0, state.credits + lostCredits),
          totalCreditsEarned: Math.max(0, state.totalCreditsEarned + lostCredits),
          teacherRep: clamp(state.teacherRep + (def.riskTeacherRepDelta || -10), 0, 100),
          gradeState: {
            ...state.gradeState,
            hustledThisGrade: false,
            behaviorDelta: state.gradeState.behaviorDelta + (def.riskBehaviorDelta || -1),
            lastHustleOutcome: {
              ...prev,
              creditsDelta: 0,
              teacherRepDelta: prev.teacherRepDelta + (def.riskTeacherRepDelta || -10),
              behaviorDelta: prev.behaviorDelta + (def.riskBehaviorDelta || -1),
              busted: true,
              canDoubleDown: false,
              doubledDown: true,
            },
          },
          history: {
            ...state.history,
            hustlesSucceeded: Math.max(0, (state.history.hustlesSucceeded ?? 1) - 1),
            hustleCreditsEarned: Math.max(
              0,
              (state.history.hustleCreditsEarned ?? 0) + lostCredits
            ),
          },
        };
        return advanceFromStep(updated, state.gradeState.currentStepIndex + 1);
      }

      const bonusCredits = Math.round(prev.creditsDelta * 0.75);
      const updated: RunState = {
        ...state,
        rngSeed: roll.nextSeed,
        credits: state.credits + bonusCredits,
        totalCreditsEarned: state.totalCreditsEarned + bonusCredits,
        gradeState: {
          ...state.gradeState,
          hustledThisGrade: true,
          lastHustleOutcome: {
            ...prev,
            creditsDelta: prev.creditsDelta + bonusCredits,
            canDoubleDown: false,
            doubledDown: true,
          },
        },
        history: {
          ...state.history,
          hustleCreditsEarned:
            (state.history.hustleCreditsEarned ?? 0) + bonusCredits,
        },
      };
      return advanceFromStep(updated, state.gradeState.currentStepIndex + 1);
    }

    case 'CONTINUE_AFTER_RECESS': {
      return advanceFromStep(state, state.gradeState.currentStepIndex + 1);
    }

    case 'CONTINUE_AFTER_DIPLOMA': {
      if (state.gradeState.johnPorkAteDiploma) {
        return setupGradeState(
          {
            ...state,
            history: {
              ...state.history,
              repeatedGrades: [...state.history.repeatedGrades, state.grade],
              johnPorkEncounters: (state.history.johnPorkEncounters ?? 0) + 1,
            },
          },
          state.grade
        );
      }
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
        credits: state.credits + 5,
        totalCreditsEarned: state.totalCreditsEarned + 5,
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

      // Enforce single-stock purchase when shopOffers is active
      let nextOffers = state.gradeState.shopOffers;
      if (nextOffers) {
        const slotIdx = nextOffers.findIndex(
          (o) => o.itemId === def.id && !o.sold
        );
        if (slotIdx === -1) return state;
        nextOffers = nextOffers.map((o, idx) =>
          idx === slotIdx ? { ...o, sold: true } : o
        );
      }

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
            shopOffers: nextOffers,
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
        const used = applyConsumableUse(state, def, null, def.cost);
        if (used === state) return state;
        return {
          ...used,
          gradeState: {
            ...used.gradeState,
            shopOffers: nextOffers,
          },
        };
      }

      const maxSlots = getMaxConsumables(state.ownedGear);
      if (state.consumables.length >= maxSlots) return state;

      return {
        ...state,
        credits: state.credits - def.cost,
        consumables: [...state.consumables, def.id],
        gradeState: {
          ...state.gradeState,
          shopOffers: nextOffers,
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

    case 'MARK_ENDING_RECORDED': {
      return {
        ...state,
        endingRecorded: true,
      };
    }

    default:
      return state;
  }
}

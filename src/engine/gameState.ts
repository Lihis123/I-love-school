import { sanitizeCharacterProfile } from './character';
import {
  CAMPUS_MAP,
  getRoomDefinition,
  tileToWorldCenter,
} from './campusPhysics';
import {
  calculateDiplomaAllowance,
  computeMiniGameModifiers,
  getEffectiveGearCatchChance,
  getGearModifiersForSubject,
  getHustleById,
  getInGameActionConsumables,
  getKioskRotation,
  getMaxConsumables,
  getShadyRotation,
  getShopItem,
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
  drawSpatialEventForRoom,
  drawYearlyDare,
  generateFiveClassSchedule,
  generateGradeSchedule,
  getClassIndexForPeriod,
  getDareById,
  getEventById,
  getMutatorById,
  getNextPeriodAfterClass,
  getPeriodDurationMs,
  getRoomActionById,
  isPassingPeriod,
  rollRandomSeating,
  rollShadySpawnSpot,
} from './schedule';
import type {
  CampusState,
  CharacterProfile,
  ConsumableItemId,
  CurrentGradeState,
  GearItemId,
  GradeLevel,
  GradeRecord,
  HustleId,
  RoomId,
  RunState,
  ScheduledClassSlot,
  SchoolPeriod,
  ShopItemDefinition,
  ShopItemId,
  SubjectId,
  VendorId,
} from './types';

export const JOHN_PORK_CHANCE = 0.02;

function toClassPeriod(classIndex: number): SchoolPeriod {
  switch (classIndex) {
    case 0:
      return 'CLASS_1';
    case 1:
      return 'CLASS_2';
    case 2:
      return 'CLASS_3';
    case 3:
      return 'CLASS_4';
    default:
      return 'CLASS_5';
  }
}

function createCampusState(
  grade: GradeLevel,
  ownedGear: GearItemId[],
  seed: number
): { campus: CampusState; nextSeed: number } {
  const { scheduledClasses, nextSeed: s1 } = generateFiveClassSchedule(grade, seed);
  const kioskRot = getKioskRotation(ownedGear, s1, grade);
  const shadySpot = rollShadySpawnSpot(kioskRot.nextSeed, 'PASSING_1');
  const shadyRot = getShadyRotation(ownedGear, shadySpot.nextSeed, grade);
  const spawn = tileToWorldCenter(CAMPUS_MAP.spawnTile.tx, CAMPUS_MAP.spawnTile.ty);

  return {
    campus: {
      period: 'MORNING_ARRIVAL',
      periodDurationMs: 0,
      periodRemainingMs: 0,
      playerPos: spawn,
      stamina: 100,
      activeRoomId: null,
      activeVendor: null,
      campusSprintBoostActive: false,
      scheduledClasses,
      activeClassIndex: 0,
      shadySpawnSpotId: shadySpot.spotId,
      shadyOffers: shadyRot.offers,
      kioskOffers: kioskRot.offers,
      visitedRecessYard: false,
      ateLunch: false,
      hungryDebuff: false,
      tardyPenaltyActive: false,
      tardiesThisGrade: 0,
      nurseUsedThisGrade: false,
      libraryUsedThisGrade: false,
      gymWarmupUsedThisGrade: false,
      principalUsedThisGrade: false,
      recessUsedThisGrade: false,
      shadyUsedInRecessThisGrade: false,
      reactiveEventFiredThisBreak: false,
      pendingEventId: null,
      pendingEventReturnPhase: 'CAMPUS_ROAM',
      triggeredActionIds: [],
      hallwayRunWarnings: 0,
    },
    nextSeed: shadyRot.nextSeed,
  };
}

function createGradeState(
  grade: GradeLevel,
  ownedGear: GearItemId[],
  seenEventIds: string[],
  timesRepeated: number,
  unlockedTags: string[],
  seed: number
): { gradeState: CurrentGradeState; nextSeed: number } {
  const { steps, nextSeed: s1 } = generateGradeSchedule(
    grade,
    seenEventIds,
    timesRepeated,
    seed,
    unlockedTags
  );
  const { dareId, nextSeed: s2 } = drawYearlyDare(s1);
  const { seating, nextSeed: s3 } = rollRandomSeating(s2);
  const { campus, nextSeed } = createCampusState(grade, ownedGear, s3);

  return {
    gradeState: {
      steps,
      currentStepIndex: 0,
      seating,
      dareId,
      dareCompleted: false,
      consumablesUsedThisGrade: 0,
      hustledThisGrade: false,
      subjectScoreHistory: {},
      subjectScores: {},
      subjectGrades: {},
      behaviorDelta: 0,
      caughtCheating: false,
      caughtCheatingThisLesson: false,
      cheatSuccessCount: 0,
      extraTimeSecondsAdded: 0,
      campus,
    },
    nextSeed,
  };
}

export function createNewRun(
  seed = Date.now(),
  character?: CharacterProfile
): RunState {
  const { gradeState, nextSeed } = createGradeState(1, [], [], 0, [], seed);

  return {
    version: 3,
    rngSeed: nextSeed,
    grade: 1,
    phase: 'GRADE_INTRO',
    character: sanitizeCharacterProfile(character),
    credits: 8,
    totalCreditsEarned: 0,
    teacherRep: 50,
    classRep: 50,
    ownedGear: [],
    consumables: [],
    lockerConsumables: [],
    gearToggles: {},
    itemUseCounts: {},
    activeBoostNext: null,
    pendingCrash: null,
    gradeState,
    history: {
      gradeRecords: [],
      seenEventIds: [],
      repeatedGrades: [],
      timesCaughtCheating: 0,
      cheatSheetsUsed: 0,
      energyDrinksConsumed: 0,
      hustlesSucceeded: 0,
      hustleCreditsEarned: 0,
      unlockedTags: [],
      totalTardies: 0,
      lunchesEaten: 0,
      lunchesSkipped: 0,
      mischiefPulled: 0,
      shadyDealsMade: 0,
    },
  };
}

export type GameAction =
  | { type: 'BEGIN_GRADE_YEAR' }
  | { type: 'UPDATE_CHARACTER'; character: CharacterProfile }
  | {
      type: 'SYNC_CAMPUS_SNAPSHOT';
      playerPos: { x: number; y: number };
      stamina: number;
      periodRemainingMs: number;
      period?: SchoolPeriod;
    }
  | {
      type: 'ENTER_ROOM';
      roomId: RoomId;
      playerPos?: { x: number; y: number };
      stamina?: number;
      periodRemainingMs?: number;
      spottedByPatrol?: boolean;
    }
  | { type: 'EXIT_ROOM'; periodRemainingMs?: number }
  | {
      type: 'OPEN_SHADY_DEALER';
      caughtByPatrol?: boolean;
      playerPos?: { x: number; y: number };
      stamina?: number;
      periodRemainingMs?: number;
    }
  | { type: 'CLOSE_VENDOR_OVERLAY' }
  | { type: 'EXPIRE_PERIOD_BELL' }
  | { type: 'REPORT_PATROL_INFRACTION'; kind: 'hallway_run' | 'recess_loiter' }
  | { type: 'GO_TO_DIPLOMA_DIRECT' }
  | { type: 'TOGGLE_GEAR'; itemId: GearItemId }
  | { type: 'USE_CONSUMABLE'; itemId: ConsumableItemId }
  | { type: 'USE_CAMPUS_SPRINT_ITEM'; itemId: ConsumableItemId }
  | { type: 'SWAP_LOCKER_ITEM'; direction: 'to_belt' | 'to_locker'; itemId: ConsumableItemId }
  | { type: 'START_MINIGAME' }
  | { type: 'USE_IN_GAME_ACTION_ITEM'; itemId?: ConsumableItemId; teacherLooking?: boolean }
  | { type: 'APPLY_CLASSROOM_INTERRUPT'; choice: 'peek' | 'ignore' }
  | { type: 'COMPLETE_MINIGAME'; subject: SubjectId; score: number }
  | { type: 'CONTINUE_AFTER_MINIGAME' }
  | { type: 'CHOOSE_EVENT_OPTION'; choiceIndex: number }
  | { type: 'CONTINUE_AFTER_EVENT' }
  | { type: 'OPEN_RECESS_HUSTLE'; periodRemainingMs?: number }
  | { type: 'CHOOSE_RECESS_HUSTLE'; hustleId: HustleId; monitorNearby?: boolean }
  | { type: 'DOUBLE_DOWN_HUSTLE' }
  | { type: 'CONTINUE_AFTER_RECESS' }
  | {
      type: 'TRIGGER_ROOM_HOTSPOT';
      actionId: string;
      seenByPatrol?: boolean;
      periodRemainingMs?: number;
    }
  | { type: 'BUY_VENDOR_ITEM'; vendor: VendorId; itemId: ShopItemId; caughtByPatrol?: boolean }
  | { type: 'BUY_SHOP_ITEM'; itemId: ShopItemId }
  | { type: 'CONTINUE_AFTER_DIPLOMA' }
  | { type: 'RESOLVE_SUMMER_SCHOOL'; score: number }
  | { type: 'ACKNOWLEDGE_HELD_BACK' }
  | { type: 'CONTINUE_TO_ENDING_REVEAL' }
  | { type: 'MARK_ENDING_RECORDED' };

function applyConsumableUse(
  state: RunState,
  def: ShopItemDefinition,
  removeFromBeltIndex: number | null,
  costPaid: number,
  vendor?: VendorId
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
        costPaid > 0 || confiscated
          ? {
              itemId: def.id,
              vendor,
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

function buildDiplomaState(state: RunState): RunState {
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
      dareCompleted,
      summerSchoolSubject: johnPorkAteDiploma ? undefined : summerSubject,
      johnPorkAteDiploma: johnPorkAteDiploma || undefined,
      lastAllowanceEarned: allowance,
      campus: {
        ...state.gradeState.campus,
        activeRoomId: 'auditorium_ceremony',
        activeVendor: null,
      },
    },
  };
}

function setupGradeState(state: RunState, targetGrade: GradeLevel): RunState {
  const { gradeState, nextSeed } = createGradeState(
    targetGrade,
    state.ownedGear,
    state.history.seenEventIds,
    state.history.repeatedGrades.length,
    state.history.unlockedTags ?? [],
    state.rngSeed
  );

  return {
    ...state,
    rngSeed: nextSeed,
    grade: targetGrade,
    phase: 'GRADE_INTRO',
    gradeState,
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

  const creditedState: RunState = {
    ...state,
    credits: state.credits + allowance + dareCredits,
    totalCreditsEarned: state.totalCreditsEarned + allowance + dareCredits,
    teacherRep: clamp(state.teacherRep + dareTeacherRep, 0, 100),
    classRep: clamp(state.classRep + dareClassRep, 0, 100),
    gradeState: {
      ...state.gradeState,
      dareCompleted,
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

  if (state.grade === 9) {
    return {
      ...creditedState,
      phase: 'GRADUATION_DIPLOMA',
    };
  }

  return setupGradeState(creditedState, (state.grade + 1) as GradeLevel);
}

function rollRiskyGearAtExamStart(
  state: RunState,
  subject: SubjectId
): {
  nextSeed: number;
  teacherRep: number;
  behaviorDelta: number;
  gearCaughtThisLesson?: GearItemId;
} {
  let nextSeed = state.rngSeed;
  let teacherRep = state.teacherRep;
  let behaviorDelta = state.gradeState.behaviorDelta;
  let gearCaughtThisLesson: GearItemId | undefined;
  const activeClass = state.gradeState.campus.scheduledClasses[state.gradeState.campus.activeClassIndex];

  for (const gearId of state.ownedGear) {
    const item = SHOP_ITEMS.find((i) => i.id === gearId);
    if (!item) continue;
    const mods = getGearModifiersForSubject(item, subject);
    for (const mod of mods) {
      const isRiskyGrade =
        mod.toggleableUntilGrade !== undefined && state.grade <= mod.toggleableUntilGrade;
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
          activeClass?.mutator,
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

  return { nextSeed, teacherRep, behaviorDelta, gearCaughtThisLesson };
}

function refreshShadyVendorForBreak(
  state: RunState,
  nextPeriod: SchoolPeriod,
  seed: number
): {
  shadySpawnSpotId: string | null;
  shadyOffers: CampusState['shadyOffers'];
  nextSeed: number;
} {
  const spot = rollShadySpawnSpot(seed, nextPeriod);
  const rot = getShadyRotation(state.ownedGear, spot.nextSeed, state.grade);
  return {
    shadySpawnSpotId: spot.spotId,
    shadyOffers: rot.offers,
    nextSeed: rot.nextSeed,
  };
}

export function getScheduledClassRoom(state: RunState): RoomId {
  const cls = state.gradeState.campus.scheduledClasses[state.gradeState.campus.activeClassIndex];
  return cls?.roomId ?? 'classroom_desk';
}

export function getScheduledTargetDestination(state: RunState): RoomId {
  const { period } = state.gradeState.campus;
  if (period === 'RECESS') return 'recess_yard';
  if (period === 'LUNCH') return 'cafeteria';
  if (period === 'DISMISSAL') return 'auditorium_ceremony';
  return getScheduledClassRoom(state);
}

export function hasUsedRoomOption(state: RunState, roomId: RoomId): boolean {
  const campus = state.gradeState.campus;
  if (campus.triggeredActionIds.some((id) => getRoomActionById(id)?.roomId === roomId)) {
    return true;
  }
  switch (roomId) {
    case 'nurse_office':
      return Boolean(campus.nurseUsedThisGrade);
    case 'library_study':
      return Boolean(campus.libraryUsedThisGrade);
    case 'gym_track':
      return Boolean(campus.gymWarmupUsedThisGrade);
    case 'principals_office':
      return Boolean(campus.principalUsedThisGrade);
    case 'cafeteria':
      return Boolean(campus.ateLunch);
    case 'recess_yard':
      return Boolean(
        campus.recessUsedThisGrade ||
          campus.shadyUsedInRecessThisGrade ||
          state.gradeState.hustledThisGrade ||
          state.gradeState.lastHustleOutcome
      );
    default:
      return false;
  }
}

function finishRecessPeriod(state: RunState): RunState {
  const campus = state.gradeState.campus;
  const nextPeriod: SchoolPeriod = 'PASSING_3';
  const duration = getPeriodDurationMs(nextPeriod);
  const shady = refreshShadyVendorForBreak(state, nextPeriod, state.rngSeed);
  const room = campus.activeRoomId ? getRoomDefinition(campus.activeRoomId) : undefined;
  const exitPos = room
    ? tileToWorldCenter(room.exitSpawn.tx, room.exitSpawn.ty)
    : campus.playerPos;

  return {
    ...state,
    rngSeed: shady.nextSeed,
    phase: 'CAMPUS_ROAM',
    gradeState: {
      ...state.gradeState,
      lastShopFeedback: undefined,
      campus: {
        ...campus,
        period: nextPeriod,
        periodDurationMs: duration,
        periodRemainingMs: duration,
        playerPos: exitPos,
        activeRoomId: null,
        activeVendor: null,
        campusSprintBoostActive: false,
        reactiveEventFiredThisBreak: false,
        patrolSpottedOnEntry: false,
        shadySpawnSpotId: shady.shadySpawnSpotId,
        shadyOffers: shady.shadyOffers,
        lastRoomActionOutcome: undefined,
      },
    },
  };
}

function finishLunchPeriod(state: RunState): RunState {
  const campus = state.gradeState.campus;
  const nextPeriod: SchoolPeriod = 'PASSING_4';
  const duration = getPeriodDurationMs(nextPeriod);
  const shady = refreshShadyVendorForBreak(state, nextPeriod, state.rngSeed);
  const room = campus.activeRoomId ? getRoomDefinition(campus.activeRoomId) : undefined;
  const exitPos = room
    ? tileToWorldCenter(room.exitSpawn.tx, room.exitSpawn.ty)
    : campus.playerPos;
  const skippedLunch = !campus.ateLunch;

  return {
    ...state,
    rngSeed: shady.nextSeed,
    phase: 'CAMPUS_ROAM',
    gradeState: {
      ...state.gradeState,
      lastShopFeedback: undefined,
      campus: {
        ...campus,
        period: nextPeriod,
        periodDurationMs: duration,
        periodRemainingMs: duration,
        playerPos: exitPos,
        activeRoomId: null,
        activeVendor: null,
        campusSprintBoostActive: false,
        hungryDebuff: skippedLunch,
        reactiveEventFiredThisBreak: false,
        patrolSpottedOnEntry: false,
        shadySpawnSpotId: shady.shadySpawnSpotId,
        shadyOffers: shady.shadyOffers,
        lastRoomActionOutcome: undefined,
      },
    },
    history: {
      ...state.history,
      lunchesEaten: (state.history.lunchesEaten ?? 0) + (skippedLunch ? 0 : 1),
      lunchesSkipped: (state.history.lunchesSkipped ?? 0) + (skippedLunch ? 1 : 0),
    },
  };
}

export function gameReducer(state: RunState, action: GameAction): RunState {
  switch (action.type) {
    case 'UPDATE_CHARACTER': {
      return {
        ...state,
        character: sanitizeCharacterProfile(action.character),
      };
    }

    case 'BEGIN_GRADE_YEAR': {
      const duration = getPeriodDurationMs('PASSING_1');
      const { seating, nextSeed } = rollRandomSeating(state.rngSeed);
      return {
        ...state,
        rngSeed: nextSeed,
        phase: 'CAMPUS_ROAM',
        gradeState: {
          ...state.gradeState,
          seating,
          campus: {
            ...state.gradeState.campus,
            period: 'PASSING_1',
            periodDurationMs: duration,
            periodRemainingMs: duration,
            activeRoomId: null,
            activeVendor: null,
            tardyPenaltyActive: false,
          },
        },
      };
    }

    case 'SYNC_CAMPUS_SNAPSHOT': {
      if (state.phase !== 'CAMPUS_ROAM') return state;
      if (action.period && state.gradeState.campus.period !== action.period) {
        return state;
      }
      return {
        ...state,
        gradeState: {
          ...state.gradeState,
          campus: {
            ...state.gradeState.campus,
            playerPos: action.playerPos,
            stamina: clamp(action.stamina, 0, 100),
            periodRemainingMs: Math.max(0, action.periodRemainingMs),
          },
        },
      };
    }

    case 'ENTER_ROOM': {
      const campus = state.gradeState.campus;
      const syncedPos = action.playerPos ?? campus.playerPos;
      const syncedStamina = action.stamina !== undefined ? clamp(action.stamina, 0, 100) : campus.stamina;
      const syncedRemaining =
        action.periodRemainingMs !== undefined
          ? Math.max(0, action.periodRemainingMs)
          : campus.periodRemainingMs;

      const activeClass = campus.scheduledClasses[campus.activeClassIndex];
      const isExamEntry =
        isPassingPeriod(campus.period) &&
        activeClass &&
        !activeClass.completed &&
        action.roomId === activeClass.roomId;

      if (isExamEntry) {
        const { seating, nextSeed } = rollRandomSeating(state.rngSeed);
        return {
          ...state,
          rngSeed: nextSeed,
          phase: 'PRE_MINIGAME',
          gradeState: {
            ...state.gradeState,
            seating,
            campus: {
              ...campus,
              period: toClassPeriod(campus.activeClassIndex),
              playerPos: syncedPos,
              stamina: syncedStamina,
              periodRemainingMs: syncedRemaining,
              activeRoomId: action.roomId,
              activeVendor: null,
              tardyPenaltyActive: false,
            },
          },
        };
      }

      if (campus.period === 'DISMISSAL' && action.roomId === 'auditorium_ceremony') {
        return buildDiplomaState({
          ...state,
          gradeState: {
            ...state.gradeState,
            campus: {
              ...campus,
              playerPos: syncedPos,
              stamina: syncedStamina,
              periodRemainingMs: syncedRemaining,
            },
          },
        });
      }

      const visitedRecessYard =
        campus.visitedRecessYard || (campus.period === 'RECESS' && action.roomId === 'recess_yard');

      const canCheckReactiveEvent =
        !campus.reactiveEventFiredThisBreak &&
        (campus.period === 'RECESS' ||
          campus.period === 'LUNCH' ||
          action.roomId === 'cafeteria' ||
          action.roomId === 'recess_yard');

      if (canCheckReactiveEvent) {
        const drawn = drawSpatialEventForRoom(
          state.grade,
          action.roomId,
          state.history.seenEventIds,
          state.history.repeatedGrades.length,
          state.rngSeed,
          state.history.unlockedTags ?? []
        );
        if (drawn.eventId) {
          return {
            ...state,
            rngSeed: drawn.nextSeed,
            phase: 'SCHOOL_EVENT',
            gradeState: {
              ...state.gradeState,
              campus: {
                ...campus,
                playerPos: syncedPos,
                stamina: syncedStamina,
                periodRemainingMs: syncedRemaining,
                activeRoomId: action.roomId,
                activeVendor: null,
                visitedRecessYard,
                reactiveEventFiredThisBreak: true,
                patrolSpottedOnEntry: Boolean(action.spottedByPatrol),
                pendingEventId: drawn.eventId,
                pendingEventReturnPhase: 'ROOM_VIEW',
                lastRoomActionOutcome: undefined,
              },
            },
            history: {
              ...state.history,
              seenEventIds: [...state.history.seenEventIds, drawn.eventId],
            },
          };
        }
        return {
          ...state,
          rngSeed: drawn.nextSeed,
          phase: 'ROOM_VIEW',
          gradeState: {
            ...state.gradeState,
            lastShopFeedback: undefined,
            campus: {
              ...campus,
              playerPos: syncedPos,
              stamina: syncedStamina,
              periodRemainingMs: syncedRemaining,
              activeRoomId: action.roomId,
              activeVendor: action.roomId === 'kiosk_shop' ? 'kiosk' : null,
              visitedRecessYard,
              patrolSpottedOnEntry: Boolean(action.spottedByPatrol),
              lastRoomActionOutcome: undefined,
            },
          },
        };
      }

      return {
        ...state,
        phase: 'ROOM_VIEW',
        gradeState: {
          ...state.gradeState,
          lastShopFeedback: undefined,
          campus: {
            ...campus,
            playerPos: syncedPos,
            stamina: syncedStamina,
            periodRemainingMs: syncedRemaining,
            activeRoomId: action.roomId,
            activeVendor: action.roomId === 'kiosk_shop' ? 'kiosk' : null,
            visitedRecessYard,
            patrolSpottedOnEntry: Boolean(action.spottedByPatrol),
            lastRoomActionOutcome: undefined,
          },
        },
      };
    }

    case 'EXIT_ROOM': {
      const campus = state.gradeState.campus;
      if (campus.period === 'RECESS' && campus.activeRoomId === 'recess_yard') {
        return finishRecessPeriod(state);
      }
      if (campus.period === 'LUNCH' && campus.activeRoomId === 'cafeteria') {
        return finishLunchPeriod(state);
      }
      const room = campus.activeRoomId ? getRoomDefinition(campus.activeRoomId) : undefined;
      const exitPos = room
        ? tileToWorldCenter(room.exitSpawn.tx, room.exitSpawn.ty)
        : campus.playerPos;
      const syncedRemaining =
        action.periodRemainingMs !== undefined
          ? Math.max(0, action.periodRemainingMs)
          : campus.periodRemainingMs;
      return {
        ...state,
        phase: 'CAMPUS_ROAM',
        gradeState: {
          ...state.gradeState,
          lastShopFeedback: undefined,
          campus: {
            ...campus,
            playerPos: exitPos,
            periodRemainingMs: syncedRemaining,
            activeRoomId: null,
            activeVendor: null,
            patrolSpottedOnEntry: false,
            lastRoomActionOutcome: undefined,
          },
        },
      };
    }

    case 'OPEN_SHADY_DEALER': {
      const campus = state.gradeState.campus;
      if (!campus.shadySpawnSpotId) return state;
      if (
        (campus.period === 'RECESS' || campus.activeRoomId === 'recess_yard') &&
        hasUsedRoomOption(state, 'recess_yard')
      ) {
        return state;
      }
      return {
        ...state,
        phase: 'ROOM_VIEW',
        gradeState: {
          ...state.gradeState,
          lastShopFeedback: undefined,
          campus: {
            ...campus,
            playerPos: action.playerPos ?? campus.playerPos,
            stamina:
              action.stamina !== undefined ? clamp(action.stamina, 0, 100) : campus.stamina,
            periodRemainingMs:
              action.periodRemainingMs !== undefined
                ? Math.max(0, action.periodRemainingMs)
                : campus.periodRemainingMs,
            activeVendor: 'shady',
            patrolSpottedOnEntry: Boolean(action.caughtByPatrol),
          },
        },
      };
    }

    case 'CLOSE_VENDOR_OVERLAY': {
      const campus = state.gradeState.campus;
      if (campus.activeRoomId === 'recess_yard') {
        return {
          ...state,
          phase: 'ROOM_VIEW',
          gradeState: {
            ...state.gradeState,
            lastShopFeedback: undefined,
            campus: {
              ...campus,
              activeVendor: null,
            },
          },
        };
      }
      return {
        ...state,
        phase: 'CAMPUS_ROAM',
        gradeState: {
          ...state.gradeState,
          lastShopFeedback: undefined,
          campus: {
            ...campus,
            activeRoomId: null,
            activeVendor: null,
          },
        },
      };
    }

    case 'EXPIRE_PERIOD_BELL': {
      const campus = state.gradeState.campus;
      if (isPassingPeriod(campus.period)) {
        const activeClass = campus.scheduledClasses[campus.activeClassIndex];
        const subject = activeClass?.subject ?? 'math_early';
        const room = getRoomDefinition(activeClass?.roomId ?? 'classroom_desk');
        const roomEntrance = room
          ? tileToWorldCenter(room.exitSpawn.tx, room.exitSpawn.ty)
          : campus.playerPos;

        const nextTardies = campus.tardiesThisGrade + 1;
        const tardyBehaviorDelta = nextTardies >= 2 ? -1 : 0;

        const tardyPrepared: RunState = {
          ...state,
          teacherRep: clamp(state.teacherRep - 8, 0, 100),
          gradeState: {
            ...state.gradeState,
            seating: 'front',
            behaviorDelta: state.gradeState.behaviorDelta + tardyBehaviorDelta,
            campus: {
              ...campus,
              period: toClassPeriod(campus.activeClassIndex),
              periodRemainingMs: 0,
              playerPos: roomEntrance,
              activeRoomId: activeClass?.roomId ?? 'classroom_desk',
              activeVendor: null,
              tardyPenaltyActive: true,
              tardiesThisGrade: nextTardies,
              scheduledClasses: campus.scheduledClasses.map((c, idx) =>
                idx === campus.activeClassIndex ? { ...c, tardy: true } : c
              ),
            },
          },
          history: {
            ...state.history,
            totalTardies: (state.history.totalTardies ?? 0) + 1,
          },
        };

        const gearCheck = rollRiskyGearAtExamStart(tardyPrepared, subject);
        return {
          ...tardyPrepared,
          rngSeed: gearCheck.nextSeed,
          phase: 'MINIGAME',
          teacherRep: gearCheck.teacherRep,
          gradeState: {
            ...tardyPrepared.gradeState,
            behaviorDelta: gearCheck.behaviorDelta,
            caughtCheatingThisLesson: false,
            extraTimeSecondsAdded: 0,
            gearCaughtThisLesson: gearCheck.gearCaughtThisLesson,
          },
        };
      }

      if (campus.period === 'RECESS') {
        return finishRecessPeriod(state);
      }

      if (campus.period === 'LUNCH') {
        return finishLunchPeriod(state);
      }

      return state;
    }

    case 'REPORT_PATROL_INFRACTION': {
      const campus = state.gradeState.campus;
      if (action.kind === 'hallway_run') {
        const nextWarn = campus.hallwayRunWarnings + 1;
        const repLoss = nextWarn >= 2 ? -2 : 0;
        return {
          ...state,
          teacherRep: clamp(state.teacherRep + repLoss, 0, 100),
          gradeState: {
            ...state.gradeState,
            campus: {
              ...campus,
              hallwayRunWarnings: nextWarn,
            },
          },
        };
      }

      // recess_loiter
      return {
        ...state,
        teacherRep: clamp(state.teacherRep - 4, 0, 100),
      };
    }

    case 'GO_TO_DIPLOMA_DIRECT': {
      return buildDiplomaState(state);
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

    case 'USE_CAMPUS_SPRINT_ITEM': {
      const idx = state.consumables.indexOf(action.itemId);
      if (idx === -1) return state;
      const def = getShopItem(action.itemId);
      if (!def.onUse) return state;

      const nextConsumables = [...state.consumables];
      nextConsumables.splice(idx, 1);

      const crash = def.onUse.nextMiniGameBoost
        ? {
            timeMultiplier: def.onUse.nextMiniGameBoost.crashTimeMultiplier,
            zoneMultiplier: def.onUse.nextMiniGameBoost.crashZoneMultiplier,
          }
        : state.pendingCrash;

      return {
        ...state,
        consumables: nextConsumables,
        pendingCrash: crash,
        itemUseCounts: {
          ...state.itemUseCounts,
          [def.id]: (state.itemUseCounts[def.id] ?? 0) + 1,
        },
        gradeState: {
          ...state.gradeState,
          consumablesUsedThisGrade: (state.gradeState.consumablesUsedThisGrade ?? 0) + 1,
          behaviorDelta: state.gradeState.behaviorDelta + (def.onUse.behaviorDelta ?? 0),
          campus: {
            ...state.gradeState.campus,
            stamina: 100,
            campusSprintBoostActive: true,
          },
        },
        history: {
          ...state.history,
          energyDrinksConsumed:
            state.history.energyDrinksConsumed +
            (def.onUse.tracksStat === 'energyDrinksConsumed' ? 1 : 0),
        },
      };
    }

    case 'SWAP_LOCKER_ITEM': {
      const maxSlots = getMaxConsumables(state.ownedGear);
      if (action.direction === 'to_belt') {
        if (state.consumables.length >= maxSlots) return state;
        const idx = state.lockerConsumables.indexOf(action.itemId);
        if (idx === -1) return state;
        const nextLocker = [...state.lockerConsumables];
        nextLocker.splice(idx, 1);
        return {
          ...state,
          consumables: [...state.consumables, action.itemId],
          lockerConsumables: nextLocker,
        };
      }

      const idx = state.consumables.indexOf(action.itemId);
      if (idx === -1) return state;
      const nextBelt = [...state.consumables];
      nextBelt.splice(idx, 1);
      return {
        ...state,
        consumables: nextBelt,
        lockerConsumables: [...state.lockerConsumables, action.itemId],
      };
    }

    case 'START_MINIGAME': {
      const activeClass =
        state.gradeState.campus.scheduledClasses[state.gradeState.campus.activeClassIndex];
      const subject = activeClass?.subject ?? 'math_early';
      const gearCheck = rollRiskyGearAtExamStart(state, subject);

      return {
        ...state,
        rngSeed: gearCheck.nextSeed,
        phase: 'MINIGAME',
        teacherRep: gearCheck.teacherRep,
        gradeState: {
          ...state.gradeState,
          behaviorDelta: gearCheck.behaviorDelta,
          caughtCheatingThisLesson: false,
          extraTimeSecondsAdded: 0,
          gearCaughtThisLesson: gearCheck.gearCaughtThisLesson,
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

      const activeClass =
        state.gradeState.campus.scheduledClasses[state.gradeState.campus.activeClassIndex];
      const mutator = activeClass?.mutator;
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
      const campus = state.gradeState.campus;
      const activeClass = campus.scheduledClasses[campus.activeClassIndex];
      const mutator = activeClass?.mutator;
      const mutDef = mutator ? getMutatorById(mutator) : undefined;
      const mods = computeMiniGameModifiers(state, action.subject, mutator);
      const bonus = action.score > 0 ? mods.scoreBonus : 0;
      const clampedScore = clamp(Math.round(action.score + bonus), 0, 100);
      const gradeVal = scoreToGrade(clampedScore);

      const prevList = state.gradeState.subjectScoreHistory[action.subject] ?? [];
      const nextList = [...prevList, clampedScore];
      const avgScore = Math.round(
        nextList.reduce((acc, n) => acc + n, 0) / nextList.length
      );
      const avgGrade = scoreToGrade(avgScore);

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

      const updatedClasses: ScheduledClassSlot[] = campus.scheduledClasses.map((c, idx) =>
        idx === campus.activeClassIndex
          ? { ...c, completed: true, score: clampedScore }
          : c
      );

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
          subjectScoreHistory: {
            ...state.gradeState.subjectScoreHistory,
            [action.subject]: nextList,
          },
          subjectScores: {
            ...state.gradeState.subjectScores,
            [action.subject]: avgScore,
          },
          subjectGrades: {
            ...state.gradeState.subjectGrades,
            [action.subject]: avgGrade,
          },
          lastMiniGameResult: {
            subject: action.subject,
            rawScore: clampedScore,
            grade: gradeVal,
            wasCaughtCheating: state.gradeState.caughtCheatingThisLesson,
            wasTardy: campus.tardyPenaltyActive,
            gearCaughtItemId: state.gradeState.gearCaughtThisLesson,
            mutator,
            mutatorBonusCredits: mutatorBonusCredits || undefined,
            mutatorBonusTeacherRep: mutatorBonusTeacherRep || undefined,
            comebackTeacherRep: comebackTeacherRep || undefined,
          },
          campus: {
            ...campus,
            tardyPenaltyActive: false,
            scheduledClasses: updatedClasses,
          },
        },
      };
    }

    case 'CONTINUE_AFTER_MINIGAME': {
      const campus = state.gradeState.campus;
      const completedClass = campus.scheduledClasses[campus.activeClassIndex];
      const exitRoom = getRoomDefinition(completedClass?.roomId ?? 'classroom_desk');
      const exitPos = exitRoom
        ? tileToWorldCenter(exitRoom.exitSpawn.tx, exitRoom.exitSpawn.ty)
        : tileToWorldCenter(CAMPUS_MAP.spawnTile.tx, CAMPUS_MAP.spawnTile.ty);

      const nextPeriod = getNextPeriodAfterClass(campus.activeClassIndex);
      const duration = getPeriodDurationMs(nextPeriod);
      const nextClassIndex =
        nextPeriod === 'DISMISSAL' ? 4 : getClassIndexForPeriod(nextPeriod === 'RECESS' ? 'PASSING_3' : nextPeriod === 'LUNCH' ? 'PASSING_4' : nextPeriod);

      const shady = refreshShadyVendorForBreak(state, nextPeriod, state.rngSeed);

      return {
        ...state,
        rngSeed: shady.nextSeed,
        phase: 'CAMPUS_ROAM',
        gradeState: {
          ...state.gradeState,
          campus: {
            ...campus,
            period: nextPeriod,
            periodDurationMs: duration,
            periodRemainingMs: duration,
            playerPos: exitPos,
            activeRoomId: null,
            activeVendor: null,
            campusSprintBoostActive: false,
            activeClassIndex: nextClassIndex,
            reactiveEventFiredThisBreak: false,
            shadySpawnSpotId: shady.shadySpawnSpotId,
            shadyOffers: shady.shadyOffers,
            lastRoomActionOutcome: undefined,
          },
        },
      };
    }

    case 'CHOOSE_EVENT_OPTION': {
      const eventId = state.gradeState.campus.pendingEventId;
      if (!eventId) return state;
      const evt = getEventById(eventId);
      const choice = evt.choices[action.choiceIndex] ?? evt.choices[0];

      const nextCredits = Math.max(0, state.credits + choice.creditsDelta);
      const positiveCredits = choice.creditsDelta > 0 ? choice.creditsDelta : 0;
      const prevTags = state.history.unlockedTags ?? [];
      const nextTags =
        choice.grantsTag && !prevTags.includes(choice.grantsTag)
          ? [...prevTags, choice.grantsTag]
          : prevTags;

      const returnPhase = state.gradeState.campus.pendingEventReturnPhase ?? 'ROOM_VIEW';

      return {
        ...state,
        phase: returnPhase,
        credits: nextCredits,
        totalCreditsEarned: state.totalCreditsEarned + positiveCredits,
        teacherRep: clamp(state.teacherRep + choice.teacherRepDelta, 0, 100),
        classRep: clamp(state.classRep + choice.classRepDelta, 0, 100),
        gradeState: {
          ...state.gradeState,
          behaviorDelta: state.gradeState.behaviorDelta + choice.behaviorDelta,
          lastEventOutcome: {
            eventId,
            choiceIndex: action.choiceIndex,
            teacherRepDelta: choice.teacherRepDelta,
            classRepDelta: choice.classRepDelta,
            behaviorDelta: choice.behaviorDelta,
            creditsDelta: choice.creditsDelta,
          },
          campus: {
            ...state.gradeState.campus,
            pendingEventId: null,
          },
        },
        history: {
          ...state.history,
          unlockedTags: nextTags,
        },
      };
    }

    case 'CONTINUE_AFTER_EVENT': {
      return {
        ...state,
        phase: state.gradeState.campus.activeRoomId ? 'ROOM_VIEW' : 'CAMPUS_ROAM',
      };
    }

    case 'OPEN_RECESS_HUSTLE': {
      if (hasUsedRoomOption(state, 'recess_yard')) return state;
      return {
        ...state,
        phase: 'RECESS_HUSTLE',
        gradeState: {
          ...state.gradeState,
          campus: {
            ...state.gradeState.campus,
            periodRemainingMs:
              action.periodRemainingMs !== undefined
                ? Math.max(0, action.periodRemainingMs)
                : state.gradeState.campus.periodRemainingMs,
          },
        },
      };
    }

    case 'CHOOSE_RECESS_HUSTLE': {
      if (hasUsedRoomOption(state, 'recess_yard')) return state;
      const monitorNearby =
        action.monitorNearby ?? state.gradeState.campus.patrolSpottedOnEntry;
      const { outcome, nextSeed } = resolveRecessHustle(
        action.hustleId,
        state.ownedGear,
        state.rngSeed,
        state.gradeState.seating,
        monitorNearby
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
        phase: outcome.canDoubleDown ? 'RECESS_OUTCOME' : 'ROOM_VIEW',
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
          campus: {
            ...state.gradeState.campus,
            activeRoomId: 'recess_yard',
            recessUsedThisGrade: true,
          },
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

      return updated;
    }

    case 'DOUBLE_DOWN_HUSTLE': {
      const prev = state.gradeState.lastHustleOutcome;
      if (!prev || !prev.canDoubleDown || prev.doubledDown) return state;
      const def = getHustleById(prev.hustleId);
      const roll = nextRandom(state.rngSeed);
      const busted = roll.value < Math.min(0.8, def.riskChance + 0.18);

      if (busted) {
        const lostCredits = -prev.creditsDelta;
        return {
          ...state,
          rngSeed: roll.nextSeed,
          phase: 'ROOM_VIEW',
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
      }

      const bonusCredits = Math.round(prev.creditsDelta * 0.75);
      return {
        ...state,
        rngSeed: roll.nextSeed,
        phase: 'ROOM_VIEW',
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
    }

    case 'CONTINUE_AFTER_RECESS': {
      return {
        ...state,
        phase: 'ROOM_VIEW',
        gradeState: {
          ...state.gradeState,
          campus: {
            ...state.gradeState.campus,
            activeRoomId: 'recess_yard',
          },
        },
      };
    }

    case 'TRIGGER_ROOM_HOTSPOT': {
      const def = getRoomActionById(action.actionId);
      if (!def) return state;
      const campus = state.gradeState.campus;
      if (hasUsedRoomOption(state, def.roomId)) {
        return state;
      }

      let nextSeed = state.rngSeed;
      let busted = false;
      if (def.bustChanceBase && def.bustChanceBase > 0) {
        const seen = action.seenByPatrol ?? campus.patrolSpottedOnEntry;
        const effectiveChance = def.requiresStealth
          ? seen
            ? Math.min(0.85, def.bustChanceBase * 1.8)
            : def.bustChanceBase * 0.35
          : def.bustChanceBase;
        const roll = rollProbability(effectiveChance, nextSeed);
        nextSeed = roll.nextSeed;
        busted = roll.hit;
      }

      const eff = def.effect;
      const bustEff = def.bustEffect;

      const creditsDelta = busted ? 0 : (eff.creditsDelta ?? 0);
      const teacherRepDelta = busted
        ? (bustEff?.teacherRepDelta ?? -8)
        : (eff.teacherRepDelta ?? 0);
      const classRepDelta = eff.classRepDelta ?? 0;
      const behaviorDelta = busted
        ? (bustEff?.behaviorDelta ?? 0)
        : (eff.behaviorDelta ?? 0);
      const staminaDelta = eff.staminaDelta ?? 0;

      const baseRemaining =
        action.periodRemainingMs !== undefined
          ? Math.max(0, action.periodRemainingMs)
          : campus.periodRemainingMs;

      const nextRemaining =
        def.timeCostSec > 0 && baseRemaining > 0
          ? Math.max(1000, baseRemaining - def.timeCostSec * 1000)
          : baseRemaining;

      const nextClasses = eff.revealsMutators
        ? campus.scheduledClasses.map((c) => ({ ...c, mutatorRevealed: true }))
        : campus.scheduledClasses;

      const nextBoost =
        !busted && eff.nextExamBoost && !state.activeBoostNext
          ? {
              itemId: def.id,
              labelKey: `roomActions.${def.id}.title`,
              ...eff.nextExamBoost,
            }
          : state.activeBoostNext;

      return {
        ...state,
        rngSeed: nextSeed,
        credits: Math.max(0, state.credits + creditsDelta),
        totalCreditsEarned: state.totalCreditsEarned + Math.max(0, creditsDelta),
        teacherRep: clamp(state.teacherRep + teacherRepDelta, 0, 100),
        classRep: clamp(state.classRep + classRepDelta, 0, 100),
        activeBoostNext: nextBoost,
        pendingCrash: eff.clearsCrash ? null : state.pendingCrash,
        gradeState: {
          ...state.gradeState,
          behaviorDelta: state.gradeState.behaviorDelta + behaviorDelta,
          campus: {
            ...campus,
            periodRemainingMs: nextRemaining,
            stamina: clamp(campus.stamina + staminaDelta, 0, 100),
            scheduledClasses: nextClasses,
            ateLunch: campus.ateLunch || Boolean(eff.marksAteLunch),
            hungryDebuff: eff.clearsHungry ? false : campus.hungryDebuff,
            nurseUsedThisGrade:
              campus.nurseUsedThisGrade || def.roomId === 'nurse_office',
            libraryUsedThisGrade:
              campus.libraryUsedThisGrade || def.roomId === 'library_study',
            gymWarmupUsedThisGrade:
              campus.gymWarmupUsedThisGrade || def.roomId === 'gym_track',
            principalUsedThisGrade:
              campus.principalUsedThisGrade || def.roomId === 'principals_office',
            triggeredActionIds: [...campus.triggeredActionIds, def.id],
            lastRoomActionOutcome: {
              actionId: def.id,
              roomId: def.roomId,
              busted,
              creditsDelta,
              teacherRepDelta,
              classRepDelta,
              behaviorDelta,
              staminaDelta,
              clearsCrash: eff.clearsCrash,
              clearsHungry: eff.clearsHungry,
              marksAteLunch: eff.marksAteLunch,
              revealsMutators: eff.revealsMutators,
            },
          },
        },
        history: {
          ...state.history,
          mischiefPulled:
            (state.history.mischiefPulled ?? 0) +
            (def.requiresStealth && !busted ? 1 : 0),
        },
      };
    }

    case 'BUY_VENDOR_ITEM': {
      const def = getShopItem(action.itemId);
      const campus = state.gradeState.campus;

      let price = def.cost;
      let nextKioskOffers = campus.kioskOffers;
      let nextShadyOffers = campus.shadyOffers;

      if (action.vendor === 'kiosk') {
        const idx = campus.kioskOffers.findIndex((o) => o.itemId === def.id && !o.sold);
        if (idx === -1) return state;
        if (state.credits < price) return state;
        nextKioskOffers = campus.kioskOffers.map((o, i) =>
          i === idx ? { ...o, sold: true } : o
        );
      } else {
        const idx = campus.shadyOffers.findIndex((o) => o.itemId === def.id && !o.sold);
        if (idx === -1) return state;
        price = campus.shadyOffers[idx].price;
        if (state.credits < price) return state;
        nextShadyOffers = campus.shadyOffers.map((o, i) =>
          i === idx ? { ...o, sold: true } : o
        );
      }

      const isRecessShadyDeal =
        action.vendor === 'shady' &&
        (campus.period === 'RECESS' || campus.activeRoomId === 'recess_yard');
      const nextRecessUsed = campus.recessUsedThisGrade || isRecessShadyDeal;
      const nextShadyRecessUsed =
        campus.shadyUsedInRecessThisGrade || isRecessShadyDeal;

      // Shady deal sight check
      let nextSeed = state.rngSeed;
      const shadyCaught = action.caughtByPatrol ?? campus.patrolSpottedOnEntry;
      if (action.vendor === 'shady' && shadyCaught) {
        const bustRoll = rollProbability(0.55, nextSeed);
        nextSeed = bustRoll.nextSeed;
        if (bustRoll.hit) {
          return {
            ...state,
            rngSeed: nextSeed,
            credits: state.credits - price,
            teacherRep: clamp(state.teacherRep - 12, 0, 100),
            gradeState: {
              ...state.gradeState,
              lastShopFeedback: {
                itemId: def.id,
                vendor: action.vendor,
                confiscated: true,
                teacherRepDelta: -12,
                classRepDelta: 0,
              },
              campus: {
                ...campus,
                kioskOffers: nextKioskOffers,
                shadyOffers: nextShadyOffers,
                recessUsedThisGrade: nextRecessUsed,
                shadyUsedInRecessThisGrade: nextShadyRecessUsed,
              },
            },
          };
        }
      }

      if (def.type === 'gear') {
        if (state.ownedGear.includes(def.id)) return state;
        const teacherDelta = def.onPurchase?.teacherRepDelta ?? 0;
        const classDelta = def.onPurchase?.classRepDelta ?? 0;
        const behaviorDelta = def.onPurchase?.behaviorDelta ?? 0;

        return {
          ...state,
          rngSeed: nextSeed,
          credits: state.credits - price,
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
              vendor: action.vendor,
              confiscated: false,
              teacherRepDelta: teacherDelta,
              classRepDelta: classDelta,
            },
            campus: {
              ...campus,
              kioskOffers: nextKioskOffers,
              shadyOffers: nextShadyOffers,
              recessUsedThisGrade: nextRecessUsed,
              shadyUsedInRecessThisGrade: nextShadyRecessUsed,
            },
          },
          history: {
            ...state.history,
            shadyDealsMade:
              (state.history.shadyDealsMade ?? 0) + (action.vendor === 'shady' ? 1 : 0),
          },
        };
      }

      if (isInstantConsumable(def.id)) {
        const used = applyConsumableUse(state, def, null, price, action.vendor);
        if (used === state) return state;
        return {
          ...used,
          gradeState: {
            ...used.gradeState,
            campus: {
              ...used.gradeState.campus,
              kioskOffers: nextKioskOffers,
              shadyOffers: nextShadyOffers,
              recessUsedThisGrade: nextRecessUsed,
              shadyUsedInRecessThisGrade: nextShadyRecessUsed,
            },
          },
          history: {
            ...used.history,
            shadyDealsMade:
              (used.history.shadyDealsMade ?? 0) + (action.vendor === 'shady' ? 1 : 0),
          },
        };
      }

      const maxSlots = getMaxConsumables(state.ownedGear);
      const beltFull = state.consumables.length >= maxSlots;

      return {
        ...state,
        rngSeed: nextSeed,
        credits: state.credits - price,
        consumables: beltFull ? state.consumables : [...state.consumables, def.id],
        lockerConsumables: beltFull
          ? [...state.lockerConsumables, def.id]
          : state.lockerConsumables,
        gradeState: {
          ...state.gradeState,
          lastShopFeedback: {
            itemId: def.id,
            vendor: action.vendor,
            confiscated: false,
            teacherRepDelta: 0,
            classRepDelta: 0,
            storedInLocker: beltFull,
          },
          campus: {
            ...campus,
            kioskOffers: nextKioskOffers,
            shadyOffers: nextShadyOffers,
            recessUsedThisGrade: nextRecessUsed,
            shadyUsedInRecessThisGrade: nextShadyRecessUsed,
          },
        },
        history: {
          ...state.history,
          shadyDealsMade:
            (state.history.shadyDealsMade ?? 0) + (action.vendor === 'shady' ? 1 : 0),
        },
      };
    }

    case 'BUY_SHOP_ITEM': {
      return gameReducer(state, {
        type: 'BUY_VENDOR_ITEM',
        vendor: 'kiosk',
        itemId: action.itemId,
      });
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

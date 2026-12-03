import daresData from '../data/dares.json';
import eventsData from '../data/events.json';
import mutatorsData from '../data/mutators.json';
import roomActionsData from '../data/roomActions.json';
import { CAMPUS_MAP } from './campusPhysics';
import { getEventEnvironment, getSubjectEnvironment } from './environments';
import { getActiveSubjects } from './grading';
import { nextRandom, shuffleWithSeed } from './prng';
import type {
  DareDefinition,
  EventDefinition,
  GradeLevel,
  GradeStep,
  LessonMutatorId,
  MutatorDefinition,
  RoomActionDefinition,
  RoomId,
  ScheduledClassSlot,
  SchoolPeriod,
  SeatingPosition,
  SubjectId,
  YearlyDareId,
} from './types';

export const ALL_EVENTS = eventsData as EventDefinition[];
export const ALL_DARES = daresData as DareDefinition[];
export const ALL_MUTATORS = mutatorsData as MutatorDefinition[];
export const ALL_ROOM_ACTIONS = roomActionsData as RoomActionDefinition[];

export const PERIOD_DURATIONS_MS: Record<SchoolPeriod, number> = {
  MORNING_ARRIVAL: 0,
  PASSING_1: 18000,
  CLASS_1: 0,
  PASSING_2: 16000,
  CLASS_2: 0,
  RECESS: 28000,
  PASSING_3: 16000,
  CLASS_3: 0,
  LUNCH: 28000,
  PASSING_4: 16000,
  CLASS_4: 0,
  PASSING_5: 16000,
  CLASS_5: 0,
  DISMISSAL: 0,
};

export function getPeriodDurationMs(period: SchoolPeriod): number {
  return PERIOD_DURATIONS_MS[period] ?? 0;
}

export function isPassingPeriod(period: SchoolPeriod): boolean {
  return (
    period === 'PASSING_1' ||
    period === 'PASSING_2' ||
    period === 'PASSING_3' ||
    period === 'PASSING_4' ||
    period === 'PASSING_5'
  );
}

export function getClassIndexForPeriod(period: SchoolPeriod): number {
  switch (period) {
    case 'PASSING_1':
    case 'CLASS_1':
      return 0;
    case 'PASSING_2':
    case 'CLASS_2':
      return 1;
    case 'PASSING_3':
    case 'CLASS_3':
      return 2;
    case 'PASSING_4':
    case 'CLASS_4':
      return 3;
    case 'PASSING_5':
    case 'CLASS_5':
      return 4;
    default:
      return 0;
  }
}

export function getNextPeriodAfterClass(classIndex: number): SchoolPeriod {
  switch (classIndex) {
    case 0:
      return 'PASSING_2';
    case 1:
      return 'RECESS';
    case 2:
      return 'LUNCH';
    case 3:
      return 'PASSING_5';
    default:
      return 'DISMISSAL';
  }
}

export function getDareById(id: YearlyDareId): DareDefinition | undefined {
  return ALL_DARES.find((d) => d.id === id);
}

export function getMutatorById(id: LessonMutatorId): MutatorDefinition | undefined {
  return ALL_MUTATORS.find((m) => m.id === id);
}

export function getRoomActionById(id: string): RoomActionDefinition | undefined {
  return ALL_ROOM_ACTIONS.find((a) => a.id === id);
}

export function getRoomActionsForRoom(
  roomId: RoomId,
  grade: GradeLevel,
  period: SchoolPeriod
): RoomActionDefinition[] {
  return ALL_ROOM_ACTIONS.filter((action) => {
    if (action.roomId !== roomId) return false;
    if (action.minGrade && grade < action.minGrade) return false;
    if (action.activePeriods && !action.activePeriods.includes(period)) return false;
    return true;
  });
}

export function drawYearlyDare(seed: number): { dareId: YearlyDareId; nextSeed: number } {
  const roll = nextRandom(seed);
  const idx = Math.floor(roll.value * ALL_DARES.length) % ALL_DARES.length;
  return { dareId: ALL_DARES[idx].id, nextSeed: roll.nextSeed };
}

export function getEventById(id: string): EventDefinition {
  const found = ALL_EVENTS.find((e) => e.id === id);
  if (!found) {
    throw new Error(`Unknown event ID: ${id}`);
  }
  return found;
}

export function rollRandomSeating(seed: number): { seating: SeatingPosition; nextSeed: number } {
  const roll = nextRandom(seed);
  const seating: SeatingPosition =
    roll.value < 0.25 ? 'front' : roll.value < 0.75 ? 'middle' : 'back';
  return { seating, nextSeed: roll.nextSeed };
}

export function rollShadySpawnSpot(
  seed: number,
  period: SchoolPeriod
): { spotId: string | null; nextSeed: number } {
  const spawnRoll = nextRandom(seed);
  let currentSeed = spawnRoll.nextSeed;
  const spawnChance = period === 'RECESS' ? 0.8 : 0.65;
  if (spawnRoll.value >= spawnChance || CAMPUS_MAP.shadySpots.length === 0) {
    return { spotId: null, nextSeed: currentSeed };
  }
  const pick = nextRandom(currentSeed);
  currentSeed = pick.nextSeed;
  if (period === 'RECESS' && pick.value < 0.55) {
    const yardSpot = CAMPUS_MAP.shadySpots.find((s) => s.areaHintRoom === 'recess_yard');
    if (yardSpot) return { spotId: yardSpot.id, nextSeed: currentSeed };
  }
  const idx = Math.floor(pick.value * CAMPUS_MAP.shadySpots.length) % CAMPUS_MAP.shadySpots.length;
  return { spotId: CAMPUS_MAP.shadySpots[idx].id, nextSeed: currentSeed };
}

export function drawGradeEvents(
  grade: GradeLevel,
  seenEventIds: string[],
  timesRepeated: number,
  seed: number,
  unlockedTags: string[] = []
): { eventIds: string[]; nextSeed: number } {
  const countRoll = nextRandom(seed);
  let currentSeed = countRoll.nextSeed;
  const desiredCount = countRoll.value < 0.5 ? 2 : 3;

  const isEligibleTag = (evt: EventDefinition) =>
    !evt.requiresTag || unlockedTags.includes(evt.requiresTag);

  const eligible = ALL_EVENTS.filter(
    (evt) =>
      grade >= evt.minGrade &&
      grade <= evt.maxGrade &&
      !seenEventIds.includes(evt.id) &&
      isEligibleTag(evt)
  );

  const pool =
    eligible.length >= desiredCount
      ? eligible
      : ALL_EVENTS.filter((evt) => !seenEventIds.includes(evt.id) && isEligibleTag(evt));

  const shuffled = shuffleWithSeed(pool, currentSeed);
  currentSeed = shuffled.nextSeed;

  let ordered = shuffled.items;
  const callbacks = ordered.filter((e) => Boolean(e.requiresTag));
  const nonCallbacks = ordered.filter((e) => !e.requiresTag);
  ordered = [...callbacks, ...nonCallbacks];

  if (timesRepeated >= 1) {
    const bonus = ordered.filter((e) => (e.repeatBonusWeight ?? 0) > 0);
    const rest = ordered.filter((e) => (e.repeatBonusWeight ?? 0) === 0);
    ordered = [...bonus, ...rest];
  }

  return {
    eventIds: ordered.slice(0, desiredCount).map((e) => e.id),
    nextSeed: currentSeed,
  };
}

export function drawSpatialEventForRoom(
  grade: GradeLevel,
  roomId: RoomId,
  seenEventIds: string[],
  timesRepeated: number,
  seed: number,
  unlockedTags: string[] = []
): { eventId: string | null; nextSeed: number } {
  const chanceRoll = nextRandom(seed);
  let currentSeed = chanceRoll.nextSeed;
  const triggerChance = roomId === 'cafeteria' || roomId === 'recess_yard' ? 0.58 : 0.35;
  if (chanceRoll.value >= triggerChance) {
    return { eventId: null, nextSeed: currentSeed };
  }

  const isEligibleTag = (evt: EventDefinition) =>
    !evt.requiresTag || unlockedTags.includes(evt.requiresTag);

  const matchesRoom = (evt: EventDefinition) => {
    const rooms = evt.roomIds ?? [getEventEnvironment(evt.assetId)];
    return rooms.includes(roomId);
  };

  let eligible = ALL_EVENTS.filter(
    (evt) =>
      grade >= evt.minGrade &&
      grade <= evt.maxGrade &&
      !seenEventIds.includes(evt.id) &&
      isEligibleTag(evt) &&
      matchesRoom(evt)
  );

  if (eligible.length === 0 && (roomId === 'hallway_lockers' || roomId === 'classroom_desk')) {
    eligible = ALL_EVENTS.filter(
      (evt) =>
        grade >= evt.minGrade &&
        grade <= evt.maxGrade &&
        !seenEventIds.includes(evt.id) &&
        isEligibleTag(evt)
    );
  }

  if (eligible.length === 0) {
    return { eventId: null, nextSeed: currentSeed };
  }

  const shuffled = shuffleWithSeed(eligible, currentSeed);
  currentSeed = shuffled.nextSeed;

  let ordered = shuffled.items;
  const callbacks = ordered.filter((e) => Boolean(e.requiresTag));
  const nonCallbacks = ordered.filter((e) => !e.requiresTag);
  ordered = [...callbacks, ...nonCallbacks];

  if (timesRepeated >= 1) {
    const bonus = ordered.filter((e) => (e.repeatBonusWeight ?? 0) > 0);
    const rest = ordered.filter((e) => (e.repeatBonusWeight ?? 0) === 0);
    ordered = [...bonus, ...rest];
  }

  return { eventId: ordered[0]?.id ?? null, nextSeed: currentSeed };
}

function rollLessonMutator(
  grade: GradeLevel,
  seed: number
): { mutator?: LessonMutatorId; nextSeed: number } {
  const roll = nextRandom(seed);
  const eligible = ALL_MUTATORS.filter((m) => grade >= m.minGrade);
  if (roll.value >= 0.32 || eligible.length === 0) {
    return { mutator: undefined, nextSeed: roll.nextSeed };
  }
  const pick = nextRandom(roll.nextSeed);
  const idx = Math.floor(pick.value * eligible.length) % eligible.length;
  return { mutator: eligible[idx].id, nextSeed: pick.nextSeed };
}

export function generateFiveClassSchedule(
  grade: GradeLevel,
  seed: number
): { scheduledClasses: ScheduledClassSlot[]; nextSeed: number } {
  const activeSubjects = getActiveSubjects(grade);
  const coreShuffle = shuffleWithSeed(activeSubjects, seed);
  let currentSeed = coreShuffle.nextSeed;

  const extraPool = shuffleWithSeed(activeSubjects, currentSeed);
  currentSeed = extraPool.nextSeed;

  // Guarantee all 3 band subjects appear, plus 2 distinct extra periods = 5 classes total
  const fiveSubjects: SubjectId[] = [
    ...coreShuffle.items,
    ...extraPool.items.slice(0, 2),
  ];
  const finalOrder = shuffleWithSeed(fiveSubjects, currentSeed);
  currentSeed = finalOrder.nextSeed;

  const scheduledClasses: ScheduledClassSlot[] = finalOrder.items.map((subject, idx) => {
    const mutRoll = rollLessonMutator(grade, currentSeed);
    currentSeed = mutRoll.nextSeed;
    return {
      slotIndex: idx as 0 | 1 | 2 | 3 | 4,
      subject,
      roomId: getSubjectEnvironment(subject),
      ...(mutRoll.mutator ? { mutator: mutRoll.mutator } : {}),
      completed: false,
    };
  });

  return { scheduledClasses, nextSeed: currentSeed };
}

export function generateGradeSchedule(
  grade: GradeLevel,
  seenEventIds: string[],
  timesRepeated: number,
  seed: number,
  unlockedTags: string[] = []
): { steps: GradeStep[]; nextSeed: number } {
  const { scheduledClasses, nextSeed: s1 } = generateFiveClassSchedule(grade, seed);
  const { eventIds, nextSeed: s2 } = drawGradeEvents(
    grade,
    seenEventIds,
    timesRepeated,
    s1,
    unlockedTags
  );

  const steps: GradeStep[] = [];
  let eventIdx = 0;

  for (let i = 0; i < scheduledClasses.length; i++) {
    const cls = scheduledClasses[i];
    steps.push({
      type: 'minigame',
      subject: cls.subject,
      ...(cls.mutator ? { mutator: cls.mutator } : {}),
    });

    if (i === 1) {
      steps.push({ type: 'hustle' });
    }
    if ((i === 0 || i === 2 || i === 3) && eventIdx < eventIds.length) {
      steps.push({ type: 'event', eventId: eventIds[eventIdx++] });
    }
  }

  while (eventIdx < eventIds.length) {
    steps.push({ type: 'event', eventId: eventIds[eventIdx++] });
  }

  return { steps, nextSeed: s2 };
}

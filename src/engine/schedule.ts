import daresData from '../data/dares.json';
import eventsData from '../data/events.json';
import mutatorsData from '../data/mutators.json';
import { getActiveSubjects } from './grading';
import { nextRandom, shuffleWithSeed } from './prng';
import type {
  DareDefinition,
  EventDefinition,
  GradeLevel,
  GradeStep,
  LessonMutatorId,
  MutatorDefinition,
  YearlyDareId,
} from './types';

export const ALL_EVENTS = eventsData as EventDefinition[];
export const ALL_DARES = daresData as DareDefinition[];
export const ALL_MUTATORS = mutatorsData as MutatorDefinition[];

export function getDareById(id: YearlyDareId): DareDefinition | undefined {
  return ALL_DARES.find((d) => d.id === id);
}

export function getMutatorById(id: LessonMutatorId): MutatorDefinition | undefined {
  return ALL_MUTATORS.find((m) => m.id === id);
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

  // Fallback to any unseen event if tier pool is ever exhausted
  const pool =
    eligible.length >= desiredCount
      ? eligible
      : ALL_EVENTS.filter((evt) => !seenEventIds.includes(evt.id) && isEligibleTag(evt));

  const shuffled = shuffleWithSeed(pool, currentSeed);
  currentSeed = shuffled.nextSeed;

  let ordered = shuffled.items;
  // Prioritize callback events unlocked by previous choices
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

function rollLessonMutator(
  grade: GradeLevel,
  seed: number
): { mutator?: LessonMutatorId; nextSeed: number } {
  const roll = nextRandom(seed);
  const eligible = ALL_MUTATORS.filter((m) => grade >= m.minGrade);
  if (roll.value >= 0.36 || eligible.length === 0) {
    return { mutator: undefined, nextSeed: roll.nextSeed };
  }
  const pick = nextRandom(roll.nextSeed);
  const idx = Math.floor(pick.value * eligible.length) % eligible.length;
  return { mutator: eligible[idx].id, nextSeed: pick.nextSeed };
}

export function generateGradeSchedule(
  grade: GradeLevel,
  seenEventIds: string[],
  timesRepeated: number,
  seed: number,
  unlockedTags: string[] = []
): { steps: GradeStep[]; nextSeed: number } {
  const subjects = getActiveSubjects(grade);
  const { eventIds, nextSeed } = drawGradeEvents(
    grade,
    seenEventIds,
    timesRepeated,
    seed,
    unlockedTags
  );

  let currentSeed = nextSeed;
  const steps: GradeStep[] = [];
  let eventIdx = 0;

  for (let i = 0; i < subjects.length; i++) {
    const mutRoll = rollLessonMutator(grade, currentSeed);
    currentSeed = mutRoll.nextSeed;
    steps.push({
      type: 'minigame',
      subject: subjects[i],
      ...(mutRoll.mutator ? { mutator: mutRoll.mutator } : {}),
    });

    // Interleave events between mini-games
    if (i === 0 && eventIdx < eventIds.length) {
      steps.push({ type: 'event', eventId: eventIds[eventIdx++] });
    }
    if (i === 1) {
      // Mid-grade recess opportunity
      steps.push({ type: 'hustle' });
      if (eventIdx < eventIds.length) {
        steps.push({ type: 'event', eventId: eventIds[eventIdx++] });
      }
    }
    if (i === 2 && eventIdx < eventIds.length) {
      steps.push({ type: 'event', eventId: eventIds[eventIdx++] });
    }
  }

  while (eventIdx < eventIds.length) {
    steps.push({ type: 'event', eventId: eventIds[eventIdx++] });
  }

  return { steps, nextSeed: currentSeed };
}

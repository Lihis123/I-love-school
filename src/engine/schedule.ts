import eventsData from '../data/events.json';
import { getActiveSubjects } from './grading';
import { nextRandom, shuffleWithSeed } from './prng';
import type { EventDefinition, GradeLevel, GradeStep } from './types';

export const ALL_EVENTS = eventsData as EventDefinition[];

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
  seed: number
): { eventIds: string[]; nextSeed: number } {
  const countRoll = nextRandom(seed);
  let currentSeed = countRoll.nextSeed;
  const desiredCount = countRoll.value < 0.5 ? 2 : 3;

  const eligible = ALL_EVENTS.filter(
    (evt) =>
      grade >= evt.minGrade &&
      grade <= evt.maxGrade &&
      !seenEventIds.includes(evt.id)
  );

  // Fallback to any unseen event if tier pool is ever exhausted
  const pool =
    eligible.length >= desiredCount
      ? eligible
      : ALL_EVENTS.filter((evt) => !seenEventIds.includes(evt.id));

  // Weighted/prioritized shuffle: repeatBonusWeight events float to front when timesRepeated >= 1
  const shuffled = shuffleWithSeed(pool, currentSeed);
  currentSeed = shuffled.nextSeed;

  let ordered = shuffled.items;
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

export function generateGradeSchedule(
  grade: GradeLevel,
  seenEventIds: string[],
  timesRepeated: number,
  seed: number
): { steps: GradeStep[]; nextSeed: number } {
  const subjects = getActiveSubjects(grade);
  const { eventIds, nextSeed } = drawGradeEvents(
    grade,
    seenEventIds,
    timesRepeated,
    seed
  );

  const steps: GradeStep[] = [];
  let eventIdx = 0;

  for (let i = 0; i < subjects.length; i++) {
    steps.push({ type: 'minigame', subject: subjects[i] });

    // Interleave events between mini-games
    if (i === 0 && eventIdx < eventIds.length) {
      steps.push({ type: 'event', eventId: eventIds[eventIdx++] });
    }
    if (i === 1) {
      // Mid-grade recess side-hustle opportunity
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

  return { steps, nextSeed };
}

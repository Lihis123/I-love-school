import { getSchoolPhase } from './grading';
import { getEventById } from './schedule';
import type {
  LessonMutatorId,
  RoomId,
  RunState,
  SchoolPhase,
  SeatingPosition,
  SubjectId,
} from './types';

export type EnvironmentId =
  | 'school_exterior'
  | 'hallway_lockers'
  | 'classroom_desk'
  | 'art_science_room'
  | 'woodshop_workshop'
  | 'gym_track'
  | 'music_bio_lab'
  | 'computer_lab'
  | 'recess_yard'
  | 'cafeteria'
  | 'kiosk_shop'
  | 'nurse_office'
  | 'library_study'
  | 'principals_office'
  | 'summer_classroom'
  | 'auditorium_ceremony';

export type SeasonId = 'autumn' | 'winter' | 'spring';

export type PlayerMood =
  | 'focus'
  | 'happy'
  | 'stressed'
  | 'tired'
  | 'boosted'
  | 'sneaky'
  | 'busted';

export type TeacherState = 'none' | 'writing' | 'watching' | 'angry';

export interface EnvironmentContext {
  id: EnvironmentId;
  schoolPhase: SchoolPhase;
  season: SeasonId;
  seating: SeatingPosition;
  mutator?: LessonMutatorId;
  playerMood: PlayerMood;
}

export const ALL_ENVIRONMENT_IDS: EnvironmentId[] = [
  'school_exterior',
  'hallway_lockers',
  'classroom_desk',
  'art_science_room',
  'woodshop_workshop',
  'gym_track',
  'music_bio_lab',
  'computer_lab',
  'recess_yard',
  'cafeteria',
  'kiosk_shop',
  'nurse_office',
  'library_study',
  'principals_office',
  'summer_classroom',
  'auditorium_ceremony',
];

export function getSubjectEnvironment(subject: SubjectId): RoomId {
  switch (subject) {
    case 'memory_early':
      return 'art_science_room';
    case 'crafts_mid':
      return 'woodshop_workshop';
    case 'pe_mid':
      return 'gym_track';
    case 'bio_music_late':
      return 'music_bio_lab';
    case 'it_late':
      return 'computer_lab';
    case 'math_early':
    case 'language_early':
    case 'english_mid':
    case 'algebra_late':
    default:
      return 'classroom_desk';
  }
}

export function getEventEnvironment(assetId: string): RoomId {
  switch (assetId) {
    case 'event_food':
      return 'cafeteria';
    case 'event_snow':
    case 'event_bus':
      return 'recess_yard';
    case 'event_sports':
      return 'gym_track';
    case 'event_craft':
      return 'woodshop_workshop';
    case 'event_music':
    case 'event_chem':
      return 'music_bio_lab';
    case 'event_phone':
      return 'computer_lab';
    case 'event_party':
      return 'auditorium_ceremony';
    case 'event_classroom':
    default:
      return 'classroom_desk';
  }
}

export function getSeasonFromRun(run: RunState): SeasonId {
  const period = run.gradeState.campus?.period;
  if (
    run.phase === 'DIPLOMA' ||
    run.phase === 'SUMMER_SCHOOL' ||
    run.phase === 'HELD_BACK' ||
    run.phase === 'GRADUATION_DIPLOMA' ||
    run.phase === 'ENDING_REVEAL' ||
    period === 'DISMISSAL'
  ) {
    return 'spring';
  }

  if (period) {
    if (
      period === 'MORNING_ARRIVAL' ||
      period === 'PASSING_1' ||
      period === 'CLASS_1' ||
      period === 'PASSING_2' ||
      period === 'CLASS_2'
    ) {
      return 'autumn';
    }
    if (
      period === 'RECESS' ||
      period === 'PASSING_3' ||
      period === 'CLASS_3' ||
      period === 'LUNCH'
    ) {
      return 'winter';
    }
    return 'spring';
  }

  const totalSteps = Math.max(1, run.gradeState.steps.length);
  const ratio = run.gradeState.currentStepIndex / totalSteps;
  if (ratio < 0.34) return 'autumn';
  if (ratio < 0.72) return 'winter';
  return 'spring';
}

export function getPlayerMoodFromRun(run: RunState): PlayerMood {
  if (run.gradeState.caughtCheatingThisLesson) return 'busted';
  if (run.pendingCrash || run.gradeState.campus?.hungryDebuff) return 'tired';
  if (run.activeBoostNext || run.gradeState.campus?.campusSprintBoostActive) return 'boosted';
  if (run.gradeState.caughtCheating || run.teacherRep < 30) return 'stressed';
  if (run.classRep >= 75 || run.teacherRep >= 75) return 'happy';
  return 'focus';
}

export function resolveEnvironment(
  screen: 'menu' | 'character_create' | 'collection' | 'play',
  run: RunState | null
): EnvironmentContext {
  if (screen !== 'play' || !run) {
    return {
      id: 'school_exterior',
      schoolPhase: 'alakoulu',
      season: 'autumn',
      seating: 'middle',
      playerMood: 'happy',
    };
  }

  const schoolPhase = getSchoolPhase(run.grade);
  const season = getSeasonFromRun(run);
  const seating = run.gradeState.seating ?? 'middle';
  const playerMood = getPlayerMoodFromRun(run);
  const campus = run.gradeState.campus;
  const activeClass = campus?.scheduledClasses?.[campus.activeClassIndex];
  const step = run.gradeState.steps[run.gradeState.currentStepIndex];

  switch (run.phase) {
    case 'GRADE_INTRO':
    case 'CAMPUS_ROAM':
      return {
        id: 'hallway_lockers',
        schoolPhase,
        season,
        seating,
        playerMood,
      };

    case 'ROOM_VIEW':
      return {
        id: campus?.activeRoomId ?? 'hallway_lockers',
        schoolPhase,
        season,
        seating,
        playerMood:
          run.gradeState.lastShopFeedback?.confiscated ||
          campus?.lastRoomActionOutcome?.busted
            ? 'busted'
            : playerMood,
      };

    case 'PRE_MINIGAME':
    case 'MINIGAME': {
      const subject =
        activeClass?.subject ??
        (step && step.type === 'minigame' ? step.subject : 'math_early');
      const mutator =
        activeClass?.mutator ??
        (step && step.type === 'minigame' ? step.mutator : undefined);
      return {
        id: getSubjectEnvironment(subject),
        schoolPhase,
        season,
        seating,
        mutator,
        playerMood,
      };
    }

    case 'MINIGAME_RESULT': {
      const res = run.gradeState.lastMiniGameResult;
      const subject = res?.subject ?? 'math_early';
      const resultMood: PlayerMood =
        res?.wasCaughtCheating || res?.gearCaughtItemId
          ? 'busted'
          : (res?.grade ?? 5) <= 4
            ? 'stressed'
            : (res?.grade ?? 5) >= 9
              ? 'happy'
              : playerMood;
      return {
        id: getSubjectEnvironment(subject),
        schoolPhase,
        season,
        seating,
        mutator: res?.mutator,
        playerMood: resultMood,
      };
    }

    case 'SCHOOL_EVENT':
    case 'EVENT_OUTCOME': {
      const eventId =
        run.phase === 'EVENT_OUTCOME'
          ? run.gradeState.lastEventOutcome?.eventId
          : campus?.pendingEventId ?? (step?.type === 'event' ? step.eventId : undefined);
      const assetId = eventId ? getEventById(eventId).assetId : 'event_classroom';
      return {
        id: campus?.activeRoomId ?? getEventEnvironment(assetId),
        schoolPhase,
        season,
        seating,
        playerMood,
      };
    }

    case 'RECESS_HUSTLE':
    case 'RECESS_OUTCOME': {
      const hustle = run.gradeState.lastHustleOutcome;
      const recessMood: PlayerMood =
        run.phase === 'RECESS_OUTCOME' && hustle
          ? hustle.busted
            ? 'busted'
            : hustle.creditsDelta > 0
              ? 'sneaky'
              : 'happy'
          : 'sneaky';
      return {
        id: 'recess_yard',
        schoolPhase,
        season,
        seating,
        playerMood: recessMood,
      };
    }

    case 'SUMMER_SCHOOL':
    case 'HELD_BACK':
      return {
        id: 'summer_classroom',
        schoolPhase,
        season: 'spring',
        seating,
        playerMood: run.phase === 'HELD_BACK' ? 'stressed' : 'tired',
      };

    case 'DIPLOMA':
    case 'GRADUATION_DIPLOMA':
    case 'ENDING_REVEAL':
      return {
        id: 'auditorium_ceremony',
        schoolPhase,
        season: 'spring',
        seating,
        playerMood: 'happy',
      };
  }
}

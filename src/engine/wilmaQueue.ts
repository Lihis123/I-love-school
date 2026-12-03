import { getRoomActionById } from './schedule';
import type {
  HustleOutcomeSummary,
  RoomActionOutcome,
  RunState,
  ShopItemId,
  ShopPurchaseFeedback,
} from './types';

export const WILMA_TOAST_DURATION_MS = 3200;

export interface WilmaQueueEvent {
  dedupeKey: string;
  msgKey: string;
  itemId?: ShopItemId;
}

export interface WilmaNotification extends WilmaQueueEvent {
  id: number;
}

export interface WilmaTrackerState {
  grade: number;
  repeatCount: number;
  activeClassIndex: number;
  tardiesThisGrade: number;
  caughtCheatingThisLesson: boolean;
  gearCaughtLessonKey: string | null;
  lastHustleOutcome: HustleOutcomeSummary | undefined;
  lastShopFeedback: ShopPurchaseFeedback | undefined;
  lastRoomActionOutcome: RoomActionOutcome | undefined;
}

export function createWilmaTracker(run: RunState | null): WilmaTrackerState {
  if (!run) {
    return {
      grade: 0,
      repeatCount: 0,
      activeClassIndex: 0,
      tardiesThisGrade: 0,
      caughtCheatingThisLesson: false,
      gearCaughtLessonKey: null,
      lastHustleOutcome: undefined,
      lastShopFeedback: undefined,
      lastRoomActionOutcome: undefined,
    };
  }

  const repeatCount = run.history.repeatedGrades.length;
  const activeClassIndex = run.gradeState.campus.activeClassIndex;
  const lessonKey = `${run.grade}-${repeatCount}-${activeClassIndex}`;

  return {
    grade: run.grade,
    repeatCount,
    activeClassIndex,
    tardiesThisGrade: run.gradeState.campus.tardiesThisGrade,
    caughtCheatingThisLesson: run.gradeState.caughtCheatingThisLesson,
    gearCaughtLessonKey:
      run.phase === 'MINIGAME' && run.gradeState.gearCaughtThisLesson ? lessonKey : null,
    lastHustleOutcome: run.gradeState.lastHustleOutcome,
    lastShopFeedback: run.gradeState.lastShopFeedback,
    lastRoomActionOutcome: run.gradeState.campus.lastRoomActionOutcome,
  };
}

export function detectWilmaNotifications(
  run: RunState,
  tracker: WilmaTrackerState
): { events: WilmaQueueEvent[]; nextTracker: WilmaTrackerState } {
  const events: WilmaQueueEvent[] = [];
  const campus = run.gradeState.campus;
  const repeatCount = run.history.repeatedGrades.length;
  const sameGradeAttempt =
    run.grade === tracker.grade && repeatCount === tracker.repeatCount;
  const sameLesson =
    sameGradeAttempt && campus.activeClassIndex === tracker.activeClassIndex;
  const lessonKey = `${run.grade}-${repeatCount}-${campus.activeClassIndex}`;

  const prevTardies = sameGradeAttempt ? tracker.tardiesThisGrade : 0;
  const prevCaughtLesson = sameLesson ? tracker.caughtCheatingThisLesson : false;
  const prevGearKey = sameGradeAttempt ? tracker.gearCaughtLessonKey : null;

  // 1. Tardy arrival: trigger immediately when bell expires into MINIGAME
  if (run.phase === 'MINIGAME' && campus.tardiesThisGrade > prevTardies) {
    events.push({
      dedupeKey: `tardy-${lessonKey}-${campus.tardiesThisGrade}`,
      msgKey: 'ui.wilmaTardy',
    });
  }

  // 2. Risky gear caught at exam start: trigger immediately when MINIGAME begins
  let nextGearKey = prevGearKey;
  if (
    run.phase === 'MINIGAME' &&
    run.gradeState.gearCaughtThisLesson &&
    prevGearKey !== lessonKey
  ) {
    nextGearKey = lessonKey;
    events.push({
      dedupeKey: `gear-${lessonKey}-${run.gradeState.gearCaughtThisLesson}`,
      msgKey: 'ui.wilmaConfiscated',
      itemId: run.gradeState.gearCaughtThisLesson,
    });
  }

  // 3. Caught cheating during exam: trigger immediately when caught in MINIGAME
  if (
    run.phase === 'MINIGAME' &&
    run.gradeState.caughtCheatingThisLesson &&
    !prevCaughtLesson
  ) {
    events.push({
      dedupeKey: `cheat-${lessonKey}`,
      msgKey: 'ui.wilmaCheating',
    });
  }

  // 4. Recess hustle busted
  const hustle = run.gradeState.lastHustleOutcome;
  if (hustle && hustle !== tracker.lastHustleOutcome && hustle.busted) {
    events.push({
      dedupeKey: `recess-${run.grade}-${repeatCount}-${hustle.hustleId}-${Boolean(hustle.doubledDown)}`,
      msgKey: 'ui.wilmaBusted',
    });
  }

  // 5. Shop / Shady / Pre-exam consumable confiscated
  const shopFb = run.gradeState.lastShopFeedback;
  if (shopFb && shopFb !== tracker.lastShopFeedback && shopFb.confiscated) {
    events.push({
      dedupeKey: `shop-${run.grade}-${repeatCount}-${run.credits}-${shopFb.itemId}-${run.itemUseCounts[shopFb.itemId] ?? 0}`,
      msgKey: 'ui.wilmaConfiscated',
      itemId: shopFb.itemId,
    });
  }

  // 6. Room mischief busted
  const roomOutcome = campus.lastRoomActionOutcome;
  if (roomOutcome && roomOutcome !== tracker.lastRoomActionOutcome && roomOutcome.busted) {
    const actDef = getRoomActionById(roomOutcome.actionId);
    if (actDef?.bustEffect?.wilmaKey) {
      events.push({
        dedupeKey: `roomact-${run.grade}-${repeatCount}-${roomOutcome.actionId}`,
        msgKey: actDef.bustEffect.wilmaKey,
      });
    }
  }

  return {
    events,
    nextTracker: {
      grade: run.grade,
      repeatCount,
      activeClassIndex: campus.activeClassIndex,
      tardiesThisGrade: campus.tardiesThisGrade,
      caughtCheatingThisLesson: run.gradeState.caughtCheatingThisLesson,
      gearCaughtLessonKey: nextGearKey,
      lastHustleOutcome: hustle,
      lastShopFeedback: shopFb,
      lastRoomActionOutcome: roomOutcome,
    },
  };
}

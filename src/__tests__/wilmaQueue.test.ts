import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { createNewRun, gameReducer } from '../engine/gameState';
import { saveMetaState, saveRunState } from '../engine/storage';
import type { RunState } from '../engine/types';
import {
  createWilmaTracker,
  detectWilmaNotifications,
  WILMA_TOAST_DURATION_MS,
} from '../engine/wilmaQueue';

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function findSeedForGearCatch(): number {
  for (let seed = 1; seed <= 100; seed++) {
    let run = createNewRun(seed);
    run = {
      ...run,
      ownedGear: ['item_calculator'],
      gradeState: {
        ...run.gradeState,
        campus: {
          ...run.gradeState.campus,
          scheduledClasses: [
            {
              slotIndex: 0,
              subject: 'math_early',
              roomId: 'classroom_desk',
              completed: false,
            },
          ],
          activeClassIndex: 0,
        },
      },
    };
    run = gameReducer(run, { type: 'BEGIN_GRADE_YEAR' });
    const tardy = gameReducer(run, { type: 'EXPIRE_PERIOD_BELL' });
    if (tardy.gradeState.gearCaughtThisLesson === 'item_calculator') {
      return seed;
    }
  }
  throw new Error('Could not find seed that triggers gear catch');
}

describe('Wilma notification timing & FIFO queue', () => {
  it('emits tardy and risky-gear Wilma alerts immediately when MINIGAME starts (not delayed until MINIGAME_RESULT)', () => {
    const seed = findSeedForGearCatch();
    let run = createNewRun(seed);
    run = {
      ...run,
      ownedGear: ['item_calculator'],
      gradeState: {
        ...run.gradeState,
        campus: {
          ...run.gradeState.campus,
          scheduledClasses: [
            {
              slotIndex: 0,
              subject: 'math_early',
              roomId: 'classroom_desk',
              completed: false,
            },
          ],
          activeClassIndex: 0,
        },
      },
    };
    run = gameReducer(run, { type: 'BEGIN_GRADE_YEAR' });

    let tracker = createWilmaTracker(run);

    // Bell expires -> tardy + gear caught happen simultaneously as MINIGAME begins
    run = gameReducer(run, { type: 'EXPIRE_PERIOD_BELL' });
    expect(run.phase).toBe('MINIGAME');

    const step1 = detectWilmaNotifications(run, tracker);
    tracker = step1.nextTracker;
    expect(step1.events.map((e) => e.msgKey)).toEqual([
      'ui.wilmaTardy',
      'ui.wilmaConfiscated',
    ]);
    expect(step1.events[1].itemId).toBe('item_calculator');

    // Completing the exam into MINIGAME_RESULT must NOT fire delayed duplicates
    run = gameReducer(run, {
      type: 'COMPLETE_MINIGAME',
      subject: 'math_early',
      score: 70,
    });
    expect(run.phase).toBe('MINIGAME_RESULT');
    const step2 = detectWilmaNotifications(run, tracker);
    expect(step2.events).toEqual([]);
  });

  it('emits cheating Wilma alert immediately during MINIGAME and does not repeat after exam', () => {
    let caughtRun: RunState | null = null;
    let beforeCatch: RunState | null = null;

    for (let seed = 1; seed <= 100 && !caughtRun; seed++) {
      let run = createNewRun(seed);
      run = {
        ...run,
        consumables: ['item_cheat_sheet'],
      };
      run = gameReducer(run, { type: 'BEGIN_GRADE_YEAR' });
      run = gameReducer(run, { type: 'ENTER_ROOM', roomId: 'classroom_desk' });
      run = gameReducer(run, { type: 'START_MINIGAME' });
      const afterCheat = gameReducer(run, {
        type: 'USE_IN_GAME_ACTION_ITEM',
        itemId: 'item_cheat_sheet',
        teacherLooking: true,
      });
      if (afterCheat.gradeState.caughtCheatingThisLesson) {
        beforeCatch = run;
        caughtRun = afterCheat;
      }
    }

    expect(beforeCatch).toBeTruthy();
    expect(caughtRun).toBeTruthy();

    let tracker = createWilmaTracker(beforeCatch);
    const onCatch = detectWilmaNotifications(caughtRun!, tracker);
    tracker = onCatch.nextTracker;
    expect(onCatch.events.map((e) => e.msgKey)).toEqual(['ui.wilmaCheating']);

    const afterExam = gameReducer(caughtRun!, {
      type: 'COMPLETE_MINIGAME',
      subject: caughtRun!.gradeState.campus.scheduledClasses[0].subject,
      score: 40,
    });
    expect(afterExam.phase).toBe('MINIGAME_RESULT');
    const afterExamCheck = detectWilmaNotifications(afterExam, tracker);
    expect(afterExamCheck.events).toEqual([]);
  });

  it('does not allow recess hustle bust to block later shop confiscations or room busts in the same grade', () => {
    let bustedRecessRun: RunState | null = null;
    for (let seed = 1; seed <= 60 && !bustedRecessRun; seed++) {
      let run = gameReducer(createNewRun(seed), { type: 'BEGIN_GRADE_YEAR' });
      run = {
        ...run,
        credits: 100,
        gradeState: {
          ...run.gradeState,
          campus: {
            ...run.gradeState.campus,
            kioskOffers: [
              { itemId: 'item_candy', sold: false },
              { itemId: 'item_milk_carton', sold: false },
            ],
          },
        },
      };
      const afterHustle = gameReducer(run, {
        type: 'CHOOSE_RECESS_HUSTLE',
        hustleId: 'hustle_homework',
        monitorNearby: true,
      });
      if (afterHustle.gradeState.lastHustleOutcome?.busted) {
        bustedRecessRun = afterHustle;
      }
    }
    expect(bustedRecessRun).toBeTruthy();

    let tracker = createWilmaTracker(null);
    const recessEvents = detectWilmaNotifications(bustedRecessRun!, tracker);
    tracker = recessEvents.nextTracker;
    expect(recessEvents.events.map((e) => e.msgKey)).toEqual(['ui.wilmaBusted']);

    // Later in the same grade: candy confiscated at Kiosk (even though lastHustleOutcome.busted is still set)
    let candyBustedRun: RunState | null = null;
    for (let seed = 1; seed <= 60 && !candyBustedRun; seed++) {
      const candidate = gameReducer(
        {
          ...bustedRecessRun!,
          rngSeed: seed,
          gradeState: {
            ...bustedRecessRun!.gradeState,
            campus: {
              ...bustedRecessRun!.gradeState.campus,
              activeRoomId: 'kiosk_shop',
              activeVendor: 'kiosk',
            },
          },
        },
        { type: 'BUY_VENDOR_ITEM', vendor: 'kiosk', itemId: 'item_candy' }
      );
      if (candidate.gradeState.lastShopFeedback?.confiscated) {
        candyBustedRun = candidate;
      }
    }
    expect(candyBustedRun).toBeTruthy();

    const shopEvents = detectWilmaNotifications(candyBustedRun!, tracker);
    tracker = shopEvents.nextTracker;
    expect(shopEvents.events.map((e) => e.msgKey)).toEqual(['ui.wilmaConfiscated']);

    // Later in the same grade: room mischief busted (cafeteria_food_toss)
    let roomBustedRun: RunState | null = null;
    for (let seed = 1; seed <= 60 && !roomBustedRun; seed++) {
      const candidate = gameReducer(
        {
          ...candyBustedRun!,
          rngSeed: seed,
          gradeState: {
            ...candyBustedRun!.gradeState,
            campus: {
              ...candyBustedRun!.gradeState.campus,
              activeRoomId: 'cafeteria',
              activeVendor: null,
              patrolSpottedOnEntry: true,
            },
          },
        },
        { type: 'TRIGGER_ROOM_HOTSPOT', actionId: 'cafeteria_food_toss', seenByPatrol: true }
      );
      if (candidate.gradeState.campus.lastRoomActionOutcome?.busted) {
        roomBustedRun = candidate;
      }
    }
    expect(roomBustedRun).toBeTruthy();

    const roomEvents = detectWilmaNotifications(roomBustedRun!, tracker);
    expect(roomEvents.events.map((e) => e.msgKey)).toEqual(['ui.wilmaCafeteriaToss']);
  });

  it('records confiscation feedback for zero-cost pre-exam chewing gum use and detects repeated-grade infractions', () => {
    let gumBusted: RunState | null = null;
    let beforeGum: RunState | null = null;
    for (let seed = 1; seed <= 60 && !gumBusted; seed++) {
      let run = gameReducer(createNewRun(seed), { type: 'BEGIN_GRADE_YEAR' });
      run = { ...run, consumables: ['item_chewing_gum'] };
      const afterUse = gameReducer(run, {
        type: 'USE_CONSUMABLE',
        itemId: 'item_chewing_gum',
      });
      if (afterUse.gradeState.lastShopFeedback?.confiscated) {
        beforeGum = run;
        gumBusted = afterUse;
      }
    }
    expect(gumBusted).toBeTruthy();
    const gumRes = detectWilmaNotifications(gumBusted!, createWilmaTracker(beforeGum));
    expect(gumRes.events.map((e) => e.msgKey)).toEqual(['ui.wilmaConfiscated']);
    expect(gumRes.events[0].itemId).toBe('item_chewing_gum');

    // Repeating Grade 1 still triggers Wilma for class 0
    let repeatedRun = createNewRun(42);
    repeatedRun = {
      ...repeatedRun,
      history: { ...repeatedRun.history, repeatedGrades: [1] },
    };
    repeatedRun = gameReducer(repeatedRun, { type: 'BEGIN_GRADE_YEAR' });
    const prevTracker = createWilmaTracker({
      ...repeatedRun,
      history: { ...repeatedRun.history, repeatedGrades: [] },
      gradeState: {
        ...repeatedRun.gradeState,
        campus: { ...repeatedRun.gradeState.campus, tardiesThisGrade: 1 },
      },
    });
    repeatedRun = gameReducer(repeatedRun, { type: 'EXPIRE_PERIOD_BELL' });
    const repeatEvents = detectWilmaNotifications(repeatedRun, prevTracker);
    expect(repeatEvents.events.map((e) => e.msgKey)).toEqual(['ui.wilmaTardy']);
  });

  it('queues simultaneous Wilma alerts in App UI and advances through each without premature timer cancellation', () => {
    vi.useFakeTimers();

    const seed = findSeedForGearCatch();
    let run = createNewRun(seed);
    run = {
      ...run,
      ownedGear: ['item_calculator'],
      gradeState: {
        ...run.gradeState,
        campus: {
          ...run.gradeState.campus,
          scheduledClasses: [
            {
              slotIndex: 0,
              subject: 'math_early',
              roomId: 'classroom_desk',
              completed: false,
            },
          ],
          activeClassIndex: 0,
        },
      },
    };
    run = gameReducer(run, { type: 'BEGIN_GRADE_YEAR' });
    // Set passing period remaining to 150ms so bell expires promptly inside CampusMapView
    run = {
      ...run,
      gradeState: {
        ...run.gradeState,
        campus: {
          ...run.gradeState.campus,
          periodRemainingMs: 150,
        },
      },
    };

    saveMetaState({
      version: 2,
      language: 'en',
      soundEnabled: false,
      totalRunsCompleted: 0,
      unlockedEndings: {},
    });
    saveRunState(run);

    // Mock canvas getContext and requestAnimationFrame so CampusMapView's loop ticks deterministically
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    let fakeNow = 1000;
    vi.spyOn(performance, 'now').mockImplementation(() => fakeNow);
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) =>
      window.setTimeout(() => {
        fakeNow += 50;
        cb(fakeNow);
      }, 50)
    );
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => {
      window.clearTimeout(id);
    });

    render(createElement(App));

    // Continue saved run -> enters CAMPUS_ROAM
    fireEvent.click(screen.getByRole('button', { name: /Continue/ }));

    // Advance past 150ms passing bell -> transitions directly into MINIGAME with tardy + gear caught
    act(() => {
      vi.advanceTimersByTime(250);
    });

    // First queued Wilma notification appears immediately during MINIGAME!
    expect(
      screen.getByText('Arrived late to class. Assigned front-row seat.')
    ).toBeTruthy();
    expect(
      screen.queryByText('Prohibited item (Calculator) confiscated.')
    ).toBeNull();

    // Advance partway (1600ms): first toast is STILL visible and not overwritten
    act(() => {
      vi.advanceTimersByTime(1600);
    });
    expect(
      screen.getByText('Arrived late to class. Assigned front-row seat.')
    ).toBeTruthy();

    // Advance past full 3200ms of first toast -> second queued toast appears
    act(() => {
      vi.advanceTimersByTime(1700);
    });
    expect(
      screen.queryByText('Arrived late to class. Assigned front-row seat.')
    ).toBeNull();
    expect(
      screen.getByText('Prohibited item (Calculator) confiscated.')
    ).toBeTruthy();

    // Advance past full 3200ms of second toast -> queue is empty
    act(() => {
      vi.advanceTimersByTime(WILMA_TOAST_DURATION_MS + 50);
    });
    expect(
      screen.queryByText('Prohibited item (Calculator) confiscated.')
    ).toBeNull();
  });
});

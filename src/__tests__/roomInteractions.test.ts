import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CampusMapView } from '../components/CampusMapView';
import { PeriodClockBar } from '../components/PeriodClockBar';
import { RoomView } from '../components/RoomView';
import { computeMiniGameModifiers } from '../engine/economy';
import { createNewRun, gameReducer } from '../engine/gameState';

afterEach(() => {
  cleanup();
});

describe('In-school vendors, locker, lunch/recess & room interactions', () => {
  it('allows buying from both School Kiosk and Shady Student anytime, with Locker overflow when belt is full', () => {
    let run = createNewRun(42);
    run = { ...run, credits: 100 };
    run = gameReducer(run, { type: 'BEGIN_GRADE_YEAR' });

    // Enter Kiosk mid-year
    run = gameReducer(run, { type: 'ENTER_ROOM', roomId: 'kiosk_shop' });
    expect(run.phase).toBe('ROOM_VIEW');
    expect(run.gradeState.campus.activeVendor).toBe('kiosk');

    // Fill belt with 2 consumables, then buy a 3rd consumable -> automatically stored in Locker
    run = {
      ...run,
      consumables: ['item_salmiakki', 'item_milk_carton'],
      gradeState: {
        ...run.gradeState,
        campus: {
          ...run.gradeState.campus,
          kioskOffers: [{ itemId: 'item_cram_notes', sold: false }],
          shadySpawnSpotId: 'shady_alcove',
          shadyOffers: [{ itemId: 'item_cheat_sheet', price: 16, discounted: false, sold: false }],
        },
      },
    };

    run = gameReducer(run, {
      type: 'BUY_VENDOR_ITEM',
      vendor: 'kiosk',
      itemId: 'item_cram_notes',
    });
    expect(run.consumables).toHaveLength(2);
    expect(run.lockerConsumables).toEqual(['item_cram_notes']);
    expect(run.gradeState.lastShopFeedback?.storedInLocker).toBe(true);

    // Swap Locker item into Belt after clearing one slot
    run = gameReducer(run, {
      type: 'SWAP_LOCKER_ITEM',
      direction: 'to_locker',
      itemId: 'item_salmiakki',
    });
    expect(run.consumables).toEqual(['item_milk_carton']);
    expect(run.lockerConsumables).toEqual(['item_cram_notes', 'item_salmiakki']);

    run = gameReducer(run, {
      type: 'SWAP_LOCKER_ITEM',
      direction: 'to_belt',
      itemId: 'item_cram_notes',
    });
    expect(run.consumables).toEqual(['item_milk_carton', 'item_cram_notes']);

    // Buy from Shady Student without patrol nearby
    run = gameReducer(run, { type: 'OPEN_SHADY_DEALER', caughtByPatrol: false });
    expect(run.gradeState.campus.activeVendor).toBe('shady');
    run = gameReducer(run, {
      type: 'BUY_VENDOR_ITEM',
      vendor: 'shady',
      itemId: 'item_cheat_sheet',
      caughtByPatrol: false,
    });
    expect(run.lockerConsumables).toContain('item_cheat_sheet');
    expect(run.history.shadyDealsMade).toBe(1);
  });

  it('applies Hungry debuff when skipping Lunch and clears Sugar Crash + Hungry when eating in Cafeteria', () => {
    let run = createNewRun(55);
    run = gameReducer(run, { type: 'BEGIN_GRADE_YEAR' });
    run = {
      ...run,
      pendingCrash: { timeMultiplier: 0.85, zoneMultiplier: 0.85 },
      gradeState: {
        ...run.gradeState,
        campus: { ...run.gradeState.campus, period: 'LUNCH', ateLunch: false },
      },
    };

    // Case 1: Skip Lunch -> Hungry debuff in CLASS_4 (-5% timer)
    const skipped = gameReducer(run, { type: 'EXPIRE_PERIOD_BELL' });
    expect(skipped.gradeState.campus.hungryDebuff).toBe(true);
    expect(skipped.history.lunchesSkipped).toBe(1);

    const afternoonRun = {
      ...skipped,
      pendingCrash: null,
      gradeState: {
        ...skipped.gradeState,
        seating: 'middle',
        campus: { ...skipped.gradeState.campus, period: 'CLASS_4' as const },
      },
    };
    const modsHungry = computeMiniGameModifiers(afternoonRun, 'math_early');
    expect(modsHungry.timeMultiplier).toBeCloseTo(0.95, 4);

    // Case 2: Eat Lunch in Cafeteria -> clears crash, marks ateLunch, no hungryDebuff
    const fed = gameReducer(run, {
      type: 'TRIGGER_ROOM_HOTSPOT',
      actionId: 'cafeteria_eat_lunch',
    });
    expect(fed.pendingCrash).toBeNull();
    expect(fed.gradeState.campus.ateLunch).toBe(true);
    const afterLunchBell = gameReducer(fed, { type: 'EXPIRE_PERIOD_BELL' });
    expect(afterLunchBell.gradeState.campus.hungryDebuff).toBe(false);
    expect(afterLunchBell.history.lunchesEaten).toBe(1);
  });

  it('handles Nurse recovery, Library syllabus/cram (one option per room), Principal cleanup, and caused stealth mischief', () => {
    let run = createNewRun(88);
    run = gameReducer(run, { type: 'BEGIN_GRADE_YEAR' });
    run = {
      ...run,
      pendingCrash: { timeMultiplier: 0.85, zoneMultiplier: 0.85 },
      gradeState: {
        ...run.gradeState,
        campus: { ...run.gradeState.campus, hungryDebuff: true, stamina: 20 },
      },
    };

    run = gameReducer(run, { type: 'TRIGGER_ROOM_HOTSPOT', actionId: 'nurse_rest' });
    expect(run.pendingCrash).toBeNull();
    expect(run.gradeState.campus.hungryDebuff).toBe(false);
    expect(run.gradeState.campus.stamina).toBe(100);
    // Second Nurse option is blocked in the same grade
    const secondNurse = gameReducer(run, {
      type: 'TRIGGER_ROOM_HOTSPOT',
      actionId: 'nurse_fake_stomachache',
    });
    expect(secondNurse).toBe(run);

    const startCredits = run.credits;
    run = gameReducer(run, { type: 'TRIGGER_ROOM_HOTSPOT', actionId: 'library_shelve_books' });
    expect(run.credits).toBe(startCredits + 5);

    // Second Library option is blocked in the same grade
    const secondLibrary = gameReducer(run, {
      type: 'TRIGGER_ROOM_HOTSPOT',
      actionId: 'library_check_syllabus',
    });
    expect(secondLibrary).toBe(run);

    // Separate run verifies library_check_syllabus reveals mutators
    let syllabusRun = gameReducer(createNewRun(88), { type: 'BEGIN_GRADE_YEAR' });
    syllabusRun = gameReducer(syllabusRun, {
      type: 'TRIGGER_ROOM_HOTSPOT',
      actionId: 'library_check_syllabus',
    });
    expect(
      syllabusRun.gradeState.campus.scheduledClasses.every((c) => c.mutatorRevealed)
    ).toBe(true);

    run = gameReducer(run, {
      type: 'TRIGGER_ROOM_HOTSPOT',
      actionId: 'principal_volunteer_cleanup',
    });
    expect(run.gradeState.behaviorDelta).toBe(1);
  });

  it('renders PeriodClockBar, CampusMapView (with jsdom null 2d context guard), and RoomView cleanly', () => {
    const run = gameReducer(createNewRun(42), { type: 'BEGIN_GRADE_YEAR' });
    const onToggleMap = vi.fn();

    const { unmount: u1 } = render(
      createElement(PeriodClockBar, {
        language: 'en',
        period: 'PASSING_1',
        targetRoom: 'classroom_desk',
        targetSubject: 'math_early',
        remainingMs: 14000,
        stamina: 85,
        hungryDebuff: false,
        campusSprintBoostActive: false,
        mapOpen: false,
        onToggleMap,
      })
    );
    expect(screen.getByText('14s')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Toggle School Map' }));
    expect(onToggleMap).toHaveBeenCalledTimes(1);
    u1();

    const { unmount: u2 } = render(
      createElement(CampusMapView, {
        run,
        language: 'en',
        season: 'autumn',
        targetRoom: 'classroom_desk',
        paused: false,
        mapOpen: true,
        onCloseMap: vi.fn(),
        onLiveTimerTick: vi.fn(),
        onSyncSnapshot: vi.fn(),
        onEnterRoom: vi.fn(),
        onOpenShadyDealer: vi.fn(),
        onReportInfraction: vi.fn(),
        onUseCampusSprintItem: vi.fn(),
        onExpireBell: vi.fn(),
      })
    );
    expect(screen.getByText(/School Floorplan/)).toBeTruthy();
    u2();

    const lockerRun = gameReducer(run, { type: 'ENTER_ROOM', roomId: 'hallway_lockers' });
    render(
      createElement(RoomView, {
        run: lockerRun,
        language: 'en',
        season: 'autumn',
        onExitRoom: vi.fn(),
        onCloseVendor: vi.fn(),
        onBuyVendorItem: vi.fn(),
        onSwapLockerItem: vi.fn(),
        onUseConsumable: vi.fn(),
        onTriggerRoomHotspot: vi.fn(),
        onOpenRecessHustle: vi.fn(),
        onOpenShadyDealer: vi.fn(),
      })
    );
    expect(screen.getByText('Hallway Lockers')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Exit to Hall' })).toBeTruthy();
  });

  it('applies Shady Student patrol bust check when approached under teacher vision and tracks stealth mischief', () => {
    let bustedSeen = false;
    for (let seed = 1; seed <= 30 && !bustedSeen; seed++) {
      let run = createNewRun(seed);
      run = {
        ...run,
        credits: 80,
        gradeState: {
          ...run.gradeState,
          campus: {
            ...run.gradeState.campus,
            shadySpawnSpotId: 'shady_alcove',
            shadyOffers: [{ itemId: 'item_cheat_sheet', price: 16, discounted: false, sold: false }],
          },
        },
      };
      run = gameReducer(run, { type: 'OPEN_SHADY_DEALER', caughtByPatrol: true });
      expect(run.gradeState.campus.patrolSpottedOnEntry).toBe(true);
      const afterBuy = gameReducer(run, {
        type: 'BUY_VENDOR_ITEM',
        vendor: 'shady',
        itemId: 'item_cheat_sheet',
      });
      if (afterBuy.gradeState.lastShopFeedback?.confiscated) {
        bustedSeen = true;
        expect(afterBuy.teacherRep).toBe(38);
      }
    }
    expect(bustedSeen).toBe(true);

    let mischiefSeen = false;
    for (let seed = 1; seed <= 20 && !mischiefSeen; seed++) {
      let run = createNewRun(seed);
      run = gameReducer(run, {
        type: 'ENTER_ROOM',
        roomId: 'hallway_lockers',
        spottedByPatrol: false,
      });
      run = gameReducer(run, { type: 'TRIGGER_ROOM_HOTSPOT', actionId: 'hallway_pa_prank' });
      if (!run.gradeState.campus.lastRoomActionOutcome?.busted) {
        mischiefSeen = true;
        expect(run.classRep).toBe(62);
        expect(run.history.mischiefPulled).toBe(1);
      }
    }
    expect(mischiefSeen).toBe(true);
  });

  it('continues walking all the way to a tapped target across parent re-renders and snapshots without stopping after 1px', () => {
    const rafCallbacks: FrameRequestCallback[] = [];
    let fakeNow = 1000;
    const origRaf = window.requestAnimationFrame;
    const origCancelRaf = window.cancelAnimationFrame;
    const origNow = performance.now.bind(performance);

    window.requestAnimationFrame = (cb: FrameRequestCallback) => {
      rafCallbacks.push(cb);
      return rafCallbacks.length;
    };
    window.cancelAnimationFrame = () => {};
    vi.spyOn(performance, 'now').mockImplementation(() => fakeNow);

    try {
      let run = gameReducer(createNewRun(42), { type: 'BEGIN_GRADE_YEAR' });
      const startPos = { ...run.gradeState.campus.playerPos };
      const syncedPositions: Array<{ x: number; y: number }> = [];

      const renderWithFreshInlineCallbacks = (currentRun: typeof run) =>
        createElement(CampusMapView, {
          run: currentRun,
          language: 'en',
          season: 'autumn',
          targetRoom: 'classroom_desk',
          paused: false,
          mapOpen: false,
          onCloseMap: () => {},
          onToggleMap: () => {},
          onLiveTimerTick: () => {},
          onSyncSnapshot: (pos, stamina, remainingMs) => {
            syncedPositions.push({ ...pos });
            run = gameReducer(run, {
              type: 'SYNC_CAMPUS_SNAPSHOT',
              playerPos: pos,
              stamina,
              periodRemainingMs: remainingMs,
              period: run.gradeState.campus.period,
            });
          },
          onEnterRoom: () => {},
          onOpenShadyDealer: () => {},
          onReportInfraction: () => {},
          onUseCampusSprintItem: () => {},
          onExpireBell: () => {},
        });

      const { container, rerender, unmount } = render(renderWithFreshInlineCallbacks(run));
      const canvas = container.querySelector('canvas')!;
      vi.spyOn(canvas, 'getContext').mockReturnValue(null);
      vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue({
        left: 0,
        top: 0,
        right: 360,
        bottom: 360,
        width: 360,
        height: 360,
        x: 0,
        y: 0,
        toJSON: () => {},
      });

      // Run 1 frame so camera initializes around spawn
      act(() => {
        fakeNow += 16;
        rafCallbacks.shift()?.(fakeNow);
      });

      // Tap 120px to the right of canvas center (open corridor along row 5).
      // Use MouseEvent because jsdom does not implement PointerEvent coordinates.
      const downEvt = new MouseEvent('pointerdown', {
        bubbles: true,
        clientX: 300,
        clientY: 180,
      });
      const upEvt = new MouseEvent('pointerup', { bubbles: true });
      fireEvent(canvas, downEvt);
      fireEvent(canvas, upEvt);

      // Simulate 55 frames (~2.2s @ 40ms/frame), re-rendering with fresh inline callbacks
      // every 180ms (just like App's setLiveHudClock) AND after 2s snapshot!
      act(() => {
        for (let i = 0; i < 55; i++) {
          fakeNow += 40;
          const cb = rafCallbacks.shift();
          cb?.(fakeNow);
          if (i % 5 === 0) {
            rerender(renderWithFreshInlineCallbacks(run));
          }
        }
      });

      unmount();
      const finalPos = syncedPositions[syncedPositions.length - 1];
      expect(finalPos).toBeTruthy();
      expect(finalPos.x - startPos.x).toBeGreaterThan(75);
    } finally {
      window.requestAnimationFrame = origRaf;
      window.cancelAnimationFrame = origCancelRaf;
      vi.spyOn(performance, 'now').mockImplementation(origNow);
    }
  });

  it('guards SYNC_CAMPUS_SNAPSHOT against clobbering ROOM_VIEW or mismatched period and preserves live room time', () => {
    let run = gameReducer(createNewRun(42), { type: 'BEGIN_GRADE_YEAR' });
    run = {
      ...run,
      gradeState: {
        ...run.gradeState,
        campus: {
          ...run.gradeState.campus,
          reactiveEventFiredThisBreak: true,
        },
      },
    };
    run = gameReducer(run, {
      type: 'ENTER_ROOM',
      roomId: 'library_study',
      periodRemainingMs: 14000,
    });
    expect(run.phase).toBe('ROOM_VIEW');

    // Stale snapshot while in ROOM_VIEW must be ignored
    const afterStale = gameReducer(run, {
      type: 'SYNC_CAMPUS_SNAPSHOT',
      playerPos: { x: 1, y: 1 },
      stamina: 10,
      periodRemainingMs: 99999,
    });
    expect(afterStale).toBe(run);

    // Exiting an optional room preserves live remaining time and keeps the current period
    const afterOptionalExit = gameReducer(run, {
      type: 'EXIT_ROOM',
      periodRemainingMs: 8200,
    });
    expect(afterOptionalExit.phase).toBe('CAMPUS_ROAM');
    expect(afterOptionalExit.gradeState.campus.period).toBe('PASSING_1');
    expect(afterOptionalExit.gradeState.campus.periodRemainingMs).toBe(8200);

    // Triggering room hotspot with live remaining ms deducts from the live clock, not entry clock
    const lunchRun = {
      ...run,
      gradeState: {
        ...run.gradeState,
        campus: {
          ...run.gradeState.campus,
          period: 'LUNCH' as const,
          activeRoomId: 'cafeteria' as const,
          periodRemainingMs: 28000,
        },
      },
    };
    const afterEat = gameReducer(lunchRun, {
      type: 'TRIGGER_ROOM_HOTSPOT',
      actionId: 'cafeteria_eat_lunch',
      periodRemainingMs: 12000,
    });
    expect(afterEat.gradeState.campus.periodRemainingMs).toBe(9000);

    // Exiting cafeteria after attending LUNCH marks lunch done and moves on to PASSING_4
    const afterLunchExit = gameReducer(afterEat, {
      type: 'EXIT_ROOM',
      periodRemainingMs: 8200,
    });
    expect(afterLunchExit.phase).toBe('CAMPUS_ROAM');
    expect(afterLunchExit.gradeState.campus.period).toBe('PASSING_4');
    expect(afterLunchExit.gradeState.campus.hungryDebuff).toBe(false);
    expect(afterLunchExit.history.lunchesEaten).toBe(1);
  });

  it('allows only one option per room in Cafeteria, Library, and Recess Yard including Shady Student during recess', () => {
    // 1. Cafeteria: 4 options, picking one locks all 4 in UI and reducer
    let lunchRun = gameReducer(createNewRun(42), { type: 'BEGIN_GRADE_YEAR' });
    lunchRun = {
      ...lunchRun,
      phase: 'ROOM_VIEW',
      gradeState: {
        ...lunchRun.gradeState,
        campus: {
          ...lunchRun.gradeState.campus,
          period: 'LUNCH',
          activeRoomId: 'cafeteria',
        },
      },
    };
    const afterLunch = gameReducer(lunchRun, {
      type: 'TRIGGER_ROOM_HOTSPOT',
      actionId: 'cafeteria_eat_lunch',
    });
    expect(
      gameReducer(afterLunch, { type: 'TRIGGER_ROOM_HOTSPOT', actionId: 'cafeteria_cut_queue' })
    ).toBe(afterLunch);

    const { unmount: uCaf } = render(
      createElement(RoomView, {
        run: afterLunch,
        language: 'en',
        season: 'autumn',
        onExitRoom: vi.fn(),
        onCloseVendor: vi.fn(),
        onBuyVendorItem: vi.fn(),
        onSwapLockerItem: vi.fn(),
        onUseConsumable: vi.fn(),
        onTriggerRoomHotspot: vi.fn(),
        onOpenRecessHustle: vi.fn(),
        onOpenShadyDealer: vi.fn(),
      })
    );
    expect(
      (screen.getByRole('button', { name: /Eat School Lunch/ }) as HTMLButtonElement).disabled
    ).toBe(true);
    expect(
      (screen.getByRole('button', { name: /Cut in the Lunch Queue/ }) as HTMLButtonElement).disabled
    ).toBe(true);
    expect(
      (screen.getByRole('button', { name: /Help Stack Lunch Trays/ }) as HTMLButtonElement).disabled
    ).toBe(true);
    expect(
      (screen.getByRole('button', { name: /Toss a Pea Distraction/ }) as HTMLButtonElement).disabled
    ).toBe(true);
    uCaf();

    // 2. Recess Yard: picking a safe Bike Racks choice locks Bike Racks, yard actions, AND Shady Student
    let recessRun = gameReducer(createNewRun(42), { type: 'BEGIN_GRADE_YEAR' });
    recessRun = {
      ...recessRun,
      credits: 100,
      phase: 'ROOM_VIEW',
      gradeState: {
        ...recessRun.gradeState,
        campus: {
          ...recessRun.gradeState.campus,
          period: 'RECESS',
          activeRoomId: 'recess_yard',
          shadySpawnSpotId: 'shady_yard_bikerack',
          shadyOffers: [{ itemId: 'item_cheat_sheet', price: 16, discounted: false, sold: false }],
        },
      },
    };
    const afterSafeHustle = gameReducer(recessRun, {
      type: 'CHOOSE_RECESS_HUSTLE',
      hustleId: 'hustle_skip',
    });
    expect(afterSafeHustle.gradeState.campus.recessUsedThisGrade).toBe(true);
    expect(
      gameReducer(afterSafeHustle, {
        type: 'TRIGGER_ROOM_HOTSPOT',
        actionId: 'recess_snowball_tag',
      })
    ).toBe(afterSafeHustle);
    expect(gameReducer(afterSafeHustle, { type: 'OPEN_SHADY_DEALER' })).toBe(afterSafeHustle);

    const { unmount: uRec1 } = render(
      createElement(RoomView, {
        run: afterSafeHustle,
        language: 'en',
        season: 'autumn',
        onExitRoom: vi.fn(),
        onCloseVendor: vi.fn(),
        onBuyVendorItem: vi.fn(),
        onSwapLockerItem: vi.fn(),
        onUseConsumable: vi.fn(),
        onTriggerRoomHotspot: vi.fn(),
        onOpenRecessHustle: vi.fn(),
        onOpenShadyDealer: vi.fn(),
      })
    );
    expect(
      (screen.getByRole('button', { name: /Bike Racks/ }) as HTMLButtonElement).disabled
    ).toBe(true);
    expect(
      (screen.getByRole('button', { name: /Snowball/ }) as HTMLButtonElement).disabled
    ).toBe(true);
    expect(
      (screen.getByRole('button', { name: /Cram on Yard Bench/ }) as HTMLButtonElement).disabled
    ).toBe(true);
    expect(
      (screen.getByRole('button', { name: /Shady Student/ }) as HTMLButtonElement).disabled
    ).toBe(true);
    uRec1();

    // 3. Recess Yard: picking a room hotspot locks Bike Racks, other yard action, AND Shady Student
    const afterSnowball = gameReducer(recessRun, {
      type: 'TRIGGER_ROOM_HOTSPOT',
      actionId: 'recess_snowball_tag',
    });
    expect(gameReducer(afterSnowball, { type: 'OPEN_RECESS_HUSTLE' })).toBe(afterSnowball);
    expect(gameReducer(afterSnowball, { type: 'OPEN_SHADY_DEALER' })).toBe(afterSnowball);

    const { unmount: uRec2 } = render(
      createElement(RoomView, {
        run: afterSnowball,
        language: 'en',
        season: 'autumn',
        onExitRoom: vi.fn(),
        onCloseVendor: vi.fn(),
        onBuyVendorItem: vi.fn(),
        onSwapLockerItem: vi.fn(),
        onUseConsumable: vi.fn(),
        onTriggerRoomHotspot: vi.fn(),
        onOpenRecessHustle: vi.fn(),
        onOpenShadyDealer: vi.fn(),
      })
    );
    expect(
      (screen.getByRole('button', { name: /Bike Racks/ }) as HTMLButtonElement).disabled
    ).toBe(true);
    expect(
      (screen.getByRole('button', { name: /Cram on Yard Bench/ }) as HTMLButtonElement).disabled
    ).toBe(true);
    expect(
      (screen.getByRole('button', { name: /Shady Student/ }) as HTMLButtonElement).disabled
    ).toBe(true);
    uRec2();

    // 4. Recess Yard: buying from Shady Student during recess locks Bike Racks, yard actions, AND re-opening Shady Student
    let shadyRecess = gameReducer(recessRun, {
      type: 'OPEN_SHADY_DEALER',
      caughtByPatrol: false,
    });
    shadyRecess = gameReducer(shadyRecess, {
      type: 'BUY_VENDOR_ITEM',
      vendor: 'shady',
      itemId: 'item_cheat_sheet',
      caughtByPatrol: false,
    });
    shadyRecess = gameReducer(shadyRecess, { type: 'CLOSE_VENDOR_OVERLAY' });

    expect(shadyRecess.gradeState.campus.recessUsedThisGrade).toBe(true);
    expect(shadyRecess.gradeState.campus.shadyUsedInRecessThisGrade).toBe(true);
    expect(gameReducer(shadyRecess, { type: 'OPEN_RECESS_HUSTLE' })).toBe(shadyRecess);
    expect(
      gameReducer(shadyRecess, {
        type: 'TRIGGER_ROOM_HOTSPOT',
        actionId: 'recess_snowball_tag',
      })
    ).toBe(shadyRecess);
    expect(gameReducer(shadyRecess, { type: 'OPEN_SHADY_DEALER' })).toBe(shadyRecess);

    const { unmount: uRec3 } = render(
      createElement(RoomView, {
        run: shadyRecess,
        language: 'en',
        season: 'autumn',
        onExitRoom: vi.fn(),
        onCloseVendor: vi.fn(),
        onBuyVendorItem: vi.fn(),
        onSwapLockerItem: vi.fn(),
        onUseConsumable: vi.fn(),
        onTriggerRoomHotspot: vi.fn(),
        onOpenRecessHustle: vi.fn(),
        onOpenShadyDealer: vi.fn(),
      })
    );
    expect(
      (screen.getByRole('button', { name: /Bike Racks/ }) as HTMLButtonElement).disabled
    ).toBe(true);
    expect(
      (screen.getByRole('button', { name: /Snowball/ }) as HTMLButtonElement).disabled
    ).toBe(true);
    expect(
      (screen.getByRole('button', { name: /Cram on Yard Bench/ }) as HTMLButtonElement).disabled
    ).toBe(true);
    expect(
      (screen.getByRole('button', { name: /Shady Student/ }) as HTMLButtonElement).disabled
    ).toBe(true);
    uRec3();

    // 5. Window-shopping Shady Student without buying keeps recess options unlocked,
    // buying from Shady Student during passing periods does NOT lock recess later,
    // and buying from Shady Student on the map during RECESS locks recess yard options
    let windowShop = gameReducer(recessRun, {
      type: 'OPEN_SHADY_DEALER',
      caughtByPatrol: false,
    });
    windowShop = gameReducer(windowShop, { type: 'CLOSE_VENDOR_OVERLAY' });
    expect(windowShop.gradeState.campus.recessUsedThisGrade).toBe(false);
    expect(gameReducer(windowShop, { type: 'OPEN_RECESS_HUSTLE' }).phase).toBe('RECESS_HUSTLE');

    let passingShady = gameReducer(createNewRun(42), { type: 'BEGIN_GRADE_YEAR' });
    passingShady = {
      ...passingShady,
      credits: 100,
      gradeState: {
        ...passingShady.gradeState,
        campus: {
          ...passingShady.gradeState.campus,
          period: 'PASSING_1',
          shadySpawnSpotId: 'shady_alcove',
          shadyOffers: [{ itemId: 'item_cheat_sheet', price: 16, discounted: false, sold: false }],
        },
      },
    };
    passingShady = gameReducer(passingShady, {
      type: 'OPEN_SHADY_DEALER',
      caughtByPatrol: false,
    });
    passingShady = gameReducer(passingShady, {
      type: 'BUY_VENDOR_ITEM',
      vendor: 'shady',
      itemId: 'item_cheat_sheet',
      caughtByPatrol: false,
    });
    passingShady = gameReducer(passingShady, { type: 'CLOSE_VENDOR_OVERLAY' });
    expect(passingShady.gradeState.campus.recessUsedThisGrade).toBe(false);
    expect(passingShady.gradeState.campus.shadyUsedInRecessThisGrade).toBe(false);

    let mapRecessShady = gameReducer(createNewRun(42), { type: 'BEGIN_GRADE_YEAR' });
    mapRecessShady = {
      ...mapRecessShady,
      credits: 100,
      gradeState: {
        ...mapRecessShady.gradeState,
        campus: {
          ...mapRecessShady.gradeState.campus,
          period: 'RECESS',
          reactiveEventFiredThisBreak: true,
          shadySpawnSpotId: 'shady_yard_bikerack',
          shadyOffers: [{ itemId: 'item_cheat_sheet', price: 16, discounted: false, sold: false }],
        },
      },
    };
    mapRecessShady = gameReducer(mapRecessShady, {
      type: 'OPEN_SHADY_DEALER',
      caughtByPatrol: false,
    });
    mapRecessShady = gameReducer(mapRecessShady, {
      type: 'BUY_VENDOR_ITEM',
      vendor: 'shady',
      itemId: 'item_cheat_sheet',
      caughtByPatrol: false,
    });
    mapRecessShady = gameReducer(mapRecessShady, { type: 'CLOSE_VENDOR_OVERLAY' });
    mapRecessShady = gameReducer(mapRecessShady, { type: 'ENTER_ROOM', roomId: 'recess_yard' });
    expect(mapRecessShady.gradeState.campus.recessUsedThisGrade).toBe(true);
    expect(mapRecessShady.gradeState.campus.shadyUsedInRecessThisGrade).toBe(true);
    expect(gameReducer(mapRecessShady, { type: 'OPEN_RECESS_HUSTLE' })).toBe(mapRecessShady);
  });
});

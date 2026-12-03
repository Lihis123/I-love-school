import { cleanup, fireEvent, render, screen } from '@testing-library/react';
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

  it('handles Nurse recovery, Library syllabus/cram, Principal cleanup, and caused stealth mischief', () => {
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

    const startCredits = run.credits;
    run = gameReducer(run, { type: 'TRIGGER_ROOM_HOTSPOT', actionId: 'library_shelve_books' });
    expect(run.credits).toBe(startCredits + 5);

    run = gameReducer(run, { type: 'TRIGGER_ROOM_HOTSPOT', actionId: 'library_check_syllabus' });
    expect(run.gradeState.campus.scheduledClasses.every((c) => c.mutatorRevealed)).toBe(true);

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
});

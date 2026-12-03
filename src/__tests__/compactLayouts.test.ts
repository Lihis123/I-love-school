import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DiplomaView } from '../components/DiplomaView';
import { GradeIntroView } from '../components/GradeIntroView';
import { RecessHustleView, selectRecessChoices } from '../components/RecessHustleView';
import { ShopView } from '../components/ShopView';
import { TopHud } from '../components/TopHud';
import { createNewRun } from '../engine/gameState';

afterEach(() => {
  cleanup();
});

describe('Compact vertical layouts & reduced selections', () => {
  it('omits empty gear/belt sections and manual seating in GradeIntroView and renders timetable', () => {
    const emptyRun = createNewRun(10);
    const onBeginYear = vi.fn();

    const { unmount } = render(
      createElement(GradeIntroView, {
        run: emptyRun,
        language: 'en',
        onBeginYear,
        onUseConsumable: vi.fn(),
      })
    );

    expect(screen.queryByText('Owned Gear')).toBeNull();
    expect(screen.queryByText(/Belt is empty/)).toBeNull();
    // Manual seating buttons were removed
    expect(screen.queryByRole('button', { name: /Front Row/ })).toBeNull();
    expect(screen.getByText(/Today's School Day/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Start School Year' }));
    expect(onBeginYear).toHaveBeenCalledTimes(1);
    unmount();

    const gearedRun = {
      ...emptyRun,
      ownedGear: ['item_calculator'],
      consumables: ['item_apple'],
    };
    render(
      createElement(GradeIntroView, {
        run: gearedRun,
        language: 'en',
        onBeginYear,
        onUseConsumable: vi.fn(),
      })
    );
    expect(screen.getByText('Owned Gear')).toBeTruthy();
    expect(screen.getByText('Calculator')).toBeTruthy();
    expect(screen.getByText("Teacher's Apple")).toBeTruthy();
  });

  it('shows 2-4 random selectable recess options and never lists unselectable options', () => {
    for (let seed = 1; seed <= 25; seed++) {
      const lowRepChoices = selectRecessChoices(30, seed);
      expect(lowRepChoices.length).toBeGreaterThanOrEqual(2);
      expect(lowRepChoices.length).toBeLessThanOrEqual(4);
      expect(lowRepChoices.every((h) => h.minClassRep <= 30)).toBe(true);

      const highRepChoices = selectRecessChoices(80, seed);
      expect(highRepChoices.length).toBeGreaterThanOrEqual(2);
      expect(highRepChoices.length).toBeLessThanOrEqual(4);
      expect(highRepChoices.some((h) => h.riskChance > 0)).toBe(true);
    }

    const onSelectHustle = vi.fn();
    const { container } = render(
      createElement(RecessHustleView, {
        classRep: 30,
        ownedGear: [],
        seed: 7,
        language: 'en',
        onSelectHustle,
        onDoubleDown: vi.fn(),
        onContinue: vi.fn(),
      })
    );

    const buttons = container.querySelectorAll('button');
    expect(buttons.length).toBeGreaterThanOrEqual(2);
    expect(buttons.length).toBeLessThanOrEqual(4);
    buttons.forEach((btn) => expect(btn.disabled).toBe(false));
    expect(screen.queryByText(/Sell Candy at Recess/)).toBeNull();
    expect(screen.queryByText(/unlock/i)).toBeNull();
  });

  it('keeps the TopHud 5-class + recess + lunch timeline static across CAMPUS_ROAM, MINIGAME, and SUMMER_SCHOOL', () => {
    const run = createNewRun(42);

    const { rerender } = render(
      createElement(TopHud, {
        grade: 1,
        credits: 10,
        teacherRep: 50,
        classRep: 50,
        language: 'en',
        scheduledClasses: run.gradeState.campus.scheduledClasses,
        schoolPeriod: 'PASSING_1',
        gamePhase: 'CAMPUS_ROAM',
        onOpenSettings: vi.fn(),
        onOpenMenu: vi.fn(),
      })
    );
    expect(screen.getByLabelText('Report Card')).toBeTruthy();

    rerender(
      createElement(TopHud, {
        grade: 1,
        credits: 10,
        teacherRep: 50,
        classRep: 50,
        language: 'en',
        scheduledClasses: run.gradeState.campus.scheduledClasses,
        schoolPeriod: 'CLASS_1',
        gamePhase: 'MINIGAME',
        onOpenSettings: vi.fn(),
        onOpenMenu: vi.fn(),
      })
    );
    expect(screen.getByLabelText('Report Card')).toBeTruthy();

    rerender(
      createElement(TopHud, {
        grade: 1,
        credits: 10,
        teacherRep: 50,
        classRep: 50,
        language: 'en',
        scheduledClasses: run.gradeState.campus.scheduledClasses,
        schoolPeriod: 'DISMISSAL',
        gamePhase: 'SUMMER_SCHOOL',
        onOpenSettings: vi.fn(),
        onOpenMenu: vi.fn(),
      })
    );
    expect(screen.getByLabelText('Report Card')).toBeTruthy();
  });

  it('renders ShopView Kiosk & Shady offers and Graduation DiplomaView cleanly', () => {
    const base = createNewRun(42);
    const run = {
      ...base,
      grade: 1 as const,
      credits: 40,
      phase: 'ROOM_VIEW' as const,
      gradeState: {
        ...base.gradeState,
        campus: {
          ...base.gradeState.campus,
          activeRoomId: 'kiosk_shop' as const,
          activeVendor: 'kiosk' as const,
          kioskOffers: [
            { itemId: 'item_apple', sold: false },
            { itemId: 'item_salmiakki', sold: false },
            { itemId: 'item_calculator', sold: false },
          ],
        },
      },
    };
    const onBuy = vi.fn();
    const { unmount } = render(
      createElement(ShopView, {
        run,
        language: 'en',
        vendor: 'kiosk',
        onBuy,
        onExit: vi.fn(),
      })
    );
    expect(screen.getByText('School Shop')).toBeTruthy();
    expect(screen.getByText('Exit to Hall')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Buy (28)' }));
    expect(onBuy).toHaveBeenCalledWith('item_apple', 'kiosk');
    unmount();

    const gradRun = { ...createNewRun(42), grade: 9 as const };
    render(
      createElement(DiplomaView, {
        run: gradRun,
        language: 'en',
        isGraduation: true,
        onContinue: vi.fn(),
      })
    );
    expect(screen.getByText('Final Graduation Diploma')).toBeTruthy();
  });
});

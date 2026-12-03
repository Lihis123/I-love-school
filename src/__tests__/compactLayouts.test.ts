import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DiplomaView } from '../components/DiplomaView';
import { GradeIntroView } from '../components/GradeIntroView';
import { RecessHustleView, selectRecessChoices } from '../components/RecessHustleView';
import { ShopView } from '../components/ShopView';
import { TopHud } from '../components/TopHud';
import { createNewRun } from '../engine/gameState';
import type { GradeStep } from '../engine/types';

afterEach(() => {
  cleanup();
});

describe('Compact vertical layouts & reduced selections', () => {
  it('omits empty gear/belt sections in GradeIntroView and renders compact chips when owned', () => {
    const emptyRun = createNewRun(10);
    const onSelectSeating = vi.fn();
    const onBeginYear = vi.fn();

    const { unmount } = render(
      createElement(GradeIntroView, {
        run: emptyRun,
        language: 'en',
        onSelectSeating,
        onBeginYear,
        onUseConsumable: vi.fn(),
      })
    );

    expect(screen.queryByText('Owned Gear')).toBeNull();
    expect(screen.queryByText(/Belt is empty/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Front Row/ }));
    expect(onSelectSeating).toHaveBeenCalledWith('front');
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
        onSelectSeating,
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

  it('keeps the TopHud year stepper static across GRADE_INTRO, MINIGAME, and SUMMER_SCHOOL phases', () => {
    const steps: GradeStep[] = [
      { type: 'minigame', subject: 'math_early' },
      { type: 'event', eventId: 'evt_chalk_missing' },
      { type: 'hustle' },
    ];

    const { rerender } = render(
      createElement(TopHud, {
        grade: 1,
        credits: 10,
        teacherRep: 50,
        classRep: 50,
        language: 'en',
        steps,
        currentStepIndex: 0,
        gamePhase: 'GRADE_INTRO',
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
        steps,
        currentStepIndex: 0,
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
        steps,
        currentStepIndex: 0,
        gamePhase: 'SUMMER_SCHOOL',
        onOpenSettings: vi.fn(),
        onOpenMenu: vi.fn(),
      })
    );
    expect(screen.getByLabelText('Report Card')).toBeTruthy();
  });

  it('renders ShopView offers and Graduation DiplomaView cleanly', () => {
    const run = {
      ...createNewRun(42),
      grade: 1 as const,
      credits: 40,
      phase: 'SHOP' as const,
      gradeState: {
        ...createNewRun(42).gradeState,
        shopOffers: [
          { itemId: 'item_apple' as const, sold: false },
          { itemId: 'item_salmiakki' as const, sold: false },
          { itemId: 'item_calculator' as const, sold: false },
        ],
      },
    };
    const onBuy = vi.fn();
    const { unmount } = render(
      createElement(ShopView, {
        run,
        language: 'en',
        onBuy,
        onNextGrade: vi.fn(),
      })
    );
    expect(screen.getByText('School Shop')).toBeTruthy();
    expect(screen.getByText('Advance to Grade 2')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Buy (28)' }));
    expect(onBuy).toHaveBeenCalledWith('item_apple');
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

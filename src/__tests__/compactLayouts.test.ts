import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DiplomaView } from '../components/DiplomaView';
import { CampusMapView } from '../components/CampusMapView';
import { GradeIntroView } from '../components/GradeIntroView';
import { RecessHustleView, selectRecessChoices } from '../components/RecessHustleView';
import { ShopView } from '../components/ShopView';
import { TopHud } from '../components/TopHud';
import subjectsData from '../data/subjects.json';
import { createNewRun } from '../engine/gameState';
import type { GradeLevel, SubjectId } from '../engine/types';
import { MiniGameHost } from '../minigames/MiniGameHost';
import { MINIGAME_REGISTRY } from '../minigames/registry';

afterEach(() => {
  cleanup();
});

function extractCssRuleBodies(cssText: string): Map<string, string> {
  const withoutComments = cssText.replace(/\/\*[\s\S]*?\*\//g, '');
  const rules = new Map<string, string>();
  const ruleRegex = /([^{}@]+)\{([^{}]*)\}/g;
  let match: RegExpExecArray | null;
  while ((match = ruleRegex.exec(withoutComments)) !== null) {
    const selector = match[1].trim();
    const body = match[2].trim();
    if (!selector) continue;
    const prev = rules.get(selector);
    rules.set(selector, prev ? `${prev}\n${body}` : body);
  }
  return rules;
}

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

  it('keeps MiniGameHost and all 9 minigame CSS arenas compact without flex: 1 stretching', async () => {
    const fsModuleName = 'node:fs';
    const pathModuleName = 'node:path';
    const { readFileSync } = (await import(/* @vite-ignore */ fsModuleName)) as {
      readFileSync: (path: string, encoding: 'utf8') => string;
    };
    const { resolve } = (await import(/* @vite-ignore */ pathModuleName)) as {
      resolve: (...segments: string[]) => string;
    };
    const cwd = (globalThis as unknown as { process: { cwd: () => string } }).process.cwd();
    const readMinigameCss = (file: string) =>
      readFileSync(resolve(cwd, 'src/minigames', file), 'utf8');

    const hostRules = extractCssRuleBodies(readMinigameCss('MiniGameHost.module.css'));
    const hostBody = hostRules.get('.host') ?? '';
    const arenaBody = hostRules.get('.arena') ?? '';
    expect(hostBody, 'MiniGameHost.module.css .host rule must exist').toBeTruthy();
    expect(arenaBody, 'MiniGameHost.module.css .arena rule must exist').toBeTruthy();
    expect(hostBody).not.toMatch(/\bflex:\s*1\b/);
    expect(arenaBody).not.toMatch(/\bflex:\s*1\b/);

    const minigameCssSpecs: Array<{ file: string; stageSelector?: string }> = [
      { file: 'MathGame.module.css', stageSelector: '.promptBox' },
      { file: 'VocabMatchGame.module.css', stageSelector: '.promptCard' },
      { file: 'LanguageGame.module.css', stageSelector: '.wordCard' },
      { file: 'OperatorBlitzGame.module.css', stageSelector: '.promptBox' },
      { file: 'BioMusicSortGame.module.css', stageSelector: '.itemStage' },
      { file: 'PeGame.module.css', stageSelector: '.trackArea' },
      { file: 'CraftsHammerGame.module.css' },
      { file: 'ColorMixGame.module.css', stageSelector: '.mixStage' },
      { file: 'OddOneOutGame.module.css' },
    ];

    for (const spec of minigameCssSpecs) {
      const rules = extractCssRuleBodies(readMinigameCss(spec.file));
      const wrapBody = rules.get('.wrap') ?? '';
      expect(wrapBody, `${spec.file} .wrap rule must exist`).toBeTruthy();
      expect(wrapBody, `${spec.file} .wrap must not use flex: 1`).not.toMatch(/\bflex:\s*1\b/);
      expect(wrapBody, `${spec.file} .wrap must not use justify-content: space-between`).not.toMatch(
        /\bjustify-content:\s*space-between\b/
      );

      if (spec.stageSelector) {
        const stageBody = rules.get(spec.stageSelector) ?? '';
        expect(stageBody, `${spec.file} ${spec.stageSelector} rule must exist`).toBeTruthy();
        expect(stageBody, `${spec.file} ${spec.stageSelector} must not use flex: 1`).not.toMatch(
          /\bflex:\s*1\b/
        );
        expect(
          stageBody,
          `${spec.file} ${spec.stageSelector} must declare bounded min-height: clamp(...)`
        ).toMatch(/\bmin-height:\s*clamp\(/);
      }
    }
  });

  it('renders every minigame in MiniGameHost without raw subjects.* translation keys in fi or en', () => {
    const subjects = Object.keys(MINIGAME_REGISTRY) as SubjectId[];
    const minGradeBySubject = new Map<SubjectId, GradeLevel>(
      subjectsData.map((s) => [s.id as SubjectId, s.minGrade as GradeLevel])
    );

    for (const language of ['fi', 'en'] as const) {
      for (const subject of subjects) {
        const grade = minGradeBySubject.get(subject) ?? 1;
        const { container, unmount } = render(
          createElement(MiniGameHost, {
            subject,
            grade,
            language,
            modifiers: {
              timeMultiplier: 1,
              zoneMultiplier: 1,
              mistakeShields: 0,
              scoreBonus: 0,
              sugarCrashActive: false,
            },
            cheatSheetsOwned: 0,
            cheatSuccessCount: 0,
            caughtCheatingThisLesson: false,
            onUseCheatSheet: vi.fn(),
            onComplete: vi.fn(),
          })
        );

        expect(
          container.textContent ?? '',
          `${subject} (${language}) leaked raw subjects.* key`
        ).not.toContain('subjects.');
        unmount();
      }
    }
  });

  it('keeps CampusMapView canvas pixel dimensions stable at devicePixelRatio = 2 across resize events', () => {
    const run = createNewRun(42);
    const origDpr = window.devicePixelRatio;
    Object.defineProperty(window, 'devicePixelRatio', { configurable: true, value: 2 });
    const getCtxSpy = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);

    try {
      const { container } = render(
        createElement(CampusMapView, {
          run,
          language: 'en',
          season: 'autumn',
          targetRoom: 'classroom_desk',
          paused: true,
          mapOpen: false,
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

      const wrap = container.firstElementChild as HTMLElement;
      const canvas = container.querySelector('canvas') as HTMLCanvasElement;
      Object.defineProperty(wrap, 'clientWidth', { configurable: true, value: 360 });
      Object.defineProperty(wrap, 'clientHeight', { configurable: true, value: 420 });

      fireEvent(window, new Event('resize'));
      expect(canvas.width).toBe(720);
      expect(canvas.height).toBe(840);

      // Firing resize again must not grow the canvas dimensions further
      fireEvent(window, new Event('resize'));
      expect(canvas.width).toBe(720);
      expect(canvas.height).toBe(840);
    } finally {
      getCtxSpy.mockRestore();
      Object.defineProperty(window, 'devicePixelRatio', { configurable: true, value: origDpr });
    }
  });
});

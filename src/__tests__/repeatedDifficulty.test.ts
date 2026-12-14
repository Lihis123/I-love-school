import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getAllLocaleDictionaries } from '../engine/i18n';
import { getActiveSubjects } from '../engine/grading';
import type { GradeLevel } from '../engine/types';
import { BioMusicSortGame, getSortConfig } from '../minigames/BioMusicSortGame';
import { ColorMixGame, getColorMixConfig } from '../minigames/ColorMixGame';
import { CraftsHammerGame, getCraftsConfig } from '../minigames/CraftsHammerGame';
import { LanguageGame, getLanguageConfig } from '../minigames/LanguageGame';
import { MathGame, getMathConfig } from '../minigames/MathGame';
import { OddOneOutGame, getItConfig } from '../minigames/OddOneOutGame';
import { OperatorBlitzGame, getOpConfig } from '../minigames/OperatorBlitzGame';
import { PeGame, getPeConfig } from '../minigames/PeGame';
import { getBaseDurationSeconds } from '../minigames/types';
import { VocabMatchGame, getVocabConfig } from '../minigames/VocabMatchGame';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const DEFAULT_MODS = {
  timeMultiplier: 1,
  zoneMultiplier: 1,
  mistakeShields: 0,
  scoreBonus: 0,
  sugarCrashActive: false,
};

describe('Repeated minigame difficulty progression across each 3-grade band', () => {
  it('reduces base lesson duration across all 3 repetitions of every subject', () => {
    const bands: Array<[GradeLevel, GradeLevel, GradeLevel]> = [
      [1, 2, 3],
      [4, 5, 6],
      [7, 8, 9],
    ];

    for (const [g1, g2, g3] of bands) {
      for (const subject of getActiveSubjects(g1)) {
        const d1 = getBaseDurationSeconds(subject, false, g1);
        const d2 = getBaseDurationSeconds(subject, false, g2);
        const d3 = getBaseDurationSeconds(subject, false, g3);
        expect(d2).toBeLessThan(d1);
        expect(d3).toBeLessThan(d2);
        expect(d1 - d3).toBeGreaterThanOrEqual(4);
      }
    }
  });

  it('scales Band 1 (Grades 1 -> 2 -> 3) significantly harder each time', () => {
    const m1 = getMathConfig(1);
    const m2 = getMathConfig(2);
    const m3 = getMathConfig(3);
    expect(m1.target).toBe(7);
    expect(m2.target).toBe(10);
    expect(m3.target).toBe(13);
    expect(m1.showApples).toBe(true);
    expect(m2.showApples).toBe(false);
    expect(m3.mistakePenalty).toBeGreaterThan(m2.mistakePenalty);

    const l1 = getLanguageConfig(1);
    const l2 = getLanguageConfig(2);
    const l3 = getLanguageConfig(3);
    expect(l1).toEqual({ target: 7, bankTier: 'tier1', mistakePenalty: 0, mode: 'fall' });
    expect(l2).toEqual({ target: 11, bankTier: 'tier2', mistakePenalty: 3, mode: 'drag' });
    expect(l3).toEqual({ target: 15, bankTier: 'tier3', mistakePenalty: 5, mode: 'spot' });

    const cm1 = getColorMixConfig(1);
    const cm2 = getColorMixConfig(2);
    const cm3 = getColorMixConfig(3);
    expect(cm1.target).toBe(6);
    expect(cm2.target).toBe(9);
    expect(cm3.target).toBe(10);
    expect(cm1.palette).toHaveLength(4);
    expect(cm2.palette).toHaveLength(5);
    expect(cm3.palette).toHaveLength(5);
    expect(cm1.maxDrops).toBe(2);
    expect(cm2.maxDrops).toBe(2);
    expect(cm3.maxDrops).toBe(3);
    expect(cm1.minTier3Rounds).toBe(0);
    expect(cm2.minTier3Rounds).toBe(0);
    expect(cm3.minTier3Rounds).toBe(6);
    expect(cm3.mistakePenalty).toBeGreaterThan(cm2.mistakePenalty);
    expect(cm2.mistakePenalty).toBeGreaterThan(cm1.mistakePenalty);

    // Each school year is a different GAME variant, not just harder numbers.
    expect(new Set([m1.mode, m2.mode, m3.mode])).toEqual(new Set(['pop', 'missing', 'chain']));
    expect(new Set([l1.mode, l2.mode, l3.mode])).toEqual(new Set(['fall', 'drag', 'spot']));
    expect(new Set([cm1.mode, cm2.mode, cm3.mode])).toEqual(new Set(['guided', 'mystery', 'master']));
  });

  it('scales Band 2 (Grades 4 -> 5 -> 6) significantly harder each time', () => {
    const p4 = getPeConfig(4);
    const p5 = getPeConfig(5);
    const p6 = getPeConfig(6);
    expect(p4.gates).toBe(6);
    expect(p5.gates).toBe(7);
    expect(p6.gates).toBe(8);
    expect(p6.gateHalfWidth).toBeLessThan(p5.gateHalfWidth);
    expect(p5.gateHalfWidth).toBeLessThan(p4.gateHalfWidth);
    expect(p6.speed).toBeGreaterThan(p5.speed);
    expect(p5.speed).toBeGreaterThan(p4.speed);
    expect(p4.treesPerSegment).toBe(0);
    expect(p5.treesPerSegment).toBeGreaterThan(0);
    expect(p4.jumps).toBe(false);
    expect(p5.jumps).toBe(false);
    expect(p6.jumps).toBe(true);

    const v4 = getVocabConfig(4);
    const v5 = getVocabConfig(5);
    const v6 = getVocabConfig(6);
    expect(v4.target).toBe(7);
    expect(v5.target).toBe(10);
    expect(v6.target).toBe(14);
    expect(v4.showEmoji).toBe(true);
    expect(v5.showEmoji).toBe(false);
    expect(v6.showEmoji).toBe(false);
    expect(v6.mistakePenalty).toBeGreaterThan(v5.mistakePenalty);

    const c4 = getCraftsConfig(4);
    const c5 = getCraftsConfig(5);
    const c6 = getCraftsConfig(6);
    expect(c4.targetHits).toBe(10);
    expect(c5.targetHits).toBe(15);
    expect(c6.targetHits).toBe(19);
    expect(c6.maxHazards).toBeGreaterThan(c5.maxHazards);
    expect(c5.maxHazards).toBeGreaterThan(c4.maxHazards);
    expect(c6.mistakePenalty).toBeGreaterThan(c5.mistakePenalty);

    expect(new Set([p4.mode, p5.mode, p6.mode])).toEqual(new Set(['easy-slope', 'forest-run', 'jump-ridge']));
    expect(new Set([v4.mode, v5.mode, v6.mode])).toEqual(new Set(['memory', 'pairs', 'quiz']));
    expect(new Set([c4.mode, c5.mode, c6.mode])).toEqual(new Set(['single', 'double', 'order']));
    expect(c4.nailsPerRound).toBe(1);
    expect(c5.nailsPerRound).toBe(2);
    expect(c6.nailsPerRound).toBe(3);
  });

  it('scales Band 3 (Grades 7 -> 8 -> 9) significantly harder each time', () => {
    const s7 = getSortConfig(7);
    const s8 = getSortConfig(8);
    const s9 = getSortConfig(9);
    expect(s7.totalItems).toBe(15);
    expect(s8.totalItems).toBe(21);
    expect(s9.totalItems).toBe(26);
    expect(s9.itemMs).toBeLessThan(s8.itemMs);
    expect(s8.itemMs).toBeLessThan(s7.itemMs);
    expect(s7.showNextPeek).toBe(true);
    expect(s9.showNextPeek).toBe(false);

    const o7 = getOpConfig(7);
    const o8 = getOpConfig(8);
    const o9 = getOpConfig(9);
    expect(o7.target).toBe(9);
    expect(o8.target).toBe(12);
    expect(o9.target).toBe(15);
    expect(o9.twoStepChance).toBeGreaterThan(o8.twoStepChance);
    expect(o8.twoStepChance).toBeGreaterThan(o7.twoStepChance);

    const it7 = getItConfig(7);
    const it8 = getItConfig(8);
    const it9 = getItConfig(9);
    expect(it7.rounds).toBe(7);
    expect(it8.rounds).toBe(11);
    expect(it9.rounds).toBe(15);
    expect(it7.gridSize).toBe(9);
    expect(it8.gridSize).toBe(16);
    expect(it9.gridSize).toBe(25);

    expect(new Set([s7.mode, s8.mode, s9.mode])).toEqual(new Set(['two-bin', 'three-bin', 'shadow']));
    expect(s7.bins).toBe(2);
    expect(s8.bins).toBe(3);
    expect(s9.mysteryChance).toBeGreaterThan(0);
    expect(new Set([o7.mode, o8.mode, o9.mode])).toEqual(new Set(['hunt', 'truefalse', 'double']));
    expect(new Set([it7.mode, it8.mode, it9.mode])).toEqual(new Set(['odd', 'mirror', 'twin']));
  });

  it('renders LanguageGame with tier3 words on Grade 3 and OddOneOutGame with 25 cells on Grade 9', () => {
    const enTier3Words = new Set(getAllLocaleDictionaries().en.minigames.language.tier3.map((w) => w.word));

    const { unmount } = render(
      createElement(LanguageGame, {
        grade: 3,
        language: 'en',
        paused: false,
        modifiers: DEFAULT_MODS,
        cheatSignal: 0,
        onConsumeShield: vi.fn(),
        onScoreChange: vi.fn(),
        onComplete: vi.fn(),
      })
    );
    expect(screen.getByText('Wave 1/15')).toBeTruthy();
    const displayedWord = Array.from(enTier3Words).find((w) => screen.queryByText(w));
    expect(displayedWord).toBeTruthy();
    unmount();

    const { container } = render(
      createElement(OddOneOutGame, {
        grade: 9,
        language: 'en',
        paused: false,
        modifiers: DEFAULT_MODS,
        cheatSignal: 0,
        onConsumeShield: vi.fn(),
        onScoreChange: vi.fn(),
        onComplete: vi.fn(),
      })
    );
    expect(screen.getByText('Wave 1/15')).toBeTruthy();
    expect(container.querySelectorAll('button')).toHaveLength(25);
  });

  it('renders VocabMatchGame without emojis at Grade 6 and supports mistake shields across games', () => {
    const { container, unmount } = render(
      createElement(VocabMatchGame, {
        grade: 6,
        language: 'en',
        paused: false,
        modifiers: DEFAULT_MODS,
        cheatSignal: 0,
        onConsumeShield: vi.fn(),
        onScoreChange: vi.fn(),
        onComplete: vi.fn(),
      })
    );
    expect(screen.getByText('Wave 1/14')).toBeTruthy();
    // Grade 6 is now a Speed Quiz: one prompt word + four translation choices.
    const quizOptions = container.querySelectorAll('button[class*="quizOption_"]');
    expect(quizOptions.length).toBe(4);
    expect(container.querySelector('[class*="quizPromptWord"]')).toBeTruthy();
    unmount();

    // Verify all other minigames mount cleanly at their hardest tier
    for (const [Comp, grade] of [
      [MathGame, 3],
      [ColorMixGame, 3],
      [PeGame, 6],
      [CraftsHammerGame, 6],
      [BioMusicSortGame, 9],
      [OperatorBlitzGame, 9],
    ] as const) {
      const { unmount: u } = render(
        createElement(Comp, {
          grade,
          language: 'en',
          paused: false,
          modifiers: { ...DEFAULT_MODS, mistakeShields: 1 },
          cheatSignal: 0,
          onConsumeShield: vi.fn(),
          onScoreChange: vi.fn(),
          onComplete: vi.fn(),
        })
      );
      u();
    }

    // Verify PE (ski slalom): steering input is inert while paused,
    // and the cheat signal auto-clears one gate (1/8 of Grade 6).
    const onConsumeShield = vi.fn();
    const onScoreChange = vi.fn();
    const { rerender, container: peContainer } = render(
      createElement(PeGame, {
        grade: 6,
        language: 'en',
        paused: true,
        modifiers: { ...DEFAULT_MODS, mistakeShields: 1 },
        cheatSignal: 0,
        onConsumeShield,
        onScoreChange,
        onComplete: vi.fn(),
      })
    );
    const slope = peContainer.querySelector('[data-slope]') as HTMLElement;
    expect(slope).toBeTruthy();
    fireEvent.mouseDown(slope, { clientX: 100, clientY: 180 });
    fireEvent.mouseMove(slope, { clientX: 180, clientY: 110 });
    fireEvent.pointerDown(slope, { clientX: 100, clientY: 180 });
    fireEvent.pointerMove(slope, { clientX: 180, clientY: 110 });
    expect(onConsumeShield).not.toHaveBeenCalled();
    expect(onScoreChange).not.toHaveBeenCalled();
    rerender(
      createElement(PeGame, {
        grade: 6,
        language: 'en',
        paused: false,
        modifiers: { ...DEFAULT_MODS, mistakeShields: 1 },
        cheatSignal: 1,
        onConsumeShield,
        onScoreChange,
        onComplete: vi.fn(),
      })
    );
    expect(onScoreChange).toHaveBeenLastCalledWith(Math.round((1 / 8) * 100));
  });
});

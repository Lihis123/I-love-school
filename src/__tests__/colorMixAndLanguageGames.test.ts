import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getAllLocaleDictionaries, getWordBank, translate } from '../engine/i18n';
import {
  buildColorMixDeck,
  COLOR_RECIPES,
  ColorMixGame,
  getColorMixConfig,
  PIGMENTS,
  type ColorRecipe,
  type PigmentId,
} from '../minigames/ColorMixGame';
import {
  buildBalancedLanguageDeck,
  getLanguageConfig,
  LanguageGame,
} from '../minigames/LanguageGame';
import { MiniGameHost } from '../minigames/MiniGameHost';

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

function findDisplayedRecipe(language: 'fi' | 'en'): ColorRecipe {
  for (const recipe of COLOR_RECIPES) {
    const label = translate(language, `minigames.colorMix.recipes.${recipe.id}`);
    if (screen.queryByText(label)) return recipe;
  }
  throw new Error('Could not find displayed recipe');
}

function getWrongPigmentPair(recipe: ColorRecipe, palette: readonly PigmentId[]): [PigmentId, PigmentId] {
  const wrongOne = palette.find((p) => !recipe.ingredients.includes(p));
  const other = palette.find((p) => p !== wrongOne);
  if (!wrongOne || !other) throw new Error('Expected wrong pigment pair');
  return [wrongOne, other];
}

describe('LanguageGame word bank balance and deck generation', () => {
  it('has 32 unique words with an exact 16/16 isCorrect split across all tiers and locales', () => {
    const dicts = getAllLocaleDictionaries();
    for (const [code, dict] of Object.entries(dicts)) {
      for (const tier of ['tier1', 'tier2', 'tier3'] as const) {
        const bank = dict.minigames.language[tier];
        expect(bank, `${code}.${tier} length`).toHaveLength(32);
        const uniqueWords = new Set(bank.map((w) => w.word));
        expect(uniqueWords.size, `${code}.${tier} unique words`).toBe(32);
        const trueCount = bank.filter((w) => w.isCorrect).length;
        const falseCount = bank.filter((w) => !w.isCorrect).length;
        expect(trueCount, `${code}.${tier} true count`).toBe(16);
        expect(falseCount, `${code}.${tier} false count`).toBe(16);
      }
    }
  });

  it('builds balanced decks with max streak <= 2 and no duplicates across 200 trials per grade/locale', () => {
    for (const language of ['fi', 'en'] as const) {
      for (const grade of [1, 2, 3] as const) {
        const cfg = getLanguageConfig(grade);
        const bank = getWordBank(language, cfg.bankTier);

        for (let trial = 0; trial < 200; trial++) {
          const deck = buildBalancedLanguageDeck(bank, cfg.target);
          expect(deck).toHaveLength(cfg.target);
          expect(new Set(deck.map((w) => w.word)).size).toBe(cfg.target);

          const trueCount = deck.filter((w) => w.isCorrect).length;
          const falseCount = deck.length - trueCount;
          expect(Math.abs(trueCount - falseCount)).toBeLessThanOrEqual(1);

          let streak = 1;
          for (let i = 1; i < deck.length; i++) {
            streak = deck[i].isCorrect === deck[i - 1].isCorrect ? streak + 1 : 1;
            expect(streak).toBeLessThanOrEqual(2);
          }
        }
      }
    }
  });

  it('presents both Wrong and Correct choices and scores/penalizes accurately on misspelled words', () => {
    const fiBank = getWordBank('fi', 'tier1');
    const fiMap = new Map(fiBank.map((w) => [w.word, w.isCorrect]));

    const onActionFeedback = vi.fn();
    const onScoreChange = vi.fn();
    render(
      createElement(LanguageGame, {
        grade: 1,
        language: 'fi',
        paused: false,
        modifiers: DEFAULT_MODS,
        cheatSignal: 0,
        onConsumeShield: vi.fn(),
        onActionFeedback,
        onScoreChange,
        onComplete: vi.fn(),
      })
    );

    const wrongBtn = screen.getByRole('button', { name: 'Väärin' });
    const correctBtn = screen.getByRole('button', { name: 'Oikein' });
    expect(wrongBtn).toBeTruthy();
    expect(correctBtn).toBeTruthy();

    // Advance until we encounter both a misspelled word (test wrong penalty) and another misspelled word (test right answer)
    let testedPenalty = false;
    let testedCorrectOnFalse = false;
    for (let step = 0; step < 7 && !(testedPenalty && testedCorrectOnFalse); step++) {
      const word = Array.from(fiMap.keys()).find((w) => screen.queryByText(w));
      expect(word).toBeTruthy();
      const isWordCorrect = fiMap.get(word!)!;
      if (!isWordCorrect && !testedPenalty) {
        onActionFeedback.mockClear();
        fireEvent.click(correctBtn);
        expect(onActionFeedback).toHaveBeenCalledWith('err');
        testedPenalty = true;
      } else if (!isWordCorrect && !testedCorrectOnFalse) {
        onActionFeedback.mockClear();
        fireEvent.click(wrongBtn);
        expect(onActionFeedback).toHaveBeenCalledWith('ok');
        testedCorrectOnFalse = true;
      } else {
        fireEvent.click(isWordCorrect ? correctBtn : wrongBtn);
      }
    }

    expect(testedPenalty).toBe(true);
    expect(testedCorrectOnFalse).toBe(true);
  });
});

describe('ColorMixGame recipes, deck progression, and interactions', () => {
  it('defines 16 unique color recipes with valid pigments and localized names in fi and en', () => {
    expect(COLOR_RECIPES).toHaveLength(16);
    const ingredientKeys = new Set<string>();
    for (const recipe of COLOR_RECIPES) {
      expect(recipe.ingredients.length).toBeGreaterThanOrEqual(2);
      for (const p of recipe.ingredients) {
        expect(PIGMENTS[p]).toBeDefined();
      }
      const key = [...recipe.ingredients].sort().join('+');
      expect(ingredientKeys.has(key), `Duplicate recipe ${key}`).toBe(false);
      ingredientKeys.add(key);

      for (const lang of ['fi', 'en'] as const) {
        const name = translate(lang, `minigames.colorMix.recipes.${recipe.id}`);
        expect(name).not.toBe(`minigames.colorMix.recipes.${recipe.id}`);
      }
    }
  });

  it('builds tier-appropriate unique decks for Grades 1, 2, and 3', () => {
    const d1 = buildColorMixDeck(1);
    expect(d1).toHaveLength(getColorMixConfig(1).target);
    expect(new Set(d1.map((r) => r.id)).size).toBe(6);
    expect(d1.every((r) => r.tier === 1)).toBe(true);

    const d2 = buildColorMixDeck(2);
    expect(d2).toHaveLength(getColorMixConfig(2).target);
    expect(new Set(d2.map((r) => r.id)).size).toBe(9);
    expect(d2.filter((r) => r.tier === 2)).toHaveLength(4);
    expect(d2.every((r) => r.tier <= 2)).toBe(true);

    const d3 = buildColorMixDeck(3);
    expect(d3).toHaveLength(getColorMixConfig(3).target);
    expect(new Set(d3.map((r) => r.id)).size).toBe(10);
    expect(d3.filter((r) => r.tier === 3)).toHaveLength(6);
    expect(d3.filter((r) => r.tier === 2)).toHaveLength(4);
  });

  it('supports undo, order-independent mixing, mistake detection, shields, cheat skip, and completion', () => {
    const onScoreChange = vi.fn();
    const onActionFeedback = vi.fn();
    const onComplete = vi.fn();
    const { rerender } = render(
      createElement(ColorMixGame, {
        grade: 1,
        language: 'en',
        paused: false,
        modifiers: DEFAULT_MODS,
        cheatSignal: 0,
        onConsumeShield: vi.fn(),
        onActionFeedback,
        onScoreChange,
        onComplete,
      })
    );

    const palette = getColorMixConfig(1).palette;
    const r0 = findDisplayedRecipe('en');
    const firstPigmentBtn = screen.getByRole('button', {
      name: translate('en', `minigames.colorMix.pigments.${r0.ingredients[0]}`),
    });

    // Select then deselect (undo)
    fireEvent.click(firstPigmentBtn);
    expect(firstPigmentBtn.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(firstPigmentBtn);
    expect(firstPigmentBtn.getAttribute('aria-pressed')).toBe('false');

    // Mix r0 in reverse order -> should succeed
    for (const p of [...r0.ingredients].reverse()) {
      fireEvent.click(
        screen.getByRole('button', {
          name: translate('en', `minigames.colorMix.pigments.${p}`),
        })
      );
    }
    expect(onActionFeedback).toHaveBeenLastCalledWith('ok');
    expect(onScoreChange).toHaveBeenLastCalledWith(Math.round((1 / 6) * 100));
    expect(screen.getByText('Wave 2/6')).toBeTruthy();

    // Mix wrong pair on r1 -> error feedback
    const r1 = findDisplayedRecipe('en');
    const [wrongA, wrongB] = getWrongPigmentPair(r1, palette);
    fireEvent.click(
      screen.getByRole('button', {
        name: translate('en', `minigames.colorMix.pigments.${wrongA}`),
      })
    );
    fireEvent.click(
      screen.getByRole('button', {
        name: translate('en', `minigames.colorMix.pigments.${wrongB}`),
      })
    );
    expect(onActionFeedback).toHaveBeenLastCalledWith('err');
    expect(screen.getByText('Wave 3/6')).toBeTruthy();

    // Cheat signal skips wave 3 cleanly
    rerender(
      createElement(ColorMixGame, {
        grade: 1,
        language: 'en',
        paused: false,
        modifiers: DEFAULT_MODS,
        cheatSignal: 1,
        onConsumeShield: vi.fn(),
        onActionFeedback,
        onScoreChange,
        onComplete,
      })
    );
    expect(screen.getByText('Wave 4/6')).toBeTruthy();

    // Complete remaining 3 rounds accurately
    for (let i = 0; i < 3; i++) {
      const r = findDisplayedRecipe('en');
      for (const p of r.ingredients) {
        fireEvent.click(
          screen.getByRole('button', {
            name: translate('en', `minigames.colorMix.pigments.${p}`),
          })
        );
      }
    }
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('consumes mistake shield on wrong color mix and reaches 100 on a perfect Grade 1 run', () => {
    const onConsumeShield = vi.fn();
    const onComplete = vi.fn();
    const { unmount } = render(
      createElement(ColorMixGame, {
        grade: 1,
        language: 'en',
        paused: false,
        modifiers: { ...DEFAULT_MODS, mistakeShields: 1 },
        cheatSignal: 0,
        onConsumeShield,
        onActionFeedback: vi.fn(),
        onScoreChange: vi.fn(),
        onComplete: vi.fn(),
      })
    );

    const palette = getColorMixConfig(1).palette;
    const r0 = findDisplayedRecipe('en');
    const [wrongA, wrongB] = getWrongPigmentPair(r0, palette);
    fireEvent.click(
      screen.getByRole('button', {
        name: translate('en', `minigames.colorMix.pigments.${wrongA}`),
      })
    );
    fireEvent.click(
      screen.getByRole('button', {
        name: translate('en', `minigames.colorMix.pigments.${wrongB}`),
      })
    );
    expect(onConsumeShield).toHaveBeenCalledTimes(1);
    unmount();

    // Perfect 6/6 Grade 1 run
    render(
      createElement(ColorMixGame, {
        grade: 1,
        language: 'fi',
        paused: false,
        modifiers: DEFAULT_MODS,
        cheatSignal: 0,
        onConsumeShield: vi.fn(),
        onActionFeedback: vi.fn(),
        onScoreChange: vi.fn(),
        onComplete,
      })
    );
    for (let i = 0; i < 6; i++) {
      const r = findDisplayedRecipe('fi');
      for (const p of r.ingredients) {
        fireEvent.click(
          screen.getByRole('button', {
            name: translate('fi', `minigames.colorMix.pigments.${p}`),
          })
        );
      }
    }
    expect(onComplete).toHaveBeenCalledWith(100);
  });

  it('renders memory_early in MiniGameHost in fi and en without raw translation keys', () => {
    for (const language of ['fi', 'en'] as const) {
      const { container, unmount } = render(
        createElement(MiniGameHost, {
          subject: 'memory_early',
          grade: 3,
          language,
          modifiers: DEFAULT_MODS,
          cheatSheetsOwned: 0,
          cheatSuccessCount: 0,
          caughtCheatingThisLesson: false,
          onUseCheatSheet: vi.fn(),
          onComplete: vi.fn(),
        })
      );
      const text = container.textContent ?? '';
      expect(text).not.toContain('minigames.');
      expect(text).not.toContain('subjects.');
      unmount();
    }
  });
});

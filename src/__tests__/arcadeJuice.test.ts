import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { hasGameArt } from '../components/GameArt';
import { getWordBank, translate } from '../engine/i18n';
import { ColorMixGame, COLOR_RECIPES, type ColorRecipe } from '../minigames/ColorMixGame';
import { LanguageGame } from '../minigames/LanguageGame';
import { BonusStar, starPointsFor } from '../minigames/arcade/BonusStar';
import { MathGame } from '../minigames/MathGame';
import type { MiniGameProps } from '../minigames/types';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const MODS = {
  timeMultiplier: 1,
  zoneMultiplier: 1,
  mistakeShields: 0,
  scoreBonus: 0,
  sugarCrashActive: false,
};

function gameProps(overrides: Partial<MiniGameProps> = {}): MiniGameProps {
  return {
    grade: 1,
    language: 'en',
    paused: false,
    modifiers: MODS,
    cheatSignal: 0,
    onConsumeShield: vi.fn(),
    onActionFeedback: vi.fn(),
    onScoreChange: vi.fn(),
    onComplete: vi.fn(),
    ...overrides,
  };
}

function findDisplayedRecipe(language: 'fi' | 'en'): ColorRecipe {
  for (const recipe of COLOR_RECIPES) {
    const label = translate(language, `minigames.colorMix.recipes.${recipe.id}`);
    if (screen.queryByText(label)) return recipe;
  }
  throw new Error('Could not find displayed recipe');
}

function mixCurrentRecipe(language: 'fi' | 'en') {
  const recipe = findDisplayedRecipe(language);
  for (const p of recipe.ingredients) {
    fireEvent.click(
      screen.getByRole('button', { name: translate(language, `minigames.colorMix.pigments.${p}`) }),
    );
  }
}

describe('Arcade juice: bonus stars, callouts and fever', () => {
  it('BonusStar spawns on combo milestones, collects, and respects pause', () => {
    const onCollect = vi.fn();
    const { rerender, queryByRole } = render(
      createElement(BonusStar, { combo: 2, paused: false, onCollect }),
    );
    expect(queryByRole('button', { name: 'Bonus star' })).toBeNull();

    rerender(createElement(BonusStar, { combo: 3, paused: false, onCollect }));
    const star = queryByRole('button', { name: 'Bonus star' });
    expect(star).toBeTruthy();

    // Paused star does not collect.
    rerender(createElement(BonusStar, { combo: 3, paused: true, onCollect }));
    fireEvent.click(screen.getByRole('button', { name: 'Bonus star' }));
    expect(onCollect).not.toHaveBeenCalled();

    rerender(createElement(BonusStar, { combo: 3, paused: false, onCollect }));
    fireEvent.click(screen.getByRole('button', { name: 'Bonus star' }));
    expect(onCollect).toHaveBeenCalledTimes(1);
    expect(onCollect).toHaveBeenCalledWith(11, 19);
    expect(screen.queryByRole('button', { name: 'Bonus star' })).toBeNull();

    // Next milestone spawns at the next anchor.
    rerender(createElement(BonusStar, { combo: 6, paused: false, onCollect }));
    fireEvent.click(screen.getByRole('button', { name: 'Bonus star' }));
    expect(onCollect).toHaveBeenLastCalledWith(89, 19);
  });

  it('BonusStar fades away after its lifetime', () => {
    vi.useFakeTimers();
    const onCollect = vi.fn();
    const { rerender, queryByRole } = render(
      createElement(BonusStar, { combo: 0, paused: false, onCollect }),
    );
    rerender(createElement(BonusStar, { combo: 3, paused: false, onCollect }));
    expect(queryByRole('button', { name: 'Bonus star' })).toBeTruthy();
    act(() => {
      vi.advanceTimersByTime(4800);
    });
    expect(queryByRole('button', { name: 'Bonus star' })).toBeNull();
  });

  it('ColorMix shows praise callouts, spawns a bonus star at 3-combo, and awards +2 per star', async () => {
    const onScoreChange = vi.fn();
    render(
      createElement(ColorMixGame, gameProps({ grade: 1, language: 'en', onScoreChange })),
    );

    // Round 1: praise callout appears.
    mixCurrentRecipe('en');
    expect(screen.getAllByText(translate('en', 'ui.calloutNice')).length).toBeGreaterThan(0);
    expect(onScoreChange).toHaveBeenLastCalledWith(Math.round((1 / 6) * 100));

    // Rounds 2 and 3 build a 3-combo and spawn the bonus star.
    mixCurrentRecipe('en');
    mixCurrentRecipe('en');
    const star = await screen.findByRole('button', { name: 'Bonus star' });
    fireEvent.click(star);

    // Round 4: raw round(4/6*100)=67 plus 2 star bonus = 69.
    mixCurrentRecipe('en');
    expect(onScoreChange).toHaveBeenLastCalledWith(69);
    expect(screen.getAllByText(translate('en', 'ui.calloutStar')).length).toBeGreaterThan(0);
  });

  it('ColorMix triggers the FEVER callout when the streak reaches 4', () => {
    render(createElement(ColorMixGame, gameProps({ grade: 1, language: 'en' })));
    mixCurrentRecipe('en');
    mixCurrentRecipe('en');
    mixCurrentRecipe('en');
    expect(screen.getAllByText(translate('en', 'ui.calloutNice')).length).toBeGreaterThan(0);
    mixCurrentRecipe('en');
    expect(screen.getByText(translate('en', 'ui.calloutFever'))).toBeTruthy();
  });

  it('ships all v2.12 arcade artwork assets', () => {
    for (const id of ['bonus_star_fever', 'fx_sparkle', 'badge_sprint', 'mascot_star', 'mascot_owl']) {
      expect(hasGameArt(id), `${id}.png should be generated`).toBe(true);
    }
  });

  it('MathGame renders wave chip and callout layers cleanly', () => {
    const { container } = render(createElement(MathGame, gameProps({ grade: 4 })));
    expect(container.querySelector('[class*="waveChip"]')).toBeTruthy();
    expect(container.querySelector('[class*="layer"]')).toBeTruthy();
  });

  it('doubles bonus-star value during FEVER and marks the star with a x2 badge', () => {
    expect(starPointsFor(false)).toBe(2);
    expect(starPointsFor(true)).toBe(4);

    const onCollect = vi.fn();
    const { rerender, queryByRole } = render(
      createElement(BonusStar, { combo: 2, paused: false, onCollect })
    );
    expect(queryByRole('button', { name: 'Bonus star' })).toBeNull();

    // A combo of 3 spawns an ordinary +2 bonus star.
    rerender(createElement(BonusStar, { combo: 3, paused: false, onCollect }));
    const normalStar = queryByRole('button', { name: 'Bonus star' });
    expect(normalStar).toBeTruthy();
    expect(normalStar?.getAttribute('data-fever-star')).toBeNull();

    // The same star turns into a FEVER star as the streak reaches 4.
    rerender(createElement(BonusStar, { combo: 4, paused: false, onCollect }));
    const feverStar = queryByRole('button', { name: 'Bonus star' });
    expect(feverStar?.getAttribute('data-fever-star')).toBe('true');
    expect(feverStar?.textContent).toContain('×2');
  });

  it('awards +4 when a bonus star is collected during FEVER', () => {
    const onScoreChange = vi.fn();
    render(createElement(LanguageGame, gameProps({ grade: 3, language: 'en', onScoreChange })));
    const bank = getWordBank('en', 'tier3');
    const findFakeTile = () =>
      screen.getAllByRole('button').find((button) => {
        const text = button.textContent?.trim() ?? '';
        return bank.some((entry) => !entry.isCorrect && entry.word === text);
      });

    // Six correct spot-the-mistake answers build a 6-combo (FEVER active).
    for (let i = 0; i < 6; i++) {
      const tile = findFakeTile();
      expect(tile).toBeTruthy();
      fireEvent.click(tile!);
    }

    const star = screen.getByRole('button', { name: 'Bonus star' });
    expect(star.getAttribute('data-fever-star')).toBe('true');
    fireEvent.click(star);
    expect(screen.getAllByText(translate('en', 'ui.calloutFeverStar')).length).toBeGreaterThan(0);

    // 7th correct answer: base round(7/15 * 100) = 47 plus the +4 FEVER star = 51.
    const seventh = findFakeTile();
    expect(seventh).toBeTruthy();
    fireEvent.click(seventh!);
    expect(onScoreChange).toHaveBeenLastCalledWith(51);
  });
});

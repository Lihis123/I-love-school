import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getWordBank, translate } from '../engine/i18n';
import type { GradeLevel } from '../engine/types';
import type { MiniGameProps as MiniGamePropsLike } from '../minigames/types';
import { MathGame, generateChainQuestion, getMathConfig } from '../minigames/MathGame';
import { LanguageGame, buildSpotDeck } from '../minigames/LanguageGame';
import { ColorMixGame, COLOR_RECIPES, getColorMixConfig } from '../minigames/ColorMixGame';
import { PeGame, buildCourse, getPeConfig } from '../minigames/PeGame';
import { VocabMatchGame, buildQuizRound, getVocabConfig } from '../minigames/VocabMatchGame';
import { CraftsHammerGame, buildCraftsBoard } from '../minigames/CraftsHammerGame';
import { BioMusicSortGame, getSortConfig } from '../minigames/BioMusicSortGame';
import {
  OperatorBlitzGame,
  generateBlitzQuestion,
  makeNumberOptions,
} from '../minigames/OperatorBlitzGame';
import { OddOneOutGame, makeRound } from '../minigames/OddOneOutGame';

type Mods = MiniGamePropsLike['modifiers'];

const MODS: Mods = {
  timeMultiplier: 1,
  zoneMultiplier: 1,
  mistakeShields: 0,
  scoreBonus: 0,
  sugarCrashActive: false,
};

function props(grade: GradeLevel, overrides: Partial<MiniGamePropsLike> = {}): MiniGamePropsLike {
  return {
    grade,
    language: 'en',
    paused: false,
    modifiers: MODS,
    cheatSignal: 0,
    onConsumeShield: vi.fn(),
    onActionFeedback: vi.fn(),
    onScoreChange: vi.fn(),
    onComplete: vi.fn(),
    ...overrides,
  } as MiniGamePropsLike;
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('Per-year minigame variants (different game each school year)', () => {
  it('Math Grade 2 uses static answer cards, Grade 3 uses a two-step chain', async () => {
    const { container, unmount } = render(createElement(MathGame, props(2)));
    expect(container.querySelector('[class*="answerGrid"]')).toBeTruthy();
    expect(container.querySelector('[class*="bubbleArena"]')).toBeNull();
    expect(screen.getByText('Missing Number')).toBeTruthy();
    unmount();

    const onScoreChange = vi.fn();
    const { container: c3 } = render(
      createElement(MathGame, props(3, { onScoreChange })),
    );
    expect(screen.getByText('Chain Quest')).toBeTruthy();
    expect(screen.getByText('Step 1')).toBeTruthy();
    const promptText = c3.querySelector('[class*="promptPop"]')?.textContent ?? '';
    const m = /(\d+) × (\d+) = \?/.exec(promptText);
    expect(m).toBeTruthy();
    const stepAnswer = String(Number(m![1]) * Number(m![2]));
    const btn = [...c3.querySelectorAll('button')].find((b) => b.textContent?.trim() === stepAnswer);
    expect(btn).toBeTruthy();
    fireEvent.click(btn!);
    expect(await screen.findByText('Step 2')).toBeTruthy();
  });

  it('Math chain generator produces consistent two-step questions', () => {
    for (let i = 0; i < 100; i++) {
      const q = generateChainQuestion();
      expect(q.stepOptions).toContain(q.stepAnswer);
      expect(q.stepOptions).toHaveLength(4);
      expect(q.options).toContain(q.answer);
      expect(q.options).toHaveLength(4);
      expect(new Set(q.options).size).toBe(4);
    }
    expect(getMathConfig(1).mode).toBe('pop');
    expect(getMathConfig(2).mode).toBe('missing');
    expect(getMathConfig(3).mode).toBe('chain');
  });

  it('Language Grade 2 is drag-to-bin and Grade 3 is spot-the-mistake tiles', () => {
    const { container, unmount } = render(createElement(LanguageGame, props(2)));
    expect(screen.getByText('Word Rescue')).toBeTruthy();
    expect(container.querySelector('[class*="rescueCard"]')).toBeTruthy();
    expect(container.querySelector('[class*="binRow"]')).toBeTruthy();
    unmount();

    const onActionFeedback = vi.fn();
    const { container: c3 } = render(
      createElement(LanguageGame, props(3, { onActionFeedback })),
    );
    expect(screen.getByText('Spot the Mistake')).toBeTruthy();
    const tiles = [...c3.querySelectorAll('button')];
    expect(tiles).toHaveLength(4);
    const bank = getWordBank('en', 'tier3');
    const fake = bank.find((w) => !w.isCorrect && tiles.some((t) => t.textContent === w.word));
    expect(fake).toBeTruthy();
    fireEvent.click(tiles.find((t) => t.textContent === fake!.word)!);
    expect(onActionFeedback).toHaveBeenCalledWith('ok');
  });

  it('spot deck rounds always contain exactly one misspelling', () => {
    const bank = getWordBank('en', 'tier3');
    const deck = buildSpotDeck(bank, 15);
    expect(deck).toHaveLength(15);
    for (const round of deck) {
      expect(round.tiles).toHaveLength(4);
      expect(round.tiles.filter((t) => !t.isCorrect)).toHaveLength(1);
      expect(new Set(round.tiles.map((t) => t.word)).size).toBe(4);
    }
  });

  it('ColorMix Grade 2 hides names (mystery) and Grade 3 locks picks (master)', () => {
    const { container, unmount } = render(createElement(ColorMixGame, props(2)));
    expect(screen.getByText('Mystery Mix')).toBeTruthy();
    expect(screen.getByText('???')).toBeTruthy();
    for (const recipe of COLOR_RECIPES) {
      expect(screen.queryByText(translate('en', `minigames.colorMix.recipes.${recipe.id}`))).toBeNull();
    }
    expect(container.querySelector('[data-pigment="red"]')?.textContent?.trim()).toBe('');
    unmount();

    render(createElement(ColorMixGame, props(3)));
    expect(screen.getByText('Master Mix')).toBeTruthy();
    const redBtn = screen.getByRole('button', { name: 'Red' });
    fireEvent.click(redBtn);
    expect(redBtn.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(redBtn);
    // Master Mix: picks lock in, no undo.
    expect(redBtn.getAttribute('aria-pressed')).toBe('true');
    expect(getColorMixConfig(2).mode).toBe('mystery');
  });

  it('PE Grade 5 is a forest run and Grade 6 adds jumps', () => {
    const { container, unmount } = render(createElement(PeGame, props(5)));
    expect(screen.getByText('Forest Run')).toBeTruthy();
    expect(container.querySelector('[data-slope]')).toBeTruthy();
    expect(container.querySelector('[data-skier]')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Left' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Right' })).toBeTruthy();
    unmount();

    const { container: c6 } = render(createElement(PeGame, props(6)));
    expect(screen.getByText('Jump Ridge')).toBeTruthy();
    expect(c6.querySelector('[data-slope]')).toBeTruthy();
    expect(c6.querySelector('[data-skier]')).toBeTruthy();
  });

  it('PE courses: gates per grade, trees from Grade 5, ramps only in Grade 6', () => {
    const c4 = buildCourse(getPeConfig(4));
    expect(c4.filter((o) => o.kind === 'gate')).toHaveLength(6);
    expect(c4.filter((o) => o.kind === 'tree' || o.kind === 'rock')).toHaveLength(0);
    expect(c4.filter((o) => o.kind === 'ramp')).toHaveLength(0);

    const c5 = buildCourse(getPeConfig(5));
    expect(c5.filter((o) => o.kind === 'gate')).toHaveLength(7);
    expect(c5.filter((o) => o.kind === 'tree')).toHaveLength(7);
    expect(c5.filter((o) => o.kind === 'ramp')).toHaveLength(0);

    const c6 = buildCourse(getPeConfig(6));
    expect(c6.filter((o) => o.kind === 'gate')).toHaveLength(8);
    expect(c6.filter((o) => o.kind === 'ramp')).toHaveLength(4);
    expect(c6.filter((o) => o.kind === 'tree' || o.kind === 'rock').length).toBeGreaterThan(0);
    // Gates are ordered by distance and the course is sorted overall.
    const dists = c6.map((o) => o.dist);
    expect(dists).toEqual([...dists].sort((a, b) => a - b));
  });

  it('PE steering buttons engage and release', () => {
    const { container } = render(createElement(PeGame, props(4)));
    const slope = container.querySelector('[data-slope]') as HTMLElement;
    expect(slope.getAttribute('data-phase')).toBe('ski');

    const leftBtn = screen.getByRole('button', { name: 'Left' });
    fireEvent.pointerDown(leftBtn);
    expect(leftBtn.className).toContain('steerActive');
    fireEvent.pointerUp(leftBtn);
    expect(leftBtn.className).not.toContain('steerActive');

    const rightBtn = screen.getByRole('button', { name: 'Right' });
    fireEvent.pointerDown(rightBtn);
    expect(rightBtn.className).toContain('steerActive');
    fireEvent.pointerUp(rightBtn);
    expect(rightBtn.className).not.toContain('steerActive');
  });

  it('Vocab Grade 5 is face-up pair hunt and Grade 6 is a speed quiz', () => {
    const { container, unmount } = render(createElement(VocabMatchGame, props(5)));
    expect(screen.getByText('Pair Hunt')).toBeTruthy();
    // Wave 1 of 10 targets = 5 pairs = 10 face-up cards.
    expect(container.querySelectorAll('button')).toHaveLength(10);
    // Words are visible immediately (no flipping needed).
    unmount();

    const onScoreChange = vi.fn();
    const { container: c6 } = render(
      createElement(VocabMatchGame, props(6, { onScoreChange })),
    );
    expect(screen.getByText('Speed Quiz')).toBeTruthy();
    expect(c6.querySelectorAll('button[class*="quizOption_"]')).toHaveLength(4);
    const prompt = c6.querySelector('[class*="quizPromptWord"]')?.textContent?.trim();
    expect(prompt).toBeTruthy();
    // Clicking any option advances the quiz (score callback fires).
    fireEvent.click(c6.querySelector('button[class*="quizOption_"]')!);
    expect(onScoreChange).toHaveBeenCalled();
  });

  it('Grade 5 Pair Hunt completes both waves at 100% without stalling', () => {
    const FI_TO_EN: Record<string, string> = {
      seikkailu: 'adventure',
      kirjasto: 'library',
      sateenvarjo: 'umbrella',
      naapuri: 'neighbor',
      peili: 'mirror',
      lupaus: 'promise',
      muisto: 'memory',
      rohkeus: 'courage',
      varjo: 'shadow',
      matka: 'journey',
      vaara: 'danger',
      kuiskaus: 'whisper',
      hiljaisuus: 'silence',
      salaisuus: 'secret',
      tarina: 'story',
      haaste: 'challenge',
      saari: 'island',
      kompassi: 'compass',
    };
    const onComplete = vi.fn();
    const { container } = render(createElement(VocabMatchGame, props(5, { onComplete })));

    for (let step = 0; step < 30 && onComplete.mock.calls.length === 0; step++) {
      const cols = container.querySelectorAll('[class*="huntCol_"]');
      expect(cols).toHaveLength(2);
      const leftBtns = [...cols[0].querySelectorAll('button')];
      const rightBtns = [...cols[1].querySelectorAll('button')];
      const left = leftBtns.find((b) => !b.className.includes('matched'));
      if (!left) break;
      const en = FI_TO_EN[left.getAttribute('aria-label') ?? ''];
      expect(en, 'fi label should map to an English translation').toBeTruthy();
      const right = rightBtns.find(
        (b) => b.getAttribute('aria-label') === en || b.textContent?.trim() === en,
      );
      expect(right).toBeTruthy();
      fireEvent.click(left);
      fireEvent.click(right!);
    }

    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(100);
    // All 15 tier-2 picture cards have generated art ids wired up.
    expect(screen.queryByText(/^vocab2_/)).toBeNull();
  });

  it('quiz round builder always includes the correct translation among 4 options', () => {
    const bank = [
      { fi: 'omena', en: 'apple' },
      { fi: 'koira', en: 'dog' },
      { fi: 'kissa', en: 'cat' },
      { fi: 'kirja', en: 'book' },
      { fi: 'koulu', en: 'school' },
    ];
    for (let i = 0; i < 50; i++) {
      const round = buildQuizRound(bank, 'en');
      expect(round.options).toHaveLength(4);
      expect(round.options).toContain(round.answerWord);
      expect(new Set(round.options).size).toBe(4);
    }
    expect(getVocabConfig(6).mode).toBe('quiz');
  });

  it('Crafts Grade 5 spawns two nails and Grade 6 requires numbered order', () => {
    const board5 = buildCraftsBoard(2, 0, 1, [], false);
    expect(board5.slots.filter((s) => s === 'nail')).toHaveLength(2);

    const { container, unmount } = render(createElement(CraftsHammerGame, props(5)));
    expect(
      [...container.querySelectorAll('button')].filter((b) => b.className.includes('slotNail')),
    ).toHaveLength(2);
    unmount();

    const onActionFeedback = vi.fn();
    const { container: c6 } = render(
      createElement(CraftsHammerGame, props(6, { onActionFeedback })),
    );
    expect(screen.getByText('Glow Order')).toBeTruthy();
    const badges = [...c6.querySelectorAll('span')].filter((s) =>
      s.className.includes('orderBadge'),
    );
    expect(badges.map((b) => b.textContent)).toEqual(
      expect.arrayContaining(['1', '2', '3']),
    );
    // Tapping nail 3 first is out of order -> error feedback.
    const nail3Btn = [...c6.querySelectorAll('button')].find((b) =>
      [...b.querySelectorAll('span')].some((s) => s.textContent === '3' && s.className.includes('orderBadge')),
    );
    expect(nail3Btn).toBeTruthy();
    fireEvent.click(nail3Btn!);
    expect(onActionFeedback).toHaveBeenCalledWith('err');
  });

  it('Sort Grade 8/9 use three bins and Grade 9 has shadow rounds', () => {
    const { unmount } = render(createElement(BioMusicSortGame, props(8)));
    expect(screen.getByRole('button', { name: /Animals/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Plants/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Music/ })).toBeTruthy();
    unmount();
    expect(getSortConfig(9).mode).toBe('shadow');
    expect(getSortConfig(9).mysteryChance).toBeGreaterThan(0);
    expect(getSortConfig(7).bins).toBe(2);
  });

  it('Operator Grade 8 mixes true/false questions and Grade 9 is two-stage', () => {
    const kinds = new Set<string>();
    for (let i = 0; i < 200; i++) {
      kinds.add(generateBlitzQuestion(8, 'truefalse').kind);
    }
    expect(kinds).toEqual(new Set(['op', 'truefalse']));
    expect(makeNumberOptions(7)).toContain(7);
    expect(makeNumberOptions(7)).toHaveLength(4);

    const { container } = render(createElement(OperatorBlitzGame, props(9)));
    expect(screen.getByText('Double Trouble')).toBeTruthy();
    const text = container.querySelector('[class*="promptPop"]')?.textContent ?? '';
    const nums = (text.match(/-?\d+/g) || []).map(Number);
    // Prompt is either "a ? b = c" (3 numbers) or "a OP b ? c = d" (4 numbers).
    let lhs: number, right: number, target: number;
    if (nums.length >= 4) {
      const head = text.split('?')[0];
      lhs = head.includes('×') ? nums[0] * nums[1] : nums[0] / nums[1];
      right = nums[2];
      target = nums[3];
    } else {
      [lhs, right, target] = nums;
    }
    const calc: Record<string, number | null> = {
      '+': lhs + right,
      '−': lhs - right,
      '×': lhs * right,
      '÷': right !== 0 && lhs % right === 0 ? lhs / right : null,
    };
    const sym = Object.keys(calc).find((k) => calc[k] === target)!;
    const opBtn = [...container.querySelectorAll('button')].find(
      (b) => b.textContent?.trim() === sym,
    );
    expect(opBtn).toBeTruthy();
    fireEvent.click(opBtn!);
    expect(screen.getByText('Step 2')).toBeTruthy();
    expect(container.querySelector('[class*="numBtn"]')).toBeTruthy();
  });

  it('OddOneOut Grade 8 flips one identical icon and Grade 9 hides two odds', () => {
    for (let i = 0; i < 50; i++) {
      const r8 = makeRound(8);
      expect(r8.flipKind).not.toBeNull();
      expect(r8.oddIdxs).toHaveLength(1);
      expect(r8.normal).toBe(r8.odd);
      expect(r8.mono).toBe(false);
      const r9 = makeRound(9);
      expect(r9.oddIdxs).toHaveLength(2);
      expect(new Set(r9.oddIdxs).size).toBe(2);
      expect(r9.gridSize).toBe(25);
    }
    const { unmount } = render(createElement(OddOneOutGame, props(8)));
    expect(screen.getByText('Mirror Glitch')).toBeTruthy();
    unmount();
    render(createElement(OddOneOutGame, props(9)));
    expect(screen.getByText('Twin Glitch')).toBeTruthy();
  });
});

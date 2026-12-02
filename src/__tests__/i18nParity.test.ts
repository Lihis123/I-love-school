import { describe, expect, it } from 'vitest';
import enLocale from '../locales/en.json';
import fiLocale from '../locales/fi.json';

function collectKeyPaths(obj: unknown, prefix = ''): string[] {
  if (obj === null || typeof obj !== 'object') {
    return [prefix];
  }
  if (Array.isArray(obj)) {
    return obj.map((_item, idx) => `${prefix}[${idx}]`).concat(
      obj.flatMap((item, idx) => collectKeyPaths(item, `${prefix}[${idx}]`))
    );
  }
  const keys = Object.keys(obj as Record<string, unknown>);
  return keys.flatMap((k) => {
    const nextPrefix = prefix ? `${prefix}.${k}` : k;
    return collectKeyPaths((obj as Record<string, unknown>)[k], nextPrefix);
  });
}

describe('i18n parity', () => {
  it('has identical key structures across fi.json and en.json', () => {
    const fiKeys = collectKeyPaths(fiLocale).sort();
    const enKeys = collectKeyPaths(enLocale).sort();
    expect(enKeys).toEqual(fiKeys);
  });

  it('has valid word banks across all 3 tiers in both languages', () => {
    for (const locale of [fiLocale, enLocale]) {
      for (const tier of ['tier1', 'tier2', 'tier3'] as const) {
        const bank = locale.minigames.language[tier];
        expect(bank.length).toBeGreaterThanOrEqual(20);
        const correctCount = bank.filter((w) => w.isCorrect).length;
        const wrongCount = bank.filter((w) => !w.isCorrect).length;
        expect(correctCount).toBeGreaterThan(5);
        expect(wrongCount).toBeGreaterThan(5);
      }
    }
  });
});

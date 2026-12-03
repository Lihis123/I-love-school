import { describe, expect, it } from 'vitest';
import campusMapData from '../data/campusMap.json';
import daresData from '../data/dares.json';
import endingsData from '../data/endings.json';
import eventsData from '../data/events.json';
import hustlesData from '../data/hustles.json';
import mutatorsData from '../data/mutators.json';
import roomActionsData from '../data/roomActions.json';
import seatingData from '../data/seating.json';
import shopItemsData from '../data/shopItems.json';
import subjectsData from '../data/subjects.json';
import {
  DEFAULT_LANGUAGE,
  getAllLocaleDictionaries,
  getAvailableLocales,
  translate,
} from '../engine/i18n';

function collectKeyPaths(obj: unknown, prefix = ''): string[] {
  if (obj === null || typeof obj !== 'object') {
    return [prefix];
  }
  if (Array.isArray(obj)) {
    return obj
      .map((_item, idx) => `${prefix}[${idx}]`)
      .concat(obj.flatMap((item, idx) => collectKeyPaths(item, `${prefix}[${idx}]`)));
  }
  const keys = Object.keys(obj as Record<string, unknown>);
  return keys.flatMap((k) => {
    const nextPrefix = prefix ? `${prefix}.${k}` : k;
    return collectKeyPaths((obj as Record<string, unknown>)[k], nextPrefix);
  });
}

describe('i18n auto-discovery, parity & data coverage', () => {
  const allLocales = getAllLocaleDictionaries();
  const localeCodes = Object.keys(allLocales);
  const baseDict = allLocales[DEFAULT_LANGUAGE];

  it('auto-discovers at least fi and en locales', () => {
    const metas = getAvailableLocales();
    expect(metas.map((m) => m.code)).toContain('fi');
    expect(metas.map((m) => m.code)).toContain('en');
  });

  it('maintains identical key structures across every discovered locale file', () => {
    const baseKeys = collectKeyPaths(baseDict).sort();
    for (const code of localeCodes) {
      const keys = collectKeyPaths(allLocales[code]).sort();
      expect(keys, `Locale '${code}' key mismatch`).toEqual(baseKeys);
    }
  });

  it('has complete translations for every subject, shop item, hustle, event, ending, dare, mutator, and seat in all locales', () => {
    for (const code of localeCodes) {
      for (const sub of subjectsData) {
        expect(translate(code, `subjects.${sub.id}.name`)).not.toBe(`subjects.${sub.id}.name`);
        expect(translate(code, `subjects.${sub.id}.hint`)).not.toBe(`subjects.${sub.id}.hint`);
      }
      for (const item of shopItemsData) {
        expect(translate(code, `items.${item.id}.name`)).not.toBe(`items.${item.id}.name`);
        expect(translate(code, `items.${item.id}.desc`)).not.toBe(`items.${item.id}.desc`);
      }
      for (const hustle of hustlesData) {
        expect(translate(code, `hustles.${hustle.id}.title`)).not.toBe(
          `hustles.${hustle.id}.title`
        );
      }
      for (const dare of daresData) {
        expect(translate(code, `dares.${dare.id}`)).not.toBe(`dares.${dare.id}`);
      }
      for (const mut of mutatorsData) {
        expect(translate(code, `mutators.${mut.id}.title`)).not.toBe(`mutators.${mut.id}.title`);
        expect(translate(code, `mutators.${mut.id}.desc`)).not.toBe(`mutators.${mut.id}.desc`);
      }
      for (const seat of seatingData) {
        expect(translate(code, `ui.seating.${seat.id}.name`)).not.toBe(
          `ui.seating.${seat.id}.name`
        );
        expect(translate(code, `ui.seating.${seat.id}.desc`)).not.toBe(
          `ui.seating.${seat.id}.desc`
        );
      }
      for (const evt of eventsData) {
        expect(translate(code, `events.${evt.id}.title`)).not.toBe(`events.${evt.id}.title`);
        expect(translate(code, `events.${evt.id}.desc`)).not.toBe(`events.${evt.id}.desc`);
        for (let i = 0; i < evt.choices.length; i++) {
          expect(translate(code, `events.${evt.id}.choices.${i}`)).not.toBe(
            `events.${evt.id}.choices.${i}`
          );
        }
      }
      for (const ending of endingsData) {
        expect(translate(code, `endings.${ending.id}.title`)).not.toBe(
          `endings.${ending.id}.title`
        );
        expect(translate(code, `endings.${ending.id}.hint`)).not.toBe(
          `endings.${ending.id}.hint`
        );
        expect(translate(code, `endings.${ending.id}.story`)).not.toBe(
          `endings.${ending.id}.story`
        );
      }
      for (const room of campusMapData.rooms) {
        expect(translate(code, `rooms.${room.id}.name`)).not.toBe(`rooms.${room.id}.name`);
        expect(translate(code, `rooms.${room.id}.short`)).not.toBe(`rooms.${room.id}.short`);
        expect(translate(code, `rooms.${room.id}.desc`)).not.toBe(`rooms.${room.id}.desc`);
      }
      for (const act of roomActionsData) {
        expect(translate(code, `roomActions.${act.id}.title`)).not.toBe(
          `roomActions.${act.id}.title`
        );
        expect(translate(code, `roomActions.${act.id}.desc`)).not.toBe(
          `roomActions.${act.id}.desc`
        );
        expect(translate(code, `roomActions.${act.id}.success`)).not.toBe(
          `roomActions.${act.id}.success`
        );
        expect(translate(code, `roomActions.${act.id}.bust`)).not.toBe(
          `roomActions.${act.id}.bust`
        );
      }
    }
  });

  it('has valid word banks across all 3 tiers in every discovered locale', () => {
    for (const code of localeCodes) {
      const dict = allLocales[code];
      for (const tier of ['tier1', 'tier2', 'tier3'] as const) {
        const bank = dict.minigames.language[tier];
        expect(bank.length).toBeGreaterThanOrEqual(20);
        const correctCount = bank.filter((w) => w.isCorrect).length;
        const wrongCount = bank.filter((w) => !w.isCorrect).length;
        expect(correctCount).toBeGreaterThan(5);
        expect(wrongCount).toBeGreaterThan(5);
      }
    }
  });
});

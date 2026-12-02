import fiLocale from '../locales/fi.json';
import enLocale from '../locales/en.json';
import type { Language } from './types';

export interface WordBankEntry {
  word: string;
  isCorrect: boolean;
}

export type LocaleDictionary = typeof fiLocale;

const locales: Record<Language, LocaleDictionary> = {
  fi: fiLocale,
  en: enLocale as LocaleDictionary,
};

function getNestedValue(obj: unknown, path: string): unknown {
  const parts = path.split('.');
  let current: unknown = obj;
  for (const part of parts) {
    if (current === null || current === undefined || typeof current !== 'object') {
      return undefined;
    }
    current = (current as Record<string, unknown>)[part];
  }
  return current;
}

export function interpolate(
  template: string,
  vars?: Record<string, string | number>
): string {
  if (!vars) return template;
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
    const val = vars[key];
    return val !== undefined ? String(val) : `{{${key}}}`;
  });
}

export function translate(
  language: Language,
  key: string,
  vars?: Record<string, string | number>
): string {
  const dict = locales[language] ?? locales.fi;
  const raw = getNestedValue(dict, key);
  if (typeof raw === 'string') {
    return interpolate(raw, vars);
  }
  const fallback = getNestedValue(locales.fi, key);
  if (typeof fallback === 'string') {
    return interpolate(fallback, vars);
  }
  return key;
}

export function getWordBank(language: Language, tier: 'tier1' | 'tier2' | 'tier3'): WordBankEntry[] {
  const dict = locales[language] ?? locales.fi;
  return dict.minigames.language[tier] ?? locales.fi.minigames.language[tier];
}

export function formatDecimal(value: number, language: Language, decimals = 2): string {
  const fixed = value.toFixed(decimals);
  return language === 'fi' ? fixed.replace('.', ',') : fixed;
}

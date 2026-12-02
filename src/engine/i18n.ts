import type { Language } from './types';

export interface WordBankEntry {
  word: string;
  isCorrect: boolean;
}

export interface LocaleMeta {
  code: string;
  name: string;
  decimalSeparator?: string;
}

export interface LocaleDictionary {
  meta: LocaleMeta;
  minigames: {
    language: {
      tier1: WordBankEntry[];
      tier2: WordBankEntry[];
      tier3: WordBankEntry[];
    };
  };
  [key: string]: unknown;
}

export const DEFAULT_LANGUAGE: Language = 'fi';

// Automatically discovers every JSON locale file placed in src/locales/
// Adding a new language requires only dropping a new <lang>.json file in src/locales/
const localeModules = import.meta.glob<{ default: LocaleDictionary }>(
  '../locales/*.json',
  { eager: true }
);

const locales: Record<string, LocaleDictionary> = {};
for (const mod of Object.values(localeModules)) {
  const dict = mod.default;
  if (dict?.meta?.code) {
    locales[dict.meta.code] = dict;
  }
}

export function getAvailableLocales(): LocaleMeta[] {
  return Object.values(locales)
    .map((d) => d.meta)
    .sort((a, b) => {
      if (a.code === DEFAULT_LANGUAGE) return -1;
      if (b.code === DEFAULT_LANGUAGE) return 1;
      return a.code.localeCompare(b.code);
    });
}

export function isSupportedLanguage(code: unknown): code is Language {
  return typeof code === 'string' && code in locales;
}

export function getAllLocaleDictionaries(): Record<string, LocaleDictionary> {
  return locales;
}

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
  const fallbackDict = locales[DEFAULT_LANGUAGE];
  const dict = locales[language] ?? fallbackDict;
  const raw = getNestedValue(dict, key);
  if (typeof raw === 'string') {
    return interpolate(raw, vars);
  }
  const fallback = getNestedValue(fallbackDict, key);
  if (typeof fallback === 'string') {
    return interpolate(fallback, vars);
  }
  return key;
}

export function getWordBank(
  language: Language,
  tier: 'tier1' | 'tier2' | 'tier3'
): WordBankEntry[] {
  const fallbackDict = locales[DEFAULT_LANGUAGE];
  const dict = locales[language] ?? fallbackDict;
  return dict?.minigames?.language?.[tier] ?? fallbackDict.minigames.language[tier];
}

export function formatDecimal(
  value: number,
  language: Language,
  decimals = 2
): string {
  const fixed = value.toFixed(decimals);
  const sep = locales[language]?.meta?.decimalSeparator ?? '.';
  return sep === '.' ? fixed : fixed.replace('.', sep);
}

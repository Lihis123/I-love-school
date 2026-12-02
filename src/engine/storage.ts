import { gameReducer } from './gameState';
import { DEFAULT_LANGUAGE, isSupportedLanguage } from './i18n';
import type { MetaState, RunState } from './types';

export const RUN_STORAGE_KEY = 'ils_current_run_v1';
export const META_STORAGE_KEY = 'ils_meta_v1';

export function createDefaultMetaState(): MetaState {
  return {
    version: 1,
    language: DEFAULT_LANGUAGE,
    soundEnabled: true,
    totalRunsCompleted: 0,
    unlockedEndings: {},
  };
}

export function loadMetaState(): MetaState {
  try {
    const raw = localStorage.getItem(META_STORAGE_KEY);
    if (!raw) return createDefaultMetaState();
    const parsed = JSON.parse(raw) as Partial<MetaState>;
    if (parsed.version !== 1) return createDefaultMetaState();
    return {
      version: 1,
      language: isSupportedLanguage(parsed.language)
        ? parsed.language
        : DEFAULT_LANGUAGE,
      soundEnabled:
        typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
      totalRunsCompleted:
        typeof parsed.totalRunsCompleted === 'number'
          ? parsed.totalRunsCompleted
          : 0,
      unlockedEndings:
        parsed.unlockedEndings && typeof parsed.unlockedEndings === 'object'
          ? parsed.unlockedEndings
          : {},
    };
  } catch {
    return createDefaultMetaState();
  }
}

export function saveMetaState(meta: MetaState): void {
  try {
    localStorage.setItem(META_STORAGE_KEY, JSON.stringify(meta));
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

export function loadRunState(): RunState | null {
  try {
    const raw = localStorage.getItem(RUN_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<RunState>;
    if (
      parsed.version !== 1 ||
      typeof parsed.grade !== 'number' ||
      !parsed.gradeState ||
      !parsed.gearToggles
    ) {
      return null;
    }
    let run = parsed as RunState;
    if (run.phase === 'EVENT_OUTCOME') {
      run = gameReducer(run, { type: 'CONTINUE_AFTER_EVENT' });
    } else if (
      run.phase === 'RECESS_OUTCOME' &&
      !run.gradeState.lastHustleOutcome?.canDoubleDown
    ) {
      run = gameReducer(run, { type: 'CONTINUE_AFTER_RECESS' });
    }
    return run;
  } catch {
    return null;
  }
}

export function saveRunState(run: RunState | null): void {
  try {
    if (run === null) {
      localStorage.removeItem(RUN_STORAGE_KEY);
    } else {
      localStorage.setItem(RUN_STORAGE_KEY, JSON.stringify(run));
    }
  } catch {
    // Ignore storage quota errors
  }
}

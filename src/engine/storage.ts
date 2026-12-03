import { sanitizeCharacterProfile } from './character';
import { gameReducer } from './gameState';
import { DEFAULT_LANGUAGE, isSupportedLanguage } from './i18n';
import type { MetaState, RunState } from './types';

export const RUN_STORAGE_KEY = 'ils_current_run_v3';
export const META_STORAGE_KEY = 'ils_meta_v2';
const LEGACY_META_STORAGE_KEY = 'ils_meta_v1';
const LEGACY_RUN_STORAGE_KEY = 'ils_current_run_v1';
const LEGACY_RUN_STORAGE_KEY_V2 = 'ils_current_run_v2';

const IDB_NAME = 'ils_backup_db';
const IDB_STORE = 'kv';

export function createDefaultMetaState(): MetaState {
  return {
    version: 2,
    language: DEFAULT_LANGUAGE,
    soundEnabled: true,
    totalRunsCompleted: 0,
    unlockedEndings: {},
  };
}

function parseMetaObject(parsed: Record<string, unknown>): MetaState | null {
  if (parsed.version !== 1 && parsed.version !== 2) return null;
  const lastCharacter =
    parsed.lastCharacter && typeof parsed.lastCharacter === 'object'
      ? sanitizeCharacterProfile(parsed.lastCharacter)
      : undefined;
  return {
    version: 2,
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
        ? (parsed.unlockedEndings as MetaState['unlockedEndings'])
        : {},
    ...(lastCharacter ? { lastCharacter } : {}),
  };
}

export function loadMetaState(): MetaState {
  try {
    const raw =
      localStorage.getItem(META_STORAGE_KEY) ??
      localStorage.getItem(LEGACY_META_STORAGE_KEY);
    if (!raw) return createDefaultMetaState();
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const migrated = parseMetaObject(parsed);
    if (!migrated) return createDefaultMetaState();
    // Persist migrated v2 meta immediately if it came from v1
    if (parsed.version === 1) {
      localStorage.setItem(META_STORAGE_KEY, JSON.stringify(migrated));
    }
    return migrated;
  } catch {
    return createDefaultMetaState();
  }
}

function openBackupDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbSet(key: string, value: string | null): Promise<void> {
  const db = await openBackupDb();
  if (!db) return;
  try {
    await new Promise<void>((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      if (value === null) store.delete(key);
      else store.put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // Ignore IDB errors in restricted contexts
  } finally {
    db.close();
  }
}

async function idbGet(key: string): Promise<string | null> {
  const db = await openBackupDb();
  if (!db) return null;
  try {
    return await new Promise<string | null>((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(key);
      req.onsuccess = () =>
        resolve(typeof req.result === 'string' ? req.result : null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  } finally {
    db.close();
  }
}

export function saveMetaState(meta: MetaState): void {
  try {
    const serialized = JSON.stringify(meta);
    localStorage.setItem(META_STORAGE_KEY, serialized);
    void idbSet(META_STORAGE_KEY, serialized);
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

export function parseRunState(raw: string): RunState | null {
  try {
    const parsed = JSON.parse(raw) as Partial<RunState>;
    if (
      parsed.version !== 3 ||
      typeof parsed.grade !== 'number' ||
      !parsed.gradeState ||
      !parsed.gradeState.campus ||
      !parsed.gearToggles
    ) {
      return null;
    }
    let run: RunState = {
      ...(parsed as RunState),
      character: sanitizeCharacterProfile(parsed.character),
    };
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

export function loadRunState(): RunState | null {
  try {
    const raw = localStorage.getItem(RUN_STORAGE_KEY);
    if (!raw) return null;
    return parseRunState(raw);
  } catch {
    return null;
  }
}

export function saveRunState(run: RunState | null): void {
  try {
    if (run === null) {
      localStorage.removeItem(RUN_STORAGE_KEY);
      void idbSet(RUN_STORAGE_KEY, null);
    } else {
      const safeRun =
        run.phase === 'MINIGAME'
          ? { ...run, phase: 'PRE_MINIGAME' as const }
          : run;
      const serialized = JSON.stringify(safeRun);
      localStorage.setItem(RUN_STORAGE_KEY, serialized);
      void idbSet(RUN_STORAGE_KEY, serialized);
    }
  } catch {
    // Ignore storage quota errors
  }
}

export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (
      typeof navigator !== 'undefined' &&
      navigator.storage &&
      typeof navigator.storage.persist === 'function'
    ) {
      return await navigator.storage.persist();
    }
  } catch {
    // Ignore
  }
  return false;
}

export async function hydrateFromBackupIfNeeded(): Promise<{
  meta: MetaState | null;
  run: RunState | null;
}> {
  let hydratedMeta: MetaState | null = null;
  let hydratedRun: RunState | null = null;

  try {
    if (!localStorage.getItem(META_STORAGE_KEY)) {
      const backupMetaRaw = await idbGet(META_STORAGE_KEY);
      if (backupMetaRaw) {
        const parsed = parseMetaObject(JSON.parse(backupMetaRaw));
        if (parsed) {
          localStorage.setItem(META_STORAGE_KEY, JSON.stringify(parsed));
          hydratedMeta = parsed;
        }
      }
    }
    if (!localStorage.getItem(RUN_STORAGE_KEY)) {
      const backupRunRaw = await idbGet(RUN_STORAGE_KEY);
      if (backupRunRaw) {
        const parsedRun = parseRunState(backupRunRaw);
        if (parsedRun) {
          localStorage.setItem(RUN_STORAGE_KEY, JSON.stringify(parsedRun));
          hydratedRun = parsedRun;
        }
      }
    }
  } catch {
    // Ignore
  }

  return { meta: hydratedMeta, run: hydratedRun };
}

export function exportDeviceSaveCode(meta: MetaState, run: RunState | null): string {
  return JSON.stringify({ meta, run });
}

export function importDeviceSaveCode(code: string): {
  meta: MetaState | null;
  run: RunState | null;
} | null {
  try {
    const parsed = JSON.parse(code.trim()) as {
      meta?: Record<string, unknown>;
      run?: unknown;
    };
    const meta = parsed.meta ? parseMetaObject(parsed.meta) : null;
    const run = parsed.run ? parseRunState(JSON.stringify(parsed.run)) : null;
    if (!meta && !run) return null;
    if (meta) saveMetaState(meta);
    if (run) saveRunState(run);
    return { meta, run };
  } catch {
    return null;
  }
}

export function clearAllDeviceData(): void {
  try {
    localStorage.removeItem(RUN_STORAGE_KEY);
    localStorage.removeItem(META_STORAGE_KEY);
    localStorage.removeItem(LEGACY_RUN_STORAGE_KEY);
    localStorage.removeItem(LEGACY_RUN_STORAGE_KEY_V2);
    localStorage.removeItem(LEGACY_META_STORAGE_KEY);
    void idbSet(RUN_STORAGE_KEY, null);
    void idbSet(META_STORAGE_KEY, null);
  } catch {
    // Ignore
  }
}

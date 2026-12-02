import patchNotesData from '../data/patchNotes.json';

export interface PatchNoteLocaleBlock {
  title: string;
  items: string[];
}

export interface PatchNoteEntry {
  version: string;
  date: string;
  en: PatchNoteLocaleBlock;
  fi: PatchNoteLocaleBlock;
}

export const PATCH_NOTES = patchNotesData as PatchNoteEntry[];
export const APP_VERSION = PATCH_NOTES[0]?.version ?? '1.0.0';

export async function forceAppUpdate(): Promise<'reloaded' | 'offline'> {
  if (typeof window === 'undefined') return 'offline';

  try {
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      for (const reg of regs) {
        await reg.update().catch(() => {});
        if (reg.waiting) {
          reg.waiting.postMessage({ type: 'SKIP_WAITING' });
        }
      }
    }

    if (typeof caches !== 'undefined') {
      const keys = await caches.keys();
      await Promise.all(keys.map((key) => caches.delete(key)));
    }
  } catch {
    // Ignore errors in restricted contexts and still attempt hard reload
  }

  window.location.reload();
  return 'reloaded';
}

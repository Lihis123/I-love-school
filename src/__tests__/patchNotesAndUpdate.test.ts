import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PatchNotesModal } from '../components/PatchNotesModal';
import { SettingsModal } from '../components/SettingsModal';
import { APP_VERSION, forceAppUpdate, PATCH_NOTES } from '../engine/pwaUpdate';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('Patch Notes & Force Update', () => {
  it('has complete bilingual patch notes entries with matching APP_VERSION', () => {
    expect(PATCH_NOTES.length).toBeGreaterThanOrEqual(3);
    expect(APP_VERSION).toBe(PATCH_NOTES[0].version);
    for (const entry of PATCH_NOTES) {
      expect(entry.version).toBeTruthy();
      expect(entry.date).toBeTruthy();
      expect(entry.en.title.length).toBeGreaterThan(0);
      expect(entry.en.items.length).toBeGreaterThan(0);
      expect(entry.fi.title.length).toBeGreaterThan(0);
      expect(entry.fi.items.length).toBeGreaterThan(0);
    }
  });

  it('renders PatchNotesModal and triggers serviceWorker update + cache clear on Force Update', async () => {
    const updateMock = vi.fn().mockResolvedValue(undefined);
    const postMessageMock = vi.fn();
    const deleteCacheMock = vi.fn().mockResolvedValue(true);

    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: {
        getRegistrations: vi.fn().mockResolvedValue([
          {
            update: updateMock,
            waiting: { postMessage: postMessageMock },
          },
        ]),
      },
    });
    Object.defineProperty(window, 'caches', {
      configurable: true,
      value: {
        keys: vi.fn().mockResolvedValue(['workbox-precache-v2']),
        delete: deleteCacheMock,
      },
    });
    const reloadMock = vi.fn();
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { ...window.location, reload: reloadMock },
    });

    render(createElement(PatchNotesModal, { language: 'en', onClose: vi.fn() }));
    expect(screen.getByText(`Patch Notes (v${APP_VERSION})`)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Force Update App' }));

    await waitFor(() => {
      expect(updateMock).toHaveBeenCalledTimes(1);
      expect(postMessageMock).toHaveBeenCalledWith({ type: 'SKIP_WAITING' });
      expect(deleteCacheMock).toHaveBeenCalledWith('workbox-precache-v2');
      expect(reloadMock).toHaveBeenCalledTimes(1);
    });
  });

  it('exposes Patch Notes and Force Update buttons in SettingsModal', () => {
    const onOpenPatchNotes = vi.fn();
    render(
      createElement(SettingsModal, {
        language: 'fi',
        soundEnabled: true,
        hasActiveRun: false,
        onChangeLanguage: vi.fn(),
        onToggleSound: vi.fn(),
        onOpenPatchNotes,
        onResetRun: vi.fn(),
        onClose: vi.fn(),
      })
    );

    const patchBtn = screen.getByRole('button', {
      name: new RegExp(`Päivitystiedot \\(v${APP_VERSION}\\)`),
    });
    fireEvent.click(patchBtn);
    expect(onOpenPatchNotes).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: /Pakota päivitys/ })).toBeTruthy();
    expect(typeof forceAppUpdate).toBe('function');
  });
});

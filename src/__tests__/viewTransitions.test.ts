import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import {
  CollapsePresence,
  usePresence,
  ViewTransition,
} from '../components/ViewTransition';

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.useRealTimers();
});

function PresenceProbe({ show }: { show: boolean }) {
  const { shouldRender, stage } = usePresence(show, 220);
  if (!shouldRender) return null;
  return createElement('div', { 'data-stage': stage }, `probe-${stage}`);
}

describe('View & overlay transitions', () => {
  it('usePresence delays unmount during exit and cancels exit if reopened', () => {
    vi.useFakeTimers();
    const { rerender } = render(createElement(PresenceProbe, { show: false }));
    expect(screen.queryByText(/probe-/)).toBeNull();

    rerender(createElement(PresenceProbe, { show: true }));
    expect(screen.getByText('probe-enter')).toBeTruthy();

    rerender(createElement(PresenceProbe, { show: false }));
    expect(screen.getByText('probe-exit')).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(120);
    });
    expect(screen.getByText('probe-exit')).toBeTruthy();

    // Reopen mid-exit cancels removal
    rerender(createElement(PresenceProbe, { show: true }));
    expect(screen.getByText('probe-enter')).toBeTruthy();
    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(screen.getByText('probe-enter')).toBeTruthy();

    // Close and allow full exit duration to elapse
    rerender(createElement(PresenceProbe, { show: false }));
    expect(screen.getByText('probe-exit')).toBeTruthy();
    act(() => {
      vi.advanceTimersByTime(230);
    });
    expect(screen.queryByText(/probe-/)).toBeNull();
  });

  it('CollapsePresence preserves last rendered bar content during collapse exit', () => {
    vi.useFakeTimers();
    const { rerender } = render(
      createElement(
        CollapsePresence,
        { show: true, durationMs: 200 },
        createElement('div', null, 'HUD Bar')
      )
    );
    expect(screen.getByText('HUD Bar')).toBeTruthy();

    rerender(createElement(CollapsePresence, { show: false, durationMs: 200 }, null));
    expect(screen.getByText('HUD Bar')).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(210);
    });
    expect(screen.queryByText('HUD Bar')).toBeNull();
  });

  it('ViewTransition clones outgoing view into an inert aria-hidden exit layer and clears it after exit', () => {
    vi.useFakeTimers();
    const { container, rerender } = render(
      createElement(
        ViewTransition,
        { transitionKey: 'first', kind: 'slide-left' },
        createElement(
          'div',
          { id: 'unique-panel' },
          createElement('button', { type: 'button' }, 'Old Action')
        )
      )
    );

    expect(screen.getByRole('button', { name: 'Old Action' })).toBeTruthy();

    rerender(
      createElement(
        ViewTransition,
        { transitionKey: 'second', kind: 'slide-left' },
        createElement(
          'div',
          { id: 'unique-panel' },
          createElement('button', { type: 'button' }, 'New Action')
        )
      )
    );

    // New view is immediately interactive; outgoing clone is aria-hidden without duplicate IDs
    expect(screen.getByRole('button', { name: 'New Action' })).toBeTruthy();
    expect(container.querySelectorAll('#unique-panel')).toHaveLength(1);
    const exitHost = container.querySelector('[aria-hidden="true"]');
    expect(exitHost?.textContent).toContain('Old Action');

    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(exitHost?.textContent).toBe('');
  });

  it('animates App navigation across menu, collection, gameplay, pause, and settings cleanly', () => {
    vi.useFakeTimers();
    render(createElement(App));

    // Menu -> Collection -> Menu
    fireEvent.click(screen.getByRole('button', { name: /Urakirja/i }));
    expect(screen.getByRole('button', { name: /Päävalikko/i })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Päävalikko/i }));
    expect(screen.getByRole('button', { name: /Aloita 1\. luokka/i })).toBeTruthy();

    // Open & close Settings modal with exit grace period
    fireEvent.click(screen.getByRole('button', { name: /Asetukset/i }));
    expect(screen.getByRole('dialog')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Sulje/i }));
    expect(screen.getByRole('dialog')).toBeTruthy();
    act(() => {
      vi.advanceTimersByTime(240);
    });
    expect(screen.queryByRole('dialog')).toBeNull();

    // Start game -> Character Creator -> Grade Intro -> Pause & Resume -> Campus Roam
    fireEvent.click(screen.getByRole('button', { name: /Aloita 1\. luokka/i }));
    expect(screen.getByText(/Luo oma oppilas/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Aloita 1\. luokka/i }));
    expect(screen.getByRole('button', { name: /Aloita lukuvuosi/i })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Tauko/i }));
    expect(screen.getByText(/Tunti tauolla/i)).toBeTruthy();
    fireEvent.click(screen.getAllByRole('button', { name: /Jatka/i })[0]);
    act(() => {
      vi.advanceTimersByTime(240);
    });
    expect(screen.queryByText(/Tunti tauolla/i)).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Aloita lukuvuosi/i }));
    expect(screen.getByRole('button', { name: /Avaa koulun kartta/i })).toBeTruthy();
  });
});

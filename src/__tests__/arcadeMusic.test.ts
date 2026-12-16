import { afterEach, describe, expect, it, vi } from 'vitest';
import { gameMusic, setSoundEnabled } from '../engine/audio';
import { degreeToFreq, MUSIC_TRACKS, SUBJECT_MUSIC_THEME } from '../engine/musicTracks';
import type { SubjectId } from '../engine/types';
import { MINIGAME_REGISTRY } from '../minigames/registry';

afterEach(() => {
  gameMusic.stop();
  setSoundEnabled(true);
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('Adaptive minigame soundtrack', () => {
  it('assigns a unique, playable track to every subject', () => {
    const subjects = Object.keys(MINIGAME_REGISTRY) as SubjectId[];
    expect(subjects).toHaveLength(9);
    const themes = subjects.map((subject) => SUBJECT_MUSIC_THEME[subject]);
    expect(new Set(themes).size).toBe(9);

    for (const theme of themes) {
      const track = MUSIC_TRACKS[theme];
      expect(track.bpm).toBeGreaterThan(80);
      expect(track.lead.length).toBe(track.bass.length);
      expect(track.lead.some((n) => n !== null)).toBe(true);
      expect(track.bass.some((n) => n !== null)).toBe(true);
      for (const degree of [...track.lead, ...track.bass]) {
        if (degree === null) continue;
        const freq = degreeToFreq(track.root, track.scale, degree);
        expect(Number.isFinite(freq)).toBe(true);
        expect(freq).toBeGreaterThan(40);
        expect(freq).toBeLessThan(4000);
      }
    }
  });

  it('schedules notes, reacts to fever/sprint/pause/mute, and stops cleanly', () => {
    vi.useFakeTimers();
    const startedNotes: number[] = [];
    let contextsCreated = 0;

    class FakeParam {
      value = 0;
      setValueAtTime(value: number) {
        this.value = value;
      }
      exponentialRampToValueAtTime() {}
      linearRampToValueAtTime() {}
      cancelScheduledValues() {}
    }
    class FakeGain {
      gain = new FakeParam();
      connect() {}
      disconnect() {}
    }
    class FakeOscillator {
      type = 'sine';
      frequency = new FakeParam();
      connect() {}
      start(when: number) {
        startedNotes.push(when);
      }
      stop() {}
    }
    class FakeFilter {
      type = '';
      frequency = new FakeParam();
      connect() {}
    }
    class FakeBufferSource {
      buffer: unknown = null;
      connect() {}
      start() {}
      stop() {}
    }
    class FakeAudioContext {
      state = 'running';
      sampleRate = 44100;
      destination = {};
      constructor() {
        contextsCreated += 1;
      }
      get currentTime() {
        return Date.now() / 1000;
      }
      createGain() {
        return new FakeGain();
      }
      createOscillator() {
        return new FakeOscillator();
      }
      createBiquadFilter() {
        return new FakeFilter();
      }
      createBuffer(_channels: number, length: number) {
        return { getChannelData: () => new Float32Array(length) };
      }
      createBufferSource() {
        return new FakeBufferSource();
      }
      resume() {
        return Promise.resolve();
      }
    }

    const originalDescriptor = Object.getOwnPropertyDescriptor(window, 'AudioContext');
    Object.defineProperty(window, 'AudioContext', {
      configurable: true,
      value: FakeAudioContext,
    });

    try {
      gameMusic.start('spark');
      expect(gameMusic.currentTheme()).toBe('spark');
      expect(contextsCreated).toBeGreaterThanOrEqual(1);

      vi.advanceTimersByTime(100);
      const normalNotes = startedNotes.length;
      expect(normalNotes).toBeGreaterThan(0);

      // FEVER adds an octave sparkle layer on top of the base arrangement.
      gameMusic.setFever(true);
      vi.advanceTimersByTime(450);
      expect(startedNotes.length).toBeGreaterThan(normalNotes);
      const feverNotes = startedNotes.length;

      // Final sprint pushes the tempo and percussion.
      gameMusic.setSprint(true);
      vi.advanceTimersByTime(300);
      expect(startedNotes.length).toBeGreaterThan(feverNotes);

      // Pause halts note scheduling; resume picks it back up.
      gameMusic.setPaused(true);
      const pausedNotes = startedNotes.length;
      vi.advanceTimersByTime(400);
      expect(startedNotes.length).toBe(pausedNotes);
      gameMusic.setPaused(false);
      vi.advanceTimersByTime(150);
      expect(startedNotes.length).toBeGreaterThan(pausedNotes);

      // Muting the sound setting halts music until sound is re-enabled.
      setSoundEnabled(false);
      const mutedNotes = startedNotes.length;
      vi.advanceTimersByTime(400);
      expect(startedNotes.length).toBe(mutedNotes);
      setSoundEnabled(true);
      vi.advanceTimersByTime(150);
      expect(startedNotes.length).toBeGreaterThan(mutedNotes);

      gameMusic.stop();
      expect(gameMusic.currentTheme()).toBeNull();
      const stoppedNotes = startedNotes.length;
      vi.advanceTimersByTime(400);
      expect(startedNotes.length).toBe(stoppedNotes);
    } finally {
      if (originalDescriptor) {
        Object.defineProperty(window, 'AudioContext', originalDescriptor);
      } else {
        Reflect.deleteProperty(window, 'AudioContext');
      }
      gameMusic.stop();
      setSoundEnabled(true);
    }
  });
});

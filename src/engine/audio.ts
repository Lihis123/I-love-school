import { degreeToFreq, MUSIC_TRACKS, type MusicTheme, type MusicTrack } from './musicTracks';

let audioCtx: AudioContext | null = null;
let soundEnabled = true;
const MUSIC_MASTER_VOLUME = 0.62;

export function setSoundEnabled(enabled: boolean): void {
  if (soundEnabled === enabled) return;
  soundEnabled = enabled;
  if (enabled) {
    resumeMusicAfterUnmute();
  } else {
    muteMusicForDisabledSound();
  }
}

export function isSoundEnabled(): boolean {
  return soundEnabled;
}

function getContext(): AudioContext | null {
  if (!soundEnabled || typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq: number, duration: number, type: OscillatorType = 'sine', volume = 0.08, delay = 0): void {
  const ctx = getContext();
  if (!ctx) return;

  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration);
}

const PENTATONIC_HZ = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99];

function pulseVibrate(ms: number | number[]): void {
  if (!soundEnabled || typeof navigator === 'undefined') return;
  if (typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(ms);
    } catch {
      // Ignore environments that block vibration
    }
  }
}

interface MusicRuntime {
  theme: MusicTheme | null;
  fever: boolean;
  sprint: boolean;
  paused: boolean;
  timer: number | null;
  step: number;
  nextNoteTime: number;
  master: GainNode | null;
  noise: AudioBuffer | null;
}

const musicState: MusicRuntime = {
  theme: null,
  fever: false,
  sprint: false,
  paused: false,
  timer: null,
  step: 0,
  nextNoteTime: 0,
  master: null,
  noise: null,
};

function clearMusicTimer(): void {
  if (musicState.timer !== null) {
    window.clearInterval(musicState.timer);
    musicState.timer = null;
  }
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (!musicState.noise) {
    const length = Math.max(1, Math.floor(ctx.sampleRate * 0.05));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let seed = 123456789;
    for (let i = 0; i < length; i++) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      data[i] = (seed / 0x7fffffff) * 2 - 1;
    }
    musicState.noise = buffer;
  }
  return musicState.noise;
}

function scheduleMusicTone(
  ctx: AudioContext,
  dest: AudioNode,
  freq: number,
  when: number,
  duration: number,
  type: OscillatorType,
  volume: number
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, when);
  const end = when + Math.max(0.04, duration);
  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), when + 0.014);
  gain.gain.exponentialRampToValueAtTime(0.0001, end);
  osc.connect(gain);
  gain.connect(dest);
  osc.start(when);
  osc.stop(end + 0.03);
}

function scheduleMusicHat(ctx: AudioContext, dest: AudioNode, when: number, volume: number): void {
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.setValueAtTime(6000, when);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(Math.max(0.0002, volume), when);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.04);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(dest);
  src.start(when);
  src.stop(when + 0.06);
}

function scheduleMusicStep(
  ctx: AudioContext,
  track: MusicTrack,
  step: number,
  when: number,
  stepDur: number
): void {
  const dest = musicState.master;
  if (!dest) return;
  const energetic = musicState.fever || musicState.sprint;

  const bassDeg = track.bass[step % track.bass.length];
  if (bassDeg !== null && bassDeg !== undefined) {
    const freq = degreeToFreq(track.root / 2, track.scale, bassDeg);
    scheduleMusicTone(ctx, dest, freq, when, stepDur * 1.7, track.bassWave ?? 'triangle', 0.06);
  }

  const leadDeg = track.lead[step % track.lead.length];
  if (leadDeg !== null && leadDeg !== undefined) {
    const freq = degreeToFreq(track.root, track.scale, leadDeg);
    const leadVol = track.leadWave === 'square' ? 0.024 : 0.045;
    scheduleMusicTone(ctx, dest, freq, when, stepDur * 1.45, track.leadWave ?? 'triangle', leadVol);
    if (energetic) {
      // FEVER / final-sprint sparkle: an octave echo on every lead note.
      scheduleMusicTone(ctx, dest, freq * 2, when + stepDur * 0.25, stepDur * 0.85, 'sine', 0.016);
    }
  }

  if (step % 2 === 0) {
    scheduleMusicHat(ctx, dest, when, 0.03);
  } else if (energetic) {
    scheduleMusicHat(ctx, dest, when, 0.016);
  }
  if (musicState.sprint && step % 2 === 1) {
    scheduleMusicHat(ctx, dest, when + stepDur / 2, 0.014);
  }
}

function musicTick(): void {
  const ctx = audioCtx;
  if (!ctx || !soundEnabled || musicState.paused || !musicState.theme || !musicState.master) return;
  const track = MUSIC_TRACKS[musicState.theme];
  const stepDur = (60 / track.bpm / 2) * (musicState.sprint ? 0.88 : 1);
  const patternLen = Math.max(track.lead.length, track.bass.length);
  if (musicState.nextNoteTime < ctx.currentTime - 0.2) {
    musicState.nextNoteTime = ctx.currentTime + 0.05;
  }
  const horizon = ctx.currentTime + 0.16;
  let guard = 0;
  while (musicState.nextNoteTime < horizon && guard < 8) {
    scheduleMusicStep(ctx, track, musicState.step % patternLen, musicState.nextNoteTime, stepDur);
    musicState.nextNoteTime += stepDur;
    musicState.step = (musicState.step + 1) % patternLen;
    guard += 1;
  }
}

function ensureMusicRunning(): void {
  if (musicState.timer !== null || !musicState.theme || musicState.paused || !soundEnabled) return;
  const ctx = getContext();
  if (!ctx) return;
  if (!musicState.master) {
    const master = ctx.createGain();
    master.gain.setValueAtTime(MUSIC_MASTER_VOLUME, ctx.currentTime);
    master.connect(ctx.destination);
    musicState.master = master;
  }
  musicState.nextNoteTime = ctx.currentTime + 0.06;
  musicState.timer = window.setInterval(musicTick, 60);
}

function fadeOutAndDiscardMaster(): void {
  const master = musicState.master;
  const ctx = audioCtx;
  musicState.master = null;
  if (!master || !ctx) return;
  try {
    const t = ctx.currentTime;
    const current = Math.max(0.0001, master.gain.value);
    master.gain.cancelScheduledValues(t);
    master.gain.setValueAtTime(current, t);
    master.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    window.setTimeout(() => {
      try {
        master.disconnect();
      } catch {
        // Node already disconnected.
      }
    }, 180);
  } catch {
    // Ignore nodes from torn-down contexts.
  }
}

function muteMusicForDisabledSound(): void {
  clearMusicTimer();
  fadeOutAndDiscardMaster();
}

function resumeMusicAfterUnmute(): void {
  if (musicState.theme && !musicState.paused) {
    ensureMusicRunning();
  }
}

export const gameMusic = {
  /** Start the adaptive soundtrack for the active subject theme. */
  start(theme: MusicTheme): void {
    if (musicState.theme === theme && musicState.timer !== null) return;
    clearMusicTimer();
    fadeOutAndDiscardMaster();
    musicState.theme = theme;
    musicState.fever = false;
    musicState.sprint = false;
    musicState.paused = false;
    musicState.step = 0;
    ensureMusicRunning();
  },
  /** Stop the soundtrack and forget the active theme. */
  stop(): void {
    clearMusicTimer();
    fadeOutAndDiscardMaster();
    musicState.theme = null;
    musicState.fever = false;
    musicState.sprint = false;
    musicState.paused = false;
    musicState.step = 0;
  },
  /** Pause/resume following the minigame pause state. */
  setPaused(paused: boolean): void {
    if (musicState.paused === paused) return;
    musicState.paused = paused;
    if (paused) {
      clearMusicTimer();
      fadeOutAndDiscardMaster();
    } else {
      ensureMusicRunning();
    }
  },
  /** Raise the arrangement while the player is in FEVER mode. */
  setFever(fever: boolean): void {
    musicState.fever = fever;
  },
  /** Push tempo and percussion for the final five seconds. */
  setSprint(sprint: boolean): void {
    musicState.sprint = sprint;
  },
  /** Current theme (used by tests and debugging). */
  currentTheme(): MusicTheme | null {
    return musicState.theme;
  },
};

export const soundFx = {
  tap(): void {
    playTone(520, 0.06, 'sine', 0.05);
  },
  click(): void {
    playTone(640, 0.04, 'triangle', 0.04);
  },
  tick(): void {
    playTone(720, 0.035, 'sine', 0.03);
  },
  note(index: number): void {
    const freq = PENTATONIC_HZ[((index % PENTATONIC_HZ.length) + PENTATONIC_HZ.length) % PENTATONIC_HZ.length];
    playTone(freq, 0.14, 'triangle', 0.075);
  },
  correct(): void {
    playTone(587.33, 0.08, 'triangle', 0.08, 0);
    playTone(880, 0.12, 'triangle', 0.08, 0.06);
  },
  streak(combo: number): void {
    const semitones = Math.min(Math.max(0, combo - 1), 10);
    const base = 523.25 * Math.pow(2, semitones / 12);
    playTone(base, 0.07, 'triangle', 0.075, 0);
    playTone(base * 1.25, 0.11, 'triangle', 0.08, 0.05);
  },
  wrong(): void {
    playTone(220, 0.14, 'sawtooth', 0.06, 0);
    playTone(170, 0.18, 'sawtooth', 0.06, 0.08);
    pulseVibrate(35);
  },
  busted(): void {
    playTone(196, 0.16, 'sawtooth', 0.075, 0);
    playTone(155.56, 0.2, 'sawtooth', 0.075, 0.12);
    playTone(116.54, 0.28, 'sawtooth', 0.08, 0.26);
    pulseVibrate([40, 30, 60]);
  },
  coin(): void {
    playTone(987.77, 0.07, 'sine', 0.07, 0);
    playTone(1318.51, 0.18, 'sine', 0.08, 0.06);
  },
  bell(): void {
    playTone(784, 0.16, 'sine', 0.08, 0);
    playTone(1046.5, 0.25, 'sine', 0.08, 0.12);
  },
  fanfare(): void {
    playTone(523.25, 0.12, 'triangle', 0.08, 0);
    playTone(659.25, 0.12, 'triangle', 0.08, 0.1);
    playTone(783.99, 0.12, 'triangle', 0.08, 0.2);
    playTone(1046.5, 0.35, 'triangle', 0.1, 0.3);
    pulseVibrate([20, 30, 40]);
  },
  gradeUp(): void {
    playTone(783.99, 0.07, 'sine', 0.06, 0);
    playTone(1046.5, 0.12, 'sine', 0.07, 0.05);
  },
  whistle(): void {
    playTone(1480, 0.09, 'sine', 0.055, 0);
    playTone(1660, 0.14, 'sine', 0.06, 0.07);
  },
  shieldBreak(): void {
    playTone(440, 0.07, 'triangle', 0.06, 0);
    playTone(330, 0.11, 'sine', 0.05, 0.05);
    pulseVibrate(20);
  },
  heartbeat(): void {
    playTone(160, 0.05, 'sine', 0.05, 0);
  },
  gasp(): void {
    playTone(392, 0.08, 'triangle', 0.05, 0);
    playTone(311.13, 0.12, 'triangle', 0.05, 0.06);
  },
  lessonAce(): void {
    playTone(523.25, 0.09, 'triangle', 0.08, 0);
    playTone(659.25, 0.09, 'triangle', 0.08, 0.08);
    playTone(783.99, 0.09, 'triangle', 0.08, 0.16);
    playTone(1046.5, 0.28, 'triangle', 0.09, 0.24);
  },
  lessonPass(): void {
    playTone(587.33, 0.1, 'sine', 0.075, 0);
    playTone(880, 0.2, 'sine', 0.08, 0.09);
  },
  lessonFail(): void {
    playTone(233.08, 0.16, 'sawtooth', 0.07, 0);
    playTone(174.61, 0.28, 'sawtooth', 0.075, 0.14);
    pulseVibrate([40, 30, 50]);
  },
  fever(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((freq, i) => {
      playTone(freq, 0.11, 'triangle', 0.075, i * 0.055);
      playTone(freq * 2, 0.08, 'sine', 0.035, i * 0.055);
    });
    pulseVibrate([15, 25, 35]);
  },
  starPickup(): void {
    playTone(1174.66, 0.07, 'sine', 0.075, 0);
    playTone(1567.98, 0.09, 'sine', 0.075, 0.055);
    playTone(2093.0, 0.16, 'triangle', 0.065, 0.11);
  },
  pigChomp(): void {
    // Beat 0: snort while charging -> Beat 1 (0.86s): 3 chomps + drop
    playTone(130, 0.12, 'sawtooth', 0.08, 0);
    playTone(155, 0.1, 'sawtooth', 0.08, 0.12);
    playTone(290, 0.08, 'square', 0.065, 0.88);
    playTone(245, 0.08, 'square', 0.065, 1.06);
    playTone(210, 0.1, 'square', 0.065, 1.25);
    playTone(110, 0.24, 'sawtooth', 0.07, 1.5);
    pulseVibrate([40, 60, 60, 40, 80]);
  },
};

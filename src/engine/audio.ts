let audioCtx: AudioContext | null = null;
let soundEnabled = true;

export function setSoundEnabled(enabled: boolean): void {
  soundEnabled = enabled;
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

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

export const soundFx = {
  tap(): void {
    playTone(520, 0.06, 'sine', 0.05);
  },
  correct(): void {
    playTone(587.33, 0.08, 'triangle', 0.08, 0);
    playTone(880, 0.12, 'triangle', 0.08, 0.06);
  },
  wrong(): void {
    playTone(220, 0.14, 'sawtooth', 0.06, 0);
    playTone(170, 0.18, 'sawtooth', 0.06, 0.08);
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
  },
};

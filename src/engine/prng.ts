export function nextRandom(seed: number): { value: number; nextSeed: number } {
  let t = (seed + 0x6d2b79f5) | 0;
  const nextSeed = t;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return { value, nextSeed };
}

export function randomInt(seed: number, min: number, maxInclusive: number): { value: number; nextSeed: number } {
  const { value, nextSeed } = nextRandom(seed);
  const span = maxInclusive - min + 1;
  return {
    value: min + Math.floor(value * span),
    nextSeed,
  };
}

export function shuffleWithSeed<T>(items: readonly T[], seed: number): { items: T[]; nextSeed: number } {
  const copy = [...items];
  let currentSeed = seed;
  for (let i = copy.length - 1; i > 0; i--) {
    const r = randomInt(currentSeed, 0, i);
    currentSeed = r.nextSeed;
    const j = r.value;
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return { items: copy, nextSeed: currentSeed };
}

export function shuffleArray<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}


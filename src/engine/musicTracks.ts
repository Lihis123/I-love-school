import type { SubjectId } from './types';

export type MusicTheme =
  | 'spark'
  | 'bounce'
  | 'bubbles'
  | 'slalom'
  | 'parade'
  | 'workshop'
  | 'nature'
  | 'laser'
  | 'pixel';

export interface MusicTrack {
  /** Tempo in beats per minute; each pattern step is an eighth note. */
  bpm: number;
  /** Base melody frequency in Hz (scale degree 0). */
  root: number;
  /** Semitone offsets for one octave of the scale. */
  scale: readonly number[];
  /** Melody as scale-degree indices per eighth-note step (null = rest). */
  lead: readonly (number | null)[];
  /** Bass line as scale-degree indices per eighth-note step (null = rest). */
  bass: readonly (number | null)[];
  leadWave?: OscillatorType;
  bassWave?: OscillatorType;
}

export const MAJOR_PENTATONIC: readonly number[] = [0, 2, 4, 7, 9];
export const MINOR_PENTATONIC: readonly number[] = [0, 3, 5, 7, 10];

/**
 * One short, loopable pentatonic motif per subject. Pentatonic scales keep
 * every random-free melody consonant even when layered in FEVER mode.
 */
export const MUSIC_TRACKS: Record<MusicTheme, MusicTrack> = {
  spark: {
    bpm: 112,
    root: 261.63,
    scale: MAJOR_PENTATONIC,
    lead: [5, null, 7, null, 8, 7, 5, null, 4, null, 5, 6, 7, null, 5, null],
    bass: [0, null, null, 0, 3, null, null, null, 2, null, null, 2, 3, null, 4, null],
  },
  bounce: {
    bpm: 118,
    root: 293.66,
    scale: MAJOR_PENTATONIC,
    lead: [4, null, 5, 7, null, 5, 4, null, 2, 4, 5, null, 7, 5, 4, null],
    bass: [0, null, 0, null, 3, null, 3, null, 2, null, 2, null, 4, null, 3, null],
  },
  bubbles: {
    bpm: 104,
    root: 174.61,
    scale: MAJOR_PENTATONIC,
    lead: [7, null, 5, 7, 8, null, 7, 5, null, 4, 5, null, 7, 4, 2, null],
    bass: [0, null, 2, null, 3, null, 2, null, 4, null, 2, null, 0, null, 3, null],
    leadWave: 'sine',
  },
  slalom: {
    bpm: 128,
    root: 220,
    scale: MAJOR_PENTATONIC,
    lead: [4, 7, 8, 7, 5, 4, 2, 4, 5, 8, 9, 8, 7, 5, 4, null],
    bass: [0, 0, null, 0, 4, null, 4, null, 3, 3, null, 3, 0, null, 3, 4],
  },
  parade: {
    bpm: 122,
    root: 261.63,
    scale: MAJOR_PENTATONIC,
    lead: [5, null, 5, 7, 8, 7, 5, null, 4, 5, 7, 5, 4, 3, 2, null],
    bass: [0, null, 3, null, 0, null, 3, null, 4, null, 3, null, 0, null, 3, null],
  },
  workshop: {
    bpm: 108,
    root: 293.66,
    scale: MINOR_PENTATONIC,
    lead: [0, 2, 3, 2, null, 4, 3, 2, 0, 3, 4, 3, null, 2, 0, null],
    bass: [0, null, 0, 2, null, 0, 3, null, 0, null, 4, 2, null, 0, 0, null],
  },
  nature: {
    bpm: 96,
    root: 220,
    scale: MINOR_PENTATONIC,
    lead: [4, null, 5, 7, 5, null, 4, 2, 3, null, 4, 5, 4, null, 2, null],
    bass: [0, null, null, null, 3, null, null, null, 4, null, null, null, 3, null, 2, null],
    leadWave: 'sine',
  },
  laser: {
    bpm: 126,
    root: 261.63,
    scale: MINOR_PENTATONIC,
    lead: [7, 8, 7, 5, 4, 5, 7, null, 8, 9, 8, 7, 5, 4, 5, null],
    bass: [0, 0, 0, 0, 4, 4, 4, 4, 3, 3, 3, 3, 2, 2, 2, 2],
    leadWave: 'square',
    bassWave: 'triangle',
  },
  pixel: {
    bpm: 132,
    root: 261.63,
    scale: MAJOR_PENTATONIC,
    lead: [5, 7, 5, 4, 5, 7, 8, null, 9, 8, 7, 5, 4, 5, 7, null],
    bass: [0, null, 3, null, 0, null, 3, null, 2, null, 3, null, 4, null, 3, null],
    leadWave: 'square',
    bassWave: 'triangle',
  },
};

export const SUBJECT_MUSIC_THEME: Record<SubjectId, MusicTheme> = {
  math_early: 'spark',
  language_early: 'bounce',
  memory_early: 'bubbles',
  pe_mid: 'slalom',
  english_mid: 'parade',
  crafts_mid: 'workshop',
  bio_music_late: 'nature',
  algebra_late: 'laser',
  it_late: 'pixel',
};

/** Convert a scale-degree index into a frequency relative to `root`. */
export function degreeToFreq(root: number, scale: readonly number[], degree: number): number {
  const len = scale.length;
  const octave = Math.floor(degree / len);
  const idx = ((degree % len) + len) % len;
  const semitones = scale[idx] + octave * 12;
  return root * Math.pow(2, semitones / 12);
}

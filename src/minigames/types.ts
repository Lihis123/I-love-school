import type { GradeLevel, Language, SubjectId } from '../engine/types';

export interface MiniGameModifiers {
  timeMultiplier: number;
  zoneMultiplier: number;
  mistakeShields: number;
  energyDrinkActive: boolean;
  sugarCrashActive: boolean;
  calculatorActive: boolean;
}

export interface MiniGameProps {
  grade: GradeLevel;
  language: Language;
  paused: boolean;
  modifiers: MiniGameModifiers;
  cheatSignal: number;
  onConsumeShield: () => void;
  onScoreChange: (score: number) => void;
  onComplete: (score: number) => void;
}

export function getBaseDurationSeconds(subject: SubjectId, isSummerSchool: boolean): number {
  if (isSummerSchool) return 15;
  switch (subject) {
    case 'math':
      return 24;
    case 'language':
      return 22;
    case 'pe':
      return 20;
    case 'memory':
      return 25;
    case 'homeEcChem':
      return 24;
  }
}

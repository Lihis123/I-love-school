import { getSubjectDefinition } from '../engine/grading';
import type { GradeLevel, Language, ShopItemId, SubjectId } from '../engine/types';

export interface MiniGameModifiers {
  timeMultiplier: number;
  zoneMultiplier: number;
  mistakeShields: number;
  boostActiveItemId?: ShopItemId;
  boostLabelKey?: string;
  boostVisualStyle?: 'energy';
  sugarCrashActive: boolean;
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

export function getBaseDurationSeconds(
  subject: SubjectId,
  isSummerSchool: boolean
): number {
  if (isSummerSchool) return 15;
  return getSubjectDefinition(subject).baseDurationSeconds;
}

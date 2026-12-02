import { getSubjectDefinition } from '../engine/grading';
import type { GradeLevel, Language, ShopItemId, SubjectId } from '../engine/types';

export interface MiniGameModifiers {
  timeMultiplier: number;
  zoneMultiplier: number;
  mistakeShields: number;
  scoreBonus: number;
  boostActiveItemId?: ShopItemId;
  boostLabelKey?: string;
  boostVisualStyle?: 'energy';
  sugarCrashActive: boolean;
}

export type ActionFeedbackKind = 'ok' | 'perfect' | 'err' | 'shield';

export interface MiniGameProps {
  grade: GradeLevel;
  language: Language;
  paused: boolean;
  modifiers: MiniGameModifiers;
  cheatSignal: number;
  onConsumeShield: () => void;
  onActionFeedback?: (kind: ActionFeedbackKind) => void;
  onScoreChange: (score: number) => void;
  onComplete: (score: number) => void;
}

export function getBaseDurationSeconds(
  subject: SubjectId,
  isSummerSchool: boolean,
  grade?: GradeLevel
): number {
  if (isSummerSchool) return 12;
  const def = getSubjectDefinition(subject);
  if (grade === undefined) return def.baseDurationSeconds;
  const offset = Math.max(0, grade - def.minGrade);
  return Math.max(10, Math.round(def.baseDurationSeconds - offset * 1.5));
}

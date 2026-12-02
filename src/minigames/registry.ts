import type { ComponentType } from 'react';
import type { SubjectId } from '../engine/types';
import { HomeEcChemGame } from './HomeEcChemGame';
import { LanguageGame } from './LanguageGame';
import { MathGame } from './MathGame';
import { MemoryGame } from './MemoryGame';
import { PeGame } from './PeGame';
import type { MiniGameProps } from './types';

export const MINIGAME_REGISTRY: Record<SubjectId, ComponentType<MiniGameProps>> = {
  math: MathGame,
  language: LanguageGame,
  pe: PeGame,
  memory: MemoryGame,
  homeEcChem: HomeEcChemGame,
};

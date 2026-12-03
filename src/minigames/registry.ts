import type { ComponentType } from 'react';
import type { SubjectId } from '../engine/types';
import { BioMusicSortGame } from './BioMusicSortGame';
import { ColorMixGame } from './ColorMixGame';
import { CraftsHammerGame } from './CraftsHammerGame';
import { LanguageGame } from './LanguageGame';
import { MathGame } from './MathGame';
import { OddOneOutGame } from './OddOneOutGame';
import { OperatorBlitzGame } from './OperatorBlitzGame';
import { PeGame } from './PeGame';
import type { MiniGameProps } from './types';
import { VocabMatchGame } from './VocabMatchGame';

export const MINIGAME_REGISTRY: Record<SubjectId, ComponentType<MiniGameProps>> = {
  math_early: MathGame,
  language_early: LanguageGame,
  memory_early: ColorMixGame,
  pe_mid: PeGame,
  english_mid: VocabMatchGame,
  crafts_mid: CraftsHammerGame,
  bio_music_late: BioMusicSortGame,
  algebra_late: OperatorBlitzGame,
  it_late: OddOneOutGame,
};

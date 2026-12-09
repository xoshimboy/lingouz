import React from 'react';
import type { MemoryGameId } from '../../types/memory';
import type { MemoryGameComponentProps } from './memoryGameTypes';
import { AuditoryMemoryGame } from './games/AuditoryMemoryGame';
import { FlashCountGame } from './games/FlashCountGame';
import { GridPatternGame } from './games/GridPatternGame';
import { MemoryMatchGame } from './games/MemoryMatchGame';
import { MemoryPalaceGame } from './games/MemoryPalaceGame';
import { NBackGame } from './games/NBackGame';
import { NumberMemoryGame } from './games/NumberMemoryGame';
import { SequenceSimonGame } from './games/SequenceSimonGame';
import { SpotChangeGame } from './games/SpotChangeGame';
import { WordMemoryGame } from './games/WordMemoryGame';

export const MEMORY_GAME_COMPONENTS: Record<
  MemoryGameId,
  React.FC<MemoryGameComponentProps>
> = {
  'memory-match': MemoryMatchGame,
  'number-memory': NumberMemoryGame,
  'sequence-simon': SequenceSimonGame,
  'grid-pattern': GridPatternGame,
  'word-memory': WordMemoryGame,
  'spot-change': SpotChangeGame,
  'n-back': NBackGame,
  'flash-count': FlashCountGame,
  'auditory-memory': AuditoryMemoryGame,
  'memory-palace': MemoryPalaceGame,
};

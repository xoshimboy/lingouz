import { GAMES_META } from '../data/gamesMeta';
import { ListeningDictationGame } from './ListeningDictationGame';
import { MemoryMatchGame } from './MemoryMatchGame';
import { PronunciationGame } from './PronunciationGame';
import { SentenceBuilderGame } from './SentenceBuilderGame';
import { SpeedQuizGame } from './SpeedQuizGame';
import { TrueFalseBlitzGame } from './TrueFalseBlitzGame';
import { WordScrambleGame } from './WordScrambleGame';
import type { GameComponentProps, GameRegistryEntry } from './types';
import type { GameId } from '../types';

const COMPONENT_MAP: Record<GameId, React.FC<GameComponentProps>> = {
  'memory-match': MemoryMatchGame,
  'speed-quiz': SpeedQuizGame,
  'listening-dictation': ListeningDictationGame,
  'word-scramble': WordScrambleGame,
  'sentence-builder': SentenceBuilderGame,
  'pronunciation-coach': PronunciationGame,
  'true-false-blitz': TrueFalseBlitzGame,
};

export const gamesRegistry: GameRegistryEntry[] = GAMES_META.map((meta) => ({
  ...meta,
  component: COMPONENT_MAP[meta.id],
}));

export function getGameById(id: GameId): GameRegistryEntry | undefined {
  return gamesRegistry.find((g) => g.id === id);
}

import type {
  MemoryDifficulty,
  MemoryGameMeta,
  MemoryMistakeItem,
} from '../../types/memory';

export interface MemoryGameSessionAPI {
  difficulty: MemoryDifficulty;
  isPaused: boolean;
  muted: boolean;
  hearts: number;
  maxHearts: number;
  score: number;
  stage: number;
  registerCorrect: (points?: number, avgReactionMs?: number) => void;
  registerWrong: (mistake: MemoryMistakeItem, deductHeart?: boolean) => void;
  setProgress: (current: number, total: number) => void;
  setStage: (stage: number) => void;
  completeGame: (override?: {
    correctCount?: number;
    totalCount?: number;
    avgReactionMs?: number;
    stageReached?: number;
  }) => void;
}

export interface MemoryGameComponentProps {
  session: MemoryGameSessionAPI;
  game: MemoryGameMeta;
}

import React, { useEffect, useMemo, useState } from 'react';
import {
  DndContext,
  closestCenter,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  horizontalListSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Volume2 } from 'lucide-react';
import { SENTENCES } from '../data/sentences';
import { speakEnglish } from '../lib/audio';
import { getDifficultyConfig } from '../lib/logic';
import type { GameComponentProps } from './types';

interface WordChip {
  id: string;
  word: string;
}

const TOTAL_SENTENCES = 6;

const SortableChip: React.FC<{
  chip: WordChip;
  disabled: boolean;
  onRemove: (id: string) => void;
}> = ({ chip, disabled, onRemove }) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: chip.id, disabled });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <button
      ref={setNodeRef}
      style={style}
      type="button"
      onClick={() => !disabled && onRemove(chip.id)}
      {...attributes}
      {...listeners}
      className={`min-h-[42px] px-3.5 py-2 rounded-2xl bg-[#C8F53A]/15 border border-[#C8F53A]/50 text-[#C8F53A] font-bold text-sm select-none touch-none cursor-grab active:cursor-grabbing ${
        isDragging ? 'opacity-70 scale-105 shadow-lg' : ''
      }`}
    >
      {chip.word}
    </button>
  );
};

export const SentenceBuilderGame: React.FC<GameComponentProps> = ({ session }) => {
  const config = getDifficultyConfig(session.difficulty);

  const items = useMemo(() => {
    const matching = SENTENCES.filter((s) => config.levels.includes(s.level));
    const pool = matching.length >= TOTAL_SENTENCES ? matching : SENTENCES;
    return [...pool].sort(() => Math.random() - 0.5).slice(0, TOTAL_SENTENCES);
  }, [session.difficulty]); // eslint-disable-line react-hooks/exhaustive-deps

  const [idx, setIdx] = useState(0);
  const [placed, setPlaced] = useState<WordChip[]>([]);
  const [bank, setBank] = useState<WordChip[]>([]);
  const [checked, setChecked] = useState<'idle' | 'correct' | 'wrong'>('idle');

  const current = items[idx];

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const { setProgress } = session;

  useEffect(() => {
    setProgress(idx, TOTAL_SENTENCES);
  }, [idx, setProgress]);

  useEffect(() => {
    if (!current) return;
    const chips: WordChip[] = current.words.map((w, i) => ({
      id: `${current.id}-${i}`,
      word: w,
    }));
    const shuffled = [...chips].sort(() => Math.random() - 0.5);
    setBank(shuffled);
    setPlaced([]);
    setChecked('idle');
  }, [current]);

  const handleAddFromBank = (chip: WordChip) => {
    if (checked !== 'idle' || session.isPaused) return;
    setBank((prev) => prev.filter((c) => c.id !== chip.id));
    setPlaced((prev) => [...prev, chip]);
  };

  const handleRemoveFromPlaced = (chipId: string) => {
    if (checked !== 'idle' || session.isPaused) return;
    const target = placed.find((c) => c.id === chipId);
    if (!target) return;
    setPlaced((prev) => prev.filter((c) => c.id !== chipId));
    setBank((prev) => [...prev, target]);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    setPlaced((prev) => {
      const oldIndex = prev.findIndex((i) => i.id === active.id);
      const newIndex = prev.findIndex((i) => i.id === over.id);
      if (oldIndex < 0 || newIndex < 0) return prev;
      return arrayMove(prev, oldIndex, newIndex);
    });
  };

  const handleCheck = () => {
    if (!current || checked !== 'idle' || placed.length === 0) return;
    const userSentence = placed.map((c) => c.word).join(' ');
    const isCorrect = userSentence.trim().toLowerCase() === current.en.trim().toLowerCase();
    setChecked(isCorrect ? 'correct' : 'wrong');
    speakEnglish(current.en);

    if (isCorrect) {
      session.registerCorrect(110);
    } else {
      session.registerWrong(
        {
          prompt: current.uz,
          userAnswer: userSentence,
          correctAnswer: current.en,
          audioText: current.en,
        },
        undefined,
        true
      );
    }
  };

  const handleNext = () => {
    if (idx + 1 >= TOTAL_SENTENCES) {
      session.completeGame();
    } else {
      setIdx((i) => i + 1);
    }
  };

  if (!current) return null;

  return (
    <div className="flex-1 flex flex-col justify-between space-y-4">
      <div className="flex items-center justify-between text-xs text-[#9CA3AF]">
        <span>So‘zlarni suring yoki bosing</span>
        <span className="font-mono-nums font-bold text-white">
          {idx + 1}/{TOTAL_SENTENCES}
        </span>
      </div>

      <div className="card-surface p-5 space-y-2">
        <span className="text-xs font-semibold text-[#8B5CF6]">
          {current.level} · O‘zbekchadan inglizchaga
        </span>
        <h3 className="text-lg font-extrabold text-white leading-snug">{current.uz}</h3>
      </div>

      {/* Drop / Answer Zone with @dnd-kit SortableContext */}
      <div
        className={`min-h-[112px] p-4 rounded-3xl border-2 border-dashed flex flex-wrap items-start content-start gap-2 transition-colors ${
          checked === 'correct'
            ? 'bg-[#C8F53A]/10 border-[#C8F53A]/60'
            : checked === 'wrong'
            ? 'bg-rose-500/10 border-rose-500/60'
            : 'bg-[#1E2029]/70 border-white/15'
        }`}
      >
        {placed.length === 0 && (
          <span className="text-xs text-[#9CA3AF] m-auto">
            Pastdagi so‘zlarni shu yerga qo‘ying...
          </span>
        )}
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext items={placed.map((p) => p.id)} strategy={horizontalListSortingStrategy}>
            {placed.map((chip) => (
              <SortableChip
                key={chip.id}
                chip={chip}
                disabled={checked !== 'idle'}
                onRemove={handleRemoveFromPlaced}
              />
            ))}
          </SortableContext>
        </DndContext>
      </div>

      {/* Word Bank */}
      <div className="flex flex-wrap items-center justify-center gap-2 min-h-[72px]">
        {bank.map((chip) => (
          <button
            key={chip.id}
            type="button"
            disabled={checked !== 'idle'}
            onClick={() => handleAddFromBank(chip)}
            className="min-h-[44px] px-4 py-2 rounded-2xl bg-[#1E2029] border border-white/15 text-white font-bold text-sm hover:border-[#C8F53A] active:scale-[0.95] transition cursor-pointer"
          >
            {chip.word}
          </button>
        ))}
      </div>

      {checked !== 'idle' && (
        <div className="card-surface p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span
              className={`text-sm font-bold ${
                checked === 'correct' ? 'text-[#C8F53A]' : 'text-rose-400'
              }`}
            >
              {checked === 'correct' ? 'Mukammal gap! ✅' : 'To‘g‘ri tartib:'}
            </span>
            <button
              type="button"
              onClick={() => speakEnglish(current.en)}
              aria-label="Gapni tinglash"
              className="w-9 h-9 rounded-xl bg-[#2A2B35] flex items-center justify-center text-white cursor-pointer"
            >
              <Volume2 className="w-4 h-4" />
            </button>
          </div>
          {checked === 'wrong' && (
            <p className="text-sm font-bold text-white">{current.en}</p>
          )}
          <p className="text-xs text-[#9CA3AF] leading-relaxed">{current.grammarNote}</p>
        </div>
      )}

      {checked === 'idle' ? (
        <button
          type="button"
          onClick={handleCheck}
          disabled={bank.length > 0 || placed.length === 0}
          className="w-full min-h-[48px] rounded-full bg-[#C8F53A] text-[#14151C] font-extrabold text-sm disabled:opacity-40 active:scale-[0.97] transition cursor-pointer"
        >
          Tekshirish
        </button>
      ) : (
        <button
          type="button"
          onClick={handleNext}
          className="w-full min-h-[48px] rounded-full bg-[#C8F53A] text-[#14151C] font-extrabold text-sm active:scale-[0.97] transition cursor-pointer"
        >
          {idx + 1 >= TOTAL_SENTENCES ? 'Natijani ko‘rish' : 'Keyingi gap'}
        </button>
      )}
    </div>
  );
};

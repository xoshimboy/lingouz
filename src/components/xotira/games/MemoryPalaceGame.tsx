import React, { useMemo, useState } from 'react';
import { Emoji } from '../../Emoji';
import type { MemoryGameComponentProps } from '../memoryGameTypes';

const PALACE_LOCATIONS = [
  { id: 'door', name: 'Kirish eshigi', emoji: '🚪' },
  { id: 'sofa', name: 'Mehmonxona divani', emoji: '🛋️' },
  { id: 'kitchen', name: 'Oshxona stoli', emoji: '🍽️' },
  { id: 'desk', name: 'Ish stoli', emoji: '💻' },
  { id: 'balcony', name: 'Balkon', emoji: '🌿' },
];

const PALACE_OBJECTS = [
  { id: 'apple', label: 'Olma', emoji: '🍎' },
  { id: 'key', label: 'Kalit', emoji: '🔑' },
  { id: 'clock', label: 'Soat', emoji: '⌚' },
  { id: 'book', label: 'Kitob', emoji: '📚' },
  { id: 'piano', label: 'Pianino', emoji: '🎹' },
  { id: 'moon', label: 'Oy chirog‘i', emoji: '🌙' },
  { id: 'car', label: 'Mashina', emoji: '🚗' },
  { id: 'dog', label: 'Kuchukcha', emoji: '🐶' },
];

export const MemoryPalaceGame: React.FC<MemoryGameComponentProps> = ({ session }) => {
  const [phase, setPhase] = useState<'memorize' | 'recall'>('memorize');
  const [questionIdx, setQuestionIdx] = useState(0);

  const pairs = useMemo(() => {
    const shuffledObjs = [...PALACE_OBJECTS].sort(() => Math.random() - 0.5);
    return PALACE_LOCATIONS.map((loc, idx) => ({
      location: loc,
      object: shuffledObjs[idx],
    }));
  }, []);

  const recallOrder = useMemo(() => {
    return [...pairs].sort(() => Math.random() - 0.5);
  }, [pairs]);

  const currentQ = recallOrder[questionIdx];

  const options = useMemo(() => {
    if (!currentQ) return [];
    const optCount = session.difficulty === 'hard' ? 6 : 4;
    const distractors = PALACE_OBJECTS.filter((o) => o.id !== currentQ.object.id)
      .sort(() => Math.random() - 0.5)
      .slice(0, optCount - 1);
    return [currentQ.object, ...distractors].sort(() => Math.random() - 0.5);
  }, [currentQ, session.difficulty]);

  const handleSelectObject = (objId: string) => {
    if (phase !== 'recall' || !currentQ || session.isPaused) return;
    const chosen = PALACE_OBJECTS.find((o) => o.id === objId);
    if (objId === currentQ.object.id) {
      session.registerCorrect(130);
    } else {
      session.registerWrong(
        {
          prompt: `${currentQ.location.emoji} ${currentQ.location.name}dagi buyum`,
          userAnswer: chosen ? `${chosen.emoji} ${chosen.label}` : '—',
          correctAnswer: `${currentQ.object.emoji} ${currentQ.object.label}`,
        },
        true
      );
    }

    const nextIdx = questionIdx + 1;
    session.setProgress(nextIdx, recallOrder.length);
    session.setStage(nextIdx + 1);
    if (nextIdx >= recallOrder.length) {
      session.completeGame({ stageReached: recallOrder.length });
    } else {
      setQuestionIdx(nextIdx);
    }
  };

  if (phase === 'memorize') {
    return (
      <div className="ios-glass-card rounded-3xl p-5 space-y-4">
        <div className="space-y-1">
          <h3 className="text-base font-extrabold text-white">5 ta joyni xayolan bog‘lang</h3>
          <p className="text-xs text-white/65">
            Har bir xonada turgan buyumni yorqin tasavvur qiling, so‘ng sinovdan o‘ting.
          </p>
        </div>

        <div className="space-y-2">
          {pairs.map(({ location, object }) => (
            <div
              key={location.id}
              className="ios-glass-subtle rounded-2xl px-4 py-3 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2.5 text-sm font-bold text-white">
                <Emoji symbol={location.emoji} className="text-xl" fontOnly />
                <span>{location.name}</span>
              </div>
              <div className="flex items-center gap-2 text-sm font-bold text-white/90">
                <Emoji symbol={object.emoji} className="text-xl" fontOnly />
                <span>{object.label}</span>
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            setPhase('recall');
            session.setProgress(0, recallOrder.length);
          }}
          className="w-full min-h-[48px] rounded-full bg-white text-black font-extrabold text-sm cursor-pointer active:scale-[0.98] transition"
        >
          Saroyga joyladim, eslashni boshlash
        </button>
      </div>
    );
  }

  return (
    <div className="ios-glass-card rounded-3xl p-6 space-y-5 text-center">
      <div className="text-xs text-white/65 font-mono-nums">
        Joy {questionIdx + 1}/{recallOrder.length}
      </div>

      <div className="space-y-2">
        <div className="w-20 h-20 mx-auto rounded-3xl ios-glass-subtle flex items-center justify-center text-4xl">
          <Emoji symbol={currentQ.location.emoji} fontOnly />
        </div>
        <h3 className="text-lg font-extrabold text-white">{currentQ.location.name}</h3>
        <p className="text-xs text-white/65">Bu joyga qaysi buyumni qo‘ygan edingiz?</p>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {options.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => handleSelectObject(opt.id)}
            className="min-h-[56px] rounded-2xl ios-glass-subtle hover:border-white/40 px-3 flex items-center justify-center gap-2 text-sm font-bold text-white cursor-pointer active:scale-[0.97] transition"
          >
            <Emoji symbol={opt.emoji} className="text-xl" fontOnly />
            <span>{opt.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

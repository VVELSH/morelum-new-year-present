import {useCallback, useEffect, useRef, useState} from 'react';
import {ArrowLeft, ArrowRight, Heart, RotateCcw, Check, Play} from 'lucide-react';
import {SORT_DECK, type SortCardDef} from '../data/questContent';
import {
  SORT_MAX_LIVES,
  SORT_TARGET_SCORE,
  type SortChoice,
  resolveSortChoice,
} from '../utils/questLogic';
import {soundEngine} from '../utils/soundEngine';

type SortPhase = 'READY' | 'PLAYING' | 'VICTORY' | 'GAME_OVER';

interface SortChapterProps {
  alreadyWon: boolean;
  bestScore: number;
  arrivalPassed: boolean;
  keyboardBlocked?: boolean;
  onFinish: (score: number, won: boolean) => void;
  onNextChapter: () => void;
}

const PRIORITY_SORT_IDS = new Set(['s-bb', 's-hp', 's-spoilers', 's-hp-alone']);

function shuffledDeck(): SortCardDef[] {
  const shuffle = (items: SortCardDef[]) => {
    const arr = [...items];
    for (let i = arr.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  };
  const priority = SORT_DECK.filter((c) => PRIORITY_SORT_IDS.has(c.id));
  const rest = shuffle(SORT_DECK.filter((c) => !PRIORITY_SORT_IDS.has(c.id)));
  const front = shuffle([...priority, ...rest.slice(0, 6)]);
  return [...front, ...rest.slice(6)];
}

export function SortChapter({
  alreadyWon,
  bestScore,
  arrivalPassed,
  keyboardBlocked = false,
  onFinish,
  onNextChapter,
}: SortChapterProps) {
  const [phase, setPhase] = useState<SortPhase>('READY');
  const [deck, setDeck] = useState<SortCardDef[]>(() => shuffledDeck());
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(SORT_MAX_LIVES);
  const [feedback, setFeedback] = useState<{text: string; ok: boolean} | null>(null);
  const [dragOffsetX, setDragOffsetX] = useState(0);
  const dragOffsetRef = useRef(0);
  const swipeStartXRef = useRef<number | null>(null);

  const startRound = useCallback(() => {
    setDeck(shuffledDeck());
    setIndex(0);
    setScore(0);
    setLives(SORT_MAX_LIVES);
    setFeedback(null);
    dragOffsetRef.current = 0;
    setDragOffsetX(0);
    setPhase('PLAYING');
  }, []);

  const rawCard = deck[index];
  const currentCard =
    rawCard && arrivalPassed && rawCard.id === 's-ticket'
      ? {...rawCard, detail: 'Наша четвёртая встреча в Томске'}
      : rawCard && arrivalPassed && rawCard.id === 's-hugs'
        ? {...rawCard, detail: 'В любой момент нашей встречи'}
        : rawCard && arrivalPassed && rawCard.id === 's-hp'
          ? {...rawCard, detail: 'Начали по Дискорду, досматриваем уже вместе'}
          : rawCard && arrivalPassed && rawCard.id === 's-insomnia'
            ? {...rawCard, title: 'Бессонница после дороги', detail: 'Когда эмоции не дают сразу уснуть'}
            : rawCard;

  const handleChoice = useCallback(
    (choice: SortChoice) => {
      if (phase !== 'PLAYING' || !currentCard) return;
      const outcome = resolveSortChoice(
        currentCard.expected,
        choice,
        score,
        lives,
        SORT_TARGET_SCORE,
      );

      setScore(outcome.nextScore);
      setLives(outcome.nextLives);
      setFeedback({
        text: outcome.correct ? currentCard.goodReply : currentCard.badReply,
        ok: outcome.correct,
      });

      if (outcome.correct) {
        soundEngine.playChime('catch');
      } else {
        soundEngine.playChime('hit');
      }

      if (outcome.wonNow) {
        soundEngine.playChime('success');
        setPhase('VICTORY');
        onFinish(outcome.nextScore, true);
        return;
      }

      if (outcome.gameOver) {
        setPhase('GAME_OVER');
        onFinish(outcome.nextScore, false);
        return;
      }

      if (index + 1 >= deck.length) {
        const won = outcome.nextScore >= SORT_TARGET_SCORE;
        setPhase(won ? 'VICTORY' : 'GAME_OVER');
        onFinish(outcome.nextScore, won);
        return;
      }

      setIndex((i) => i + 1);
    },
    [phase, currentCard, score, lives, index, deck.length, onFinish],
  );

  useEffect(() => {
    if (keyboardBlocked) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (document.body.style.overflow === 'hidden') return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (phase !== 'PLAYING') {
        if ((e.key === 'Enter' || e.key === ' ') && !e.repeat && target?.tagName !== 'BUTTON') {
          e.preventDefault();
          startRound();
        }
        return;
      }
      if (e.repeat) return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleChoice('drop');
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleChoice('keep');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, keyboardBlocked, handleChoice, startRound]);

  return (
    <section className="space-y-8 pb-16 animate-fade-up" data-state={phase}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs text-[#d9b675]">
            Часть 07 · цель: {SORT_TARGET_SCORE} верных ответов
            {bestScore > 0 ? ` · рекорд: ${bestScore}` : ''}
          </p>
          <h1 className="mt-2 text-4xl font-semibold text-[#ece8f2] sm:text-5xl">
            Собери вечер
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#a8a2bc]">
            Быстро раскидай карточки в две стороны: что берём в наш новогодний вечер, а что
            оставляем за бортом. Можно кликать по кнопкам или жать стрелки влево и вправо.
          </p>
        </div>

        {(alreadyWon || phase === 'VICTORY') && (
          <button
            type="button"
            onClick={onNextChapter}
            className="inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-xl bg-[#a63a4b] px-4 py-2 text-sm font-semibold text-[#f8f5fb] transition-colors hover:bg-[#bd4659] whitespace-nowrap"
          >
            Перейти к ёлке и письму
            <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="surface-card mx-auto max-w-xl rounded-2xl p-6 sm:p-8">
        {/* Compact HUD */}
        <div className="mb-6 flex items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div className="font-mono text-xs text-[#ece8f2] tabular-nums">
            Счёт: <span className="text-base font-semibold text-[#d9b675]">{score}</span> /{' '}
            {SORT_TARGET_SCORE}
          </div>
          <div className="flex items-center gap-1" aria-label={`Попыток осталось: ${lives}`}>
            {Array.from({length: SORT_MAX_LIVES}).map((_, i) => (
              <Heart
                key={i}
                aria-hidden="true"
                className={`h-4 w-4 ${
                  i < lives ? 'fill-[#a63a4b] text-[#a63a4b]' : 'text-[#3c3554]'
                }`}
              />
            ))}
          </div>
        </div>

        {phase === 'READY' && (
          <div className="py-6 text-center">
            <h2 className="text-3xl font-semibold text-[#ece8f2]">Что заберём с собой?</h2>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-[#a8a2bc]">
              Набери {SORT_TARGET_SCORE} правильных выборов из карточек ниже и забери «Кружку чая»
              на ёлку.
            </p>
            <button
              type="button"
              onClick={startRound}
              className="mt-6 inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#a63a4b] px-6 py-2.5 text-sm font-semibold text-[#f8f5fb] transition-colors hover:bg-[#bd4659]"
            >
              <Play aria-hidden="true" className="h-4 w-4" />
              Начать
            </button>
          </div>
        )}

        {phase === 'PLAYING' && currentCard && (
          <div>
            <div
              key={currentCard.id}
              data-testid="sort-active-card"
              onPointerDown={(e) => {
                if (e.pointerType === 'touch' && e.clientX < 20) return;
                swipeStartXRef.current = e.clientX;
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => {
                if (swipeStartXRef.current === null) return;
                const offset = e.clientX - swipeStartXRef.current;
                dragOffsetRef.current = offset;
                setDragOffsetX(offset);
              }}
              onPointerUp={(e) => {
                if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                  e.currentTarget.releasePointerCapture(e.pointerId);
                }
                if (swipeStartXRef.current === null) return;
                const dx = dragOffsetRef.current;
                swipeStartXRef.current = null;
                dragOffsetRef.current = 0;
                setDragOffsetX(0);
                if (dx <= -65) handleChoice('drop');
                else if (dx >= 65) handleChoice('keep');
              }}
              onPointerCancel={(e) => {
                if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                  e.currentTarget.releasePointerCapture(e.pointerId);
                }
                swipeStartXRef.current = null;
                dragOffsetRef.current = 0;
                setDragOffsetX(0);
              }}
              style={{
                transform: `translate3d(${dragOffsetX}px, 0, 0) rotate(${(dragOffsetX * 0.035).toFixed(2)}deg)`,
                transition: dragOffsetX === 0 ? 'transform 160ms ease-out' : 'none',
              }}
              className={`animate-fade-up cursor-grab touch-pan-y select-none rounded-2xl border bg-[#161326] px-6 py-10 text-center active:cursor-grabbing ${
                dragOffsetX > 35
                  ? 'border-[#d9b675]/70'
                  : dragOffsetX < -35
                    ? 'border-[#a63a4b]/70'
                    : 'border-[#d9b675]/35'
              }`}
            >
              <p className="font-mono text-[11px] text-[#9e98b4]">
                {dragOffsetX > 20
                  ? 'Берём в вечер →'
                  : dragOffsetX < -20
                    ? '← Оставляем'
                    : `Карточка ${index + 1}/${deck.length} · ${score} из ${SORT_TARGET_SCORE}`}
              </p>
              <h2 className="mt-3 text-3xl font-semibold text-[#ece8f2] sm:text-4xl">
                {currentCard.title}
              </h2>
              <p className="mt-2 text-sm text-[#b6b0c9]">{currentCard.detail}</p>
              <p className="mt-4 font-mono text-[10px] text-[#7c7692]">
                ← Оставляем · Берём →
              </p>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <button
                type="button"
                data-testid="sort-drop-btn"
                onClick={() => handleChoice('drop')}
                className="flex min-h-[50px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#191529] px-4 py-3 text-sm font-semibold text-[#e6cbd0] transition-colors hover:border-[#a63a4b]/70 hover:bg-[#2a1b2a]"
              >
                <ArrowLeft aria-hidden="true" className="h-4 w-4" />
                Оставляем
              </button>
              <button
                type="button"
                data-testid="sort-keep-btn"
                onClick={() => handleChoice('keep')}
                className="flex min-h-[50px] items-center justify-center gap-2 rounded-xl bg-[#a63a4b] px-4 py-3 text-sm font-semibold text-[#f8f5fb] transition-colors hover:bg-[#bd4659]"
              >
                Берём
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>

            {feedback && (
              <p
                role="status"
                aria-live="polite"
                className={`mt-4 text-center text-xs font-medium ${
                  feedback.ok ? 'text-[#d9b675]' : 'text-[#e08b97]'
                }`}
              >
                {feedback.ok ? 'Прошлый выбор: ' : 'Мимо: '}
                {feedback.text}
              </p>
            )}
          </div>
        )}

        {phase === 'VICTORY' && (
          <div className="animate-fade-up py-6 text-center">
            <Check aria-hidden="true" className="mx-auto h-7 w-7 text-[#d9b675]" />
            <h2 className="mt-3 text-3xl font-semibold text-[#ece8f2]">Вечер собран</h2>
            <p className="mt-2 text-sm text-[#c6c0d8]">
              Набрано {score} из {SORT_TARGET_SCORE}. «Кружка чая» уже ждёт тебя в коробке с
              игрушками.
            </p>
            {feedback && (
              <p className="mt-2 text-xs font-medium text-[#d9b675]">{feedback.text}</p>
            )}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={startRound}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-white/15 px-4 py-2 text-sm font-medium text-[#ece8f2] hover:bg-white/5"
              >
                <RotateCcw aria-hidden="true" className="h-4 w-4" />
                Сыграть ещё
              </button>
              <button
                type="button"
                onClick={onNextChapter}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#a63a4b] px-5 py-2 text-sm font-semibold text-[#f8f5fb] hover:bg-[#bd4659]"
              >
                К ёлке и письму
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {phase === 'GAME_OVER' && (
          <div className="animate-fade-up py-6 text-center">
            <h2 className="text-3xl font-semibold text-[#ece8f2]">Чуть не хватило</h2>
            <p className="mt-2 text-sm text-[#c6c0d8]">
              Верных выборов: {score} из {SORT_TARGET_SCORE}. Попробуем ещё раз?
            </p>
            {feedback && (
              <p className="mt-2 text-xs font-medium text-[#e08b97]">{feedback.text}</p>
            )}
            <button
              type="button"
              onClick={startRound}
              className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#a63a4b] px-6 py-2.5 text-sm font-semibold text-[#f8f5fb] hover:bg-[#bd4659]"
            >
              <RotateCcw aria-hidden="true" className="h-4 w-4" />
              Начать заново
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

import {useEffect, useRef, useState} from 'react';
import {
  ArrowRight,
  Check,
  Disc3,
  HeartPulse,
  PenTool,
  RotateCcw,
  Shield,
  Ticket,
} from 'lucide-react';
import {ASSETS, MEMORY_PAIRS, type MemoryPairDef} from '../data/questContent';
import {buildMemoryDeck, type MemoryCardInstance} from '../utils/questLogic';
import {soundEngine} from '../utils/soundEngine';

interface MemoryChapterProps {
  alreadyWon: boolean;
  bestMoves: number;
  onComplete: (moves: number) => void;
  onNextChapter: () => void;
}

function PairIcon({pair}: {pair: MemoryPairDef}) {
  if (pair.id === 'puppy' || pair.id === 'kitten') {
    return (
      <img
        src={pair.id === 'puppy' ? ASSETS.puppy : ASSETS.kitten}
        alt=""
        decoding="async"
        className="h-11 w-11 rounded-full border border-[#d9b675]/60 object-cover sm:h-12 sm:w-12"
      />
    );
  }
  if (pair.id === 'ems') {
    return <HeartPulse aria-hidden="true" className="h-8 w-8 sm:h-9 sm:w-9" style={{color: pair.accent}} />;
  }
  if (pair.id === 'had') {
    return <Shield aria-hidden="true" className="h-8 w-8 sm:h-9 sm:w-9" style={{color: pair.accent}} />;
  }
  if (pair.id === 'mandarin') {
    return (
      <svg viewBox="0 0 36 36" className="h-9 w-9 sm:h-10 sm:w-10" aria-hidden="true">
        <circle cx="18" cy="20" r="12" fill="#d98a3f" />
        <ellipse cx="22" cy="7" rx="5" ry="2.6" fill="#638e59" transform="rotate(-22 22 7)" />
        <circle cx="14" cy="16" r="2.6" fill="rgba(255,232,196,0.45)" />
      </svg>
    );
  }
  if (pair.id === 'vinyl') {
    return <Disc3 aria-hidden="true" className="h-8 w-8 sm:h-9 sm:w-9" style={{color: '#9db1d9'}} />;
  }
  if (pair.id === 'drawing') {
    return <PenTool aria-hidden="true" className="h-8 w-8 sm:h-9 sm:w-9" style={{color: '#9cc0e6'}} />;
  }
  return <Ticket aria-hidden="true" className="h-8 w-8 sm:h-9 sm:w-9" style={{color: pair.accent}} />;
}

export function MemoryChapter({
  alreadyWon,
  bestMoves,
  onComplete,
  onNextChapter,
}: MemoryChapterProps) {
  const [deck, setDeck] = useState<MemoryCardInstance[]>(() =>
    buildMemoryDeck(MEMORY_PAIRS.map((p) => p.id)),
  );
  const [flipped, setFlipped] = useState<string[]>([]);
  const [matched, setMatched] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);
  const [locked, setLocked] = useState(false);
  const [roundWon, setRoundWon] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const resetGame = () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setDeck(buildMemoryDeck(MEMORY_PAIRS.map((p) => p.id)));
    setFlipped([]);
    setMatched([]);
    setMoves(0);
    setLocked(false);
    setRoundWon(false);
  };

  const handleFlip = (card: MemoryCardInstance) => {
    if (locked || roundWon) return;
    if (flipped.includes(card.uid) || matched.includes(card.pairId)) return;

    soundEngine.playChime('tick');
    const nextFlipped = [...flipped, card.uid];
    setFlipped(nextFlipped);

    if (nextFlipped.length < 2) return;

    const nextMoves = moves + 1;
    setMoves(nextMoves);
    setLocked(true);

    const firstCard = deck.find((c) => c.uid === nextFlipped[0]);
    if (firstCard && firstCard.pairId === card.pairId) {
      const nextMatched = [...matched, card.pairId];
      soundEngine.playChime('catch');
      timerRef.current = window.setTimeout(() => {
        setMatched(nextMatched);
        setFlipped([]);
        setLocked(false);
        if (nextMatched.length === MEMORY_PAIRS.length) {
          setRoundWon(true);
          soundEngine.playChime('success');
          onComplete(nextMoves);
        }
      }, 280);
    } else {
      timerRef.current = window.setTimeout(() => {
        setFlipped([]);
        setLocked(false);
      }, 650);
    }
  };

  const pairMap = new Map(MEMORY_PAIRS.map((p) => [p.id, p]));

  return (
    <section className="space-y-8 pb-16 animate-fade-up">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs text-[#d9b675]">
            Часть 05 · найдено {matched.length}/{MEMORY_PAIRS.length} · ходов: {moves}
            {bestMoves > 0 ? ` · рекорд: ${bestMoves}` : ''}
          </p>
          <h1 className="mt-2 text-4xl font-semibold text-[#ece8f2] sm:text-5xl">
            Мемори · Архив 2026
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#a8a2bc]">
            Открой все восемь пар ваших символов: от отдела HAD и знака EMS до билета на 30 декабря.
            За победу получишь «Колокольчик» для ёлки.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={resetGame}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-white/15 px-4 py-2 text-sm font-medium text-[#ece8f2] transition-colors hover:bg-white/5 whitespace-nowrap"
          >
            <RotateCcw aria-hidden="true" className="h-4 w-4" />
            Перемешать
          </button>
          {(alreadyWon || roundWon) && (
            <button
              type="button"
              onClick={onNextChapter}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#a63a4b] px-4 py-2 text-sm font-semibold text-[#f8f5fb] transition-colors hover:bg-[#bd4659] whitespace-nowrap"
            >
              Дальше: собери дорогу
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      <div className="surface-card rounded-2xl p-4 sm:p-6">
        <div className="mx-auto grid max-w-2xl grid-cols-4 gap-2.5 sm:gap-3.5">
          {deck.map((card) => {
            const isMatched = matched.includes(card.pairId);
            const isOpen = isMatched || flipped.includes(card.uid);
            const pair = pairMap.get(card.pairId);
            if (!pair) return null;

            return (
              <button
                key={card.uid}
                type="button"
                data-testid={`memory-card-${card.pairId}`}
                aria-label={isOpen ? `${pair.label}: ${pair.hint}` : 'Закрытая карточка архива'}
                onClick={() => handleFlip(card)}
                className={`flex aspect-[4/4.2] flex-col items-center justify-center rounded-xl border p-2 text-center transition-colors ${
                  isMatched
                    ? 'border-[#d9b675]/55 bg-[#261f3a]'
                    : isOpen
                      ? 'border-[#d9b675]/45 bg-[#201a32]'
                      : 'border-white/12 bg-[#141122] hover:border-[#a63a4b]/60 hover:bg-[#1c172c]'
                }`}
              >
                {isOpen ? (
                  <div className="flex flex-col items-center gap-1.5">
                    <PairIcon pair={pair} />
                    <span className="text-[11px] font-semibold leading-tight text-[#ece8f2] sm:text-xs">
                      {pair.label}
                    </span>
                    <span className="hidden text-[10px] text-[#a8a2bc] sm:inline">{pair.hint}</span>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-1">
                    <span className="font-mono text-xs text-[#7c7692]">EMS</span>
                    <span className="h-1.5 w-1.5 rounded-full bg-[#a63a4b]/80" />
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {(roundWon || alreadyWon) && (
          <div className="animate-fade-up mx-auto mt-6 flex max-w-2xl flex-col items-start justify-between gap-3 rounded-xl border border-[#d9b675]/45 bg-[#221b36] p-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-2.5">
              <Check aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#d9b675]" />
              <p className="text-sm text-[#ece8f2]">
                {roundWon
                  ? `Все пары найдены за ${moves} ходов. «Колокольчик» уже в коробке для ёлки.`
                  : 'Эта часть уже пройдена: «Колокольчик» ждёт на финальной ёлке.'}
              </p>
            </div>
            <button
              type="button"
              onClick={onNextChapter}
              className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg bg-[#a63a4b] px-4 py-1.5 text-xs font-semibold text-[#f8f5fb] hover:bg-[#bd4659] whitespace-nowrap"
            >
              К дороге
              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

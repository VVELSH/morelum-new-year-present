import {useEffect, useMemo, useRef, useState} from 'react';
import {ArrowRight, Check, RotateCcw} from 'lucide-react';
import {
  ROUTE_SOLVED_ROTATIONS,
  type RouteDir,
  type RouteTileState,
  createInitialRouteBoard,
  createRouteBoard,
  evaluateRouteBoard,
  getConnectedDirs,
} from '../utils/questLogic';
import {soundEngine} from '../utils/soundEngine';

const DIR_LABELS: Record<RouteDir, string> = {
  0: 'вверх',
  1: 'вправо',
  2: 'вниз',
  3: 'влево',
};

interface RoutePuzzleChapterProps {
  alreadyWon: boolean;
  arrivalPassed: boolean;
  onComplete: () => void;
  onNextChapter: () => void;
}

function TileTrack({
  tile,
  connected,
  visualTurn,
}: {
  tile: RouteTileState;
  connected: boolean;
  visualTurn: number;
}) {
  const trackColor = connected ? '#d9b675' : '#6f6987';
  const railAccent = connected ? '#f2dfba' : '#8d87a4';

  if (tile.shape === 'empty') {
    return (
      <svg viewBox="0 0 100 100" className="h-full w-full opacity-35" aria-hidden="true">
        <polygon points="36,34 22,60 50,60" fill="#2c4444" />
        <polygon points="36,48 18,74 54,74" fill="#223636" />
        <polygon points="66,42 54,64 78,64" fill="#2c4444" />
        <polygon points="66,54 50,76 82,76" fill="#223636" />
        <circle cx="24" cy="24" r="2.2" fill="#d9e2f5" />
        <circle cx="76" cy="28" r="1.8" fill="#d9e2f5" />
      </svg>
    );
  }

  if (tile.shape === 'stone') {
    return (
      <svg viewBox="0 0 100 100" className="h-full w-full" aria-hidden="true">
        <polygon
          points="20,66 28,36 52,22 76,38 82,66 60,80 34,78"
          fill="#35394a"
          stroke="#646a82"
          strokeWidth="3"
        />
        <polygon points="36,48 54,38 62,56 44,62" fill="#232634" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 100 100"
      className="h-full w-full transition-transform duration-150"
      style={{transform: `rotate(${visualTurn * 90}deg)`}}
      aria-hidden="true"
    >
      {tile.shape === 'straight' && (
        <>
          <line x1="50" y1="0" x2="50" y2="100" stroke={trackColor} strokeWidth="14" strokeLinecap="butt" />
          <line x1="50" y1="0" x2="50" y2="100" stroke={railAccent} strokeWidth="2.5" strokeDasharray="8 8" />
        </>
      )}
      {tile.shape === 'corner' && (
        <>
          <path d="M50 0 Q50 50 100 50" fill="none" stroke={trackColor} strokeWidth="14" />
          <path d="M50 0 Q50 50 100 50" fill="none" stroke={railAccent} strokeWidth="2.5" strokeDasharray="8 8" />
        </>
      )}
      {tile.shape === 'stub' && (
        <>
          <line x1="50" y1="0" x2="50" y2="54" stroke={trackColor} strokeWidth="14" />
          <line x1="50" y1="0" x2="50" y2="50" stroke={railAccent} strokeWidth="2.5" strokeDasharray="7 7" />
          <circle
            cx="50"
            cy="56"
            r="16"
            fill={tile.role === 'goal' ? '#a63a4b' : '#2f4b6e'}
            stroke={connected ? '#d9b675' : '#ece8f2'}
            strokeWidth="3.5"
          />
        </>
      )}
    </svg>
  );
}

export function RoutePuzzleChapter({
  alreadyWon,
  arrivalPassed,
  onComplete,
  onNextChapter,
}: RoutePuzzleChapterProps) {
  const [board, setBoard] = useState<RouteTileState[]>(() => {
    const base = createInitialRouteBoard();
    if (!alreadyWon) return base;
    return base.map((tile) => {
      const solvedRot = ROUTE_SOLVED_ROTATIONS[tile.id];
      return solvedRot !== undefined ? {...tile, rotation: solvedRot} : tile;
    });
  });
  const [visualTurns, setVisualTurns] = useState<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    for (const tile of board) {
      map[tile.id] = tile.rotation;
    }
    return map;
  });
  const [taps, setTaps] = useState(0);
  const [justSolved, setJustSolved] = useState(false);
  const [replaying, setReplaying] = useState(false);
  const notifiedSolvedRef = useRef(alreadyWon);

  const evalResult = useMemo(() => evaluateRouteBoard(board), [board]);
  const connectedSet = useMemo(() => new Set(evalResult.connectedIds), [evalResult.connectedIds]);

  useEffect(() => {
    if (evalResult.solved && !notifiedSolvedRef.current) {
      notifiedSolvedRef.current = true;
      setJustSolved(true);
      soundEngine.playChime('success');
      onComplete();
    } else if (!evalResult.solved) {
      notifiedSolvedRef.current = false;
    }
  }, [evalResult.solved, onComplete]);

  const handleRotate = (tileId: string) => {
    if (evalResult.solved) return;
    const target = board.find((t) => t.id === tileId);
    if (!target || target.fixed) return;
    soundEngine.playChime('tick');
    setBoard((prev) =>
      prev.map((t) =>
        t.id === tileId && !t.fixed ? {...t, rotation: (t.rotation + 1) % 4} : t,
      ),
    );
    setVisualTurns((prev) => ({
      ...prev,
      [tileId]: (prev[tileId] ?? target.rotation) + 1,
    }));
    setTaps((n) => n + 1);
  };

  const resetBoard = () => {
    notifiedSolvedRef.current = false;
    const nextBoard = createRouteBoard(true);
    setBoard(nextBoard);
    const nextTurns: Record<string, number> = {};
    for (const tile of nextBoard) {
      nextTurns[tile.id] = tile.rotation;
    }
    setVisualTurns(nextTurns);
    setTaps(0);
    setJustSolved(false);
    setReplaying(true);
  };

  return (
    <section className="space-y-8 pb-16 animate-fade-up">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs text-[#d9b675]">
            Часть 06 · поворотов: {taps} · Новосибирск:{' '}
            {evalResult.reachedCheckpoint ? 'на связи' : 'не соединён'}
          </p>
          <h1 className="mt-2 text-4xl font-semibold text-[#ece8f2] sm:text-5xl">
            Собери дорогу
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#a8a2bc]">
            Нажимай на плитки, чтобы повернуть пути и соединить Барнаул через Новосибирск с Томском
            в обход камней. Когда линия засветится золотом, получишь «Билет в Томск» для ёлки.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={resetBoard}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-white/15 px-4 py-2 text-sm font-medium text-[#ece8f2] transition-colors hover:bg-white/5 whitespace-nowrap"
          >
            <RotateCcw aria-hidden="true" className="h-4 w-4" />
            Сначала
          </button>
          {(alreadyWon || evalResult.solved || justSolved) && (
            <button
              type="button"
              onClick={onNextChapter}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#a63a4b] px-4 py-2 text-sm font-semibold text-[#f8f5fb] transition-colors hover:bg-[#bd4659] whitespace-nowrap"
            >
              Дальше: собери вечер
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      <div className="surface-card rounded-2xl p-3 sm:p-8">
        <div
          className="mx-auto grid max-w-xl grid-cols-5 gap-1.5 sm:gap-2.5"
          role="group"
          aria-label="Поле маршрута 5 на 5 из Барнаула через Новосибирск в Томск"
        >
          {board.map((tile) => {
            const isConnected = connectedSet.has(tile.id);
            const isFixed = Boolean(tile.fixed);
            const isStone = tile.shape === 'stone';
            const isEmpty = tile.shape === 'empty';
            const dirsText = getConnectedDirs(tile.shape, tile.rotation)
              .map((d) => DIR_LABELS[d])
              .join(' и ');
            const label = isStone
              ? 'Камень на дороге, не поворачивается'
              : isEmpty
                ? 'Заснеженное поле'
                : tile.cityLabel
                  ? `${tile.cityLabel} (закреплено)`
                  : `Плитка пути ${tile.col + 1}-${tile.row + 1}, соединяет ${dirsText}${isConnected ? ', подключена' : ''}, нажми чтобы повернуть`;

            return (
              <button
                key={tile.id}
                type="button"
                data-testid={`route-tile-${tile.id}`}
                disabled={isFixed || evalResult.solved}
                aria-label={label}
                onClick={() => handleRotate(tile.id)}
                className={`relative aspect-square overflow-hidden rounded-xl border transition-colors ${
                  isStone || isEmpty
                    ? 'cursor-default border-white/8 bg-[#121422]'
                    : tile.cityLabel
                      ? isConnected
                        ? 'cursor-default border-[#d9b675]/60 bg-[#251f38]'
                        : 'cursor-default border-white/15 bg-[#19162a]'
                      : isConnected
                        ? evalResult.solved
                          ? 'cursor-default border-[#d9b675]/55 bg-[#241e36]'
                          : 'border-[#d9b675]/55 bg-[#241e36] hover:border-[#d9b675]'
                        : 'border-white/12 bg-[#141224] hover:border-[#a63a4b]/60 hover:bg-[#1c172e]'
                }`}
              >
                <TileTrack
                  tile={tile}
                  connected={isConnected}
                  visualTurn={visualTurns[tile.id] ?? tile.rotation}
                />
                {tile.cityLabel && (
                  <span className="pointer-events-none absolute inset-x-0.5 bottom-1 rounded bg-[#0e1320]/88 px-0.5 py-0.5 text-center font-mono text-[8.5px] font-medium leading-none text-[#ece8f2] sm:inset-x-1 sm:bottom-1.5 sm:px-1 sm:text-[10px]">
                    {tile.cityLabel === 'Новосибирск' ? (
                      <>
                        <span className="sm:hidden">НСК</span>
                        <span className="hidden sm:inline">{tile.cityLabel}</span>
                      </>
                    ) : (
                      tile.cityLabel
                    )}
                  </span>
                )}
                {isStone && (
                  <span className="pointer-events-none absolute inset-x-0.5 bottom-1 text-center font-mono text-[8.5px] leading-none text-[#8f95ad] sm:inset-x-1 sm:bottom-1.5 sm:text-[10px]">
                    камни
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <p className="mt-4 text-center text-xs text-[#9e98b4]">
          Подсказка: прямой путь перекрыт камнями.
        </p>

        {(evalResult.solved || (alreadyWon && !replaying)) && (
          <div className="animate-fade-up mx-auto mt-6 flex max-w-xl flex-col items-start justify-between gap-3 rounded-xl border border-[#d9b675]/45 bg-[#221b36] p-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-2.5">
              <Check aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#d9b675]" />
              <p className="text-sm text-[#ece8f2]">
                {evalResult.solved
                  ? arrivalPassed
                    ? 'Маршрут собран: наша четвёртая встреча в Томске уже состоялась. «Билет в Томск» твой.'
                    : 'Маршрут собран: автобус доедет до Томска к 30 декабря. «Билет в Томск» твой.'
                  : 'Маршрут уже был собран. «Билет в Томск» ждёт на ёлке.'}
              </p>
            </div>
            <button
              type="button"
              onClick={onNextChapter}
              className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg bg-[#a63a4b] px-4 py-1.5 text-xs font-semibold text-[#f8f5fb] hover:bg-[#bd4659] whitespace-nowrap"
            >
              К вечеру
              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {useEffect, useMemo, useRef, useState} from 'react';
import {Volume2, VolumeX, Menu, X} from 'lucide-react';
import {ENVELOPES, SCRATCH_CARDS} from './data/questContent';
import {
  type ChapterId,
  DEFAULT_PROGRESS,
  type QuestProgress,
  STORAGE_KEY,
  WHEEL_REQUIRED_SPINS,
  computeKeyStatus,
  sanitizeProgress,
} from './utils/questLogic';
import {soundEngine} from './utils/soundEngine';
import {ParallaxBackdrop, SnowAndFireworks} from './components/SnowAndFireworks';
import {LockGate} from './components/LockGate';
import {MapHub} from './components/MapHub';
import {EnvelopesChapter} from './components/EnvelopesChapter';
import {ArcadeChapter} from './components/ArcadeChapter';
import {ScratchChapter} from './components/ScratchChapter';
import {WheelChapter} from './components/WheelChapter';
import {MemoryChapter} from './components/MemoryChapter';
import {RoutePuzzleChapter} from './components/RoutePuzzleChapter';
import {SortChapter} from './components/SortChapter';
import {FinaleChapter} from './components/FinaleChapter';
import {
  ChapterTransitionOverlay,
  type TransitionState,
} from './components/ChapterTransitionOverlay';

const NAV_ITEMS: Array<{id: ChapterId; label: string}> = [
  {id: 'map', label: 'Карта'},
  {id: 'envelopes', label: 'Конверты'},
  {id: 'arcade', label: 'Аркада'},
  {id: 'scratch', label: 'Скретч'},
  {id: 'wheel', label: 'Колесо'},
  {id: 'memory', label: 'Мемори'},
  {id: 'route', label: 'Дорога'},
  {id: 'sort', label: 'Вечер'},
  {id: 'finale', label: 'Ёлка'},
];

function loadInitialProgress(): QuestProgress {
  let base = {...DEFAULT_PROGRESS};
  if (typeof window !== 'undefined') {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        base = sanitizeProgress(JSON.parse(saved));
      }
    } catch {
      // ignore corrupted storage
    }

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      base.unlocked = true;
    }
  }
  return base;
}

export default function App() {
  const [progress, setProgress] = useState<QuestProgress>(loadInitialProgress);
  const [activeChapter, setActiveChapter] = useState<ChapterId>('map');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [fireworkSignal, setFireworkSignal] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [chapterTransition, setChapterTransition] = useState<TransitionState | null>(null);
  const transitionIdRef = useRef(0);
  const transitionTimersRef = useRef<{swap?: number; done?: number}>({});

  const keyStatus = useMemo(
    () => computeKeyStatus(progress, ENVELOPES.length, SCRATCH_CARDS.length),
    [progress],
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // storage quota unavailable
    }
  }, [progress]);

  // Keep sound engine synced with saved preference (ON by default)
  useEffect(() => {
    soundEngine.setEnabled(progress.soundOn);
  }, [progress.soundOn]);

  // Unlock Web Audio automatically on the first real user gesture when sound is ON
  useEffect(() => {
    const unlock = () => {
      soundEngine.unlockAndStartIfEnabled();
    };
    window.addEventListener('pointerdown', unlock, {once: true});
    window.addEventListener('keydown', unlock, {once: true});
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((curr) => (curr === message ? null : curr));
    }, 3400);
  };

  useEffect(() => {
    const timers = transitionTimersRef.current;
    return () => {
      if (timers.swap !== undefined) window.clearTimeout(timers.swap);
      if (timers.done !== undefined) window.clearTimeout(timers.done);
    };
  }, []);

  const navigate = (chapter: ChapterId) => {
    setMobileMenuOpen(false);
    if (chapter === activeChapter) {
      window.scrollTo({top: 0, behavior: 'smooth'});
      return;
    }

    if (transitionTimersRef.current.swap !== undefined) {
      window.clearTimeout(transitionTimersRef.current.swap);
    }
    if (transitionTimersRef.current.done !== undefined) {
      window.clearTimeout(transitionTimersRef.current.done);
    }

    const currIdx = NAV_ITEMS.findIndex((item) => item.id === activeChapter);
    const nextIdx = NAV_ITEMS.findIndex((item) => item.id === chapter);
    const direction = nextIdx >= currIdx ? 'forward' : 'backward';

    soundEngine.playChime('page');
    transitionIdRef.current += 1;
    setChapterTransition({
      id: transitionIdRef.current,
      target: chapter,
      direction,
    });

    transitionTimersRef.current.swap = window.setTimeout(() => {
      setActiveChapter(chapter);
      window.scrollTo({top: 0, behavior: 'auto'});
    }, 270);

    transitionTimersRef.current.done = window.setTimeout(() => {
      setChapterTransition(null);
    }, 810);
  };

  const handleUnlock = () => {
    soundEngine.unlockAndStartIfEnabled();
    soundEngine.playChime('unlock');
    setProgress((prev) => ({...prev, unlocked: true}));
    setFireworkSignal((n) => n + 1);
  };

  const handleOpenEnvelope = (id: string) => {
    setProgress((prev) => {
      if (prev.openedEnvelopes.includes(id)) return prev;
      const next = [...prev.openedEnvelopes, id];
      if (next.length === ENVELOPES.length) {
        soundEngine.playChime('success');
        showToast('Получен ключ: Знак EMS для ёлки');
      }
      return {...prev, openedEnvelopes: next};
    });
  };

  const handleFinishArcade = (score: number, won: boolean) => {
    setProgress((prev) => {
      const gainedNow = won && !prev.arcadeWon;
      if (gainedNow) {
        showToast('Получен ключ: Мандарин в инее для ёлки');
      }
      return {
        ...prev,
        bestScore: Math.max(prev.bestScore, score),
        arcadeWon: prev.arcadeWon || won,
      };
    });
  };

  const handleRevealScratch = (id: string) => {
    setProgress((prev) => {
      if (prev.scratchedCards.includes(id)) return prev;
      const next = [...prev.scratchedCards, id];
      soundEngine.playChime('catch');
      if (next.length === SCRATCH_CARDS.length) {
        soundEngine.playChime('success');
        showToast('Получен ключ: Роза севера для ёлки');
      }
      return {...prev, scratchedCards: next};
    });
  };

  const handleWinCertificate = (id: string) => {
    setProgress((prev) => {
      const nextSpins = prev.spinsUsed + 1;
      const nextWon = prev.wonCertificates.includes(id)
        ? prev.wonCertificates
        : [...prev.wonCertificates, id];
      if (prev.spinsUsed < WHEEL_REQUIRED_SPINS && nextSpins >= WHEEL_REQUIRED_SPINS) {
        soundEngine.playChime('success');
        showToast('Получен ключ: Корона Династии для ёлки');
      }
      return {...prev, spinsUsed: nextSpins, wonCertificates: nextWon};
    });
  };

  const handleToggleCertificateUsed = (id: string) => {
    setProgress((prev) => {
      const exists = prev.usedCertificates.includes(id);
      return {
        ...prev,
        usedCertificates: exists
          ? prev.usedCertificates.filter((x) => x !== id)
          : [...prev.usedCertificates, id],
      };
    });
  };

  const handleCompleteMemory = (moves: number) => {
    setProgress((prev) => {
      if (!prev.memoryWon) {
        showToast('Получен ключ: Колокольчик для ёлки');
      }
      const nextBest = prev.memoryBestMoves > 0 ? Math.min(prev.memoryBestMoves, moves) : moves;
      return {...prev, memoryWon: true, memoryBestMoves: nextBest};
    });
  };

  const handleCompleteRoute = () => {
    setProgress((prev) => {
      if (!prev.routeWon) {
        showToast('Получен ключ: Билет в Томск для ёлки');
      }
      return {...prev, routeWon: true};
    });
  };

  const handleFinishSort = (score: number, won: boolean) => {
    setProgress((prev) => {
      if (won && !prev.sortWon) {
        showToast('Получен ключ: Кружка чая для ёлки');
      }
      return {
        ...prev,
        sortWon: prev.sortWon || won,
        sortBestScore: Math.max(prev.sortBestScore, score),
      };
    });
  };

  const handlePlaceOrnament = (slotId: string, ornamentId: string) => {
    soundEngine.playChime('catch');
    setProgress((prev) => {
      const nextMap: Record<string, string> = {};
      for (const [sId, oId] of Object.entries(prev.placedOrnaments)) {
        if (oId !== ornamentId && sId !== slotId) {
          nextMap[sId] = oId;
        }
      }
      nextMap[slotId] = ornamentId;
      return {...prev, placedOrnaments: nextMap};
    });
  };

  const handleClearTree = () => {
    setProgress((prev) => ({...prev, placedOrnaments: {}}));
  };

  const handleAutoDecorate = (placements: Record<string, string>) => {
    soundEngine.playChime('success');
    setProgress((prev) => ({...prev, placedOrnaments: placements}));
  };

  const handleSaveWish = (wish: string) => {
    setProgress((prev) => ({...prev, wishText: wish}));
  };

  const triggerFireworks = () => {
    soundEngine.playChime('firework');
    setFireworkSignal((n) => n + 1);
  };

  const toggleSound = () => {
    setProgress((prev) => {
      const next = !prev.soundOn;
      soundEngine.setEnabled(next);
      if (next) soundEngine.unlockAndStartIfEnabled();
      return {...prev, soundOn: next};
    });
  };

  if (!progress.unlocked) {
    return (
      <>
        <ParallaxBackdrop />
        <LockGate
          soundOn={progress.soundOn}
          onToggleSound={toggleSound}
          onUnlock={handleUnlock}
        />
        <SnowAndFireworks fireworkSignal={fireworkSignal} />
      </>
    );
  }

  return (
    <div className="relative min-h-screen">
      <ParallaxBackdrop />

      {/* Strict 3-zone top bar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0e1320]/94">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => navigate('map')}
            className="font-display text-lg font-semibold tracking-wide text-[#ece8f2] whitespace-nowrap shrink-0"
          >
            Архив EMS · Династия
          </button>

          <nav aria-label="Разделы квеста" className="hidden items-center gap-3.5 lg:flex xl:gap-5">
            {NAV_ITEMS.map((item) => {
              const active = activeChapter === item.id;
              const done =
                item.id === 'finale'
                  ? keyStatus.allCollected
                  : item.id !== 'map'
                    ? keyStatus[item.id]
                    : false;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`inline-flex items-center gap-1.5 border-b-2 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 xl:text-sm ${
                    active
                      ? 'border-[#d9b675] text-[#ece8f2]'
                      : 'border-transparent text-[#a8a2bc] hover:text-[#ece8f2]'
                  }`}
                >
                  {item.label}
                  {done && (
                    <span
                      aria-label="Пройдено"
                      className="h-1.5 w-1.5 rounded-full bg-[#d9b675]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleSound}
              aria-label={progress.soundOn ? 'Выключить звук' : 'Включить звук'}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/15 px-3 text-xs font-medium text-[#ece8f2] transition-colors hover:border-[#d9b675]/50 whitespace-nowrap shrink-0"
            >
              {progress.soundOn ? (
                <Volume2 aria-hidden="true" className="h-3.5 w-3.5 text-[#d9b675]" />
              ) : (
                <VolumeX aria-hidden="true" className="h-3.5 w-3.5 text-[#847e9a]" />
              )}
              <span className="hidden sm:inline">{progress.soundOn ? 'Звук вкл' : 'Звук выкл'}</span>
            </button>

            <button
              type="button"
              aria-label={mobileMenuOpen ? 'Закрыть меню' : 'Открыть меню'}
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((o) => !o)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 text-[#ece8f2] lg:hidden"
            >
              {mobileMenuOpen ? (
                <X aria-hidden="true" className="h-4 w-4" />
              ) : (
                <Menu aria-hidden="true" className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            aria-label="Мобильное меню"
            className="border-t border-white/10 bg-[#121020] px-4 py-3 lg:hidden"
          >
            <div className="grid grid-cols-3 gap-2">
              {NAV_ITEMS.map((item) => {
                const done =
                  item.id === 'finale'
                    ? keyStatus.allCollected
                    : item.id !== 'map'
                      ? keyStatus[item.id]
                      : false;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.id)}
                    className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-medium transition-colors whitespace-nowrap ${
                      activeChapter === item.id
                        ? 'bg-[#2a2142] text-[#d9b675]'
                        : 'text-[#c6c0d8] hover:bg-white/5'
                    }`}
                  >
                    {item.label}
                    {done && (
                      <span
                        aria-label="Пройдено"
                        className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#d9b675]"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </nav>
        )}
      </header>

      <main className="relative z-20 mx-auto max-w-6xl px-4 pt-8 sm:px-6 sm:pt-10">
        {activeChapter === 'map' && (
          <MapHub
            keyStatus={keyStatus}
            openedEnvelopesCount={progress.openedEnvelopes.length}
            bestScore={progress.bestScore}
            scratchedCount={progress.scratchedCards.length}
            spinsUsed={progress.spinsUsed}
            wonCertificatesCount={progress.wonCertificates.length}
            memoryBestMoves={progress.memoryBestMoves}
            sortBestScore={progress.sortBestScore}
            onNavigate={navigate}
          />
        )}

        {activeChapter === 'envelopes' && (
          <EnvelopesChapter
            openedIds={progress.openedEnvelopes}
            onOpenEnvelope={handleOpenEnvelope}
            onNextChapter={() => navigate('arcade')}
          />
        )}

        {activeChapter === 'arcade' && (
          <ArcadeChapter
            bestScore={progress.bestScore}
            alreadyWon={progress.arcadeWon}
            onFinishRound={handleFinishArcade}
            onNextChapter={() => navigate('scratch')}
          />
        )}

        {activeChapter === 'scratch' && (
          <ScratchChapter
            scratchedIds={progress.scratchedCards}
            onRevealCard={handleRevealScratch}
            onNextChapter={() => navigate('wheel')}
          />
        )}

        {activeChapter === 'wheel' && (
          <WheelChapter
            wonIds={progress.wonCertificates}
            usedIds={progress.usedCertificates}
            spinsUsed={progress.spinsUsed}
            onWinCertificate={handleWinCertificate}
            onToggleUsed={handleToggleCertificateUsed}
            onNextChapter={() => navigate('memory')}
          />
        )}

        {activeChapter === 'memory' && (
          <MemoryChapter
            alreadyWon={progress.memoryWon}
            bestMoves={progress.memoryBestMoves}
            onComplete={handleCompleteMemory}
            onNextChapter={() => navigate('route')}
          />
        )}

        {activeChapter === 'route' && (
          <RoutePuzzleChapter
            alreadyWon={progress.routeWon}
            onComplete={handleCompleteRoute}
            onNextChapter={() => navigate('sort')}
          />
        )}

        {activeChapter === 'sort' && (
          <SortChapter
            alreadyWon={progress.sortWon}
            bestScore={progress.sortBestScore}
            onFinish={handleFinishSort}
            onNextChapter={() => navigate('finale')}
          />
        )}

        {activeChapter === 'finale' && (
          <FinaleChapter
            keyStatus={keyStatus}
            placedOrnaments={progress.placedOrnaments}
            wishText={progress.wishText}
            wonCertificateIds={progress.wonCertificates}
            onPlaceOrnament={handlePlaceOrnament}
            onAutoDecorate={handleAutoDecorate}
            onClearTree={handleClearTree}
            onSaveWish={handleSaveWish}
            onFireworks={triggerFireworks}
            onNavigate={navigate}
          />
        )}
      </main>

      <ChapterTransitionOverlay transition={chapterTransition} />
      <SnowAndFireworks fireworkSignal={fireworkSignal} />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="animate-fade-up fixed bottom-5 left-1/2 z-[60] -translate-x-1/2 rounded-xl border border-[#d9b675]/45 bg-[#1e1830]/95 px-5 py-3 text-sm font-medium text-[#ece8f2] shadow-xl shadow-black/40 whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

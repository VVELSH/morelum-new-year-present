/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {useEffect, useMemo, useRef, useState} from 'react';
import {Volume2, VolumeX, Menu, X} from 'lucide-react';
import {
  ARRIVAL_ISO_TOMSK,
  CERTIFICATES,
  ENVELOPES,
  ORNAMENTS,
  SCRATCH_CARDS,
  TREE_SLOTS,
} from './data/questContent';
import {
  type ChapterId,
  DEFAULT_PROGRESS,
  type ProgressAllowlists,
  type QuestProgress,
  STORAGE_KEY,
  WHEEL_REQUIRED_SPINS,
  computeKeyStatus,
  getCountdownParts,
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

const NAV_IDS = new Set<string>(NAV_ITEMS.map((item) => item.id));

function readChapterFromHash(): ChapterId {
  if (typeof window === 'undefined') return 'map';
  const raw = window.location.hash.replace(/^#\/?/, '').trim();
  return NAV_IDS.has(raw) ? (raw as ChapterId) : 'map';
}

const PROGRESS_ALLOWLISTS: ProgressAllowlists = {
  envelopeIds: ENVELOPES.map((e) => e.id),
  scratchIds: SCRATCH_CARDS.map((c) => c.id),
  certificateIds: CERTIFICATES.map((c) => c.id),
  ornamentIds: ORNAMENTS.map((o) => o.id),
  slotIds: TREE_SLOTS.map((s) => s.id),
};

function loadInitialProgress(): QuestProgress {
  let base = {...DEFAULT_PROGRESS};
  if (typeof window !== 'undefined') {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        base = sanitizeProgress(JSON.parse(saved), PROGRESS_ALLOWLISTS);
      }
    } catch {
      // ignore corrupted storage
    }
  }
  return base;
}

export default function App() {
  const [progress, setProgress] = useState<QuestProgress>(loadInitialProgress);
  const progressRef = useRef<QuestProgress>(progress);
  const [activeChapter, setActiveChapter] = useState<ChapterId>(() => readChapterFromHash());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [fireworkSignal, setFireworkSignal] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [chapterTransition, setChapterTransition] = useState<TransitionState | null>(null);
  const [arrivalPassed, setArrivalPassed] = useState<boolean>(
    () => getCountdownParts(ARRIVAL_ISO_TOMSK).arrived,
  );
  const headerRef = useRef<HTMLElement | null>(null);
  const mainRef = useRef<HTMLElement | null>(null);
  const transitionIdRef = useRef(0);
  const transitionTimersRef = useRef<{swap?: number; done?: number}>({});
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (arrivalPassed) return;
    const msLeft = getCountdownParts(ARRIVAL_ISO_TOMSK).totalMs;
    if (msLeft <= 0) {
      setArrivalPassed(true);
      return;
    }
    const timer = window.setTimeout(
      () => setArrivalPassed(getCountdownParts(ARRIVAL_ISO_TOMSK).arrived),
      Math.min(msLeft + 250, 2147483647),
    );
    return () => window.clearTimeout(timer);
  }, [arrivalPassed]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setMobileMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    progressRef.current = progress;
  }, [progress]);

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

  // Unlock Web Audio automatically on the first valid user gesture when sound is ON
  useEffect(() => {
    const unlock = (e: Event) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-sound-toggle="true"]')) return;
      soundEngine.unlockAndStartIfEnabled();
      if (soundEngine.isRunning()) {
        window.removeEventListener('click', unlock);
        window.removeEventListener('touchend', unlock);
        window.removeEventListener('keydown', unlock);
      }
    };
    window.addEventListener('click', unlock);
    window.addEventListener('touchend', unlock, {passive: true});
    window.addEventListener('keydown', unlock);
    return () => {
      window.removeEventListener('click', unlock);
      window.removeEventListener('touchend', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  const showToast = (message: string) => {
    setToast(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 3400);
  };

  useEffect(() => {
    const timers = transitionTimersRef.current;
    return () => {
      if (timers.swap !== undefined) window.clearTimeout(timers.swap);
      if (timers.done !== undefined) window.clearTimeout(timers.done);
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const navigate = (chapter: ChapterId, options?: {pushHistory?: boolean}) => {
    const pushHistory = options?.pushHistory !== false;
    setMobileMenuOpen(false);

    if (transitionTimersRef.current.swap !== undefined) {
      window.clearTimeout(transitionTimersRef.current.swap);
      transitionTimersRef.current.swap = undefined;
    }
    if (transitionTimersRef.current.done !== undefined) {
      window.clearTimeout(transitionTimersRef.current.done);
      transitionTimersRef.current.done = undefined;
    }

    if (chapter === activeChapter) {
      setChapterTransition(null);
      if (pushHistory && typeof window !== 'undefined') {
        const nextUrl =
          chapter === 'map'
            ? `${window.location.pathname}${window.location.search}`
            : `${window.location.pathname}${window.location.search}#${chapter}`;
        if (window.location.hash !== (chapter === 'map' ? '' : `#${chapter}`)) {
          window.history.replaceState({chapter}, '', nextUrl);
        }
      }
      window.scrollTo({top: 0, behavior: 'smooth'});
      return;
    }

    if (pushHistory && typeof window !== 'undefined') {
      const nextUrl =
        chapter === 'map'
          ? `${window.location.pathname}${window.location.search}`
          : `${window.location.pathname}${window.location.search}#${chapter}`;
      window.history.pushState({chapter}, '', nextUrl);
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
      transitionTimersRef.current.swap = undefined;
      setActiveChapter(chapter);
      window.scrollTo({top: 0, behavior: 'auto'});
      window.requestAnimationFrame(() => {
        mainRef.current?.focus({preventScroll: true});
      });
    }, 270);

    transitionTimersRef.current.done = window.setTimeout(() => {
      transitionTimersRef.current.done = undefined;
      setChapterTransition(null);
    }, 810);
  };

  const navigateRef = useRef(navigate);
  useEffect(() => {
    navigateRef.current = navigate;
  });

  useEffect(() => {
    const onPopState = () => {
      const target = readChapterFromHash();
      navigateRef.current(target, {pushHistory: false});
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const handleUnlock = () => {
    soundEngine.unlockAndStartIfEnabled();
    soundEngine.playChime('unlock');
    setProgress((prev) => ({...prev, unlocked: true}));
    setFireworkSignal((n) => n + 1);
  };

  const handleOpenEnvelope = (id: string) => {
    const curr = progressRef.current;
    if (curr.openedEnvelopes.includes(id)) return;
    const next = [...curr.openedEnvelopes, id];
    const nextProgress = {...curr, openedEnvelopes: next};
    progressRef.current = nextProgress;
    setProgress(nextProgress);
    if (next.length === ENVELOPES.length) {
      soundEngine.playChime('success');
      showToast('Получен ключ: Знак EMS для ёлки');
    }
  };

  const handleFinishArcade = (score: number, won: boolean) => {
    const curr = progressRef.current;
    const gainedNow = won && !curr.arcadeWon;
    const nextProgress = {
      ...curr,
      bestScore: Math.max(curr.bestScore, score),
      arcadeWon: curr.arcadeWon || won,
    };
    progressRef.current = nextProgress;
    setProgress(nextProgress);
    if (gainedNow) {
      showToast('Получен ключ: Мандарин в инее для ёлки');
    }
  };

  const handleRevealScratch = (id: string) => {
    const curr = progressRef.current;
    if (curr.scratchedCards.includes(id)) return;
    const next = [...curr.scratchedCards, id];
    const nextProgress = {...curr, scratchedCards: next};
    progressRef.current = nextProgress;
    setProgress(nextProgress);
    soundEngine.playChime('catch');
    if (next.length === SCRATCH_CARDS.length) {
      soundEngine.playChime('success');
      showToast('Получен ключ: Роза севера для ёлки');
    }
  };

  const handleWinCertificate = (id: string, silentAward: boolean = false) => {
    const curr = progressRef.current;
    if (!curr.unlocked) return;
    const nextSpins = curr.spinsUsed + 1;
    const nextWon = curr.wonCertificates.includes(id)
      ? curr.wonCertificates
      : [...curr.wonCertificates, id];
    const nextProgress = {...curr, spinsUsed: nextSpins, wonCertificates: nextWon};
    progressRef.current = nextProgress;
    setProgress(nextProgress);
    const unlockedKeyNow = curr.spinsUsed < WHEEL_REQUIRED_SPINS && nextSpins >= WHEEL_REQUIRED_SPINS;
    const cert = CERTIFICATES.find((c) => c.id === id);
    if (unlockedKeyNow) {
      soundEngine.playChime('success');
      showToast(
        silentAward && cert
          ? `Получен ключ «Корона» и сертификат: «${cert.shortTitle}»`
          : 'Получен ключ: Корона Династии для ёлки',
      );
    } else if (silentAward && cert) {
      showToast(`Выпал сертификат: «${cert.shortTitle}»`);
    }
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
    const curr = progressRef.current;
    const gainedNow = !curr.memoryWon;
    const nextBest = curr.memoryBestMoves > 0 ? Math.min(curr.memoryBestMoves, moves) : moves;
    const nextProgress = {...curr, memoryWon: true, memoryBestMoves: nextBest};
    progressRef.current = nextProgress;
    setProgress(nextProgress);
    if (gainedNow) {
      showToast('Получен ключ: Колокольчик для ёлки');
    }
  };

  const handleCompleteRoute = () => {
    const curr = progressRef.current;
    const gainedNow = !curr.routeWon;
    const nextProgress = {...curr, routeWon: true};
    progressRef.current = nextProgress;
    setProgress(nextProgress);
    if (gainedNow) {
      showToast('Получен ключ: Билет в Томск для ёлки');
    }
  };

  const handleFinishSort = (score: number, won: boolean) => {
    const curr = progressRef.current;
    const gainedNow = won && !curr.sortWon;
    const nextProgress = {
      ...curr,
      sortWon: curr.sortWon || won,
      sortBestScore: Math.max(curr.sortBestScore, score),
    };
    progressRef.current = nextProgress;
    setProgress(nextProgress);
    if (gainedNow) {
      showToast('Получен ключ: Кружка чая для ёлки');
    }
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

  const handleRemoveOrnament = (slotId: string) => {
    soundEngine.playChime('tick');
    setProgress((prev) => {
      const nextMap = {...prev.placedOrnaments};
      delete nextMap[slotId];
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

  const handleResetProgress = () => {
    if (transitionTimersRef.current.swap !== undefined) {
      window.clearTimeout(transitionTimersRef.current.swap);
      transitionTimersRef.current.swap = undefined;
    }
    if (transitionTimersRef.current.done !== undefined) {
      window.clearTimeout(transitionTimersRef.current.done);
      transitionTimersRef.current.done = undefined;
    }
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
    const fresh: QuestProgress = {...DEFAULT_PROGRESS, soundOn: progressRef.current.soundOn};
    progressRef.current = fresh;
    setProgress(fresh);
    setChapterTransition(null);
    setToast(null);
    setActiveChapter('map');
    setMobileMenuOpen(false);
    if (typeof window !== 'undefined' && window.location.hash) {
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
    }
    window.scrollTo({top: 0, behavior: 'auto'});
  };

  const triggerFireworks = () => {
    soundEngine.playChime('firework');
    setFireworkSignal((n) => n + 1);
  };

  const toggleSound = () => {
    const curr = progressRef.current;
    const next = !curr.soundOn;
    soundEngine.setEnabled(next);
    if (next) soundEngine.unlockAndStartIfEnabled();
    const nextProgress = {...curr, soundOn: next};
    progressRef.current = nextProgress;
    setProgress(nextProgress);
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
      <header
        ref={headerRef}
        className="fixed inset-x-0 top-0 z-30 border-b border-white/10 bg-[#0e1320]/96 pt-[env(safe-area-inset-top)] backdrop-blur-md"
      >
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-8 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:px-6">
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
                  aria-current={active ? 'page' : undefined}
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
              data-sound-toggle="true"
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
                    aria-current={activeChapter === item.id ? 'page' : undefined}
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

      <main
        ref={mainRef}
        tabIndex={-1}
        className="relative z-20 mx-auto max-w-6xl pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-[calc(3.5rem+env(safe-area-inset-top)+2rem)] focus:outline-none sm:px-6 sm:pt-[calc(3.5rem+env(safe-area-inset-top)+2.5rem)]"
      >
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
            arrivalPassed={arrivalPassed}
            onArrived={() => setArrivalPassed(true)}
            onNavigate={navigate}
            onResetProgress={handleResetProgress}
          />
        )}

        {activeChapter === 'envelopes' && (
          <EnvelopesChapter
            openedIds={progress.openedEnvelopes}
            arrivalPassed={arrivalPassed}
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
            arrivalPassed={arrivalPassed}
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
            arrivalPassed={arrivalPassed}
            onComplete={handleCompleteRoute}
            onNextChapter={() => navigate('sort')}
          />
        )}

        {activeChapter === 'sort' && (
          <SortChapter
            alreadyWon={progress.sortWon}
            bestScore={progress.sortBestScore}
            arrivalPassed={arrivalPassed}
            keyboardBlocked={mobileMenuOpen}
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
            arrivalPassed={arrivalPassed}
            onPlaceOrnament={handlePlaceOrnament}
            onRemoveOrnament={handleRemoveOrnament}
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
          className="animate-fade-up fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-1/2 z-[60] max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-xl border border-[#d9b675]/45 bg-[#1e1830]/95 px-5 py-3 text-center text-sm font-medium leading-snug text-[#ece8f2] shadow-xl shadow-black/40"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

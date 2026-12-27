import {type FormEvent, useEffect, useMemo, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {Sparkles, Lock, RotateCcw, ArrowRight, Wand2, Copy, Download, Share2, X} from 'lucide-react';
import {
  ASSETS,
  getLetterParagraphs,
  ORNAMENTS,
  type OrnamentDef,
  TREE_SLOTS,
} from '../data/questContent';
import {type ChapterId, type KeyStatus} from '../utils/questLogic';
import {downloadKeepsakeCard, renderKeepsakeCard} from '../utils/keepsakeCard';
import {copyText} from '../utils/clipboard';
import {isInAppBrowser, prefersImagePreviewModal} from '../utils/browser';

const MIN_ORNAMENTS_FOR_LETTER = 3;

const SLOT_LABELS: Record<string, string> = {
  top: 'верхушку ёлки',
  s1: 'верхнюю левую ветку',
  s2: 'верхнюю правую ветку',
  s3: 'среднюю левую ветку',
  s4: 'среднюю ветку слева от центра',
  s5: 'среднюю ветку справа от центра',
  s6: 'среднюю правую ветку',
  s7: 'нижнюю левую ветку',
  s8: 'нижнюю ветку слева от центра',
  s9: 'нижнюю ветку справа от центра',
  s10: 'нижнюю правую ветку',
};

const GARLAND_BULBS: Array<{x: number; y: number; color: string}> = [
  {x: 164, y: 141, color: '#f3d48c'},
  {x: 200, y: 148, color: '#e89ba6'},
  {x: 236, y: 141, color: '#f3d48c'},
  {x: 138, y: 226, color: '#e89ba6'},
  {x: 170, y: 236, color: '#f3d48c'},
  {x: 202, y: 238, color: '#9cc0e6'},
  {x: 234, y: 234, color: '#f3d48c'},
  {x: 264, y: 224, color: '#e89ba6'},
  {x: 122, y: 318, color: '#f3d48c'},
  {x: 158, y: 326, color: '#9cc0e6'},
  {x: 200, y: 330, color: '#e89ba6'},
  {x: 242, y: 325, color: '#f3d48c'},
  {x: 280, y: 314, color: '#9cc0e6'},
];

interface OrnamentGraphicProps {
  ornament: OrnamentDef;
  size: number;
}

function OrnamentSvg({ornament, size}: OrnamentGraphicProps) {
  const half = size / 2;
  if (ornament.kind === 'puppy' || ornament.kind === 'kitten') {
    const imgSrc = ornament.kind === 'puppy' ? ASSETS.puppy : ASSETS.kitten;
    return (
      <g>
        <defs>
          <clipPath id={`clip-${ornament.id}-${size}`}>
            <circle cx={0} cy={0} r={half - 2} />
          </clipPath>
        </defs>
        <circle cx={0} cy={0} r={half} fill="#141122" stroke="#d9b675" strokeWidth="2" />
        <image
          href={imgSrc}
          x={-half + 1}
          y={-half + 1}
          width={size - 2}
          height={size - 2}
          clipPath={`url(#clip-${ornament.id}-${size})`}
          preserveAspectRatio="xMidYMid slice"
        />
      </g>
    );
  }

  if (ornament.kind === 'star') {
    return (
      <polygon
        points="0,-20 5.5,-6.5 20,-6 9,3.5 12.5,18 0,9.5 -12.5,18 -9,3.5 -20,-6 -5.5,-6.5"
        fill="#e6c886"
        stroke="#fff3d6"
        strokeWidth="1.2"
      />
    );
  }

  return (
    <g>
      <circle cx={0} cy={0} r={half - 1} fill={ornament.color} stroke="#ece8f2" strokeWidth="1.4" />
      {ornament.kind === 'emblem' && (
        <g fill="#f2ead9">
          <rect x="-2.5" y="-8" width="5" height="16" rx="1" />
          <rect x="-8" y="-2.5" width="16" height="5" rx="1" />
        </g>
      )}
      {ornament.kind === 'mandarin' && (
        <g>
          <ellipse cx="4" cy="-12" rx="6" ry="3" fill="#6d9c63" transform="rotate(-20 4 -12)" />
          <circle cx="-4" cy="-4" r="3" fill="rgba(255,232,194,0.4)" />
        </g>
      )}
      {ornament.kind === 'rose' && (
        <circle cx="0" cy="0" r={half * 0.42} fill="#e8b8c5" opacity="0.85" />
      )}
      {ornament.kind === 'crown' && (
        <path
          d="M-9,5 L-9,-5 L-4,0 L0,-7 L4,0 L9,-5 L9,5 Z"
          fill="#2d1e15"
        />
      )}
      {ornament.kind === 'bell' && (
        <g>
          <path
            d="M-7,5 L-6,-2 C-6,-6 -3,-9 0,-9 C3,-9 6,-6 6,-2 L7,5 Z"
            fill="#f2dfa8"
          />
          <circle cx="0" cy="7" r="2.2" fill="#2d1e15" />
        </g>
      )}
      {ornament.kind === 'ticket' && (
        <g>
          <rect x="-9" y="-6" width="18" height="12" rx="2" fill="#f3e6c8" />
          <line x1="-5" y1="-2" x2="5" y2="-2" stroke="#3d5c78" strokeWidth="1.6" />
          <line x1="-5" y1="2" x2="3" y2="2" stroke="#a63a4b" strokeWidth="1.6" />
        </g>
      )}
      {ornament.kind === 'mug' && (
        <g>
          <rect x="-6" y="-4" width="11" height="11" rx="2" fill="#f2ead9" />
          <path d="M5,-2 C9,-2 9,4 5,4" fill="none" stroke="#f2ead9" strokeWidth="1.8" />
          <line x1="-2" y1="-8" x2="-2" y2="-6" stroke="#f2ead9" strokeWidth="1.3" strokeLinecap="round" />
          <line x1="2" y1="-9" x2="2" y2="-6" stroke="#f2ead9" strokeWidth="1.3" strokeLinecap="round" />
        </g>
      )}
      {ornament.kind === 'vinyl' && (
        <g>
          <circle cx="0" cy="0" r={half * 0.65} fill="none" stroke="rgba(236,232,242,0.35)" strokeWidth="1" />
          <circle cx="0" cy="0" r={half * 0.28} fill="#d9b675" />
        </g>
      )}
    </g>
  );
}

interface FinaleChapterProps {
  keyStatus: KeyStatus;
  placedOrnaments: Record<string, string>;
  wishText: string;
  wonCertificateIds: string[];
  arrivalPassed: boolean;
  onPlaceOrnament: (slotId: string, ornamentId: string) => void;
  onRemoveOrnament: (slotId: string) => void;
  onAutoDecorate: (placements: Record<string, string>) => void;
  onClearTree: () => void;
  onSaveWish: (wish: string) => void;
  onFireworks: () => void;
  onNavigate: (chapter: ChapterId) => void;
}

export function FinaleChapter({
  keyStatus,
  placedOrnaments,
  wishText,
  wonCertificateIds,
  arrivalPassed,
  onPlaceOrnament,
  onRemoveOrnament,
  onAutoDecorate,
  onClearTree,
  onSaveWish,
  onFireworks,
  onNavigate,
}: FinaleChapterProps) {
  const [selectedOrnamentId, setSelectedOrnamentId] = useState<string | null>(null);
  const [draftWish, setDraftWish] = useState(wishText);
  const [wishSavedNotice, setWishSavedNotice] = useState(false);
  const [wishCopyStatus, setWishCopyStatus] = useState<'idle' | 'ok' | 'fail'>('idle');
  const [cardSaved, setCardSaved] = useState(false);
  const [cardError, setCardError] = useState<string | null>(null);
  const [cardPreviewUrl, setCardPreviewUrl] = useState<string | null>(null);
  const [cardBlob, setCardBlob] = useState<Blob | null>(null);
  const [cardBlobUrl, setCardBlobUrl] = useState<string | null>(null);
  const [cardGenerating, setCardGenerating] = useState(false);
  const [confirmAuto, setConfirmAuto] = useState(false);
  const inAppWebView = useMemo(() => isInAppBrowser(), []);
  const copyTimerRef = useRef<number | null>(null);
  const cardTimerRef = useRef<number | null>(null);
  const wishTimerRef = useRef<number | null>(null);
  const previewDialogRef = useRef<HTMLDivElement | null>(null);
  const saveCardBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!cardBlob) {
      setCardBlobUrl(null);
      return;
    }
    const url = URL.createObjectURL(cardBlob);
    setCardBlobUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [cardBlob]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      if (cardTimerRef.current !== null) window.clearTimeout(cardTimerRef.current);
      if (wishTimerRef.current !== null) window.clearTimeout(wishTimerRef.current);
    };
  }, []);

  const closeCardPreview = () => {
    setCardPreviewUrl(null);
    window.requestAnimationFrame(() => {
      saveCardBtnRef.current?.focus();
    });
  };

  useEffect(() => {
    if (!cardPreviewUrl) return;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    const dialogEl = previewDialogRef.current;
    if (dialogEl) {
      const firstFocusable = dialogEl.querySelector<HTMLElement>('button:not([disabled]), a[href]');
      firstFocusable?.focus();
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeCardPreview();
        return;
      }
      if (e.key === 'Tab' && previewDialogRef.current) {
        const focusables = Array.from(
          previewDialogRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), a[href]'),
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [cardPreviewUrl]);

  const isOrnamentUnlocked = (orn: OrnamentDef): boolean => {
    if (!orn.requiredKey) return true;
    return keyStatus[orn.requiredKey];
  };

  const placedIds = new Set(Object.values(placedOrnaments));
  const placedCount = Object.keys(placedOrnaments).length;
  const lightsOn = placedCount >= MIN_ORNAMENTS_FOR_LETTER;
  const letterUnlocked = keyStatus.allCollected && lightsOn;
  const hasEmptySlot = TREE_SLOTS.some((s) => !placedOrnaments[s.id]);
  const hasUnplacedUnlocked = ORNAMENTS.some((o) => isOrnamentUnlocked(o) && !placedIds.has(o.id));
  const canFillRemaining = placedCount > 0 && hasEmptySlot && hasUnplacedUnlocked;

  const runAutoDecorate = () => {
    const unlocked = ORNAMENTS.filter(isOrnamentUnlocked);
    const nextMap: Record<string, string> = {};
    const star = unlocked.find((o) => o.kind === 'star');
    const rest = unlocked.filter((o) => o.id !== star?.id);
    if (star) {
      nextMap.top = star.id;
    }
    const bodySlots = TREE_SLOTS.filter((s) => !s.isTop);
    rest.forEach((orn, i) => {
      if (bodySlots[i]) nextMap[bodySlots[i].id] = orn.id;
    });
    setConfirmAuto(false);
    setSelectedOrnamentId(null);
    onAutoDecorate(nextMap);
    onFireworks();
  };

  const fillRemainingOrnaments = () => {
    const nextMap: Record<string, string> = {...placedOrnaments};
    const used = new Set(Object.values(nextMap));
    const available = ORNAMENTS.filter((o) => isOrnamentUnlocked(o) && !used.has(o.id));
    if (!nextMap.top) {
      const starIdx = available.findIndex((o) => o.kind === 'star');
      if (starIdx !== -1) {
        nextMap.top = available[starIdx].id;
        available.splice(starIdx, 1);
      }
    }
    const emptySlots = TREE_SLOTS.filter((s) => !nextMap[s.id]);
    emptySlots.forEach((slot, i) => {
      if (available[i]) nextMap[slot.id] = available[i].id;
    });
    setConfirmAuto(false);
    setSelectedOrnamentId(null);
    onAutoDecorate(nextMap);
    onFireworks();
  };

  const handleAutoDecorateClick = () => {
    if (canFillRemaining) {
      fillRemainingOrnaments();
      return;
    }
    if (placedCount > 0 && !confirmAuto) {
      setConfirmAuto(true);
      return;
    }
    runAutoDecorate();
  };

  const handleCopyWish = async () => {
    if (!wishText) return;
    const ok = await copyText(`Тоша, моё желание на 2027 год: «${wishText}»`);
    setWishCopyStatus(ok ? 'ok' : 'fail');
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setWishCopyStatus('idle'), 1800);
  };

  const handleDownloadCard = async () => {
    if (cardGenerating) return;
    setCardGenerating(true);
    setCardError(null);
    try {
      const trimmedDraft = draftWish.trim();
      const effectiveWish = trimmedDraft || wishText;
      if (trimmedDraft && trimmedDraft !== wishText) {
        onSaveWish(trimmedDraft);
      }
      const usePreviewOnly = prefersImagePreviewModal();
      const input = {
        placedOrnaments,
        wishText: effectiveWish,
        wonCertificateIds,
        keysCount: keyStatus.count,
        keysTotal: keyStatus.total,
        arrivalPassed,
      };
      if (usePreviewOnly) {
        const rendered = await renderKeepsakeCard(input);
        setCardSaved(false);
        setCardBlob(rendered.blob);
        setCardPreviewUrl(rendered.dataUrl);
      } else {
        const result = await downloadKeepsakeCard(input);
        setCardSaved(result.downloaded);
        setCardBlob(result.blob);
        if (!result.downloaded) {
          setCardPreviewUrl(result.dataUrl);
        }
      }
      if (cardTimerRef.current !== null) window.clearTimeout(cardTimerRef.current);
      cardTimerRef.current = window.setTimeout(() => setCardSaved(false), 2200);
    } catch {
      setCardError('Не вышло собрать открытку. Попробуй ещё раз.');
    } finally {
      setCardGenerating(false);
    }
  };

  const canShareFile = useMemo(() => {
    if (
      !cardBlob ||
      typeof navigator === 'undefined' ||
      typeof navigator.canShare !== 'function' ||
      typeof File === 'undefined'
    ) {
      return false;
    }
    try {
      return navigator.canShare({
        files: [new File([cardBlob], 'arkhiv-ems-otkrytka-2027.png', {type: 'image/png'})],
      });
    } catch {
      return false;
    }
  }, [cardBlob]);

  const handleShareCard = async () => {
    if (!cardBlob) return;
    try {
      const file = new File([cardBlob], 'arkhiv-ems-otkrytka-2027.png', {type: 'image/png'});
      await navigator.share({files: [file], title: 'Открытка · Архив EMS'});
    } catch {
      // user cancelled or share unavailable
    }
  };

  const handleSaveWish = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = draftWish.trim();
    if (!cleaned) return;
    onSaveWish(cleaned);
    onFireworks();
    setWishSavedNotice(true);
    if (wishTimerRef.current !== null) window.clearTimeout(wishTimerRef.current);
    wishTimerRef.current = window.setTimeout(() => setWishSavedNotice(false), 2600);
  };

  const handleSlotClick = (slotId: string) => {
    const occupied = Boolean(placedOrnaments[slotId]);
    if (selectedOrnamentId) {
      onPlaceOrnament(slotId, selectedOrnamentId);
      setSelectedOrnamentId(null);
      return;
    }
    if (occupied) {
      onRemoveOrnament(slotId);
      return;
    }
    // Quick convenience: prefer star on top slot, otherwise first unplaced ornament
    if (slotId === 'top') {
      const star = ORNAMENTS.find(
        (o) => o.kind === 'star' && isOrnamentUnlocked(o) && !placedIds.has(o.id),
      );
      if (star) {
        onPlaceOrnament(slotId, star.id);
        return;
      }
    }
    const next = ORNAMENTS.find((o) => isOrnamentUnlocked(o) && !placedIds.has(o.id));
    if (next) {
      onPlaceOrnament(slotId, next.id);
    }
  };

  const missingChapters: Array<{id: ChapterId; label: string; done: boolean}> = [
    {id: 'envelopes', label: 'Конверты', done: keyStatus.envelopes},
    {id: 'arcade', label: 'Аркада', done: keyStatus.arcade},
    {id: 'scratch', label: 'Скретч', done: keyStatus.scratch},
    {id: 'wheel', label: 'Колесо', done: keyStatus.wheel},
    {id: 'memory', label: 'Мемори', done: keyStatus.memory},
    {id: 'route', label: 'Дорога', done: keyStatus.route},
    {id: 'sort', label: 'Вечер', done: keyStatus.sort},
  ];

  return (
    <section className="space-y-10 pb-20 animate-fade-up">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs text-[#d9b675]">
            Финал · ключей собрано: {keyStatus.count}/{keyStatus.total}
          </p>
          <h1 className="mt-2 text-4xl font-semibold text-[#ece8f2] sm:text-5xl">
            Ёлка желаний и письмо
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#a8a2bc]">
            Выбери игрушку <span className="lg:hidden">снизу</span>
            <span className="hidden lg:inline">справа</span> и нажми на свободный огонёк на ёлке.
            Нажми на занятую игрушку без выбора в коробке, чтобы снять её.
          </p>
        </div>

        <div className="flex w-full flex-col items-start gap-1.5 sm:w-auto sm:items-end">
          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:items-center">
            <button
              ref={saveCardBtnRef}
              type="button"
              onClick={handleDownloadCard}
              disabled={cardGenerating}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl border border-[#d9b675]/45 px-3 py-2.5 text-xs font-medium text-[#d9b675] transition-colors hover:bg-[#d9b675]/10 disabled:opacity-60 whitespace-nowrap sm:px-4 sm:text-sm"
            >
              <Download aria-hidden="true" className="h-4 w-4 shrink-0" />
              {cardGenerating
                ? 'Собираю...'
                : cardSaved
                  ? 'Скачана'
                  : 'Открытка'}
            </button>
            <button
              type="button"
              onClick={onFireworks}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#a63a4b] px-3 py-2.5 text-xs font-semibold text-[#f8f5fb] transition-colors hover:bg-[#bd4659] whitespace-nowrap sm:px-5 sm:text-sm"
            >
              <Sparkles aria-hidden="true" className="h-4 w-4 shrink-0" />
              Салют
            </button>
          </div>
          {cardError && (
            <p role="alert" className="text-xs text-[#e08b97]">
              {cardError}
            </p>
          )}
        </div>
      </div>

      {!keyStatus.allCollected && (
        <div className="surface-card flex flex-col gap-3 rounded-2xl p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Lock aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#d9b675]" />
            <p className="text-sm text-[#c6c0d8]">
              Не все ключи ещё собраны, но ёлку уже можно начать наряжать. Остальные игрушки и
              письмо откроются после оставшихся частей.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {missingChapters
              .filter((c) => !c.done)
              .map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onNavigate(c.id)}
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[#d9b675]/40 px-3 py-1 text-xs font-medium text-[#d9b675] hover:bg-[#d9b675]/10 whitespace-nowrap"
                >
                  {c.label}
                  <ArrowRight aria-hidden="true" className="h-3 w-3" />
                </button>
              ))}
          </div>
        </div>
      )}

      {/* Interactive Tree & Ornament Shelf */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="surface-card relative overflow-hidden rounded-2xl p-4 sm:p-6 lg:col-span-7">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0e1320]/55 via-[#181526]/72 to-[#0e1320]/92"
          />

          <div className="relative z-10 flex flex-col items-center">
            <svg
              viewBox="0 0 400 410"
              className="h-auto w-full max-w-[400px]"
              role="group"
              aria-label="Интерактивная новогодняя ёлка с местами для одиннадцати игрушек"
            >
              <defs>
                <radialGradient id="tree-soft-glow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#d9b675" stopOpacity="0.18" />
                  <stop offset="55%" stopColor="#d9b675" stopOpacity="0.06" />
                  <stop offset="100%" stopColor="#d9b675" stopOpacity="0" />
                </radialGradient>
              </defs>
              {/* Soft glow behind tree */}
              <ellipse cx="200" cy="220" rx="150" ry="175" fill="url(#tree-soft-glow)" />
              {/* Trunk */}
              <rect x="180" y="340" width="40" height="44" rx="6" fill="#3a2822" />
              {/* Snow mound */}
              <ellipse cx="200" cy="384" rx="120" ry="18" fill="rgba(232, 228, 244, 0.14)" />

              {/* Layered pine tree */}
              <polygon points="200,46 124,148 276,148" fill="#1d3a37" stroke="#2c534f" strokeWidth="1.5" />
              <polygon points="200,104 98,236 302,236" fill="#183230" stroke="#284c49" strokeWidth="1.5" />
              <polygon points="200,174 72,344 328,344" fill="#142b29" stroke="#234542" strokeWidth="1.5" />

              {/* Warm garland strings */}
              <path
                d="M148 134 Q200 158 252 136"
                fill="none"
                stroke="#d9b675"
                strokeWidth="1.6"
                strokeDasharray="4 7"
                opacity={lightsOn ? 0.95 : 0.45}
              />
              <path
                d="M118 220 Q200 250 282 216"
                fill="none"
                stroke="#d9b675"
                strokeWidth="1.8"
                strokeDasharray="4 8"
                opacity={lightsOn ? 0.95 : 0.45}
              />
              <path
                d="M96 310 Q200 342 304 304"
                fill="none"
                stroke="#d9b675"
                strokeWidth="2"
                strokeDasharray="4 9"
                opacity={lightsOn ? 0.95 : 0.45}
              />
              {lightsOn &&
                GARLAND_BULBS.map((bulb, i) => (
                  <g key={i}>
                    <circle cx={bulb.x} cy={bulb.y} r="6.5" fill={bulb.color} opacity="0.24" />
                    <circle cx={bulb.x} cy={bulb.y} r="2.7" fill={bulb.color} />
                  </g>
                ))}

              {/* Ornament slots */}
              {TREE_SLOTS.map((slot) => {
                const placedOrnId = placedOrnaments[slot.id];
                const placedOrn = ORNAMENTS.find((o) => o.id === placedOrnId);
                return (
                  <g
                    key={slot.id}
                    transform={`translate(${slot.x}, ${slot.y})`}
                    role="button"
                    tabIndex={0}
                    aria-label={
                      placedOrn
                        ? selectedOrnamentId
                          ? `Заменить игрушку ${placedOrn.label}`
                          : `Снять игрушку ${placedOrn.label}`
                        : `Повесить игрушку на ${SLOT_LABELS[slot.id] ?? 'ветку ёлки'}`
                    }
                    onClick={() => handleSlotClick(slot.id)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const ornId = e.dataTransfer.getData('text/plain');
                      const orn = ORNAMENTS.find((o) => o.id === ornId);
                      if (orn && isOrnamentUnlocked(orn)) {
                        onPlaceOrnament(slot.id, ornId);
                        setSelectedOrnamentId(null);
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSlotClick(slot.id);
                      }
                    }}
                    className="group cursor-pointer focus:outline-none focus-visible:outline-none"
                  >
                    <circle
                      r={slot.isTop ? 24 : 21}
                      fill="none"
                      stroke="#d9b675"
                      strokeWidth="1.5"
                      strokeDasharray="3 3"
                      className="opacity-0 transition-opacity group-focus-visible:opacity-90"
                    />
                    {placedOrn ? (
                      <OrnamentSvg ornament={placedOrn} size={slot.isTop ? 40 : 36} />
                    ) : (
                      <g>
                        <circle
                          r={slot.isTop ? 16 : 13}
                          fill={selectedOrnamentId ? 'rgba(217, 182, 117, 0.28)' : 'rgba(217, 182, 117, 0.14)'}
                          stroke="#d9b675"
                          strokeWidth="1.4"
                          strokeDasharray="3 3"
                        />
                        <circle r="3" fill="#d9b675" />
                      </g>
                    )}
                  </g>
                );
              })}
            </svg>

            {wishText && (
              <div className="mt-4 max-w-sm rounded-xl border border-[#d9b675]/40 bg-[#1a1529]/92 px-4 py-3 text-center">
                <p className="font-mono text-[10px] tracking-[0.12em] text-[#d9b675]">
                  Желание на 2027 год
                </p>
                <p className="mt-1 text-sm italic text-[#ece8f2]">«{wishText}»</p>
                <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyWish}
                    className="inline-flex min-h-[30px] items-center gap-1.5 rounded-lg border border-white/15 px-2.5 py-1 text-[11px] text-[#c6c0d8] transition-colors hover:border-[#d9b675]/45 hover:text-[#ece8f2]"
                  >
                    <Copy aria-hidden="true" className="h-3 w-3" />
                    {wishCopyStatus === 'ok'
                      ? 'Скопировано для Тоши'
                      : wishCopyStatus === 'fail'
                        ? 'Не вышло скопировать'
                        : 'Скопировать для Тоши'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSaveWish('');
                      setDraftWish('');
                      setWishSavedNotice(false);
                    }}
                    className="inline-flex min-h-[30px] items-center rounded-lg px-2 py-1 text-[11px] text-[#9e98b4] transition-colors hover:text-[#ece8f2]"
                  >
                    Убрать
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-5 lg:col-span-5">
          {/* Ornament tray */}
          <div className="surface-card rounded-2xl p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-semibold text-[#ece8f2] whitespace-nowrap xl:text-2xl">
                Коробка с игрушками
              </h2>
              <div className="flex shrink-0 items-center gap-2">
                {confirmAuto ? (
                  <div className="inline-flex items-center gap-2 rounded-lg border border-[#d9b675]/45 bg-[#191529] px-2.5 py-1 text-[11px]">
                    <span className="text-[#c6c0d8]">Заменить?</span>
                    <button
                      type="button"
                      onClick={runAutoDecorate}
                      className="font-semibold text-[#d9b675] hover:underline"
                    >
                      Да
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmAuto(false)}
                      className="text-[#9e98b4] hover:text-[#ece8f2]"
                    >
                      Нет
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleAutoDecorateClick}
                    className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-[#d9b675]/35 px-2.5 text-xs font-medium text-[#d9b675] hover:bg-[#d9b675]/10"
                  >
                    <Wand2 aria-hidden="true" className="h-3.5 w-3.5" />
                    {canFillRemaining ? 'Доукрасить' : 'Нарядить'}
                  </button>
                )}
                {placedCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmAuto(false);
                      onClearTree();
                    }}
                    className="inline-flex min-h-[32px] items-center gap-1 text-xs text-[#9e98b4] hover:text-[#ece8f2]"
                  >
                    <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
                    Снять все
                  </button>
                )}
              </div>
            </div>
            <p className="mt-1 text-xs text-[#a8a2bc]">
              Нажми на игрушку, потом на кружок на ёлке. Повторный клик по игрушке на ёлке снимет её.
            </p>

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              {ORNAMENTS.map((orn) => {
                const unlocked = isOrnamentUnlocked(orn);
                const placed = placedIds.has(orn.id);
                const selected = selectedOrnamentId === orn.id;

                return (
                  <button
                    key={orn.id}
                    type="button"
                    disabled={!unlocked}
                    draggable={unlocked}
                    onDragStart={(e) => {
                      e.dataTransfer.setData('text/plain', orn.id);
                      setSelectedOrnamentId(orn.id);
                    }}
                    onClick={() => setSelectedOrnamentId(selected ? null : orn.id)}
                    className={`flex min-h-[60px] items-center gap-2.5 rounded-xl border p-2.5 text-left transition-colors ${
                      orn.kind === 'star' ? 'col-span-2 justify-center' : ''
                    } ${
                      !unlocked
                        ? 'cursor-not-allowed border-white/8 bg-[#12101e] opacity-45'
                        : selected
                          ? 'border-[#d9b675] bg-[#2a2142]'
                          : placed
                            ? 'border-[#d9b675]/35 bg-[#1b172c]'
                            : 'border-white/12 bg-[#1e1830] hover:border-[#d9b675]/50'
                    }`}
                  >
                    <svg width="32" height="32" viewBox="-20 -20 40 40" className="shrink-0">
                      <OrnamentSvg ornament={orn} size={34} />
                    </svg>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold leading-snug text-[#ece8f2]">{orn.label}</p>
                      <p className="mt-0.5 text-[11px] leading-snug text-[#9e98b4]">
                        {!unlocked ? 'Нужен ключ' : placed ? 'На ёлке' : orn.caption}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Wish form */}
          <form onSubmit={handleSaveWish} className="surface-card rounded-2xl p-5 sm:p-6">
            <label htmlFor="wish-2027" className="block text-xl font-semibold text-[#ece8f2]">
              Загадай желание на 2027 год
            </label>
            <p className="mt-1 text-xs text-[#a8a2bc]">
              Оно появится на бирке под ёлкой и сохранится здесь.
            </p>
            <textarea
              id="wish-2027"
              rows={2}
              maxLength={140}
              value={draftWish}
              onChange={(e) => setDraftWish(e.target.value)}
              placeholder="Например, меньше поездок и больше вечеров в одном городе..."
              className="mt-3 w-full resize-none rounded-xl border border-white/15 bg-[#120f1e] p-3 text-base text-[#ece8f2] placeholder-[#6c6782] focus:border-[#d9b675]/60 focus:outline-none sm:text-sm"
            />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  type="submit"
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#a63a4b] px-4 py-2 text-sm font-semibold text-[#f8f5fb] transition-colors hover:bg-[#bd4659]"
                >
                  Повесить желание
                </button>
                <span className="font-mono text-[11px] text-[#847e9a] tabular-nums">
                  {draftWish.length}/140
                </span>
              </div>
              {wishSavedNotice && (
                <span className="text-xs text-[#d9b675]">Сохранено и запущен салют</span>
              )}
            </div>
          </form>
        </div>
      </div>

      {/* Anton's genuine letter */}
      <article className="mx-auto max-w-3xl rounded-2xl border border-white/14 bg-[#161326]/96 p-7 sm:p-11">
        <p className="font-mono text-xs tracking-[0.14em] text-[#d9b675]">
          Личное письмо · декабрь 2026
        </p>
        <h2 className="mt-2 text-3xl font-semibold text-[#ece8f2] sm:text-4xl">
          Для Ани от Тоши
        </h2>
        <div className="my-6 h-px bg-white/10" />

        {letterUnlocked ? (
          <div className="space-y-4 text-[15px] leading-[1.78] text-[#dfd9ec] sm:text-base">
            {getLetterParagraphs(arrivalPassed).map((text, index) => (
              <p key={index}>{text}</p>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-white/10 bg-[#141122] p-6 text-center">
            <Lock aria-hidden="true" className="mx-auto h-5 w-5 text-[#d9b675]" />
            {!keyStatus.allCollected ? (
              <p className="mt-3 text-sm leading-relaxed text-[#b8b2ca]">
                Письмо откроется, когда соберёшь все семь ключей (сейчас {keyStatus.count} из{' '}
                {keyStatus.total}) и повесишь хотя бы {MIN_ORNAMENTS_FOR_LETTER} игрушки на ёлку.
              </p>
            ) : (
              <div className="mt-3 space-y-3">
                <p className="text-sm leading-relaxed text-[#b8b2ca]">
                  Все семь ключей собраны. Повесь на ёлку хотя бы {MIN_ORNAMENTS_FOR_LETTER} игрушки
                  (сейчас {placedCount} из {MIN_ORNAMENTS_FOR_LETTER}), чтобы зажглись гирлянды и
                  открылось письмо.
                </p>
                <button
                  type="button"
                  onClick={placedCount > 0 ? fillRemainingOrnaments : runAutoDecorate}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#a63a4b] px-4 py-2 text-sm font-semibold text-[#f8f5fb] transition-colors hover:bg-[#bd4659]"
                >
                  <Wand2 aria-hidden="true" className="h-4 w-4" />
                  {placedCount > 0 ? 'Доукрасить ёлку' : 'Нарядить ёлку красиво'}
                </button>
              </div>
            )}
          </div>
        )}
      </article>

      {cardPreviewUrl &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Предпросмотр открытки"
            className="fixed inset-0 z-[70] flex items-center justify-center overscroll-contain bg-black/85 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] backdrop-blur-[2px]"
          >
            <div aria-hidden="true" className="absolute inset-0 touch-none" onClick={closeCardPreview} />
            <div
              ref={previewDialogRef}
              onClick={(e) => e.stopPropagation()}
              className="surface-elevated modal-scroll relative z-10 max-h-full w-full max-w-md overflow-y-auto rounded-2xl p-4 text-center shadow-2xl"
            >
              <button
                type="button"
                onClick={closeCardPreview}
                aria-label="Закрыть предпросмотр"
                className="absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-[#120f1e]/90 text-[#ece8f2]"
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </button>
              <p className="mb-3 pr-10 text-xs leading-relaxed text-[#c6c0d8]">
                {inAppWebView
                  ? 'Зажми открытку пальцем, чтобы сохранить фото, или нажми «Поделиться».'
                  : 'Если открытка не скачалась сама, зажми картинку пальцем и выбери «Сохранить фото».'}
              </p>
              <img
                src={cardPreviewUrl}
                alt="Новогодняя открытка с твоей ёлкой и желанием"
                className="mx-auto w-full rounded-xl border border-[#d9b675]/35"
              />
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                {canShareFile && (
                  <button
                    type="button"
                    onClick={handleShareCard}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#d9b675]/45 px-4 py-2 text-sm font-medium text-[#d9b675] hover:bg-[#d9b675]/10"
                  >
                    <Share2 aria-hidden="true" className="h-4 w-4" />
                    Поделиться
                  </button>
                )}
                {!inAppWebView && (
                  <a
                    href={cardBlobUrl ?? cardPreviewUrl}
                    download="arkhiv-ems-otkrytka-2027.png"
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#a63a4b] px-5 py-2 text-sm font-semibold text-[#f8f5fb] hover:bg-[#bd4659]"
                  >
                    <Download aria-hidden="true" className="h-4 w-4" />
                    Скачать PNG
                  </a>
                )}
              </div>
            </div>
          </div>,
          document.body,
        )}
    </section>
  );
}

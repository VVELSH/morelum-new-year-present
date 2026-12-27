import {useEffect, useRef, useState} from 'react';
import {Check, ArrowRight, ArrowUp, RotateCw, Copy} from 'lucide-react';
import {CERTIFICATES, type CertificateItem} from '../data/questContent';
import {
  WHEEL_REQUIRED_SPINS,
  computeWheelTargetRotation,
  pickNextCertificateIndex,
} from '../utils/questLogic';
import {soundEngine} from '../utils/soundEngine';
import {copyText} from '../utils/clipboard';

const SLICE_COLORS = [
  '#251f3c',
  '#3a2237',
  '#1d2740',
  '#452432',
  '#2b2244',
  '#36243d',
  '#202b47',
  '#4a2634',
  '#2e2545',
];

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeSlice(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y} Z`;
}

interface WheelChapterProps {
  wonIds: string[];
  usedIds: string[];
  spinsUsed: number;
  arrivalPassed: boolean;
  onWinCertificate: (id: string, silentAward?: boolean) => void;
  onToggleUsed: (id: string) => void;
  onNextChapter: () => void;
}

export function WheelChapter({
  wonIds,
  usedIds,
  spinsUsed,
  arrivalPassed,
  onWinCertificate,
  onToggleUsed,
  onNextChapter,
}: WheelChapterProps) {
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [latestWin, setLatestWin] = useState<CertificateItem | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copyFailedId, setCopyFailedId] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const pendingPrizeRef = useRef<CertificateItem | null>(null);
  const wheelCardRef = useRef<HTMLDivElement | null>(null);
  const onWinRef = useRef(onWinCertificate);

  useEffect(() => {
    onWinRef.current = onWinCertificate;
  }, [onWinCertificate]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      if (pendingPrizeRef.current) {
        onWinRef.current(pendingPrizeRef.current.id, true);
        pendingPrizeRef.current = null;
      }
    };
  }, []);

  const getCertificateDesc = (cert: CertificateItem): string => {
    if (cert.id === 'cert-hugs' && arrivalPassed) {
      return 'Действует в любой момент встречи в Томске, без ограничения по времени.';
    }
    return cert.description;
  };

  const flashCopyState = (id: string, ok: boolean) => {
    if (ok) {
      setCopiedId(id);
      setCopyFailedId(null);
    } else {
      setCopyFailedId(id);
      setCopiedId(null);
    }
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedId(null);
      setCopyFailedId(null);
    }, 1800);
  };

  const handleCopyCoupon = async (cert: CertificateItem) => {
    const text = `Тоша, активирую сертификат «${cert.title}» (${cert.code}).`;
    const ok = await copyText(text);
    flashCopyState(cert.id, ok);
  };

  const handleCopyAllCoupons = async () => {
    const won = CERTIFICATES.filter((c) => wonIds.includes(c.id));
    if (won.length === 0) return;
    const lines = won.map((c) => `• ${c.code}: ${c.title}${usedIds.includes(c.id) ? ' (использовано)' : ''}`);
    const ok = await copyText(`Мои сертификаты из «Архива EMS»:\n${lines.join('\n')}`);
    flashCopyState('__all__', ok);
  };

  const allCollected = wonIds.length >= CERTIFICATES.length;
  const keyUnlocked = spinsUsed >= WHEEL_REQUIRED_SPINS;
  const sliceAngle = 360 / CERTIFICATES.length;

  const handleSpin = () => {
    if (spinning) return;
    const allIds = CERTIFICATES.map((c) => c.id);
    const targetIdx = pickNextCertificateIndex(allIds, wonIds);
    const prize = CERTIFICATES[targetIdx];
    const targetRot = computeWheelTargetRotation(rotation, targetIdx, CERTIFICATES.length, 5);

    setSpinning(true);
    setLatestWin(null);
    pendingPrizeRef.current = prize;
    soundEngine.playChime('tick');
    setRotation(targetRot);

    timerRef.current = window.setTimeout(() => {
      pendingPrizeRef.current = null;
      setSpinning(false);
      setLatestWin(prize);
      onWinRef.current(prize.id);
      soundEngine.playChime('catch');
    }, 3400);
  };

  return (
    <section className="space-y-8 pb-16 animate-fade-up">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs leading-relaxed text-[#d9b675]">
            Часть 04 · круток: {spinsUsed} (для ключа нужно {WHEEL_REQUIRED_SPINS}) ·{' '}
            <span className="whitespace-nowrap">
              собрано {wonIds.length}/{CERTIFICATES.length}
            </span>
          </p>
          <h1 className="mt-2 text-4xl font-semibold text-[#ece8f2] sm:text-5xl">
            Колесо Династии
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#a8a2bc]">
            Сертификаты не повторяются, пока ты не соберёшь всю коллекцию. Сделай хотя бы четыре
            крутки, чтобы забрать корону для ёлки, или докрути сразу все девять.
          </p>
        </div>

        {keyUnlocked && (
          <div className="flex flex-col items-start gap-1.5 sm:items-end">
            <button
              type="button"
              onClick={onNextChapter}
              className="inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-xl bg-[#a63a4b] px-4 py-2 text-sm font-semibold text-[#f8f5fb] transition-colors hover:bg-[#bd4659] whitespace-nowrap"
            >
              Дальше: мемори
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </button>
            {!allCollected && (
              <p className="text-[11px] text-[#d9b675]/85">
                Осталось купонов: {CERTIFICATES.length - wonIds.length}. Можно докрутить сейчас или позже.
              </p>
            )}
          </div>
        )}
      </div>

      <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
        {/* Wheel column */}
        <div ref={wheelCardRef} className="surface-card flex scroll-mt-[calc(3.5rem+env(safe-area-inset-top)+1rem)] flex-col items-center rounded-2xl p-6 lg:col-span-6">
          <div className="relative mx-auto aspect-square w-full max-w-[380px]">
            {/* Top pointer */}
            <div
              aria-hidden="true"
              className="absolute left-1/2 top-0 z-20 -translate-x-1/2 -translate-y-1.5"
            >
              <svg width="28" height="28" viewBox="0 0 28 28">
                <polygon points="14,26 4,4 24,4" fill="#d9b675" stroke="#0e1320" strokeWidth="2" />
              </svg>
            </div>

            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-2 rounded-full bg-black/45 shadow-xl shadow-black/50"
            />
            <div
              style={{
                transform: `rotate(${rotation}deg)`,
                transition: spinning ? 'transform 3.3s cubic-bezier(0.16, 0.88, 0.22, 1)' : 'none',
                willChange: spinning ? 'transform' : 'auto',
              }}
              className="relative z-10 h-full w-full rounded-full [backface-visibility:hidden]"
            >
              <svg viewBox="0 0 400 400" className="h-full w-full">
                <circle cx="200" cy="200" r="190" fill="#141122" stroke="#d9b675" strokeWidth="3" strokeOpacity="0.6" />
                {CERTIFICATES.map((cert, i) => {
                  const start = i * sliceAngle;
                  const end = (i + 1) * sliceAngle;
                  const mid = start + sliceAngle / 2;
                  const textPos = polarToCartesian(200, 200, 114, mid);
                  const isWon = wonIds.includes(cert.id);
                  const rimLines =
                    cert.id === 'cert-hugs'
                      ? ['Обнимашки', 'и массаж']
                      : cert.id === 'cert-show'
                        ? ['Беременна', 'в 16']
                        : cert.id === 'cert-graphics'
                          ? ['Инж.', 'графика']
                          : cert.id === 'cert-dog'
                            ? ['Выбор', 'питомца']
                            : cert.id === 'cert-choice'
                              ? ['Выбор', 'вечера']
                              : [cert.shortTitle];
                  const textAngle = mid > 180 ? mid + 90 : mid - 90;
                  return (
                    <g key={cert.id}>
                      <path
                        d={describeSlice(200, 200, 184, start, end)}
                        fill={SLICE_COLORS[i % SLICE_COLORS.length]}
                        stroke="rgba(217, 182, 117, 0.22)"
                        strokeWidth="1.2"
                      />
                      <text
                        x={textPos.x}
                        y={textPos.y}
                        fill={isWon ? '#d9b675' : '#ece8f2'}
                        fontSize={rimLines.length > 1 ? '10.5' : '12'}
                        fontFamily="Manrope, sans-serif"
                        fontWeight="600"
                        textAnchor="middle"
                        dominantBaseline="central"
                        transform={`rotate(${textAngle}, ${textPos.x}, ${textPos.y})`}
                      >
                        {rimLines.length > 1 ? (
                          rimLines.map((line, li) => (
                            <tspan
                              key={line}
                              x={textPos.x}
                              dy={li === 0 ? '-0.6em' : '1.3em'}
                            >
                              {line}
                            </tspan>
                          ))
                        ) : (
                          rimLines[0]
                        )}
                      </text>
                    </g>
                  );
                })}
                <circle cx="200" cy="200" r="24" fill="#a63a4b" stroke="#d9b675" strokeWidth="2.5" />
                <text
                  x="200"
                  y="200"
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="#f8f5fb"
                  fontSize="10"
                  fontFamily="IBM Plex Mono, monospace"
                  fontWeight="500"
                >
                  EMS
                </text>
              </svg>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSpin}
            disabled={spinning}
            className="mt-6 inline-flex min-h-[46px] min-w-[200px] items-center justify-center gap-2 rounded-xl bg-[#a63a4b] px-6 py-3 text-sm font-semibold text-[#f8f5fb] transition-colors hover:bg-[#bd4659] disabled:cursor-wait disabled:opacity-65"
          >
            <RotateCw aria-hidden="true" className={`h-4 w-4 ${spinning ? 'animate-spin' : ''}`} />
            {spinning
              ? 'Крутится...'
              : allCollected
                ? 'Крутить ещё раз'
                : 'Крутить колесо'}
          </button>

          {latestWin && (
            <div
              role="status"
              aria-live="polite"
              className="animate-fade-up mt-5 w-full rounded-xl border border-[#d9b675]/40 bg-[#221b36] p-4 text-center"
            >
              <p className="font-mono text-xs text-[#d9b675]">Выпал купон · {latestWin.code}</p>
              <h2 className="mt-1 text-2xl font-semibold text-[#ece8f2]">{latestWin.title}</h2>
              <p className="mt-1 text-xs leading-relaxed text-[#c6c0d8]">
                {getCertificateDesc(latestWin)}
              </p>
            </div>
          )}
        </div>

        {/* Coupon wallet */}
        <div className="surface-card rounded-2xl p-6 lg:col-span-6">
          <div className="flex flex-col gap-3 border-b border-white/10 pb-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-2xl font-semibold text-[#ece8f2]">Твои сертификаты</h2>
              <p className="mt-1 text-xs text-[#9e98b4]">
                Сохраняются в браузере. Можно отмечать использованные.
              </p>
            </div>
            <div className="flex items-center justify-between gap-2 sm:flex-col sm:items-end sm:gap-1.5">
              <span className="font-mono text-xs text-[#d9b675]">
                {wonIds.length}/{CERTIFICATES.length}
              </span>
              {wonIds.length > 0 && (
                <button
                  type="button"
                  onClick={handleCopyAllCoupons}
                  className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-white/15 px-2.5 py-1 text-[11px] font-medium text-[#c6c0d8] transition-colors hover:border-[#d9b675]/45 hover:text-[#ece8f2] whitespace-nowrap"
                >
                  <Copy aria-hidden="true" className="h-3 w-3" />
                  {copiedId === '__all__'
                    ? 'Скопированы'
                    : copyFailedId === '__all__'
                      ? 'Не вышло'
                      : 'Скопировать все'}
                </button>
              )}
            </div>
          </div>

          {wonIds.length === 0 ? (
            <p className="py-10 text-center text-sm text-[#9e98b4]">
              Пока пусто. Нажми «Крутить колесо», чтобы выбить первый сертификат.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {CERTIFICATES.filter((c) => wonIds.includes(c.id)).map((cert) => {
                const isUsed = usedIds.includes(cert.id);
                const isLatest = latestWin?.id === cert.id;
                return (
                  <li
                    key={cert.id}
                    className={`flex flex-col justify-between gap-3 rounded-xl border p-4 transition-colors sm:flex-row sm:items-center ${
                      isUsed
                        ? 'border-white/10 bg-[#141120]'
                        : isLatest
                          ? 'border-[#d9b675]/65 bg-[#261f3a]'
                          : 'border-white/12 bg-[#1e1830]'
                    }`}
                  >
                    <div>
                      <p className={`font-mono text-[11px] ${isUsed ? 'text-[#9e98b4]' : 'text-[#d9b675]'}`}>
                        {cert.code}
                        {isUsed ? ' · использован' : isLatest ? ' · только что выпал' : ''}
                      </p>
                      <h3
                        className={`mt-0.5 text-lg font-semibold ${
                          isUsed
                            ? 'text-[#b6b0c9] line-through decoration-[#a8a2bc]/70'
                            : 'text-[#ece8f2]'
                        }`}
                      >
                        {cert.title}
                      </h3>
                      <p className="mt-0.5 text-xs leading-relaxed text-[#a8a2bc]">
                        {getCertificateDesc(cert)}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopyCoupon(cert)}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-[#c6c0d8] transition-colors hover:border-[#d9b675]/45 hover:text-[#ece8f2] whitespace-nowrap"
                      >
                        <Copy aria-hidden="true" className="h-3.5 w-3.5" />
                        {copiedId === cert.id
                          ? 'Скопировано'
                          : copyFailedId === cert.id
                            ? 'Не вышло'
                            : 'Скопировать'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleUsed(cert.id)}
                        className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                          isUsed
                            ? 'border border-white/15 text-[#c6c0d8] hover:bg-white/5'
                            : 'border border-[#d9b675]/40 text-[#d9b675] hover:bg-[#d9b675]/10'
                        }`}
                      >
                        <Check aria-hidden="true" className="h-3.5 w-3.5" />
                        {isUsed ? 'Вернуть' : 'Использовано'}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {wonIds.length >= 3 && (
            <div className="mt-4 flex justify-center lg:hidden">
              <button
                type="button"
                onClick={() =>
                  wheelCardRef.current?.scrollIntoView({behavior: 'smooth', block: 'start'})
                }
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-white/15 px-4 py-1.5 text-xs font-medium text-[#c6c0d8] transition-colors hover:border-[#d9b675]/45 hover:text-[#ece8f2]"
              >
                <ArrowUp aria-hidden="true" className="h-3.5 w-3.5" />
                К колесу
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

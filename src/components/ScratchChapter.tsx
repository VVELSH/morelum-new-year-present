import {useEffect, useRef} from 'react';
import {Check, ArrowRight, Eye} from 'lucide-react';
import {SCRATCH_CARDS, type ScratchCardItem} from '../data/questContent';

interface ScratchTileProps {
  card: ScratchCardItem;
  scratched: boolean;
  onReveal: (id: string) => void;
}

function ScratchTile({card, scratched, onReveal}: ScratchTileProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const hasScratchedRef = useRef(false);
  const lastPointRef = useRef<{x: number; y: number} | null>(null);
  const sizeRef = useRef<{w: number; h: number}>({w: 340, h: 176});
  const strokeCountRef = useRef(0);

  useEffect(() => {
    if (scratched) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const drawFreshCover = (cssW: number, cssH: number) => {
      const grad = ctx.createLinearGradient(0, 0, cssW, cssH);
      grad.addColorStop(0, '#5a4e73');
      grad.addColorStop(0.5, '#7c6f94');
      grad.addColorStop(1, '#4b4163');
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, cssW, cssH);

      // Subtle metallic diagonal hatch
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 2;
      for (let x = -cssH; x < cssW + cssH; x += 18) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + cssH, cssH);
        ctx.stroke();
      }

      ctx.fillStyle = 'rgba(236, 232, 242, 0.9)';
      ctx.font = '500 13px Manrope, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Сотри пальцем или мышью', cssW / 2, cssH / 2 - 8);
      ctx.fillStyle = 'rgba(217, 182, 117, 0.85)';
      ctx.font = '400 11px IBM Plex Mono, monospace';
      ctx.fillText(card.label, cssW / 2, cssH / 2 + 14);
    };

    const paintCover = () => {
      const rect = canvas.getBoundingClientRect();
      const cssW = Math.max(120, Math.round(rect.width || 340));
      const cssH = Math.max(80, Math.round(rect.height || 176));
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      if (hasScratchedRef.current) {
        const targetW = Math.round(cssW * dpr);
        const targetH = Math.round(cssH * dpr);
        if (cssW === sizeRef.current.w && cssH === sizeRef.current.h && canvas.width === targetW && canvas.height === targetH) return;
        let holesMask: HTMLCanvasElement | null = null;
        if (canvas.width > 0 && canvas.height > 0) {
          holesMask = document.createElement('canvas');
          holesMask.width = targetW;
          holesMask.height = targetH;
          const mctx = holesMask.getContext('2d');
          if (mctx) {
            mctx.fillStyle = '#000';
            mctx.fillRect(0, 0, targetW, targetH);
            mctx.globalCompositeOperation = 'destination-out';
            mctx.drawImage(canvas, 0, 0, targetW, targetH);
            mctx.globalCompositeOperation = 'source-over';
          }
        }
        sizeRef.current = {w: cssW, h: cssH};
        canvas.width = targetW;
        canvas.height = targetH;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        drawFreshCover(cssW, cssH);
        if (holesMask) {
          ctx.globalCompositeOperation = 'destination-out';
          ctx.drawImage(holesMask, 0, 0, cssW, cssH);
          ctx.globalCompositeOperation = 'source-over';
        }
        return;
      }
      sizeRef.current = {w: cssW, h: cssH};
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawFreshCover(cssW, cssH);
    };

    paintCover();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => paintCover());
    ro.observe(canvas);
    return () => ro.disconnect();
  }, [scratched, card.label]);

  const checkClearedRatio = () => {
    if (scratched) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let cleared = 0;
    const step = 24;
    for (let i = 3; i < imgData.length; i += 4 * step) {
      if (imgData[i] < 60) cleared += 1;
    }
    const totalSamples = Math.ceil(imgData.length / (4 * step));
    if (cleared / totalSamples >= 0.4) {
      onReveal(card.id);
    }
  };

  const scratchAt = (clientX: number, clientY: number) => {
    if (scratched) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const {w, h} = sizeRef.current;
    const x = ((clientX - rect.left) / rect.width) * w;
    const y = ((clientY - rect.top) / rect.height) * h;

    hasScratchedRef.current = true;
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = '#000';
    ctx.strokeStyle = '#000';
    const prev = lastPointRef.current;
    if (prev) {
      ctx.lineWidth = 52;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(prev.x, prev.y);
      ctx.lineTo(x, y);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(x, y, 26, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    lastPointRef.current = {x, y};

    strokeCountRef.current += 1;
    if (strokeCountRef.current % 8 === 0) {
      checkClearedRatio();
    }
  };

  return (
    <div className="surface-card flex flex-col justify-between overflow-hidden rounded-2xl p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="font-mono text-xs text-[#a8a2bc]">
          {card.label} · {card.tag}
        </span>
        {scratched ? (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#d9b675]">
            <Check aria-hidden="true" className="h-3.5 w-3.5" />
            Открыто
          </span>
        ) : (
            <button
              type="button"
              onClick={() => onReveal(card.id)}
              className="inline-flex min-h-[38px] items-center gap-1 rounded-lg px-2 text-xs text-[#c6c0d8] transition-colors hover:bg-white/5 hover:text-[#d9b675]"
            >
              <Eye aria-hidden="true" className="h-3.5 w-3.5" />
              Открыть
            </button>
        )}
      </div>

      <div className="relative flex min-h-[11rem] w-full flex-col justify-center overflow-hidden rounded-xl border border-white/10 bg-[#141122] p-5">
        <div className="flex flex-col justify-center">
          <h2 className="text-2xl font-semibold text-[#d9b675]">{card.headline}</h2>
          <p className="mt-2 text-sm leading-relaxed text-[#dfd9ec]">{card.note}</p>
        </div>

        <canvas
          ref={canvasRef}
          width={340}
          height={176}
          aria-hidden={scratched}
          aria-label={`Защитный слой для ${card.label}`}
          onPointerDown={(e) => {
            if (scratched) return;
            drawingRef.current = true;
            lastPointRef.current = null;
            e.currentTarget.setPointerCapture(e.pointerId);
            scratchAt(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (!drawingRef.current || scratched) return;
            scratchAt(e.clientX, e.clientY);
          }}
          onPointerUp={() => {
            drawingRef.current = false;
            lastPointRef.current = null;
            if (hasScratchedRef.current) checkClearedRatio();
          }}
          onPointerCancel={() => {
            drawingRef.current = false;
            lastPointRef.current = null;
          }}
          className={`absolute inset-0 h-full w-full rounded-xl transition-opacity duration-300 ease-out ${
            scratched
              ? 'pointer-events-none opacity-0'
              : 'cursor-crosshair touch-none opacity-100'
          }`}
        />
      </div>
    </div>
  );
}

interface ScratchChapterProps {
  scratchedIds: string[];
  onRevealCard: (id: string) => void;
  onNextChapter: () => void;
}

export function ScratchChapter({
  scratchedIds,
  onRevealCard,
  onNextChapter,
}: ScratchChapterProps) {
  const allDone = scratchedIds.length >= SCRATCH_CARDS.length;

  return (
    <section className="space-y-8 pb-16 animate-fade-up">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs text-[#d9b675]">
            Часть 03 · открыто {scratchedIds.length} из {SCRATCH_CARDS.length}
          </p>
          <h1 className="mt-2 text-4xl font-semibold text-[#ece8f2] sm:text-5xl">
            Скретч-записки
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#a8a2bc]">
            Сотри защитный слой с шести карточек (или нажми «Открыть», если лень тереть). Когда
            все будут видны, заберёшь «Розу севера» для ёлки.
          </p>
        </div>

        {allDone && (
          <button
            type="button"
            onClick={onNextChapter}
            className="inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-xl bg-[#a63a4b] px-4 py-2 text-sm font-semibold text-[#f8f5fb] transition-colors hover:bg-[#bd4659] whitespace-nowrap"
          >
            Дальше: колесо купонов
            <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {SCRATCH_CARDS.map((card) => (
          <ScratchTile
            key={card.id}
            card={card}
            scratched={scratchedIds.includes(card.id)}
            onReveal={onRevealCard}
          />
        ))}
      </div>

      {allDone && (
        <div className="flex justify-center pt-2 sm:justify-end">
          <button
            type="button"
            onClick={onNextChapter}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#a63a4b] px-5 py-2.5 text-sm font-semibold text-[#f8f5fb] transition-colors hover:bg-[#bd4659] whitespace-nowrap"
          >
            Дальше: колесо купонов
            <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>
      )}
    </section>
  );
}

import {useEffect, useRef} from 'react';
import {ASSETS} from '../data/questContent';

interface FireworkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface SnowAndFireworksProps {
  fireworkSignal: number;
}

const FIREWORK_COLORS = ['#d9b675', '#c85a6a', '#b6a4d9', '#f2e4c2', '#e08d6d'];

// Deterministic snowflake coordinates [left%, top%, sizePx, opacity]
const FLAKES_FAR: ReadonlyArray<readonly [number, number, number, number]> = [
  [5, 8, 2, 0.35], [14, 24, 1.8, 0.3], [23, 52, 2.2, 0.34], [31, 14, 1.8, 0.28],
  [39, 76, 2, 0.32], [47, 36, 1.8, 0.3], [56, 62, 2.2, 0.36], [64, 18, 2, 0.3],
  [72, 84, 1.8, 0.28], [81, 44, 2.2, 0.34], [89, 12, 2, 0.32], [95, 68, 1.8, 0.3],
  [18, 90, 2, 0.28], [51, 6, 1.8, 0.3], [77, 28, 2, 0.32], [62, 92, 1.8, 0.3],
];

const FLAKES_MID: ReadonlyArray<readonly [number, number, number, number]> = [
  [8, 16, 2.8, 0.48], [20, 64, 2.6, 0.45], [34, 30, 3, 0.5], [45, 80, 2.6, 0.44],
  [58, 10, 2.8, 0.48], [69, 48, 3, 0.5], [82, 20, 2.6, 0.45], [91, 74, 2.8, 0.48],
  [12, 42, 2.5, 0.42], [41, 54, 2.8, 0.46], [74, 6, 2.6, 0.44], [28, 94, 2.8, 0.46],
];

const FLAKES_NEAR: ReadonlyArray<readonly [number, number, number, number]> = [
  [11, 22, 3.8, 0.62], [29, 72, 3.5, 0.58], [49, 16, 4, 0.65], [66, 58, 3.6, 0.6],
  [86, 34, 3.8, 0.62], [19, 86, 3.5, 0.55], [79, 88, 3.8, 0.58],
];

function SnowTile({
  flakes,
}: {
  flakes: ReadonlyArray<readonly [number, number, number, number]>;
}) {
  return (
    <div className="relative h-screen w-full shrink-0">
      {flakes.map(([left, top, size, opacity], idx) => (
        <span
          key={idx}
          style={{
            left: `${left}%`,
            top: `${top}%`,
            width: `${size}px`,
            height: `${size}px`,
            opacity,
          }}
          className="absolute rounded-full bg-[#f0ecf8]"
        />
      ))}
    </div>
  );
}

/**
 * Mouse-reactive parallax winter backdrop behind the UI (`z-0`).
 * Uses direct DOM transform updates via a self-stopping lerp loop for 60fps smoothness.
 */
export function ParallaxBackdrop() {
  const layerRef = useRef<HTMLDivElement | null>(null);
  const glowRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    let targetX = 0;
    let targetY = 0;
    let curX = 0;
    let curY = 0;
    let rafId: number | null = null;

    const tick = () => {
      curX += (targetX - curX) * 0.08;
      curY += (targetY - curY) * 0.08;

      if (layerRef.current) {
        layerRef.current.style.transform = `translate3d(${curX.toFixed(2)}px, ${curY.toFixed(2)}px, 0) scale(1.06)`;
      }
      if (glowRef.current) {
        glowRef.current.style.transform = `translate3d(${(curX * -1.4).toFixed(2)}px, ${(curY * -1.4).toFixed(2)}px, 0)`;
      }

      if (Math.abs(targetX - curX) > 0.08 || Math.abs(targetY - curY) > 0.08) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    };

    const schedule = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const nx = e.clientX / Math.max(1, window.innerWidth) - 0.5;
      const ny = e.clientY / Math.max(1, window.innerHeight) - 0.5;
      targetX = nx * -28;
      targetY = ny * -22;
      schedule();
    };

    const onMouseLeave = () => {
      targetX = 0;
      targetY = 0;
      schedule();
    };

    window.addEventListener('pointermove', onPointerMove, {passive: true});
    document.addEventListener('mouseleave', onMouseLeave);

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('mouseleave', onMouseLeave);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#0e1320]"
    >
      <div
        ref={layerRef}
        style={{transform: 'translate3d(0px, 0px, 0) scale(1.06)'}}
        className="absolute inset-0 will-change-transform"
      >
        <img
          src={ASSETS.backdrop}
          alt=""
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover opacity-55"
        />
      </div>

      {/* Subtle opposing depth glow that drifts with mouse */}
      <div
        ref={glowRef}
        className="absolute inset-[-10%] will-change-transform"
        style={{
          background:
            'radial-gradient(ellipse 55% 42% at 24% 14%, rgba(114, 86, 160, 0.24), transparent 65%), radial-gradient(ellipse 48% 38% at 80% 78%, rgba(166, 58, 75, 0.16), transparent 65%)',
        }}
      />

      {/* Contrast veil keeping text sharp everywhere */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(14, 19, 32, 0.56) 0%, rgba(14, 19, 32, 0.68) 50%, rgba(14, 19, 32, 0.82) 100%)',
        }}
      />
    </div>
  );
}

/**
 * Click-through snowfall and fireworks rendered ON TOP of the whole interface (`z-50`).
 * Seamless looping vertical tracks keep GPU layers to 3 total with pointer-events: none.
 */
export function SnowAndFireworks({fireworkSignal}: SnowAndFireworksProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<FireworkParticle[]>([]);
  const rafRef = useRef<number | null>(null);
  const lastSignalRef = useRef<number>(0);

  useEffect(() => {
    if (fireworkSignal <= lastSignalRef.current) return;
    lastSignalRef.current = fireworkSignal;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const w = canvas.width;
    const h = canvas.height;

    const bursts = 3;
    for (let b = 0; b < bursts; b += 1) {
      const cx = w * (0.2 + Math.random() * 0.6);
      const cy = h * (0.16 + Math.random() * 0.3);
      const color = FIREWORK_COLORS[(b + fireworkSignal) % FIREWORK_COLORS.length];
      const count = 24;
      for (let i = 0; i < count; i += 1) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.18;
        const speed = 1.5 + Math.random() * 3.5;
        particlesRef.current.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 48 + Math.random() * 24,
          color: i % 5 === 0 ? '#f5efe6' : color,
          size: 1.6 + Math.random() * 1.9,
        });
      }
    }

    if (rafRef.current !== null) return;

    let lastTime = performance.now();
    const step = (now: number) => {
      const dt = Math.min(2, (now - lastTime) / 16.67);
      lastTime = now;
      const cw = canvas.width;
      const ch = canvas.height;
      ctx.clearRect(0, 0, cw, ch);

      const alive: FireworkParticle[] = [];
      for (const p of particlesRef.current) {
        p.life += dt;
        if (p.life >= p.maxLife) continue;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 0.055 * dt;
        p.vx *= Math.pow(0.985, dt);
        ctx.globalAlpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        alive.push(p);
      }
      ctx.globalAlpha = 1;
      particlesRef.current = alive;

      if (alive.length > 0) {
        rafRef.current = window.requestAnimationFrame(step);
      } else {
        ctx.clearRect(0, 0, cw, ch);
        rafRef.current = null;
      }
    };

    rafRef.current = window.requestAnimationFrame(step);
  }, [fireworkSignal]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, []);

  return (
    <>
      {/* Continuous snowfall floating ABOVE all UI elements, completely click-through */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-50 overflow-hidden [contain:strict]"
      >
        <div className="snow-track-far flex flex-col">
          <SnowTile flakes={FLAKES_FAR} />
          <SnowTile flakes={FLAKES_FAR} />
        </div>
        <div className="snow-track-mid absolute inset-x-0 top-0 flex flex-col">
          <SnowTile flakes={FLAKES_MID} />
          <SnowTile flakes={FLAKES_MID} />
        </div>
        <div className="snow-track-near absolute inset-x-0 top-0 flex flex-col">
          <SnowTile flakes={FLAKES_NEAR} />
          <SnowTile flakes={FLAKES_NEAR} />
        </div>
      </div>

      {/* On-demand fireworks canvas above UI, click-through */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-50 h-full w-full"
      />
    </>
  );
}

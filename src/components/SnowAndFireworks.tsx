import {useEffect, useRef} from 'react';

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

// Two lightweight grouped layers instead of dozens of individually animated GPU layers.
const SNOW_LAYER_A = [
  [8, 12, 2.5], [22, 34, 2], [37, 18, 3], [52, 46, 2], [68, 14, 2.5], [84, 38, 2],
  [14, 72, 2.5], [44, 82, 2], [76, 68, 3], [92, 86, 2],
];

const SNOW_LAYER_B = [
  [12, 28, 2], [30, 56, 2.5], [48, 22, 2], [62, 74, 2], [78, 30, 2.5], [90, 54, 2],
  [24, 90, 2], [58, 8, 2],
];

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
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-10 overflow-hidden [contain:strict]"
      >
        <div className="snow-layer-a absolute inset-0">
          {SNOW_LAYER_A.map(([left, top, size], i) => (
            <span
              key={i}
              style={{left: `${left}%`, top: `${top}%`, width: `${size}px`, height: `${size}px`}}
              className="absolute rounded-full bg-[#e8e4f4]/40"
            />
          ))}
        </div>
        <div className="snow-layer-b absolute inset-0">
          {SNOW_LAYER_B.map(([left, top, size], i) => (
            <span
              key={i}
              style={{left: `${left}%`, top: `${top}%`, width: `${size}px`, height: `${size}px`}}
              className="absolute rounded-full bg-[#dcd6ea]/28"
            />
          ))}
        </div>
      </div>

      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-30 h-full w-full"
      />
    </>
  );
}

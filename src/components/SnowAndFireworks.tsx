import {useEffect, useRef} from 'react';
import {ASSETS} from '../data/questContent';

interface SnowFlake {
  x: number;
  y: number;
  r: number;
  speedY: number;
  driftAmp: number;
  driftFreq: number;
  phase: number;
  alpha: number;
}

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

/**
 * Mouse-reactive parallax winter backdrop behind the UI (`z-0`).
 * Uses direct DOM transform updates via a self-stopping lerp loop for 60fps smoothness.
 */
export function ParallaxBackdrop() {
  const layerRef = useRef<HTMLDivElement | null>(null);
  const glowRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let targetX = 0;
    let targetY = 0;
    let curX = 0;
    let curY = 0;
    let rafId: number | null = null;

    const tick = () => {
      curX += (targetX - curX) * 0.08;
      curY += (targetY - curY) * 0.08;

      if (layerRef.current) {
        layerRef.current.style.transform = `translate3d(${curX.toFixed(2)}px, ${curY.toFixed(2)}px, 0) scale(1.07)`;
      }
      if (glowRef.current) {
        glowRef.current.style.transform = `translate3d(${(curX * -1.35).toFixed(2)}px, ${(curY * -1.35).toFixed(2)}px, 0)`;
      }

      if (Math.abs(targetX - curX) > 0.06 || Math.abs(targetY - curY) > 0.06) {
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
      targetX = nx * -30;
      targetY = ny * -24;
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
        style={{transform: 'translate3d(0px, 0px, 0) scale(1.07)'}}
        className="absolute inset-0 will-change-transform"
      >
        <img
          src={ASSETS.backdrop}
          alt=""
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover opacity-55"
        />
      </div>

      <div
        ref={glowRef}
        className="absolute inset-[-10%] will-change-transform"
        style={{
          background:
            'radial-gradient(ellipse 55% 42% at 24% 14%, rgba(114, 86, 160, 0.24), transparent 65%), radial-gradient(ellipse 48% 38% at 80% 78%, rgba(166, 58, 75, 0.16), transparent 65%)',
        }}
      />

      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(14, 19, 32, 0.54) 0%, rgba(14, 19, 32, 0.66) 50%, rgba(14, 19, 32, 0.8) 100%)',
        }}
      />
    </div>
  );
}

/**
 * Single click-through canvas rendered ABOVE the whole interface (`z-50`).
 * Drives smooth continuous falling snow (with gentle mouse breeze) plus fireworks bursts.
 */
export function SnowAndFireworks({fireworkSignal}: SnowAndFireworksProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<FireworkParticle[]>([]);
  const windRef = useRef<number>(0);
  const lastSignalRef = useRef<number>(0);

  useEffect(() => {
    if (fireworkSignal <= lastSignalRef.current) return;
    lastSignalRef.current = fireworkSignal;

    const canvas = canvasRef.current;
    const w = canvas ? canvas.clientWidth || window.innerWidth : window.innerWidth;
    const h = canvas ? canvas.clientHeight || window.innerHeight : window.innerHeight;

    const bursts = 3;
    for (let b = 0; b < bursts; b += 1) {
      const cx = w * (0.2 + Math.random() * 0.6);
      const cy = h * (0.16 + Math.random() * 0.3);
      const color = FIREWORK_COLORS[(b + fireworkSignal) % FIREWORK_COLORS.length];
      const count = 26;
      for (let i = 0; i < count; i += 1) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.18;
        const speed = 1.6 + Math.random() * 3.6;
        particlesRef.current.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 48 + Math.random() * 24,
          color: i % 5 === 0 ? '#f5efe6' : color,
          size: 1.6 + Math.random() * 2.1,
        });
      }
    }
  }, [fireworkSignal]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let flakes: SnowFlake[] = [];

    const createFlakes = () => {
      const count = Math.min(54, Math.max(26, Math.floor(width / 28)));
      flakes = Array.from({length: count}, (_, i) => {
        const depth = 0.5 + (i % 5) * 0.22; // far -> near
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          r: 1.1 + depth * 1.6,
          speedY: 22 + depth * 28 + Math.random() * 14,
          driftAmp: 10 + Math.random() * 16,
          driftFreq: 0.45 + Math.random() * 0.55,
          phase: Math.random() * Math.PI * 2,
          alpha: 0.24 + depth * 0.34,
        };
      });
    };

    const resize = () => {
      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      createFlakes();
    };

    resize();
    window.addEventListener('resize', resize);

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const nx = e.clientX / Math.max(1, width) - 0.5;
      windRef.current = nx * 42;
    };
    window.addEventListener('pointermove', onPointerMove, {passive: true});

    let currentWind = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let rafId = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;
      currentWind += (windRef.current - currentWind) * 0.05;

      ctx.clearRect(0, 0, width, height);

      // Falling snow layer
      for (const f of flakes) {
        f.y += f.speedY * dt;
        f.x += (currentWind * (f.r / 2.6) + Math.sin(elapsed * f.driftFreq + f.phase) * f.driftAmp) * dt;

        if (f.y > height + 8) {
          f.y = -8;
          f.x = Math.random() * width;
        }
        if (f.x < -12) f.x = width + 12;
        if (f.x > width + 12) f.x = -12;

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(240, 236, 248, ${f.alpha.toFixed(3)})`;
        ctx.fill();
      }

      // Celebratory fireworks particles
      const alive: FireworkParticle[] = [];
      const dt60 = dt * 60;
      for (const p of particlesRef.current) {
        p.life += dt60;
        if (p.life >= p.maxLife) continue;
        p.x += p.vx * dt60;
        p.y += p.vy * dt60;
        p.vy += 0.055 * dt60;
        p.vx *= Math.pow(0.985, dt60);
        ctx.globalAlpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        alive.push(p);
      }
      ctx.globalAlpha = 1;
      particlesRef.current = alive;

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-testid="snow-canvas"
      className="pointer-events-none fixed inset-0 z-50 h-full w-full"
    />
  );
}

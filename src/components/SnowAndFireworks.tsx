import {type CSSProperties, useEffect, useRef} from 'react';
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

interface FlakeSpec {
  left: string;
  size: number;
  opacity: number;
  duration: string;
  delay: string;
  drift: string;
  anim: 'flakeFallA' | 'flakeFallB' | 'flakeFallC';
}

const FLAKES: FlakeSpec[] = [
  {left: '3.4%', size: 2, opacity: 0.34, duration: '19.3s', delay: '-4.2s', drift: '22px', anim: 'flakeFallA'},
  {left: '7.1%', size: 4, opacity: 0.56, duration: '11.8s', delay: '-8.7s', drift: '36px', anim: 'flakeFallB'},
  {left: '11.8%', size: 2.5, opacity: 0.38, duration: '16.4s', delay: '-1.9s', drift: '18px', anim: 'flakeFallC'},
  {left: '15.3%', size: 3.5, opacity: 0.48, duration: '13.7s', delay: '-11.2s', drift: '30px', anim: 'flakeFallA'},
  {left: '19.6%', size: 2, opacity: 0.28, duration: '22.1s', delay: '-14.6s', drift: '16px', anim: 'flakeFallB'},
  {left: '23.2%', size: 4.5, opacity: 0.62, duration: '9.9s', delay: '-3.5s', drift: '42px', anim: 'flakeFallC'},
  {left: '27.9%', size: 3, opacity: 0.42, duration: '15.2s', delay: '-6.8s', drift: '26px', anim: 'flakeFallA'},
  {left: '31.5%', size: 2, opacity: 0.32, duration: '20.7s', delay: '-17.1s', drift: '19px', anim: 'flakeFallC'},
  {left: '35.8%', size: 3.5, opacity: 0.5, duration: '12.6s', delay: '-5.4s', drift: '34px', anim: 'flakeFallB'},
  {left: '39.4%', size: 2.5, opacity: 0.36, duration: '17.9s', delay: '-9.3s', drift: '21px', anim: 'flakeFallA'},
  {left: '43.1%', size: 4, opacity: 0.58, duration: '10.7s', delay: '-2.1s', drift: '38px', anim: 'flakeFallC'},
  {left: '47.7%', size: 2, opacity: 0.26, duration: '23.4s', delay: '-12.9s', drift: '15px', anim: 'flakeFallB'},
  {left: '51.2%', size: 3, opacity: 0.44, duration: '14.3s', delay: '-7.6s', drift: '28px', anim: 'flakeFallA'},
  {left: '54.9%', size: 4.5, opacity: 0.64, duration: '9.4s', delay: '-6.1s', drift: '44px', anim: 'flakeFallB'},
  {left: '58.6%', size: 2, opacity: 0.3, duration: '21.5s', delay: '-18.4s', drift: '17px', anim: 'flakeFallC'},
  {left: '62.3%', size: 3.5, opacity: 0.46, duration: '13.1s', delay: '-0.8s', drift: '31px', anim: 'flakeFallA'},
  {left: '66.8%', size: 2.5, opacity: 0.35, duration: '18.6s', delay: '-10.5s', drift: '23px', anim: 'flakeFallB'},
  {left: '70.4%', size: 4, opacity: 0.54, duration: '11.2s', delay: '-4.9s', drift: '35px', anim: 'flakeFallC'},
  {left: '74.1%', size: 2, opacity: 0.29, duration: '22.8s', delay: '-15.2s', drift: '20px', anim: 'flakeFallA'},
  {left: '78.5%', size: 3, opacity: 0.43, duration: '15.8s', delay: '-3.3s', drift: '27px', anim: 'flakeFallC'},
  {left: '82.2%', size: 4.5, opacity: 0.6, duration: '10.3s', delay: '-8.2s', drift: '40px', anim: 'flakeFallA'},
  {left: '86.4%', size: 2.5, opacity: 0.37, duration: '17.1s', delay: '-13.4s', drift: '22px', anim: 'flakeFallB'},
  {left: '90.7%', size: 3.5, opacity: 0.49, duration: '12.9s', delay: '-6.4s', drift: '33px', anim: 'flakeFallC'},
  {left: '94.3%', size: 2, opacity: 0.31, duration: '20.2s', delay: '-11.8s', drift: '18px', anim: 'flakeFallA'},
  {left: '97.6%', size: 3, opacity: 0.45, duration: '14.9s', delay: '-2.7s', drift: '25px', anim: 'flakeFallB'},
  {left: '13.4%', size: 2, opacity: 0.24, duration: '24.6s', delay: '-19.1s', drift: '14px', anim: 'flakeFallB'},
  {left: '41.5%', size: 2.5, opacity: 0.33, duration: '19.8s', delay: '-16.3s', drift: '20px', anim: 'flakeFallA'},
  {left: '64.7%', size: 2, opacity: 0.27, duration: '23.9s', delay: '-5.7s', drift: '16px', anim: 'flakeFallC'},
  {left: '84.9%', size: 2.5, opacity: 0.39, duration: '16.9s', delay: '-9.8s', drift: '24px', anim: 'flakeFallA'},
  {left: '29.3%', size: 4, opacity: 0.52, duration: '11.5s', delay: '-10.1s', drift: '37px', anim: 'flakeFallB'},
  {left: '72.6%', size: 3, opacity: 0.41, duration: '14.6s', delay: '-12.2s', drift: '29px', anim: 'flakeFallC'},
  {left: '49.1%', size: 2.5, opacity: 0.34, duration: '18.2s', delay: '-1.4s', drift: '19px', anim: 'flakeFallB'},
];

/**
 * Lightweight mouse-reactive winter backdrop behind the UI (`z-0`).
 * Moves only the single image wrapper via a self-stopping lerp loop;
 * atmospheric gradients remain static to prevent full-screen repaints.
 */
export function ParallaxBackdrop() {
  const layerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let targetX = 0;
    let targetY = 0;
    let curX = 0;
    let curY = 0;
    let rafId: number | null = null;

    const tick = () => {
      curX += (targetX - curX) * 0.09;
      curY += (targetY - curY) * 0.09;

      if (layerRef.current) {
        layerRef.current.style.transform = `translate3d(${curX.toFixed(1)}px, ${curY.toFixed(1)}px, 0) scale(1.06)`;
      }

      if (Math.abs(targetX - curX) > 0.15 || Math.abs(targetY - curY) > 0.15) {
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
      targetX = nx * -24;
      targetY = ny * -18;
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
        className="absolute inset-0 will-change-transform [backface-visibility:hidden]"
      >
        <img
          src={ASSETS.backdrop}
          alt=""
          decoding="async"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover opacity-55"
        />
      </div>

      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 55% 42% at 24% 14%, rgba(114, 86, 160, 0.22), transparent 65%), radial-gradient(ellipse 48% 38% at 80% 78%, rgba(166, 58, 75, 0.14), transparent 65%), linear-gradient(180deg, rgba(14, 19, 32, 0.54) 0%, rgba(14, 19, 32, 0.66) 50%, rgba(14, 19, 32, 0.82) 100%)',
        }}
      />
    </div>
  );
}

/**
 * Click-through falling snow rendered ABOVE the whole interface (`z-50`).
 * Snow uses two GPU-composited seamless SVG tile layers (zero JS per frame).
 * Celebratory fireworks use an on-demand canvas that completely stops its
 * animation loop as soon as bursts finish.
 */
export function SnowAndFireworks({fireworkSignal}: SnowAndFireworksProps) {
  const windRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<FireworkParticle[]>([]);
  const lastSignalRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);

  // Subtle self-stopping mouse breeze shift on snow container
  useEffect(() => {
    let targetX = 0;
    let curX = 0;
    let breezeRaf: number | null = null;

    const tick = () => {
      curX += (targetX - curX) * 0.06;
      if (windRef.current) {
        windRef.current.style.transform = `translate3d(${curX.toFixed(1)}px, 0, 0)`;
      }
      if (Math.abs(targetX - curX) > 0.15) {
        breezeRaf = window.requestAnimationFrame(tick);
      } else {
        breezeRaf = null;
      }
    };

    const schedule = () => {
      if (breezeRaf === null) {
        breezeRaf = window.requestAnimationFrame(tick);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const nx = e.clientX / Math.max(1, window.innerWidth) - 0.5;
      targetX = nx * 24;
      schedule();
    };

    window.addEventListener('pointermove', onPointerMove, {passive: true});
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      if (breezeRaf !== null) window.cancelAnimationFrame(breezeRaf);
    };
  }, []);

  // On-demand fireworks burst runner (0 CPU/GPU when idle)
  useEffect(() => {
    if (fireworkSignal <= lastSignalRef.current) return;
    lastSignalRef.current = fireworkSignal;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = window.innerWidth;
    const height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    canvas.style.visibility = 'visible';

    const bursts = 3;
    for (let b = 0; b < bursts; b += 1) {
      const cx = width * (0.2 + Math.random() * 0.6);
      const cy = height * (0.16 + Math.random() * 0.3);
      const color = FIREWORK_COLORS[(b + fireworkSignal) % FIREWORK_COLORS.length];
      const count = 24;
      for (let i = 0; i < count; i += 1) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.18;
        const speed = 1.6 + Math.random() * 3.4;
        particlesRef.current.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 46 + Math.random() * 20,
          color: i % 5 === 0 ? '#f5efe6' : color,
          size: 1.8 + Math.random() * 2,
        });
      }
    }

    if (rafRef.current !== null) return;

    let lastTime = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const dt60 = dt * 60;

      ctx.clearRect(0, 0, width, height);

      const alive: FireworkParticle[] = [];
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

      if (alive.length > 0) {
        rafRef.current = window.requestAnimationFrame(frame);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        canvas.style.visibility = 'hidden';
        rafRef.current = null;
      }
    };

    rafRef.current = window.requestAnimationFrame(frame);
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
        data-testid="snow-overlay"
        className="snow-viewport pointer-events-none fixed inset-0 z-50 overflow-hidden"
      >
        <div
          ref={windRef}
          className="absolute inset-0 will-change-transform [backface-visibility:hidden]"
        >
          {FLAKES.map((f, i) => (
            <span
              key={i}
              className="snow-flake"
              style={
                {
                  left: f.left,
                  width: `${f.size}px`,
                  height: `${f.size}px`,
                  opacity: f.opacity,
                  animationName: f.anim,
                  animationDuration: f.duration,
                  animationDelay: f.delay,
                  '--drift': f.drift,
                } as CSSProperties
              }
            />
          ))}
        </div>
      </div>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        data-testid="fireworks-canvas"
        style={{visibility: 'hidden'}}
        className="pointer-events-none fixed inset-0 z-50 h-full w-full"
      />
    </>
  );
}

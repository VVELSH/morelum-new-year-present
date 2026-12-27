import {useCallback, useEffect, useRef, useState} from 'react';
import {ArrowLeft, ArrowRight, Heart, RotateCcw, Play, Pause} from 'lucide-react';
import {ASSETS} from '../data/questContent';
import {
  ARCADE_ITEM_SPECS,
  ARCADE_MAX_LIVES,
  ARCADE_TARGET_SCORE,
  type ArcadeItemKind,
  circleHitsPaddle,
  clampPlayerX,
  resolveArcadeCatch,
} from '../utils/questLogic';
import {soundEngine} from '../utils/soundEngine';

type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER';

interface FallingItem {
  id: number;
  kind: ArcadeItemKind;
  x: number;
  y: number;
  vy: number;
  rotation: number;
  vRot: number;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

interface ArcadeChapterProps {
  bestScore: number;
  alreadyWon: boolean;
  onFinishRound: (score: number, won: boolean) => void;
  onNextChapter: () => void;
}

const LOGICAL_W = 680;
const LOGICAL_H = 420;
const PADDLE_W = 104;
const PADDLE_H = 24;
const PADDLE_Y = LOGICAL_H - 38;

const SPAWN_WEIGHTS: Array<{kind: ArcadeItemKind; weight: number}> = [
  {kind: 'snowflake', weight: 22},
  {kind: 'heart', weight: 18},
  {kind: 'gift', weight: 14},
  {kind: 'mandarin', weight: 10},
  {kind: 'puppy', weight: 8},
  {kind: 'kitten', weight: 8},
  {kind: 'stone', weight: 12},
  {kind: 'drawing', weight: 9},
];

function pickRandomKind(): ArcadeItemKind {
  const total = SPAWN_WEIGHTS.reduce((sum, item) => sum + item.weight, 0);
  let r = Math.random() * total;
  for (const item of SPAWN_WEIGHTS) {
    r -= item.weight;
    if (r <= 0) return item.kind;
  }
  return 'snowflake';
}

export function ArcadeChapter({
  bestScore,
  alreadyWon,
  onFinishRound,
  onNextChapter,
}: ArcadeChapterProps) {
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(ARCADE_MAX_LIVES);
  const [notice, setNotice] = useState<string>('Лови хорошее, обходи камни и чертежи.');
  const [allergyFlash, setAllergyFlash] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const gameStateRef = useRef<GameState>('TITLE_MENU');
  const scoreRef = useRef(0);
  const livesRef = useRef(ARCADE_MAX_LIVES);
  const playerXRef = useRef(LOGICAL_W / 2);
  const itemsRef = useRef<FallingItem[]>([]);
  const floatsRef = useRef<FloatingText[]>([]);
  const keysRef = useRef<{left: boolean; right: boolean}>({left: false, right: false});
  const spawnAccumRef = useRef(0);
  const nextIdRef = useRef(1);
  const onFinishRef = useRef(onFinishRound);
  const puppyImgRef = useRef<HTMLImageElement | null>(null);
  const kittenImgRef = useRef<HTMLImageElement | null>(null);
  const allergyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    onFinishRef.current = onFinishRound;
  }, [onFinishRound]);

  useEffect(() => {
    const puppy = new Image();
    puppy.src = ASSETS.puppy;
    puppy.onload = () => {
      puppyImgRef.current = puppy;
    };
    const kitten = new Image();
    kitten.src = ASSETS.kitten;
    kitten.onload = () => {
      kittenImgRef.current = kitten;
    };
  }, []);

  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);

  const startGame = useCallback(() => {
    if (allergyTimerRef.current !== null) {
      window.clearTimeout(allergyTimerRef.current);
      allergyTimerRef.current = null;
    }
    scoreRef.current = 0;
    livesRef.current = ARCADE_MAX_LIVES;
    playerXRef.current = LOGICAL_W / 2;
    itemsRef.current = [];
    floatsRef.current = [];
    spawnAccumRef.current = 0.9;
    setScore(0);
    setLives(ARCADE_MAX_LIVES);
    setAllergyFlash(false);
    setNotice(`Смена началась. Цель: ${ARCADE_TARGET_SCORE} очков.`);
    gameStateRef.current = 'PLAYING';
    setGameState('PLAYING');
  }, []);

  const togglePause = useCallback(() => {
    keysRef.current.left = false;
    keysRef.current.right = false;
    if (gameStateRef.current === 'PLAYING') {
      if (allergyTimerRef.current !== null) {
        window.clearTimeout(allergyTimerRef.current);
        allergyTimerRef.current = null;
      }
      setAllergyFlash(false);
      gameStateRef.current = 'PAUSED';
      setGameState('PAUSED');
    } else if (gameStateRef.current === 'PAUSED') {
      gameStateRef.current = 'PLAYING';
      setGameState('PLAYING');
    }
  }, []);

  useEffect(() => {
    return () => {
      if (allergyTimerRef.current !== null) {
        window.clearTimeout(allergyTimerRef.current);
      }
    };
  }, []);

  const drawItem = useCallback((ctx: CanvasRenderingContext2D, item: FallingItem) => {
    const spec = ARCADE_ITEM_SPECS[item.kind];
    ctx.save();
    ctx.translate(item.x, item.y);
    ctx.rotate(item.rotation);

    if (item.kind === 'snowflake') {
      ctx.strokeStyle = '#dde4f7';
      ctx.lineWidth = 2.2;
      for (let i = 0; i < 6; i += 1) {
        ctx.save();
        ctx.rotate((Math.PI / 3) * i);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -13);
        ctx.moveTo(0, -8);
        ctx.lineTo(-3.5, -11);
        ctx.moveTo(0, -8);
        ctx.lineTo(3.5, -11);
        ctx.stroke();
        ctx.restore();
      }
    } else if (item.kind === 'heart') {
      ctx.fillStyle = '#c44d60';
      ctx.beginPath();
      ctx.moveTo(0, 12);
      ctx.bezierCurveTo(-17, 2, -16, -13, 0, -5);
      ctx.bezierCurveTo(16, -13, 17, 2, 0, 12);
      ctx.fill();
    } else if (item.kind === 'gift') {
      ctx.fillStyle = '#9e384b';
      ctx.fillRect(-13, -11, 26, 22);
      ctx.fillStyle = '#d9b675';
      ctx.fillRect(-3, -11, 6, 22);
      ctx.fillRect(-13, -3, 26, 5);
      ctx.strokeStyle = '#d9b675';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(-5, -14, 4, 0, Math.PI * 2);
      ctx.arc(5, -14, 4, 0, Math.PI * 2);
      ctx.stroke();
    } else if (item.kind === 'mandarin') {
      ctx.fillStyle = '#d9843b';
      ctx.beginPath();
      ctx.arc(0, 1, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5f8a57';
      ctx.beginPath();
      ctx.ellipse(5, -13, 6, 3, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#f2b877';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(-4, -3, 4, Math.PI, Math.PI * 1.5);
      ctx.stroke();
    } else if (item.kind === 'puppy' || item.kind === 'kitten') {
      const img = item.kind === 'puppy' ? puppyImgRef.current : kittenImgRef.current;
      const r = spec.radius - 2;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = item.kind === 'puppy' ? '#40342e' : '#312842';
      ctx.fill();
      if (img) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(0, 0, r - 1.5, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(img, -r, -r, r * 2, r * 2);
        ctx.restore();
      } else {
        ctx.fillStyle = '#ece8f2';
        ctx.font = 'bold 11px Manrope, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(item.kind === 'puppy' ? 'пёс' : 'кот', 0, 0);
      }
      ctx.strokeStyle = '#d9b675';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
    } else if (item.kind === 'stone') {
      ctx.fillStyle = '#5b6070';
      ctx.strokeStyle = '#8b91a6';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-15, 6);
      ctx.lineTo(-11, -10);
      ctx.lineTo(3, -15);
      ctx.lineTo(15, -4);
      ctx.lineTo(12, 12);
      ctx.lineTo(-4, 15);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#262936';
      ctx.beginPath();
      ctx.moveTo(-4, -5);
      ctx.lineTo(6, -1);
      ctx.lineTo(1, 6);
      ctx.closePath();
      ctx.fill();
    } else if (item.kind === 'drawing') {
      // Engineering graphics blueprint sheet
      ctx.fillStyle = '#223354';
      ctx.strokeStyle = '#b9c9e8';
      ctx.lineWidth = 1.6;
      ctx.fillRect(-15, -18, 30, 36);
      ctx.strokeRect(-15, -18, 30, 36);
      ctx.strokeRect(-11, -14, 22, 28);
      ctx.beginPath();
      ctx.arc(0, -3, 6, 0, Math.PI * 2);
      ctx.moveTo(-8, 8);
      ctx.lineTo(8, 8);
      ctx.moveTo(-11, 12);
      ctx.lineTo(11, 12);
      ctx.strokeStyle = 'rgba(219, 232, 255, 0.8)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    ctx.restore();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const syncBackingScale = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const displayScale = rect.width > 0 ? (rect.width / LOGICAL_W) * dpr : dpr;
      const scale = Math.min(3, Math.max(2, displayScale));
      const targetW = Math.round(LOGICAL_W * scale);
      const targetH = Math.round(LOGICAL_H * scale);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
    };
    syncBackingScale();

    const bgGrad = ctx.createLinearGradient(0, 0, 0, LOGICAL_H);
    bgGrad.addColorStop(0, '#0f1426');
    bgGrad.addColorStop(0.65, '#19162d');
    bgGrad.addColorStop(1, '#221a35');

    let rafId: number | null = null;
    let lastTime = performance.now();

    const renderScene = (dt: number) => {
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Subtle horizon snow hill
      ctx.fillStyle = 'rgba(218, 224, 242, 0.08)';
      ctx.beginPath();
      ctx.moveTo(0, LOGICAL_H);
      ctx.quadraticCurveTo(LOGICAL_W * 0.28, LOGICAL_H - 42, LOGICAL_W * 0.56, LOGICAL_H - 18);
      ctx.quadraticCurveTo(LOGICAL_W * 0.82, LOGICAL_H + 4, LOGICAL_W, LOGICAL_H - 36);
      ctx.lineTo(LOGICAL_W, LOGICAL_H);
      ctx.closePath();
      ctx.fill();

      // Subtle background stars (batched into one path)
      ctx.fillStyle = 'rgba(232, 228, 244, 0.35)';
      ctx.beginPath();
      for (let i = 0; i < 18; i += 1) {
        const sx = ((i * 97) % (LOGICAL_W - 40)) + 20;
        const sy = ((i * 53) % 160) + 16;
        const sr = i % 3 === 0 ? 1.5 : 1;
        ctx.moveTo(sx + sr, sy);
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      }
      ctx.fill();

      // Falling items
      for (const item of itemsRef.current) {
        drawItem(ctx, item);
      }

      // Player catcher (cozy burgundy EMS winter sleigh/tray)
      const px = playerXRef.current;
      ctx.save();
      ctx.translate(px, PADDLE_Y);
      ctx.fillStyle = '#a63a4b';
      ctx.strokeStyle = '#d9b675';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-PADDLE_W / 2, -PADDLE_H / 2, PADDLE_W, PADDLE_H, 10);
      ctx.fill();
      ctx.stroke();

      // Tiny medical cross emblem on catcher
      ctx.fillStyle = '#f2ead9';
      ctx.fillRect(-2.2, -6.5, 4.4, 13);
      ctx.fillRect(-6.5, -2.2, 13, 4.4);
      ctx.restore();

      // Floating score popups (frozen while paused)
      const isPaused = gameStateRef.current === 'PAUSED';
      const aliveFloats: FloatingText[] = [];
      for (const fl of floatsRef.current) {
        if (!isPaused) {
          fl.y -= 36 * dt;
          fl.life -= 1.45 * dt;
        }
        if (fl.life <= 0) continue;
        ctx.save();
        ctx.globalAlpha = Math.max(0, fl.life);
        ctx.font = '600 13px Manrope, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = fl.color;
        ctx.fillText(fl.text, fl.x, fl.y);
        ctx.restore();
        aliveFloats.push(fl);
      }
      floatsRef.current = aliveFloats;
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      // Update game simulation
      if (gameStateRef.current === 'PLAYING') {
        const speed = 380;
        if (keysRef.current.left) {
          playerXRef.current = clampPlayerX(playerXRef.current - speed * dt, LOGICAL_W, PADDLE_W);
        }
        if (keysRef.current.right) {
          playerXRef.current = clampPlayerX(playerXRef.current + speed * dt, LOGICAL_W, PADDLE_W);
        }

        const progress = Math.min(1, scoreRef.current / ARCADE_TARGET_SCORE);
        spawnAccumRef.current -= dt;
        if (spawnAccumRef.current <= 0) {
          const kind = pickRandomKind();
          const spec = ARCADE_ITEM_SPECS[kind];
          const minX = spec.radius + 16;
          const maxX = LOGICAL_W - minX;
          const upperItems = itemsRef.current.filter((other) => other.y < 150);
          let x = minX + Math.random() * (maxX - minX);
          let bestMinDist = -1;
          for (let attempt = 0; attempt < 14; attempt += 1) {
            const candidate = minX + Math.random() * (maxX - minX);
            if (upperItems.length === 0) {
              x = candidate;
              break;
            }
            let minDist = Infinity;
            for (const other of upperItems) {
              const d = Math.abs(other.x - candidate);
              if (d < minDist) minDist = d;
            }
            if (minDist > bestMinDist) {
              bestMinDist = minDist;
              x = candidate;
            }
            if (minDist >= 100) break;
          }
          const speedScale = 1 + progress * 0.28;
          const vy = (spec.speedMin + Math.random() * (spec.speedMax - spec.speedMin)) * speedScale;
          itemsRef.current.push({
            id: nextIdRef.current++,
            kind,
            x,
            y: -26,
            vy,
            rotation: (Math.random() - 0.5) * 0.4,
            vRot: kind === 'snowflake' || kind === 'stone' || kind === 'drawing' ? (Math.random() - 0.5) * 1.4 : 0,
          });
          const baseMin = 0.66 - progress * 0.18;
          const baseSpan = 0.32 - progress * 0.06;
          spawnAccumRef.current = baseMin + Math.random() * baseSpan;
        }

        const remaining: FallingItem[] = [];
        for (const item of itemsRef.current) {
          item.y += item.vy * dt;
          item.rotation += item.vRot * dt;
          const spec = ARCADE_ITEM_SPECS[item.kind];

          if (
            circleHitsPaddle(
              item.x,
              item.y,
              spec.radius,
              playerXRef.current,
              PADDLE_Y,
              PADDLE_W,
              PADDLE_H,
            )
          ) {
            const outcome = resolveArcadeCatch(
              item.kind,
              scoreRef.current,
              livesRef.current,
              ARCADE_TARGET_SCORE,
            );
            scoreRef.current = outcome.nextScore;
            livesRef.current = outcome.nextLives;
            setScore(outcome.nextScore);
            setLives(outcome.nextLives);

            if (outcome.notice) setNotice(outcome.notice);
            if (outcome.allergyFlash) {
              setAllergyFlash(true);
              if (allergyTimerRef.current !== null) window.clearTimeout(allergyTimerRef.current);
              allergyTimerRef.current = window.setTimeout(() => setAllergyFlash(false), 900);
            }

            if (spec.damage > 0) {
              soundEngine.playChime('hit');
              floatsRef.current.push({
                x: item.x,
                y: item.y - 8,
                text: '-1 жизнь',
                color: '#e08b97',
                life: 1,
              });
            } else {
              soundEngine.playChime('catch');
              floatsRef.current.push({
                x: item.x,
                y: item.y - 8,
                text: `+${spec.points}`,
                color: '#d9b675',
                life: 1,
              });
            }

            if (outcome.gameOver) {
              if (allergyTimerRef.current !== null) {
                window.clearTimeout(allergyTimerRef.current);
                allergyTimerRef.current = null;
              }
              setAllergyFlash(false);
              gameStateRef.current = 'GAME_OVER';
              setGameState('GAME_OVER');
              onFinishRef.current(outcome.nextScore, false);
              continue;
            }
            if (outcome.wonNow) {
              if (allergyTimerRef.current !== null) {
                window.clearTimeout(allergyTimerRef.current);
                allergyTimerRef.current = null;
              }
              setAllergyFlash(false);
              soundEngine.playChime('success');
              gameStateRef.current = 'VICTORY';
              setGameState('VICTORY');
              onFinishRef.current(outcome.nextScore, true);
              continue;
            }
            continue;
          }

          if (item.y < LOGICAL_H + 36) {
            remaining.push(item);
          }
        }
        itemsRef.current = remaining;
      }

      renderScene(dt);

      if (
        gameStateRef.current === 'PLAYING' ||
        (gameStateRef.current !== 'PAUSED' && floatsRef.current.length > 0)
      ) {
        rafId = window.requestAnimationFrame(frame);
      } else {
        rafId = null;
      }
    };

    if (gameState === 'PLAYING' || (gameState !== 'PAUSED' && floatsRef.current.length > 0)) {
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(frame);
    } else {
      renderScene(0);
    }

    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            syncBackingScale();
            if (rafId === null) renderScene(0);
          })
        : null;
    ro?.observe(canvas);

    return () => {
      ro?.disconnect();
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [drawItem, gameState]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A' || e.key === 'ф' || e.key === 'Ф') {
        keysRef.current.left = true;
      }
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D' || e.key === 'в' || e.key === 'В') {
        keysRef.current.right = true;
      }
      if (
        (e.key === ' ' || e.key === 'Enter') &&
        !e.repeat &&
        (gameStateRef.current === 'TITLE_MENU' ||
          gameStateRef.current === 'VICTORY' ||
          gameStateRef.current === 'GAME_OVER')
      ) {
        if (target && target.tagName === 'BUTTON') return;
        e.preventDefault();
        startGame();
        return;
      }
      if (
        (e.key === ' ' || e.key === 'p' || e.key === 'P' || e.key === 'з' || e.key === 'З') &&
        !e.repeat &&
        (gameStateRef.current === 'PLAYING' || gameStateRef.current === 'PAUSED')
      ) {
        e.preventDefault();
        togglePause();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A' || e.key === 'ф' || e.key === 'Ф') {
        keysRef.current.left = false;
      }
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D' || e.key === 'в' || e.key === 'В') {
        keysRef.current.right = false;
      }
    };
    const resetKeysAndPauseIfHidden = () => {
      keysRef.current.left = false;
      keysRef.current.right = false;
      if (document.hidden && gameStateRef.current === 'PLAYING') {
        if (allergyTimerRef.current !== null) {
          window.clearTimeout(allergyTimerRef.current);
          allergyTimerRef.current = null;
        }
        setAllergyFlash(false);
        gameStateRef.current = 'PAUSED';
        setGameState('PAUSED');
      }
    };
    const onBlur = () => {
      keysRef.current.left = false;
      keysRef.current.right = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', resetKeysAndPauseIfHidden);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', resetKeysAndPauseIfHidden);
    };
  }, [startGame, togglePause]);

  const updatePaddleFromClientX = (clientX: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0) return;
    const logicalX = ((clientX - rect.left) / rect.width) * LOGICAL_W;
    playerXRef.current = clampPlayerX(logicalX, LOGICAL_W, PADDLE_W);
  };

  return (
    <section className="space-y-6 pb-16 animate-fade-up" data-state={gameState}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs text-[#d9b675]">
            Часть 02 · цель: {ARCADE_TARGET_SCORE} очков
            {bestScore > 0 ? ` · рекорд: ${bestScore}` : ''}
          </p>
          <h1 className="mt-2 text-4xl font-semibold text-[#ece8f2] sm:text-5xl">
            Смена 30 декабря
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#a8a2bc]">
            Лови снежинки, подарки, сердечки, котёнка и щенка. Мандарин даёт +5, но слегка румянит
            экран. Камни и листы инженерной графики лучше пропускать.
          </p>
        </div>

        {(alreadyWon || gameState === 'VICTORY') && (
          <button
            type="button"
            onClick={onNextChapter}
            className="inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-xl bg-[#a63a4b] px-4 py-2 text-sm font-semibold text-[#f8f5fb] transition-colors hover:bg-[#bd4659] whitespace-nowrap"
          >
            Дальше: скретч-записки
            <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="surface-card overflow-hidden rounded-2xl p-4 sm:p-6">
        {/* Compact HUD bar */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3 text-sm">
          <div className="flex items-center gap-5">
            <div className="font-mono text-xs text-[#ece8f2] tabular-nums">
              Очки: <span className="text-base font-semibold text-[#d9b675]">{score}</span> /{' '}
              {ARCADE_TARGET_SCORE}
            </div>
            <div className="flex items-center gap-1" aria-label={`Жизней осталось: ${lives}`}>
              {Array.from({length: ARCADE_MAX_LIVES}).map((_, i) => (
                <Heart
                  key={i}
                  aria-hidden="true"
                  className={`h-4 w-4 ${
                    i < lives ? 'fill-[#a63a4b] text-[#a63a4b]' : 'text-[#3c3554]'
                  }`}
                />
              ))}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <p className="text-xs text-[#b5afc8]">{notice}</p>
            {(gameState === 'PLAYING' || gameState === 'PAUSED') && (
              <button
                type="button"
                onClick={togglePause}
                className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-white/15 px-2.5 text-xs font-medium text-[#ece8f2] transition-colors hover:border-[#d9b675]/50"
              >
                {gameState === 'PAUSED' ? (
                  <>
                    <Play aria-hidden="true" className="h-3.5 w-3.5 text-[#d9b675]" />
                    Дальше
                  </>
                ) : (
                  <>
                    <Pause aria-hidden="true" className="h-3.5 w-3.5 text-[#d9b675]" />
                    Пауза
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Score progress bar */}
        <div
          aria-hidden="true"
          className="mb-3 h-1.5 w-full overflow-hidden rounded-full bg-white/8"
        >
          <div
            className="h-full rounded-full bg-[#d9b675] transition-[width] duration-150 ease-out"
            style={{width: `${Math.min(100, (score / ARCADE_TARGET_SCORE) * 100)}%`}}
          />
        </div>

        {/* Canvas arena */}
        <div
          className={`relative mx-auto overflow-hidden rounded-xl border transition-colors ${
            allergyFlash ? 'border-[#d46070] shadow-[0_0_24px_rgba(212,96,112,0.3)]' : 'border-white/12'
          }`}
        >
          <canvas
            ref={canvasRef}
            width={LOGICAL_W}
            height={LOGICAL_H}
            data-testid="arcade-canvas"
            onPointerMove={(e) => {
              if (gameState === 'PLAYING') {
                updatePaddleFromClientX(e.clientX);
              }
            }}
            onPointerDown={(e) => {
              if (gameState === 'PLAYING') {
                e.currentTarget.setPointerCapture(e.pointerId);
                updatePaddleFromClientX(e.clientX);
              }
            }}
            onPointerUp={(e) => {
              if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                e.currentTarget.releasePointerCapture(e.pointerId);
              }
            }}
            className="block h-auto w-full touch-none select-none"
          />

          {gameState === 'PAUSED' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0e1320]/82 p-6 text-center">
              <h2 className="text-3xl font-semibold text-[#ece8f2]">Пауза</h2>
              <p className="mt-2 text-xs text-[#c6c0d8]">Игра ждёт, когда ты вернёшься.</p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={togglePause}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#a63a4b] px-6 py-2.5 text-sm font-semibold text-[#f8f5fb] transition-colors hover:bg-[#bd4659]"
                >
                  <Play aria-hidden="true" className="h-4 w-4" />
                  Продолжить
                </button>
                <button
                  type="button"
                  onClick={startGame}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/15 px-4 py-2.5 text-sm font-medium text-[#ece8f2] transition-colors hover:bg-white/5"
                >
                  <RotateCcw aria-hidden="true" className="h-4 w-4" />
                  Начать заново
                </button>
              </div>
            </div>
          )}

          {gameState === 'TITLE_MENU' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0e1320]/82 p-6 text-center">
              <h2 className="text-3xl font-semibold text-[#ece8f2] sm:text-4xl">
                Поймай подарки к встрече
              </h2>
              <p className="mt-2 max-w-md text-xs leading-relaxed text-[#c6c0d8] sm:text-sm">
                Управляй стрелками, мышью или пальцем по полю. Собери {ARCADE_TARGET_SCORE} очков,
                чтобы получить игрушку «Мандарин в инее».
              </p>
              <button
                type="button"
                onClick={startGame}
                className="mt-5 inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#a63a4b] px-6 py-2.5 text-sm font-semibold text-[#f8f5fb] transition-colors hover:bg-[#bd4659]"
              >
                <Play aria-hidden="true" className="h-4 w-4" />
                Начать игру
              </button>
            </div>
          )}

          {gameState === 'VICTORY' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0e1320]/86 p-6 text-center">
              <p className="font-mono text-xs text-[#d9b675]">Ключ получен · Мандарин в инее</p>
              <h2 className="mt-2 text-3xl font-semibold text-[#ece8f2] sm:text-4xl">
                Смена закрыта отлично
              </h2>
              <p className="mt-2 text-sm text-[#c6c0d8]">
                Итоговый счёт: <span className="font-mono text-[#d9b675]">{score}</span>. Игрушка
                уже ждёт тебя на финальной ёлке.
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={startGame}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-white/15 px-4 py-2 text-sm font-medium text-[#ece8f2] hover:bg-white/5"
                >
                  <RotateCcw aria-hidden="true" className="h-4 w-4" />
                  Сыграть ещё
                </button>
                <button
                  type="button"
                  onClick={onNextChapter}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#a63a4b] px-5 py-2 text-sm font-semibold text-[#f8f5fb] hover:bg-[#bd4659]"
                >
                  К скретч-запискам
                  <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {gameState === 'GAME_OVER' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0e1320]/86 p-6 text-center">
              <p className="font-mono text-xs text-[#e08b97]">Три удара от камней и чертежей</p>
              <h2 className="mt-2 text-3xl font-semibold text-[#ece8f2] sm:text-4xl">
                Чуть-чуть не хватило
              </h2>
              <p className="mt-2 text-sm text-[#c6c0d8]">
                Набрано: <span className="font-mono text-[#d9b675]">{score}</span> из{' '}
                {ARCADE_TARGET_SCORE}. Попробуем ещё раз?
              </p>
              <button
                type="button"
                onClick={startGame}
                className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#a63a4b] px-6 py-2.5 text-sm font-semibold text-[#f8f5fb] hover:bg-[#bd4659]"
              >
                <RotateCcw aria-hidden="true" className="h-4 w-4" />
                Попробовать снова
              </button>
            </div>
          )}
        </div>

        {/* Touch controls & legend */}
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#9e98b4]">
            <span>Снежинка +1</span>
            <span>Сердце +2</span>
            <span>Подарок +3</span>
            <span>Котёнок +5</span>
            <span>Щенок +5</span>
            <span className="text-[#e09d5e]">Мандарин +5 (румянит экран)</span>
            <span className="text-[#e08b97]">Камни / Чертёж −1 жизнь</span>
          </div>

          <p className="text-center text-[11px] text-[#8f89a5] sm:hidden">
            Можно водить пальцем прямо по полю или жать кнопки ниже
          </p>
          <div className="flex items-center gap-2 sm:hidden">
            <button
              type="button"
              aria-label="Двигать влево"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                keysRef.current.left = true;
              }}
              onPointerUp={(e) => {
                if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                  e.currentTarget.releasePointerCapture(e.pointerId);
                }
                keysRef.current.left = false;
              }}
              onPointerCancel={(e) => {
                if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                  e.currentTarget.releasePointerCapture(e.pointerId);
                }
                keysRef.current.left = false;
              }}
              onLostPointerCapture={() => {
                keysRef.current.left = false;
              }}
              className="flex h-11 flex-1 touch-none select-none items-center justify-center rounded-xl border border-white/15 bg-[#221c35] text-[#ece8f2] transition-transform active:scale-95 active:bg-[#31284a]"
            >
              <ArrowLeft aria-hidden="true" className="h-5 w-5" />
            </button>
            <button
              type="button"
              aria-label="Двигать вправо"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                keysRef.current.right = true;
              }}
              onPointerUp={(e) => {
                if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                  e.currentTarget.releasePointerCapture(e.pointerId);
                }
                keysRef.current.right = false;
              }}
              onPointerCancel={(e) => {
                if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                  e.currentTarget.releasePointerCapture(e.pointerId);
                }
                keysRef.current.right = false;
              }}
              onLostPointerCapture={() => {
                keysRef.current.right = false;
              }}
              className="flex h-11 flex-1 touch-none select-none items-center justify-center rounded-xl border border-white/15 bg-[#221c35] text-[#ece8f2] transition-transform active:scale-95 active:bg-[#31284a]"
            >
              <ArrowRight aria-hidden="true" className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

import {ORNAMENTS, TREE_SLOTS} from '../data/questContent';

interface KeepsakeInput {
  placedOrnaments: Record<string, string>;
  wishText: string;
  wonCertificatesCount: number;
  totalCertificatesCount: number;
  keysCount: number;
  keysTotal: number;
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawPolygon(
  ctx: CanvasRenderingContext2D,
  points: Array<[number, number]>,
  fill: string,
  stroke?: string,
) {
  ctx.beginPath();
  points.forEach(([x, y], i) => {
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

export function downloadKeepsakeCard(input: KeepsakeInput): void {
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Background gradient
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#0f1424');
  bg.addColorStop(0.55, '#19142b');
  bg.addColorStop(1, '#120f20');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle ambient glow behind tree
  const glow = ctx.createRadialGradient(W / 2, 540, 30, W / 2, 540, 390);
  glow.addColorStop(0, 'rgba(217, 182, 117, 0.16)');
  glow.addColorStop(1, 'rgba(217, 182, 117, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Sparse falling snow dots
  ctx.fillStyle = 'rgba(243, 239, 250, 0.55)';
  const seeds = [
    [94, 140, 2.5], [220, 210, 1.8], [860, 165, 2.4], [955, 260, 1.7],
    [140, 420, 2], [930, 490, 2.6], [180, 690, 1.6], [890, 740, 2.1],
    [130, 980, 2.2], [960, 930, 1.8], [260, 1140, 1.5], [820, 1180, 2.3],
    [400, 130, 1.6], [710, 190, 1.9], [310, 320, 2.1], [760, 340, 1.6],
  ];
  for (const [x, y, r] of seeds) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Double gold archival border
  ctx.strokeStyle = 'rgba(217, 182, 117, 0.48)';
  ctx.lineWidth = 3;
  ctx.strokeRect(42, 42, W - 84, H - 84);
  ctx.strokeStyle = 'rgba(217, 182, 117, 0.2)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(56, 56, W - 112, H - 112);

  // Top header
  ctx.textAlign = 'center';
  ctx.fillStyle = '#d9b675';
  ctx.font = '500 22px "IBM Plex Mono", monospace';
  ctx.fillText('АРХИВ EMS · ДИНАСТИЯ · 2026', W / 2, 130);

  ctx.fillStyle = '#ece8f2';
  ctx.font = '600 66px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('С Новым годом, morelum', W / 2, 206);

  ctx.fillStyle = '#a8a2bc';
  ctx.font = '400 24px "Manrope", system-ui, sans-serif';
  ctx.fillText('30 декабря · 06:50 · Томск', W / 2, 252);

  // Divider line
  ctx.strokeStyle = 'rgba(217, 182, 117, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 110, 286);
  ctx.lineTo(W / 2 + 110, 286);
  ctx.stroke();

  // Draw scaled pine tree centered around (540, 560)
  const scale = 1.42;
  const offsetX = W / 2 - 200 * scale;
  const offsetY = 310;
  const tx = (x: number) => offsetX + x * scale;
  const ty = (y: number) => offsetY + y * scale;

  // Snow mound
  ctx.fillStyle = 'rgba(232, 228, 244, 0.14)';
  ctx.beginPath();
  ctx.ellipse(tx(200), ty(384), 125 * scale, 19 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Trunk
  ctx.fillStyle = '#3a2822';
  ctx.fillRect(tx(180), ty(340), 40 * scale, 44 * scale);

  // Layers
  drawPolygon(ctx, [[tx(200), ty(46)], [tx(124), ty(148)], [tx(276), ty(148)]], '#1d3a37', '#2c534f');
  drawPolygon(ctx, [[tx(200), ty(104)], [tx(98), ty(236)], [tx(302), ty(236)]], '#183230', '#284c49');
  drawPolygon(ctx, [[tx(200), ty(174)], [tx(72), ty(344)], [tx(328), ty(344)]], '#142b29', '#234542');

  // Warm garland arcs
  const garlandCurves = [
    [148, 134, 200, 158, 252, 136],
    [118, 220, 200, 250, 282, 216],
    [96, 310, 200, 342, 304, 304],
  ];
  ctx.strokeStyle = 'rgba(217, 182, 117, 0.72)';
  ctx.lineWidth = 2.4;
  ctx.setLineDash([7, 10]);
  for (const [x1, y1, cx, cy, x2, y2] of garlandCurves) {
    ctx.beginPath();
    ctx.moveTo(tx(x1), ty(y1));
    ctx.quadraticCurveTo(tx(cx), ty(cy), tx(x2), ty(y2));
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Placed ornaments (or soft golden bulbs if slot is empty)
  for (const slot of TREE_SLOTS) {
    const px = tx(slot.x);
    const py = ty(slot.y);
    const ornId = input.placedOrnaments[slot.id];
    const orn = ORNAMENTS.find((o) => o.id === ornId);

    if (orn) {
      if (orn.kind === 'star') {
        ctx.save();
        ctx.translate(px, py);
        ctx.beginPath();
        for (let i = 0; i < 10; i += 1) {
          const angle = (i * Math.PI) / 5 - Math.PI / 2;
          const r = i % 2 === 0 ? 28 : 12;
          const sx = Math.cos(angle) * r;
          const sy = Math.sin(angle) * r;
          if (i === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.closePath();
        ctx.fillStyle = '#e6c886';
        ctx.fill();
        ctx.strokeStyle = '#fff3d6';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(px, py, 20, 0, Math.PI * 2);
        ctx.fillStyle = orn.color;
        ctx.fill();
        ctx.strokeStyle = '#ece8f2';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(px - 6, py - 6, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 250, 240, 0.35)';
        ctx.fill();
      }
    } else {
      ctx.beginPath();
      ctx.arc(px, py, 5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(217, 182, 117, 0.72)';
      ctx.fill();
    }
  }

  // Wish block
  const wishTop = 918;
  ctx.fillStyle = 'rgba(34, 28, 53, 0.85)';
  ctx.strokeStyle = 'rgba(217, 182, 117, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(120, wishTop, W - 240, 178, 18);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#d9b675';
  ctx.font = '500 18px "IBM Plex Mono", monospace';
  ctx.fillText('ЖЕЛАНИЕ НА 2027 ГОД', W / 2, wishTop + 44);

  const wishBody = input.wishText.trim()
    ? `«${input.wishText.trim()}»`
    : 'Чтобы поездок на два города стало меньше, а встреч больше.';
  ctx.fillStyle = '#ece8f2';
  ctx.font = 'italic 500 32px "Cormorant Garamond", Georgia, serif';
  const lines = wrapText(ctx, wishBody, W - 320).slice(0, 3);
  lines.forEach((line, i) => {
    ctx.fillText(line, W / 2, wishTop + 92 + i * 38);
  });

  // Stats & signature
  ctx.fillStyle = '#a8a2bc';
  ctx.font = '400 22px "IBM Plex Mono", monospace';
  ctx.fillText(
    `Ключи: ${input.keysCount}/${input.keysTotal}  ·  Сертификаты: ${input.wonCertificatesCount}/${input.totalCertificatesCount}`,
    W / 2,
    1168,
  );

  ctx.fillStyle = '#d9b675';
  ctx.font = 'italic 500 30px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('С любовью, твой Тоша', W / 2, 1234);

  // Trigger download
  const link = document.createElement('a');
  link.download = 'arkhiv-ems-otkrytka-2027.png';
  link.href = canvas.toDataURL('image/png');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

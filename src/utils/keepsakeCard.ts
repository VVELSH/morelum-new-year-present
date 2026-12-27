import {ASSETS, CERTIFICATES, ORNAMENTS, TREE_SLOTS} from '../data/questContent';

interface KeepsakeInput {
  placedOrnaments: Record<string, string>;
  wishText: string;
  wonCertificateIds: string[];
  keysCount: number;
  keysTotal: number;
  arrivalPassed?: boolean;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';

  const pushLongWord = (word: string) => {
    let chunk = '';
    for (const ch of word) {
      const nextChunk = chunk + ch;
      if (chunk && ctx.measureText(nextChunk).width > maxWidth) {
        lines.push(chunk);
        chunk = ch;
      } else {
        chunk = nextChunk;
      }
    }
    current = chunk;
  };

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      if (ctx.measureText(word).width > maxWidth) {
        pushLongWord(word);
      } else {
        current = word;
      }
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

function drawOrnamentBadge(
  ctx: CanvasRenderingContext2D,
  kind: (typeof ORNAMENTS)[number]['kind'],
  color: string,
  px: number,
  py: number,
  puppyImg: HTMLImageElement | null,
  kittenImg: HTMLImageElement | null,
) {
  const r = 21;

  if (kind === 'star') {
    ctx.save();
    ctx.translate(px, py);
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const angle = (i * Math.PI) / 5 - Math.PI / 2;
      const rad = i % 2 === 0 ? 29 : 12.5;
      const sx = Math.cos(angle) * rad;
      const sy = Math.sin(angle) * rad;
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
    return;
  }

  if (kind === 'puppy' || kind === 'kitten') {
    const img = kind === 'puppy' ? puppyImg : kittenImg;
    if (img) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(img, px - r, py - r, r * 2, r * 2);
      ctx.restore();
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.strokeStyle = '#d9b675';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      return;
    }
  }

  ctx.save();
  ctx.translate(px, py);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = '#ece8f2';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  if (kind === 'emblem') {
    ctx.fillStyle = '#f2ead9';
    ctx.fillRect(-3.2, -10.5, 6.4, 21);
    ctx.fillRect(-10.5, -3.2, 21, 6.4);
  } else if (kind === 'mandarin') {
    ctx.save();
    ctx.translate(5, -15);
    ctx.rotate(-0.35);
    ctx.beginPath();
    ctx.ellipse(0, 0, 7.5, 3.8, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#6d9c63';
    ctx.fill();
    ctx.restore();
    ctx.beginPath();
    ctx.arc(-5, -5, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 232, 194, 0.45)';
    ctx.fill();
  } else if (kind === 'rose') {
    ctx.beginPath();
    ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
    ctx.fillStyle = '#e8b8c5';
    ctx.globalAlpha = 0.88;
    ctx.fill();
  } else if (kind === 'crown') {
    drawPolygon(
      ctx,
      [[-11, 7], [-11, -6], [-5, 0], [0, -9], [5, 0], [11, -6], [11, 7]],
      '#2d1e15',
    );
  } else if (kind === 'bell') {
    ctx.beginPath();
    ctx.moveTo(-9, 6);
    ctx.lineTo(-7.5, -2.5);
    ctx.quadraticCurveTo(-7.5, -11, 0, -11);
    ctx.quadraticCurveTo(7.5, -11, 7.5, -2.5);
    ctx.lineTo(9, 6);
    ctx.closePath();
    ctx.fillStyle = '#f2dfa8';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 8.5, 2.8, 0, Math.PI * 2);
    ctx.fillStyle = '#2d1e15';
    ctx.fill();
  } else if (kind === 'ticket') {
    ctx.fillStyle = '#f3e6c8';
    ctx.fillRect(-11, -7.5, 22, 15);
    ctx.strokeStyle = '#3d5c78';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-6, -2.5);
    ctx.lineTo(6, -2.5);
    ctx.stroke();
    ctx.strokeStyle = '#a63a4b';
    ctx.beginPath();
    ctx.moveTo(-6, 2.5);
    ctx.lineTo(4, 2.5);
    ctx.stroke();
  } else if (kind === 'mug') {
    ctx.fillStyle = '#f2ead9';
    ctx.fillRect(-7.5, -5, 13, 13);
    ctx.strokeStyle = '#f2ead9';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(5.5, 1.5, 4.5, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-2.5, -10.5);
    ctx.lineTo(-2.5, -7.5);
    ctx.moveTo(2.5, -11.5);
    ctx.lineTo(2.5, -8);
    ctx.stroke();
  } else if (kind === 'vinyl') {
    ctx.strokeStyle = 'rgba(236, 232, 242, 0.35)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 6.2, 0, Math.PI * 2);
    ctx.fillStyle = '#d9b675';
    ctx.fill();
  }

  ctx.restore();
}

export async function renderKeepsakeCard(input: KeepsakeInput): Promise<{dataUrl: string; blob: Blob | null}> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => window.setTimeout(resolve, 1200)),
      ]);
    } catch {
      // continue with fallback fonts
    }
  }

  const [puppyImg, kittenImg] = await Promise.all([
    loadImage(ASSETS.puppy),
    loadImage(ASSETS.kitten),
  ]);

  const W = 1080;

  // Measure wrapped wish and certificate lines first so nothing is truncated
  const measureCanvas = document.createElement('canvas');
  const mctx = measureCanvas.getContext('2d');
  const wishBody = input.wishText.trim()
    ? `«${input.wishText.trim()}»`
    : 'Чтобы поездок на два города стало меньше, а встреч больше.';
  const wonCerts = CERTIFICATES.filter((c) => input.wonCertificateIds.includes(c.id));
  const certSummary = wonCerts.map((c) => c.shortTitle).join(' · ');

  let wishLines: string[] = [wishBody];
  let certLines: string[] = certSummary ? [certSummary] : [];
  if (mctx) {
    mctx.font = 'italic 500 32px "Cormorant Garamond", Georgia, serif';
    wishLines = wrapText(mctx, wishBody, W - 300);
    mctx.font = '400 19px "Manrope", system-ui, sans-serif';
    certLines = certSummary ? wrapText(mctx, certSummary, W - 200) : [];
  }

  const wishBoxHeight = Math.max(174, 88 + wishLines.length * 38 + 32);
  const certBlockHeight = certLines.length > 0 ? certLines.length * 28 + 20 : 0;
  const wishTop = 900;
  const statsY = wishTop + wishBoxHeight + 58;
  const sigY = statsY + 46 + certBlockHeight + 86;
  const H = Math.max(1420, sigY + 120);

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  // Background gradient
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#0f1424');
  bg.addColorStop(0.55, '#19142b');
  bg.addColorStop(1, '#120f20');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle ambient glow behind tree
  const glow = ctx.createRadialGradient(W / 2, 540, 30, W / 2, 540, 400);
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
  ctx.fillText('АРХИВ EMS · ДИНАСТИЯ · 2026', W / 2, 126);

  ctx.fillStyle = '#ece8f2';
  ctx.font = '600 66px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('С Новым годом, morelum', W / 2, 200);

  ctx.fillStyle = '#a8a2bc';
  ctx.font = '400 24px "Manrope", system-ui, sans-serif';
  ctx.fillText(
    input.arrivalPassed ? 'Томск · декабрь 2026' : '30 декабря · 06:50 · Томск',
    W / 2,
    246,
  );

  // Divider line
  ctx.strokeStyle = 'rgba(217, 182, 117, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 110, 280);
  ctx.lineTo(W / 2 + 110, 280);
  ctx.stroke();

  // Scaled pine tree
  const scale = 1.42;
  const offsetX = W / 2 - 200 * scale;
  const offsetY = 304;
  const tx = (x: number) => offsetX + x * scale;
  const ty = (y: number) => offsetY + y * scale;

  ctx.fillStyle = 'rgba(232, 228, 244, 0.14)';
  ctx.beginPath();
  ctx.ellipse(tx(200), ty(384), 125 * scale, 19 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#3a2822';
  ctx.fillRect(tx(180), ty(340), 40 * scale, 44 * scale);

  drawPolygon(ctx, [[tx(200), ty(46)], [tx(124), ty(148)], [tx(276), ty(148)]], '#1d3a37', '#2c534f');
  drawPolygon(ctx, [[tx(200), ty(104)], [tx(98), ty(236)], [tx(302), ty(236)]], '#183230', '#284c49');
  drawPolygon(ctx, [[tx(200), ty(174)], [tx(72), ty(344)], [tx(328), ty(344)]], '#142b29', '#234542');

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

  for (const slot of TREE_SLOTS) {
    const px = tx(slot.x);
    const py = ty(slot.y);
    const ornId = input.placedOrnaments[slot.id];
    const orn = ORNAMENTS.find((o) => o.id === ornId);

    if (orn) {
      drawOrnamentBadge(ctx, orn.kind, orn.color, px, py, puppyImg, kittenImg);
    } else {
      ctx.beginPath();
      ctx.arc(px, py, 5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(217, 182, 117, 0.72)';
      ctx.fill();
    }
  }

  // Wish block (auto-sized)
  ctx.fillStyle = 'rgba(34, 28, 53, 0.85)';
  ctx.strokeStyle = 'rgba(217, 182, 117, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(110, wishTop, W - 220, wishBoxHeight, 18);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#d9b675';
  ctx.font = '500 18px "IBM Plex Mono", monospace';
  ctx.fillText('ЖЕЛАНИЕ НА 2027 ГОД', W / 2, wishTop + 44);

  ctx.fillStyle = '#ece8f2';
  ctx.font = 'italic 500 32px "Cormorant Garamond", Georgia, serif';
  wishLines.forEach((line, i) => {
    ctx.fillText(line, W / 2, wishTop + 92 + i * 38);
  });

  // Stats & full list of won certificates
  ctx.fillStyle = '#a8a2bc';
  ctx.font = '400 20px "IBM Plex Mono", monospace';
  ctx.fillText(
    `Ключи: ${input.keysCount}/${input.keysTotal}  ·  Сертификаты: ${wonCerts.length}/${CERTIFICATES.length}`,
    W / 2,
    statsY,
  );

  if (certLines.length > 0) {
    ctx.fillStyle = '#c9c2da';
    ctx.font = '400 19px "Manrope", system-ui, sans-serif';
    certLines.forEach((line, i) => {
      ctx.fillText(line, W / 2, statsY + 46 + i * 28);
    });
  }

  ctx.fillStyle = '#d9b675';
  ctx.font = 'italic 500 32px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('С любовью, твой Тоша', W / 2, sigY);

  const dataUrl = canvas.toDataURL('image/png');
  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob((b) => resolve(b), 'image/png');
  });

  return {dataUrl, blob};
}

export async function downloadKeepsakeCard(
  input: KeepsakeInput,
): Promise<{dataUrl: string; blob: Blob | null; downloaded: boolean}> {
  const {dataUrl, blob} = await renderKeepsakeCard(input);
  const filename = 'arkhiv-ems-otkrytka-2027.png';

  try {
    const url = blob ? URL.createObjectURL(blob) : dataUrl;
    const link = document.createElement('a');
    link.download = filename;
    link.href = url;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    if (blob) {
      window.setTimeout(() => URL.revokeObjectURL(url), 10000);
    }
    return {dataUrl, blob, downloaded: true};
  } catch {
    return {dataUrl, blob, downloaded: false};
  }
}

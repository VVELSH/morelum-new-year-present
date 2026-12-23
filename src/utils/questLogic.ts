export type ChapterId = 'map' | 'envelopes' | 'arcade' | 'scratch' | 'wheel' | 'finale';

export interface QuestProgress {
  unlocked: boolean;
  openedEnvelopes: string[];
  bestScore: number;
  arcadeWon: boolean;
  scratchedCards: string[];
  wonCertificates: string[];
  usedCertificates: string[];
  spinsUsed: number;
  placedOrnaments: Record<string, string>; // slotId -> ornamentId
  wishText: string;
  soundOn: boolean;
}

export const STORAGE_KEY = 'ems_dynasty_quest_v1';
export const ARCADE_TARGET_SCORE = 25;
export const ARCADE_MAX_LIVES = 3;
export const WHEEL_REQUIRED_SPINS = 4;

export const DEFAULT_PROGRESS: QuestProgress = {
  unlocked: false,
  openedEnvelopes: [],
  bestScore: 0,
  arcadeWon: false,
  scratchedCards: [],
  wonCertificates: [],
  usedCertificates: [],
  spinsUsed: 0,
  placedOrnaments: {},
  wishText: '',
  soundOn: true,
};

/**
 * Validates the anniversary date password: 1 сентября 2026 года.
 * Forgives common Russian and numeric variations.
 */
export function isPasswordValid(raw: string): boolean {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/\s+/g, ' ');

  if (!cleaned) {
    return false;
  }

  const numericCompact = cleaned.replace(/[.\-/\s]/g, '');
  if (
    numericCompact === '01092026' ||
    numericCompact === '192026' ||
    numericCompact === '1092026' ||
    numericCompact === '010926' ||
    numericCompact === '1926' ||
    numericCompact === '20260901'
  ) {
    return true;
  }

  if (/^0?1[\s.\-/]+0?9[\s.\-/]+(20)?26$/.test(cleaned)) {
    return true;
  }

  if (/^0?1\s+сентября(\s+2026(\s*г\.?|\s+года)?)?$/.test(cleaned)) {
    return true;
  }

  if (/^0?1\s+сент(\s+2026)?$/.test(cleaned)) {
    return true;
  }

  return false;
}

export interface CountdownParts {
  arrived: boolean;
  totalMs: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

export function getCountdownParts(targetIso: string, nowMs: number = Date.now()): CountdownParts {
  const targetMs = new Date(targetIso).getTime();
  const diff = targetMs - nowMs;

  if (!Number.isFinite(targetMs) || diff <= 0) {
    return {arrived: true, totalMs: 0, days: 0, hours: 0, minutes: 0, seconds: 0};
  }

  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {arrived: false, totalMs: diff, days, hours, minutes, seconds};
}

export function pad2(n: number): string {
  return String(Math.max(0, Math.floor(n))).padStart(2, '0');
}

export function getRussianPlural(count: number, one: string, few: string, many: string): string {
  const abs = Math.abs(count) % 100;
  const last = abs % 10;
  if (abs >= 11 && abs <= 19) return many;
  if (last === 1) return one;
  if (last >= 2 && last <= 4) return few;
  return many;
}

export type ArcadeItemKind =
  | 'snowflake'
  | 'heart'
  | 'gift'
  | 'kitten'
  | 'puppy'
  | 'mandarin'
  | 'stone'
  | 'drawing';

export interface ArcadeItemSpec {
  kind: ArcadeItemKind;
  points: number;
  damage: number;
  radius: number;
  speedMin: number;
  speedMax: number;
  label: string;
}

export const ARCADE_ITEM_SPECS: Record<ArcadeItemKind, ArcadeItemSpec> = {
  snowflake: {kind: 'snowflake', points: 1, damage: 0, radius: 15, speedMin: 115, speedMax: 170, label: '+1'},
  heart: {kind: 'heart', points: 2, damage: 0, radius: 16, speedMin: 130, speedMax: 185, label: '+2'},
  gift: {kind: 'gift', points: 3, damage: 0, radius: 18, speedMin: 145, speedMax: 205, label: '+3'},
  kitten: {kind: 'kitten', points: 4, damage: 0, radius: 22, speedMin: 145, speedMax: 195, label: '+4 котёнок'},
  puppy: {kind: 'puppy', points: 5, damage: 0, radius: 23, speedMin: 150, speedMax: 210, label: '+5 щенок'},
  mandarin: {kind: 'mandarin', points: 5, damage: 0, radius: 17, speedMin: 165, speedMax: 225, label: '+5 мандарин'},
  stone: {kind: 'stone', points: 0, damage: 1, radius: 19, speedMin: 155, speedMax: 225, label: 'камни'},
  drawing: {kind: 'drawing', points: 0, damage: 1, radius: 20, speedMin: 145, speedMax: 205, label: 'инж. графика'},
};

export interface CatchOutcome {
  nextScore: number;
  nextLives: number;
  notice: string | null;
  allergyFlash: boolean;
  wonNow: boolean;
  gameOver: boolean;
}

export function resolveArcadeCatch(
  kind: ArcadeItemKind,
  currentScore: number,
  currentLives: number,
  targetScore: number = ARCADE_TARGET_SCORE,
): CatchOutcome {
  const spec = ARCADE_ITEM_SPECS[kind];
  const nextScore = currentScore + spec.points;
  const nextLives = Math.max(0, currentLives - spec.damage);

  let notice: string | null = null;
  let allergyFlash = false;

  if (kind === 'mandarin') {
    notice = 'Мандарин пойман: +5, но кожа чуть краснеет';
    allergyFlash = true;
  } else if (kind === 'stone') {
    notice = 'Опять камни поставили!';
  } else if (kind === 'drawing') {
    notice = 'Прилетел чертёж по инженерной графике';
  } else if (kind === 'puppy') {
    notice = 'Зимний щенок: +5';
  } else if (kind === 'kitten') {
    notice = 'Сонный котёнок: +4';
  }

  return {
    nextScore,
    nextLives,
    notice,
    allergyFlash,
    wonNow: currentScore < targetScore && nextScore >= targetScore,
    gameOver: nextLives <= 0,
  };
}

export function clampPlayerX(x: number, width: number, paddleWidth: number): number {
  const half = paddleWidth / 2;
  if (width <= paddleWidth) return width / 2;
  return Math.max(half, Math.min(width - half, x));
}

export function circleHitsPaddle(
  cx: number,
  cy: number,
  radius: number,
  paddleX: number,
  paddleY: number,
  paddleWidth: number,
  paddleHeight: number,
): boolean {
  const nearestX = Math.max(paddleX - paddleWidth / 2, Math.min(cx, paddleX + paddleWidth / 2));
  const nearestY = Math.max(paddleY - paddleHeight / 2, Math.min(cy, paddleY + paddleHeight / 2));
  const dx = cx - nearestX;
  const dy = cy - nearestY;
  return dx * dx + dy * dy <= radius * radius;
}

/**
 * Picks an uncollected certificate index so wheel spins never repeat prematurely.
 */
export function pickNextCertificateIndex(
  allIds: string[],
  wonIds: string[],
  randomValue: number = Math.random(),
): number {
  if (allIds.length === 0) return -1;
  const wonSet = new Set(wonIds);
  const available = allIds
    .map((id, idx) => ({id, idx}))
    .filter((item) => !wonSet.has(item.id));

  const pool = available.length > 0 ? available : allIds.map((id, idx) => ({id, idx}));
  const clamped = Math.max(0, Math.min(0.999999, randomValue));
  return pool[Math.floor(clamped * pool.length)].idx;
}

export function computeWheelTargetRotation(
  currentRotation: number,
  targetIndex: number,
  totalSegments: number,
  extraTurns: number = 5,
): number {
  if (totalSegments <= 0) return currentRotation;
  const sliceAngle = 360 / totalSegments;
  // Pointer is at the top (0 deg). Align segment center to 0 deg clockwise.
  const desiredMod = (360 - (targetIndex * sliceAngle + sliceAngle / 2)) % 360;
  const currentMod = ((currentRotation % 360) + 360) % 360;
  let delta = desiredMod - currentMod;
  if (delta <= 0) delta += 360;
  return currentRotation + extraTurns * 360 + delta;
}

export interface KeyStatus {
  envelopes: boolean;
  arcade: boolean;
  scratch: boolean;
  wheel: boolean;
  count: number;
  allCollected: boolean;
}

export function computeKeyStatus(
  progress: QuestProgress,
  totalEnvelopes: number,
  totalScratchCards: number,
): KeyStatus {
  const envelopes = progress.openedEnvelopes.length >= totalEnvelopes;
  const arcade = progress.arcadeWon;
  const scratch = progress.scratchedCards.length >= totalScratchCards;
  const wheel = progress.spinsUsed >= WHEEL_REQUIRED_SPINS;
  const count = [envelopes, arcade, scratch, wheel].filter(Boolean).length;
  return {envelopes, arcade, scratch, wheel, count, allCollected: count === 4};
}

export function sanitizeProgress(raw: unknown): QuestProgress {
  if (!raw || typeof raw !== 'object') return {...DEFAULT_PROGRESS};
  const obj = raw as Partial<QuestProgress>;
  return {
    unlocked: Boolean(obj.unlocked),
    openedEnvelopes: Array.isArray(obj.openedEnvelopes)
      ? obj.openedEnvelopes.filter((x): x is string => typeof x === 'string')
      : [],
    bestScore: typeof obj.bestScore === 'number' && Number.isFinite(obj.bestScore) ? Math.max(0, obj.bestScore) : 0,
    arcadeWon: Boolean(obj.arcadeWon),
    scratchedCards: Array.isArray(obj.scratchedCards)
      ? obj.scratchedCards.filter((x): x is string => typeof x === 'string')
      : [],
    wonCertificates: Array.isArray(obj.wonCertificates)
      ? obj.wonCertificates.filter((x): x is string => typeof x === 'string')
      : [],
    usedCertificates: Array.isArray(obj.usedCertificates)
      ? obj.usedCertificates.filter((x): x is string => typeof x === 'string')
      : [],
    spinsUsed: typeof obj.spinsUsed === 'number' && Number.isFinite(obj.spinsUsed) ? Math.max(0, Math.floor(obj.spinsUsed)) : 0,
    placedOrnaments:
      obj.placedOrnaments && typeof obj.placedOrnaments === 'object' && !Array.isArray(obj.placedOrnaments)
        ? Object.fromEntries(
            Object.entries(obj.placedOrnaments).filter(
              (entry): entry is [string, string] => typeof entry[0] === 'string' && typeof entry[1] === 'string',
            ),
          )
        : {},
    wishText: typeof obj.wishText === 'string' ? obj.wishText.slice(0, 140) : '',
    soundOn: typeof obj.soundOn === 'boolean' ? obj.soundOn : true,
  };
}

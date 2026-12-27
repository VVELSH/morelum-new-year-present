export type ChapterId =
  | 'map'
  | 'envelopes'
  | 'arcade'
  | 'scratch'
  | 'wheel'
  | 'memory'
  | 'route'
  | 'sort'
  | 'finale';

export interface QuestProgress {
  unlocked: boolean;
  openedEnvelopes: string[];
  bestScore: number;
  arcadeWon: boolean;
  scratchedCards: string[];
  wonCertificates: string[];
  usedCertificates: string[];
  spinsUsed: number;
  memoryWon: boolean;
  memoryBestMoves: number;
  routeWon: boolean;
  sortWon: boolean;
  sortBestScore: number;
  placedOrnaments: Record<string, string>; // slotId -> ornamentId
  wishText: string;
  soundOn: boolean;
}

export const STORAGE_KEY = 'ems_dynasty_quest_v1';
export const ARCADE_TARGET_SCORE = 25;
export const ARCADE_MAX_LIVES = 3;
export const WHEEL_REQUIRED_SPINS = 4;
export const SORT_TARGET_SCORE = 10;
export const SORT_MAX_LIVES = 3;

export const DEFAULT_PROGRESS: QuestProgress = {
  unlocked: false,
  openedEnvelopes: [],
  bestScore: 0,
  arcadeWon: false,
  scratchedCards: [],
  wonCertificates: [],
  usedCertificates: [],
  spinsUsed: 0,
  memoryWon: false,
  memoryBestMoves: 0,
  routeWon: false,
  sortWon: false,
  sortBestScore: 0,
  placedOrnaments: {},
  wishText: '',
  soundOn: true,
};

/**
 * Auto-formats numeric date input into DD.MM.YYYY while keeping letter-based
 * inputs (e.g. "1 сентября") untouched.
 */
export function formatPasswordInput(raw: string): string {
  if (/[а-яёa-z]/i.test(raw)) {
    return raw.replace(/^\s+/, '').replace(/\s{2,}/g, ' ');
  }
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}.${digits.slice(2)}`;
  return `${digits.slice(0, 2)}.${digits.slice(2, 4)}.${digits.slice(4)}`;
}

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
  kitten: {kind: 'kitten', points: 5, damage: 0, radius: 22, speedMin: 145, speedMax: 195, label: '+5 котёнок'},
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
    notice = 'Сонный котёнок: +5';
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

/* -------------------------------------------------------------------------- */
/*  Memory mini-game                                                          */
/* -------------------------------------------------------------------------- */

export interface MemoryCardInstance {
  uid: string;
  pairId: string;
}

export function buildMemoryDeck(
  pairIds: string[],
  randomFn: () => number = Math.random,
): MemoryCardInstance[] {
  const deck: MemoryCardInstance[] = [];
  for (const pairId of pairIds) {
    deck.push({uid: `${pairId}-a`, pairId});
    deck.push({uid: `${pairId}-b`, pairId});
  }
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.max(0, Math.min(0.999999, randomFn())) * (i + 1));
    const tmp = deck[i];
    deck[i] = deck[j];
    deck[j] = tmp;
  }
  return deck;
}

/* -------------------------------------------------------------------------- */
/*  Route puzzle mini-game (5x5 grid: Barnaul -> Novosibirsk -> Tomsk)        */
/* -------------------------------------------------------------------------- */

// Directions: 0 = N, 1 = E, 2 = S, 3 = W
export type RouteDir = 0 | 1 | 2 | 3;
export type RouteTileShape = 'straight' | 'corner' | 'stub' | 'stone' | 'empty';

export interface RouteTileState {
  id: string;
  col: number;
  row: number;
  shape: RouteTileShape;
  rotation: number; // 0..3 quarter-turns clockwise
  fixed?: boolean;
  cityLabel?: string;
  role?: 'start' | 'checkpoint' | 'goal' | 'stone' | 'scenery';
}

export const ROUTE_COLS = 5;
export const ROUTE_ROWS = 5;

const BASE_DIRS: Record<RouteTileShape, RouteDir[]> = {
  straight: [0, 2], // N-S at rot 0; E-W at rot 1
  corner: [0, 1], // N-E at rot 0; E-S at rot 1; S-W at rot 2; W-N at rot 3
  stub: [0], // N at rot 0
  stone: [],
  empty: [],
};

const DIR_DELTA: Record<RouteDir, {dc: number; dr: number; opposite: RouteDir}> = {
  0: {dc: 0, dr: -1, opposite: 2},
  1: {dc: 1, dr: 0, opposite: 3},
  2: {dc: 0, dr: 1, opposite: 0},
  3: {dc: -1, dr: 0, opposite: 1},
};

export function getConnectedDirs(shape: RouteTileShape, rotation: number): RouteDir[] {
  const rot = ((rotation % 4) + 4) % 4;
  return BASE_DIRS[shape].map((d) => ((d + rot) % 4) as RouteDir);
}

export const ROUTE_SOLVED_ROTATIONS: Record<string, number> = {
  '0-3': 0, // N-S
  '0-2': 1, // E-S
  '1-2': 1, // E-W
  '2-2': 3, // W-N
  '2-0': 1, // E-S
  '3-0': 1, // E-W
  '4-0': 2, // S-W
  '4-1': 3, // W-N
  '3-1': 1, // E-S
  '3-2': 0, // N-S
  '3-3': 0, // N-E
  '4-3': 2, // S-W
};

export function createRouteBoard(
  shuffle: boolean = false,
  randomFn: () => number = Math.random,
): RouteTileState[] {
  // Unique winding 15-tile route (12 rotatable tiles) avoiding 5 stone tiles:
  // (0,4) Barnaul [N] -> (0,3) [N-S] -> (0,2) [E-S] -> (1,2) [E-W] -> (2,2) [W-N]
  // -> (2,1) Novosibirsk [N-S] -> (2,0) [E-S] -> (3,0) [E-W] -> (4,0) [S-W]
  // -> (4,1) [W-N] -> (3,1) [E-S] -> (3,2) [N-S] -> (3,3) [N-E] -> (4,3) [S-W]
  // -> (4,4) Tomsk [N]
  const base: RouteTileState[] = [
    // Row 0
    {id: '0-0', col: 0, row: 0, shape: 'empty', rotation: 0, fixed: true, role: 'scenery'},
    {id: '1-0', col: 1, row: 0, shape: 'stone', rotation: 0, fixed: true, role: 'stone'},
    {id: '2-0', col: 2, row: 0, shape: 'corner', rotation: 3}, // solved: 1 (E-S)
    {id: '3-0', col: 3, row: 0, shape: 'straight', rotation: 0}, // solved: 1 (E-W)
    {id: '4-0', col: 4, row: 0, shape: 'corner', rotation: 0}, // solved: 2 (S-W)

    // Row 1
    {id: '0-1', col: 0, row: 1, shape: 'stone', rotation: 0, fixed: true, role: 'stone'},
    {id: '1-1', col: 1, row: 1, shape: 'empty', rotation: 0, fixed: true, role: 'scenery'},
    {id: '2-1', col: 2, row: 1, shape: 'straight', rotation: 0, fixed: true, cityLabel: 'Новосибирск', role: 'checkpoint'},
    {id: '3-1', col: 3, row: 1, shape: 'corner', rotation: 3}, // solved: 1 (E-S)
    {id: '4-1', col: 4, row: 1, shape: 'corner', rotation: 1}, // solved: 3 (W-N)

    // Row 2
    {id: '0-2', col: 0, row: 2, shape: 'corner', rotation: 2}, // solved: 1 (E-S)
    {id: '1-2', col: 1, row: 2, shape: 'straight', rotation: 0}, // solved: 1 (E-W)
    {id: '2-2', col: 2, row: 2, shape: 'corner', rotation: 1}, // solved: 3 (W-N)
    {id: '3-2', col: 3, row: 2, shape: 'straight', rotation: 1}, // solved: 0 (N-S)
    {id: '4-2', col: 4, row: 2, shape: 'stone', rotation: 0, fixed: true, role: 'stone'},

    // Row 3
    {id: '0-3', col: 0, row: 3, shape: 'straight', rotation: 1}, // solved: 0 (N-S)
    {id: '1-3', col: 1, row: 3, shape: 'stone', rotation: 0, fixed: true, role: 'stone'},
    {id: '2-3', col: 2, row: 3, shape: 'empty', rotation: 0, fixed: true, role: 'scenery'},
    {id: '3-3', col: 3, row: 3, shape: 'corner', rotation: 2}, // solved: 0 (N-E)
    {id: '4-3', col: 4, row: 3, shape: 'corner', rotation: 0}, // solved: 2 (S-W)

    // Row 4
    {id: '0-4', col: 0, row: 4, shape: 'stub', rotation: 0, fixed: true, cityLabel: 'Барнаул', role: 'start'},
    {id: '1-4', col: 1, row: 4, shape: 'empty', rotation: 0, fixed: true, role: 'scenery'},
    {id: '2-4', col: 2, row: 4, shape: 'stone', rotation: 0, fixed: true, role: 'stone'},
    {id: '3-4', col: 3, row: 4, shape: 'empty', rotation: 0, fixed: true, role: 'scenery'},
    {id: '4-4', col: 4, row: 4, shape: 'stub', rotation: 0, fixed: true, cityLabel: 'Томск', role: 'goal'},
  ];

  if (!shuffle) return base;

  let board = base.map((tile) => {
    if (tile.fixed) return tile;
    const step = tile.shape === 'straight' ? 1 + Math.floor(randomFn() * 2) : Math.floor(randomFn() * 4);
    return {...tile, rotation: (tile.rotation + step) % 4};
  });

  // Ensure shuffled board never starts already solved
  if (evaluateRouteBoard(board).solved) {
    board = board.map((tile) => {
      if (tile.id === '0-2') {
        const solvedRot = ROUTE_SOLVED_ROTATIONS['0-2'];
        return {...tile, rotation: (solvedRot + 2) % 4};
      }
      return tile;
    });
  }

  return board;
}

export function createInitialRouteBoard(): RouteTileState[] {
  return createRouteBoard(false);
}

export interface RouteEvalResult {
  connectedIds: string[];
  reachedCheckpoint: boolean;
  reachedGoal: boolean;
  solved: boolean;
}

export function evaluateRouteBoard(board: RouteTileState[]): RouteEvalResult {
  const byPos = new Map<string, RouteTileState>();
  let start: RouteTileState | undefined;
  let checkpointId: string | undefined;
  let goalId: string | undefined;

  for (const tile of board) {
    byPos.set(`${tile.col}-${tile.row}`, tile);
    if (tile.role === 'start') start = tile;
    if (tile.role === 'checkpoint') checkpointId = tile.id;
    if (tile.role === 'goal') goalId = tile.id;
  }

  if (!start) {
    return {connectedIds: [], reachedCheckpoint: false, reachedGoal: false, solved: false};
  }

  const visited = new Set<string>([start.id]);
  const queue: RouteTileState[] = [start];

  while (queue.length > 0) {
    const cur = queue.shift()!;
    const dirs = getConnectedDirs(cur.shape, cur.rotation);
    for (const d of dirs) {
      const {dc, dr, opposite} = DIR_DELTA[d];
      const next = byPos.get(`${cur.col + dc}-${cur.row + dr}`);
      if (!next || visited.has(next.id) || next.shape === 'stone' || next.shape === 'empty') continue;
      const nextDirs = getConnectedDirs(next.shape, next.rotation);
      if (nextDirs.includes(opposite)) {
        visited.add(next.id);
        queue.push(next);
      }
    }
  }

  const reachedCheckpoint = checkpointId ? visited.has(checkpointId) : true;
  const reachedGoal = goalId ? visited.has(goalId) : false;

  return {
    connectedIds: Array.from(visited),
    reachedCheckpoint,
    reachedGoal,
    solved: reachedCheckpoint && reachedGoal,
  };
}

/* -------------------------------------------------------------------------- */
/*  Evening sort mini-game                                                    */
/* -------------------------------------------------------------------------- */

export type SortChoice = 'keep' | 'drop';

export interface SortOutcome {
  correct: boolean;
  nextScore: number;
  nextLives: number;
  wonNow: boolean;
  gameOver: boolean;
}

export function resolveSortChoice(
  expected: SortChoice,
  picked: SortChoice,
  currentScore: number,
  currentLives: number,
  targetScore: number = SORT_TARGET_SCORE,
): SortOutcome {
  const correct = expected === picked;
  const nextScore = correct ? currentScore + 1 : currentScore;
  const nextLives = correct ? currentLives : Math.max(0, currentLives - 1);
  return {
    correct,
    nextScore,
    nextLives,
    wonNow: correct && currentScore < targetScore && nextScore >= targetScore,
    gameOver: nextLives <= 0,
  };
}

/* -------------------------------------------------------------------------- */
/*  Keys & persistence                                                        */
/* -------------------------------------------------------------------------- */

export interface KeyStatus {
  envelopes: boolean;
  arcade: boolean;
  scratch: boolean;
  wheel: boolean;
  memory: boolean;
  route: boolean;
  sort: boolean;
  count: number;
  total: number;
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
  const memory = progress.memoryWon;
  const route = progress.routeWon;
  const sort = progress.sortWon;
  const flags = [envelopes, arcade, scratch, wheel, memory, route, sort];
  const count = flags.filter(Boolean).length;
  const total = flags.length;
  return {envelopes, arcade, scratch, wheel, memory, route, sort, count, total, allCollected: count === total};
}

export interface ProgressAllowlists {
  envelopeIds?: ReadonlyArray<string>;
  scratchIds?: ReadonlyArray<string>;
  certificateIds?: ReadonlyArray<string>;
  ornamentIds?: ReadonlyArray<string>;
  slotIds?: ReadonlyArray<string>;
}

function sanitizeIdList(value: unknown, allowlist?: ReadonlyArray<string>): string[] {
  if (!Array.isArray(value)) return [];
  const allowed = allowlist ? new Set(allowlist) : null;
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of value) {
    if (typeof item !== 'string') continue;
    if (allowed && !allowed.has(item)) continue;
    if (seen.has(item)) continue;
    seen.add(item);
    result.push(item);
  }
  return result;
}

export function sanitizeProgress(raw: unknown, allowlists?: ProgressAllowlists): QuestProgress {
  if (!raw || typeof raw !== 'object') return {...DEFAULT_PROGRESS};
  const obj = raw as Partial<QuestProgress>;
  const allowedOrnaments = allowlists?.ornamentIds ? new Set(allowlists.ornamentIds) : null;
  const allowedSlots = allowlists?.slotIds ? new Set(allowlists.slotIds) : null;

  const placedOrnaments: Record<string, string> = {};
  if (obj.placedOrnaments && typeof obj.placedOrnaments === 'object' && !Array.isArray(obj.placedOrnaments)) {
    const usedOrnaments = new Set<string>();
    for (const [slotId, ornId] of Object.entries(obj.placedOrnaments)) {
      if (typeof slotId !== 'string' || typeof ornId !== 'string') continue;
      if (allowedSlots && !allowedSlots.has(slotId)) continue;
      if (allowedOrnaments && !allowedOrnaments.has(ornId)) continue;
      if (usedOrnaments.has(ornId)) continue;
      usedOrnaments.add(ornId);
      placedOrnaments[slotId] = ornId;
    }
  }

  return {
    unlocked: Boolean(obj.unlocked),
    openedEnvelopes: sanitizeIdList(obj.openedEnvelopes, allowlists?.envelopeIds),
    bestScore: typeof obj.bestScore === 'number' && Number.isFinite(obj.bestScore) ? Math.max(0, obj.bestScore) : 0,
    arcadeWon: Boolean(obj.arcadeWon),
    scratchedCards: sanitizeIdList(obj.scratchedCards, allowlists?.scratchIds),
    wonCertificates: sanitizeIdList(obj.wonCertificates, allowlists?.certificateIds),
    usedCertificates: sanitizeIdList(obj.usedCertificates, allowlists?.certificateIds),
    spinsUsed: typeof obj.spinsUsed === 'number' && Number.isFinite(obj.spinsUsed) ? Math.max(0, Math.floor(obj.spinsUsed)) : 0,
    memoryWon: Boolean(obj.memoryWon),
    memoryBestMoves:
      typeof obj.memoryBestMoves === 'number' && Number.isFinite(obj.memoryBestMoves)
        ? Math.max(0, Math.floor(obj.memoryBestMoves))
        : 0,
    routeWon: Boolean(obj.routeWon),
    sortWon: Boolean(obj.sortWon),
    sortBestScore:
      typeof obj.sortBestScore === 'number' && Number.isFinite(obj.sortBestScore)
        ? Math.max(0, Math.floor(obj.sortBestScore))
        : 0,
    placedOrnaments,
    wishText: typeof obj.wishText === 'string' ? obj.wishText.slice(0, 140) : '',
    soundOn: typeof obj.soundOn === 'boolean' ? obj.soundOn : true,
  };
}

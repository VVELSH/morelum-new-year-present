import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ARCADE_TARGET_SCORE,
  DEFAULT_PROGRESS,
  ROUTE_SOLVED_ROTATIONS,
  buildMemoryDeck,
  circleHitsPaddle,
  clampPlayerX,
  computeKeyStatus,
  computeWheelTargetRotation,
  createInitialRouteBoard,
  createRouteBoard,
  evaluateRouteBoard,
  formatPasswordInput,
  getCountdownParts,
  getRussianPlural,
  isPasswordValid,
  pickNextCertificateIndex,
  resolveArcadeCatch,
  resolveSortChoice,
  sanitizeProgress,
} from './questLogic';

test('password auto-formatter formats digits into DD.MM.YYYY while keeping words intact', () => {
  assert.equal(formatPasswordInput(''), '');
  assert.equal(formatPasswordInput('01'), '01');
  assert.equal(formatPasswordInput('010'), '01.0');
  assert.equal(formatPasswordInput('0109'), '01.09');
  assert.equal(formatPasswordInput('01092026'), '01.09.2026');
  assert.equal(formatPasswordInput('01.09.2026'), '01.09.2026');
  assert.equal(formatPasswordInput('01.'), '01');
  assert.equal(formatPasswordInput('1 сентября'), '1 сентября');
  assert.equal(formatPasswordInput('  01  сентября'), '01 сентября');
  assert.equal(isPasswordValid(formatPasswordInput('01092026')), true);
});

test('getRussianPlural selects correct singular, paucal, and plural forms', () => {
  assert.equal(getRussianPlural(1, 'ход', 'хода', 'ходов'), 'ход');
  assert.equal(getRussianPlural(2, 'ход', 'хода', 'ходов'), 'хода');
  assert.equal(getRussianPlural(5, 'ход', 'хода', 'ходов'), 'ходов');
  assert.equal(getRussianPlural(11, 'ход', 'хода', 'ходов'), 'ходов');
  assert.equal(getRussianPlural(21, 'ход', 'хода', 'ходов'), 'ход');
  assert.equal(getRussianPlural(24, 'ход', 'хода', 'ходов'), 'хода');
});

test('password validator accepts September 1, 2026 variants and rejects wrong dates', () => {
  assert.equal(isPasswordValid('01.09.2026'), true);
  assert.equal(isPasswordValid('1.9.2026'), true);
  assert.equal(isPasswordValid('01092026'), true);
  assert.equal(isPasswordValid('1 сентября 2026'), true);
  assert.equal(isPasswordValid('01 сентября'), true);
  assert.equal(isPasswordValid('01.09.26'), true);
  assert.equal(isPasswordValid('29.12.2026'), false);
  assert.equal(isPasswordValid('1926'), false);
  assert.equal(isPasswordValid(''), false);
  assert.equal(isPasswordValid('1234'), false);
});

test('countdown computes remaining time for Tomsk UTC+7 arrival accurately', () => {
  const target = '2026-12-30T06:50:00+07:00';
  const targetMs = new Date(target).getTime();
  const oneDayTwoHours = targetMs - (86400 * 1000 + 2 * 3600 * 1000 + 15 * 60 * 1000 + 30 * 1000);
  const parts = getCountdownParts(target, oneDayTwoHours);
  assert.equal(parts.arrived, false);
  assert.equal(parts.days, 1);
  assert.equal(parts.hours, 2);
  assert.equal(parts.minutes, 15);
  assert.equal(parts.seconds, 30);

  const arrived = getCountdownParts(target, targetMs + 5000);
  assert.equal(arrived.arrived, true);
  assert.equal(arrived.totalMs, 0);
});

test('arcade catch resolves points, mandarin allergy flash, hazards, and win threshold', () => {
  const mandarin = resolveArcadeCatch('mandarin', ARCADE_TARGET_SCORE - 3, 3, ARCADE_TARGET_SCORE);
  assert.equal(mandarin.nextScore, ARCADE_TARGET_SCORE + 2);
  assert.equal(mandarin.nextLives, 3);
  assert.equal(mandarin.allergyFlash, true);
  assert.equal(mandarin.wonNow, true);

  const stone = resolveArcadeCatch('stone', 10, 1, ARCADE_TARGET_SCORE);
  assert.equal(stone.nextLives, 0);
  assert.equal(stone.gameOver, true);
  assert.equal(stone.nextScore, 10);

  const puppy = resolveArcadeCatch('puppy', 5, 3, ARCADE_TARGET_SCORE);
  assert.equal(puppy.nextScore, 10);
  assert.equal(puppy.allergyFlash, false);
  assert.equal(puppy.wonNow, false);
  assert.equal(ARCADE_TARGET_SCORE, 60);
});

test('clampPlayerX and circleHitsPaddle respect bounds', () => {
  assert.equal(clampPlayerX(-20, 400, 80), 40);
  assert.equal(clampPlayerX(500, 400, 80), 360);
  assert.equal(clampPlayerX(200, 400, 80), 200);
  assert.equal(circleHitsPaddle(200, 300, 15, 200, 310, 80, 16), true);
  assert.equal(circleHitsPaddle(50, 100, 15, 200, 310, 80, 16), false);
});

test('wheel picker avoids already won certificates until all are collected', () => {
  const ids = ['a', 'b', 'c', 'd'];
  const pickedIdx = pickNextCertificateIndex(ids, ['a', 'b', 'd'], 0.01);
  assert.equal(ids[pickedIdx], 'c');

  const rot = computeWheelTargetRotation(0, 2, 9, 5);
  assert.ok(rot > 1800);
  const slice = 360 / 9;
  const landedCenter = (2 * slice + slice / 2 + rot) % 360;
  assert.ok(Math.abs(landedCenter) < 0.001 || Math.abs(landedCenter - 360) < 0.001);
});

test('computeKeyStatus tracks all 7 keys and sanitizeProgress deduplicates and validates IDs', () => {
  const p = sanitizeProgress(
    {
      unlocked: true,
      openedEnvelopes: ['env-1', 'env-1', 'bogus', 'env-2', 'env-3', 'env-4', 'env-5', 'env-6'],
      arcadeWon: true,
      scratchedCards: ['s1', 's1', 's2', 's3', 's4', 's5', 's6'],
      spinsUsed: 4,
      memoryWon: true,
      routeWon: true,
      sortWon: false,
      placedOrnaments: {top: 'orn-star', s1: 'orn-star', fakeSlot: 'orn-emblem'},
    },
    {
      envelopeIds: ['env-1', 'env-2', 'env-3', 'env-4', 'env-5', 'env-6'],
      scratchIds: ['s1', 's2', 's3', 's4', 's5', 's6'],
      ornamentIds: ['orn-star', 'orn-emblem'],
      slotIds: ['top', 's1'],
    },
  );
  assert.equal(p.soundOn, true);
  assert.equal(DEFAULT_PROGRESS.soundOn, true);
  assert.deepEqual(p.openedEnvelopes, ['env-1', 'env-2', 'env-3', 'env-4', 'env-5', 'env-6']);
  assert.deepEqual(p.placedOrnaments, {top: 'orn-star'});

  const dupOnly = sanitizeProgress(
    {openedEnvelopes: ['env-1', 'env-1', 'env-1', 'env-1', 'env-1', 'env-1']},
    {envelopeIds: ['env-1', 'env-2', 'env-3', 'env-4', 'env-5', 'env-6']},
  );
  assert.equal(dupOnly.openedEnvelopes.length, 1);

  const partial = computeKeyStatus(p, 6, 6);
  assert.equal(partial.count, 6);
  assert.equal(partial.total, 7);
  assert.equal(partial.allCollected, false);

  const full = computeKeyStatus({...p, sortWon: true}, 6, 6);
  assert.equal(full.count, 7);
  assert.equal(full.allCollected, true);
});

test('buildMemoryDeck creates balanced shuffled pairs', () => {
  const deck = buildMemoryDeck(['ems', 'had', 'puppy'], () => 0.4);
  assert.equal(deck.length, 6);
  const counts = new Map<string, number>();
  for (const card of deck) {
    counts.set(card.pairId, (counts.get(card.pairId) ?? 0) + 1);
  }
  assert.equal(counts.get('ems'), 2);
  assert.equal(counts.get('had'), 2);
  assert.equal(counts.get('puppy'), 2);
});

test('evaluateRouteBoard detects unsolved initial board, scenery tiles, replay shuffle, and solved route', () => {
  const initial = createInitialRouteBoard();
  assert.equal(initial.length, 25);
  const res0 = evaluateRouteBoard(initial);
  assert.equal(res0.solved, false);
  assert.equal(res0.reachedGoal, false);
  assert.equal(initial.find((t) => t.id === '1-1')?.shape, 'empty');
  assert.equal(initial.find((t) => t.id === '2-3')?.fixed, true);
  assert.equal(initial.filter((t) => !t.fixed).length, 12);

  const shuffled = createRouteBoard(true, () => 0.5);
  assert.equal(evaluateRouteBoard(shuffled).solved, false);

  const solvedBoard = initial.map((tile) => {
    const solvedRot = ROUTE_SOLVED_ROTATIONS[tile.id];
    return solvedRot !== undefined ? {...tile, rotation: solvedRot} : tile;
  });

  const res1 = evaluateRouteBoard(solvedBoard);
  assert.equal(res1.reachedCheckpoint, true);
  assert.equal(res1.reachedGoal, true);
  assert.equal(res1.solved, true);
  assert.equal(res1.connectedIds.length, 15);
});

test('resolveSortChoice handles correct picks, mistakes, victory, and game over', () => {
  const hit = resolveSortChoice('keep', 'keep', 9, 3, 10);
  assert.equal(hit.correct, true);
  assert.equal(hit.nextScore, 10);
  assert.equal(hit.wonNow, true);
  assert.equal(hit.gameOver, false);

  const miss = resolveSortChoice('drop', 'keep', 4, 1, 10);
  assert.equal(miss.correct, false);
  assert.equal(miss.nextScore, 4);
  assert.equal(miss.nextLives, 0);
  assert.equal(miss.gameOver, true);
});

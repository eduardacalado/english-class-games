import { expect, test } from '@jest/globals';
import { roundImpact } from '../../src/app/(student)/jogo/arena/next-day/roundImpact.mjs';

const activeRound = { phase: 'question', roundId: 7, round: 2, life: 3, muttLife: 6 };
const lostRound = { ...activeRound, phase: 'round-result', life: 2 };

test('identifies which fighter lost life when the server closes the current round', () => {
  expect(roundImpact(activeRound, lostRound)).toBe('tribute');
  expect(roundImpact(activeRound, { ...activeRound, phase: 'round-result', muttLife: 5 })).toBe('mutt');
  const finalQuestion = { ...activeRound, life: 1 };
  expect(roundImpact(finalQuestion, { ...finalQuestion, phase: 'finished', life: 0 })).toBe('tribute');
});

test('does not replay saved damage after reload or a duplicate response', () => {
  expect(roundImpact(undefined, lostRound)).toBeUndefined();
  expect(roundImpact(lostRound, lostRound)).toBeUndefined();
  expect(roundImpact(activeRound, { ...lostRound, round: 3 })).toBeUndefined();
  expect(roundImpact(activeRound, { ...lostRound, roundId: 8 })).toBeUndefined();
  expect(roundImpact(activeRound, { ...lostRound, life: 3 })).toBeUndefined();
});

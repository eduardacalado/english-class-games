import { expect, test } from '@jest/globals';
import { arenaLife, backpackFor, backpackIds, cornucopiaOutcome } from '../../src/server/domain/arena.mjs';

test.each([0, 7, 8, 9, 10])('scores an escape with %i correct answers and records actual damage', (correct) => {
  const questions = Array.from({ length: 10 }, () => ({ correctOption: 'A' }));
  const answers = questions.map((question, index) => index < correct ? question.correctOption : 'B');
  const escapedSafely = correct >= 8;
  const escape = Number(!escapedSafely);
  expect(cornucopiaOutcome(questions, answers, 7, 0)).toEqual({
    correct, escapedSafely, life: 7 - escape, damage: { backpack: 0, escape },
  });
  expect(cornucopiaOutcome(questions, answers, 6, 1)).toEqual({
    correct, escapedSafely, life: 6 - escape, damage: { backpack: 1, escape },
  });
  expect(cornucopiaOutcome(questions, answers, 6, 0)).toEqual({
    correct, escapedSafely, life: 6 - escape, damage: { backpack: 0, escape },
  });
});

test('keeps the stored life of an older result without requiring damage history', () => {
  expect(arenaLife(true, { escapedSafely: false })).toBe(5);
  expect(arenaLife(true, { escapedSafely: true })).toBe(6);
});

test.each(backpackIds)('adds the District 9 item to backpack %i without changing the other inventories', (id) => {
  const districtNine = backpackFor(id, 9);
  const otherDistrict = backpackFor(id, 4);
  expect(districtNine.items).toEqual([...otherDistrict.items, 'Sunflower shaped bombs (3)']);
  expect(backpackFor(id, 7)).toEqual(otherDistrict);
});

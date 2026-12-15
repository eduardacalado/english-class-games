import { expect, test } from '@jest/globals';
import { arenaLife, backpackFor, backpackIds, scoreEscape } from '../../src/server/domain/arena.mjs';

test.each([7, 8, 10])('scores an escape with %i correct answers and applies the penalties once', (correct) => {
  const questions = Array.from({ length: 10 }, () => ({ correctOption: 'A' }));
  const answers = questions.map((question, index) => index < correct ? question.correctOption : 'B');
  const result = scoreEscape(questions, answers);
  expect(result).toEqual({ correct, escapedSafely: correct >= 8 });
  expect(arenaLife(false, result.escapedSafely)).toBe(correct >= 8 ? 7 : 6);
  expect(arenaLife(true, result.escapedSafely)).toBe(correct >= 8 ? 6 : 5);
  expect(arenaLife(false, undefined)).toBe(7);
});

test.each(backpackIds)('adds the District 9 item to backpack %i without changing the other inventories', (id) => {
  const districtNine = backpackFor(id, 9);
  const otherDistrict = backpackFor(id, 4);
  expect(districtNine.items).toEqual([...otherDistrict.items, 'Sunflower shaped bombs (3)']);
  expect(backpackFor(id, 7)).toEqual(otherDistrict);
});

import assert from 'node:assert/strict';
import { test } from '@jest/globals';
import { drawInterview, interviewQuestions } from '../../src/server/domain/interview.mjs';

test('sorteia cinco perguntas distintas do banco de 15 do distrito', () => {
  for (const district of [4, 7, 9]) {
    const pool = interviewQuestions[district];
    assert.equal(new Set(pool).size, 15);
    assert.deepEqual(drawInterview(district, (remaining) => remaining - 1), pool.slice(-5).reverse());
    assert.deepEqual(drawInterview(district, () => 0), pool.slice(0, 5));
  }
});

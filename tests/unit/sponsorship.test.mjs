import { readFileSync } from 'node:fs';
import { expect, test } from '@jest/globals';
import { drawQuestions, loadQuestions, scoreQuiz } from '../../src/server/domain/sponsorship.mjs';

const source = JSON.parse(readFileSync('src/server/content/english-review.json', 'utf8'));
const bank = loadQuestions('english-review', source);
const questions = drawQuestions(bank, () => 0);
const answers = questions.map(({ correctOption }) => correctOption);

test('the private collection yields seven distinct questions and rejects inconsistent keys', () => {
  expect(bank).toHaveLength(70);
  expect(new Set(questions.map(({ id }) => id)).size).toBe(7);
  const invalid = structuredClone(source);
  invalid.categories[0].questions[0].correctAnswer = 'Invalid';
  expect(() => loadQuestions('english-review', invalid)).toThrow();
});

test.each([[0,1,0], [3999,8,0], [4000,9,1], [6000,10,1], [8000,11,2], [10000,12,2]])(
  'remaining time %i maps to the expected reward',
  (time, score, sponsorship) => {
    const submissions = time ? answers : [];
    expect(scoreQuiz(questions, submissions, time)).toMatchObject({ score, sponsorship });
    expect(scoreQuiz(questions, answers.slice(0, 6), time)).toMatchObject({ score: 6, bonus: 0, sponsorship: 0 });
  },
);

test('seven timely responses award a single persisted sponsorship result', async () => {
  const { sponsorshipQuiz } = await import('../../src/server/application/sponsorship.mjs');
  let scene = 'sponsorship-intro';
  let attempt;
  const store = {
    transaction: (action) => action,
    move(_id, from, to) {
      if (scene !== from) return false;
      scene = to;
      return true;
    },
    get: () => attempt,
    insert(_id, deadline, selected) { attempt = { deadline, questions: selected, answers: [], responseTimes: [] }; },
    save(_id, submitted, result, deadline, responseTimes) {
      attempt = { ...attempt, deadline, answers: submitted, result, responseTimes };
    },
  };
  let time = 1000;
  const game = sponsorshipQuiz({ store, bank, now: () => time, randomIndex: () => 0 });
  const session = { participant_id: 5 };
  expect(game.quiz(session, 'start').remainingMs).toBe(15_000);
  time = 5000;
  for (const [index, option] of answers.entries()) {
    const response = game.quiz(session, 'answer', { position: index + 1, option }, time);
    if (index < answers.length - 1) expect(response.remainingMs).toBe(15_000);
    time += 1000;
  }
  expect(scene).toBe('sponsorship-result');
  expect(game.sponsorshipFor(5)).toBe(2);
  expect(game.quiz(session, 'start')).toEqual({ result: { correct: 7, bonus: 5, score: 12, sponsorship: 2 } });
});

test('each sponsorship question expires 15 seconds after it becomes active', async () => {
  const { sponsorshipQuiz } = await import('../../src/server/application/sponsorship.mjs');
  let scene = 'sponsorship-intro';
  let attempt;
  const store = {
    transaction: (action) => action,
    move(_id, from, to) { if (scene !== from) return false; scene = to; return true; },
    get: () => attempt,
    insert(_id, deadline, selected) { attempt = { deadline, questions: selected, answers: [], responseTimes: [] }; },
    save(_id, submitted, result, deadline, responseTimes) {
      attempt = { ...attempt, answers: submitted, result, deadline, responseTimes };
    },
  };
  let now = 1000;
  const game = sponsorshipQuiz({ store, bank, now: () => now, randomIndex: () => 0 });
  const session = { participant_id: 6 };
  game.quiz(session, 'start');
  now = 15_999;
  expect(game.quiz(session, 'answer', { position: 1, option: answers[0] }, now).position).toBe(2);
  expect(attempt.deadline).toBe(30_999);
  now = 31_000;
  expect(game.quiz(session, 'read', undefined, now).result).toMatchObject({ score: 1, sponsorship: 0 });
  expect(scene).toBe('sponsorship-result');
});

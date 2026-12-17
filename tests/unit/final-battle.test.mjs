import { expect, test } from '@jest/globals';
import {
  advanceFinalBattle,
  answerFinalQuestion,
  createFinalBattle,
  finalBattleView,
  finalQuestionDurationMs,
  useFinalBomb,
} from '../../src/server/domain/final-battle.mjs';

const bank = Array.from({ length: 12 }, (_, index) => ({
  id: String(index), question: `Question ${index + 1}?`,
  options: { A: 'Correct', B: 'Wrong B', C: 'Wrong C', D: 'Wrong D' }, correctOption: 'A',
}));
const stableOrder = (length) => length - 1;

function createBattle(entrants) {
  const battle = createFinalBattle(4, entrants, stableOrder, 1_000);
  advanceFinalBattle(battle, bank, stableOrder, 5_000);
  return battle;
}

function answerSequence(battle, options, time = 5_001) {
  for (const option of options) {
    answerFinalQuestion(battle, option, time);
    time += 10;
  }
}

const entrants = [
  { id: 1, name: 'Maya', district: 7, profileId: 'kethelem', life: 2, nextDayOutcome: 'victory' },
  { id: 2, name: 'Lucas', district: 9, profileId: 'wagner', life: 3, nextDayOutcome: 'victory' },
  { id: 3, name: 'Eduarda', district: 4, profileId: 'sthefanie', life: 1, nextDayOutcome: 'victory' },
];

test('starts a stable circular turn order and damages the next living tribute after three correct answers', () => {
  const battle = createBattle(entrants);
  expect(battle.order).toEqual([1, 2, 3]);
  expect(battle).toMatchObject({ phase: 'battle', activeId: 1, targetId: 2, turn: { position: 1, questionCount: 3 } });
  answerSequence(battle, ['A', 'A', 'A']);
  expect(battle.phase).toBe('turn-result');
  expect(battle.participants[0]).toMatchObject({ id: 1, correctAnswers: 3, successfulAttacks: 1 });
  expect(battle.participants[1]).toMatchObject({ id: 2, life: 2 });
  advanceFinalBattle(battle, bank, stableOrder, 7_100);
  expect(battle).toMatchObject({ phase: 'battle', activeId: 2, targetId: 3, turn: { number: 2 } });
});

test('a wrong answer completes the full sequence without damaging either tribute', () => {
  const battle = createBattle(entrants);
  answerSequence(battle, ['B', 'A', 'A']);
  expect(battle.phase).toBe('turn-result');
  expect(battle.participants[0]).toMatchObject({ id: 1, life: 2, successfulAttacks: 0 });
  expect(battle.participants[1]).toMatchObject({ id: 2, life: 3 });
  expect(finalBattleView(battle, 2, 5_100)).toMatchObject({ attackSucceeded: false, progress: ['incorrect', 'correct', 'correct'] });
});

test('timeouts count as incorrect and retain a fresh absolute deadline for the next question', () => {
  const battle = createBattle(entrants);
  const firstDeadline = battle.turn.deadline;
  expect(firstDeadline).toBe(15_000);
  advanceFinalBattle(battle, bank, stableOrder, firstDeadline);
  expect(battle.turn).toMatchObject({ position: 2, deadline: firstDeadline + finalQuestionDurationMs, answers: [{ option: null, correct: false }] });
  answerSequence(battle, ['A', 'A'], firstDeadline + 1);
  expect(battle.phase).toBe('turn-result');
  expect(battle.participants[1].life).toBe(3);
});

test('District 9 bomb adds three questions without resetting the current timer or prior answers', () => {
  const battle = createBattle(entrants);
  answerFinalQuestion(battle, 'A', 5_100);
  const currentDeadline = battle.turn.deadline;
  expect(useFinalBomb(battle, 2, bank, stableOrder, 5_101)).toBe(true);
  expect(battle.turn).toMatchObject({ position: 2, questionCount: 6, deadline: currentDeadline, answers: [{ option: 'A', correct: true }] });
  expect(useFinalBomb(battle, 2, bank, stableOrder, 5_102)).toBe(false);
  answerSequence(battle, ['A', 'A', 'A', 'A', 'A'], 5_200);
  expect(battle.phase).toBe('turn-result');
  expect(battle.participants[0]).toMatchObject({ id: 1, correctAnswers: 6 });
  expect(battle.participants[1]).toMatchObject({ id: 2, life: 2 });
});

test('eliminated tributes are skipped, the cycle wraps, and one remaining tribute wins immediately', () => {
  const battle = createBattle([{ ...entrants[0] }, { ...entrants[1], life: 1 }, { ...entrants[2] }]);
  answerSequence(battle, ['A', 'A', 'A']);
  expect(battle.phase).toBe('turn-result');
  expect(battle.eliminatedIds).toEqual([2]);
  expect(battle.participants[1]).toMatchObject({ id: 2, alive: false, life: 0 });
  advanceFinalBattle(battle, bank, stableOrder, 7_100);
  expect(battle).toMatchObject({ activeId: 3, targetId: 1 });

  battle.participants.find(({ id }) => id === 1).life = 1;
  answerSequence(battle, ['A', 'A', 'A'], 7_200);
  expect(battle).toMatchObject({ phase: 'victory', winnerId: 3 });
});

test('an entry with one survivor begins with that tribute as victor', () => {
  const battle = createFinalBattle(4, [entrants[0], { ...entrants[1], life: 0, nextDayOutcome: 'defeat' }], stableOrder, 1_000);
  expect(finalBattleView(battle, 1, 1_000)).toMatchObject({ phase: 'victory', winner: { id: 1, name: 'Maya' } });
});

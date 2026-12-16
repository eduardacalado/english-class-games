import { expect, test } from '@jest/globals';
import { battleView, questionDurationMs, recordBattleAnswer, revealBattle, startBattleRound } from '../../src/server/domain/next-day.mjs';
import { nextDayGame } from '../../src/server/application/next-day.mjs';

const bank = Array.from({ length: 7 }, (_, index) => ({
  id: String(index), question: 'Choose A.', options: { A: 'Correct', B: 'Incorrect', C: 'Incorrect', D: 'Incorrect' }, correctOption: 'A',
}));
const firstIndex = () => 0;

test('each equally sized draw selects one of the three opponents and preserves tribute life', () => {
  const enemies = [0, 1, 2].map((index) => revealBattle(4, (count) => {
    expect(count).toBe(3);
    return index;
  }, 1_000));
  expect(enemies.map(({ mutt }) => mutt)).toEqual(['squirrels', 'pink-birds', 'porcupine']);
  for (const battle of enemies) {
    expect(battle).toMatchObject({ life: 4, muttLife: 7 });
    expect(battleView(3, 4, battle, 2_499)).toEqual({ phase: 'reveal', roundId: 3, life: 4, remainingMs: 1 });
  }
});

test.each([0, 1, 2, 3])('a completed round with %i correct answers deals exactly one point of damage', (correct) => {
  const battle = revealBattle(4, firstIndex, 0);
  startBattleRound(battle, bank, firstIndex, 2_000);
  for (let index = 0; index < 3; index++) {
    const option = index < correct ? 'A' : 'B';
    expect(recordBattleAnswer(battle, option, 2_100 + index)).toBe(true);
    if (index < 2) expect(battle).toMatchObject({ life: 4, muttLife: 7 });
  }
  expect(battle).toMatchObject({ life: correct === 3 ? 4 : 3, muttLife: correct === 3 ? 6 : 7 });
  expect(recordBattleAnswer(battle, 'A', 4_000)).toBe(false);
});

test('rounds exhaust unseen questions before repeating and never duplicate within a round', () => {
  const battle = revealBattle(5, firstIndex, 0);
  for (let round = 0; round < 3; round++) {
    startBattleRound(battle, bank, firstIndex, 2_000);
    for (let answer = 0; answer < 3; answer++) recordBattleAnswer(battle, 'A', 3_000);
  }
  const questionIds = battle.rounds.flatMap(({ questions }) => questions.map(({ id }) => id));
  expect(questionIds.slice(0, bank.length)).toEqual(bank.map(({ id }) => id));
  for (const { questions } of battle.rounds) expect(new Set(questions.map(({ id }) => id)).size).toBe(3);
});

test('deadlines are absolute and a timed-out round ends the battle exactly once', () => {
  let time = 1_000;
  const entry = { roundId: 10, result: { life: 1 }, nextDay: null };
  const day = nextDayGame({
    store: {
      write: (operation) => operation,
      participant: () => ({ scene: 'arena-next-day' }),
      entry: () => ({ ...entry, nextDay: structuredClone(entry.nextDay) }),
      saveNextDay: (_, battle) => { entry.nextDay = structuredClone(battle); },
    },
    bank, randomIndex: firstIndex, now: () => time,
  });
  const session = { participant_id: 1 };
  const round = { roundId: 10, round: 1 };

  expect(day.revealNextDay(session, round)).toMatchObject({ phase: 'reveal' });
  time += 1_500;
  expect(day.startNextDayRound(session, round)).toMatchObject({ position: 1, remainingMs: questionDurationMs });
  time += questionDurationMs - 1;
  expect(day.readNextDay(session)).toMatchObject({ position: 1, remainingMs: 1 });
  time += 1;
  expect(day.answerNextDay(session, { ...round, position: 1, option: 'A' }, time)).toMatchObject({
    position: 2, remainingMs: questionDurationMs, progress: ['timeout', 'pending', 'pending'], life: 1,
  });
  expect(day.answerNextDay(session, { ...round, position: 1, option: 'A' }, time)).toMatchObject({ position: 2 });
  expect(day.answerNextDay(session, { ...round, position: 2, option: 'A' }, time)).toMatchObject({ position: 3, life: 1 });
  const defeated = day.answerNextDay(session, { ...round, position: 3, option: 'A' }, time);
  expect(defeated).toMatchObject({ phase: 'finished', outcome: 'defeat', life: 0, muttLife: 7 });
  expect(day.answerNextDay(session, { ...round, position: 3, option: 'B' }, time)).toEqual(defeated);
  expect(day.startNextDayRound(session, { ...round, round: 2 })).toEqual(defeated);
  expect(day.completeNextDay(session, round)).toMatchObject({ status: 409 });
  expect(defeated).not.toHaveProperty('remainingMs');
});

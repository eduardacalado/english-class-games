import { maxLife } from './arena.mjs';
import { drawQuestions } from './sponsorship.mjs';

export const muttIds = ['squirrels', 'pink-birds', 'porcupine'];
export const roundQuestionCount = 3;
export const questionDurationMs = 10_000;
const revealDurationMs = 1_500;

export function revealBattle(life, randomIndex, time) {
  return {
    mutt: muttIds[randomIndex(muttIds.length)],
    life,
    muttLife: maxLife,
    revealAt: time + revealDurationMs,
    usedQuestionIds: [],
    rounds: [],
    outcome: null,
  };
}

export function startBattleRound(battle, bank, randomIndex, time) {
  const used = new Set(battle.usedQuestionIds);
  const unseen = bank.filter(({ id }) => !used.has(id));
  const questions = drawQuestions(unseen, randomIndex, Math.min(unseen.length, roundQuestionCount));
  if (questions.length < roundQuestionCount) {
    used.clear();
    const alreadyDrawn = new Set(questions.map(({ id }) => id));
    questions.push(...drawQuestions(bank.filter(({ id }) => !alreadyDrawn.has(id)), randomIndex, roundQuestionCount - questions.length));
  }
  for (const { id } of questions) used.add(id);
  battle.usedQuestionIds = [...used];
  battle.rounds.push({ questions, answers: [], deadline: time + questionDurationMs, attack: null });
}

export function recordBattleAnswer(battle, option, time) {
  const round = battle.rounds.at(-1);
  if (!round?.deadline || battle.outcome) return false;
  const { correctOption } = round.questions[round.answers.length];
  round.answers.push({ option, correct: option === correctOption });
  if (round.answers.length < roundQuestionCount) {
    round.deadline = time + questionDurationMs;
    return true;
  }
  round.deadline = null;
  if (round.answers.every(({ correct }) => correct)) {
    round.attack = 'tribute';
    battle.muttLife -= 1;
    if (battle.muttLife === 0) battle.outcome = 'victory';
  } else {
    round.attack = 'mutt';
    battle.life -= 1;
    if (battle.life === 0) battle.outcome = 'defeat';
  }
  return true;
}

export function battleView(roundId, life, battle, time) {
  if (!battle) return { phase: 'intro', roundId, life };
  if (time < battle.revealAt) return { phase: 'reveal', roundId, life, remainingMs: battle.revealAt - time };
  const { mutt, muttLife, rounds, outcome } = battle;
  const summary = { roundId, life: battle.life, mutt, muttLife };
  const round = rounds.at(-1);
  if (!round) return { ...summary, phase: 'ready' };
  const progress = round.questions.map((_, index) => {
    const answer = round.answers[index];
    if (!answer) return 'pending';
    if (answer.option === null) return 'timeout';
    if (answer.correct) return 'correct';
    return 'incorrect';
  });
  const roundSummary = { ...summary, round: rounds.length, progress };
  if (outcome) return { ...roundSummary, phase: 'finished', outcome, attack: round.attack };
  if (round.attack) return { ...roundSummary, phase: 'round-result', attack: round.attack };
  const position = round.answers.length + 1;
  const { question, options } = round.questions[position - 1];
  return { ...roundSummary, phase: 'question', position, question, options, remainingMs: Math.max(0, round.deadline - time) };
}

import { drawQuestions } from './sponsorship.mjs';

export const finalQuestionCount = 3;
export const finalBombQuestionCount = 6;
export const finalQuestionDurationMs = 10_000;
export const finalIntroDurationMs = 4_000;
export const finalResultDurationMs = 2_000;

function shuffle(values, randomIndex) {
  const shuffled = [...values];
  for (let index = shuffled.length - 1; index > 0; index--) {
    const swapIndex = randomIndex(index + 1);
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
}

export function createFinalBattle(roundId, entrants, randomIndex, time) {
  const alive = entrants.filter(({ life, nextDayOutcome }) => life > 0 && nextDayOutcome === 'victory');
  const order = shuffle(alive.map(({ id }) => id), randomIndex);
  const participants = entrants.map(({ id, name, district, profileId, life, nextDayOutcome, backpack }) => ({
    id,
    name,
    district,
    profileId,
    life,
    initialLife: life,
    alive: life > 0 && nextDayOutcome === 'victory',
    bombAvailable: district === 9,
    bombUsed: false,
    correctAnswers: 0,
    successfulAttacks: 0,
    backpack,
  }));
  const state = {
    roundId,
    phase: alive.length > 1 ? 'intro' : alive.length === 1 ? 'victory' : 'finished',
    order,
    participants,
    eliminatedIds: [],
    activeId: null,
    targetId: null,
    turnNumber: 0,
    turn: null,
    event: null,
    eventUntil: null,
    eventId: 0,
    winnerId: alive.length === 1 ? alive[0].id : null,
    introUntil: alive.length > 1 ? time + finalIntroDurationMs : null,
    usedQuestionIds: [],
  };
  return state;
}

function getParticipant(state, id) {
  return state.participants.find((participant) => participant.id === id);
}

function nextLiving(state, id) {
  const start = state.order.indexOf(id);
  for (let offset = 1; offset <= state.order.length; offset++) {
    const candidateId = state.order[(start + offset) % state.order.length];
    if (getParticipant(state, candidateId)?.alive) return candidateId;
  }
}

function drawFinalQuestions(state, bank, randomIndex, count, currentQuestions = []) {
  const unused = bank.filter(({ id }) => !state.usedQuestionIds.includes(id));
  const needed = Math.min(count, bank.length);
  let questions = drawQuestions(unused, randomIndex, Math.min(needed, unused.length));
  if (questions.length < needed) {
    const alreadyDrawn = new Set([...questions, ...currentQuestions].map(({ id }) => id));
    questions.push(...drawQuestions(bank.filter(({ id }) => !alreadyDrawn.has(id)), randomIndex, needed - questions.length));
  }
  state.usedQuestionIds = [...new Set([...state.usedQuestionIds, ...questions.map(({ id }) => id)])];
  return questions;
}

function beginTurn(state, bank, randomIndex, time, attackerId) {
  const attacker = getParticipant(state, attackerId);
  if (!attacker?.alive) return;
  const targetId = nextLiving(state, attackerId);
  if (!targetId) {
    state.phase = 'victory';
    state.winnerId = attackerId;
    state.activeId = null;
    state.targetId = null;
    state.turn = null;
    return;
  }
  state.activeId = attackerId;
  state.targetId = targetId;
  state.turnNumber += 1;
  state.phase = 'battle';
  state.turn = {
    attackerId,
    targetId,
    number: state.turnNumber,
    position: 1,
    questionCount: finalQuestionCount,
    questions: drawFinalQuestions(state, bank, randomIndex, finalQuestionCount),
    answers: [],
    deadline: time + finalQuestionDurationMs,
    bombUsed: false,
  };
  state.event = null;
  state.eventUntil = null;
  state.introUntil = null;
}

function resolveTurn(state, time) {
  const { attackerId, targetId, answers, questionCount } = state.turn;
  const attacker = getParticipant(state, attackerId);
  const target = getParticipant(state, targetId);
  const successful = answers.length === questionCount && answers.every(({ correct }) => correct);
  for (const answer of answers) {
    if (answer.correct) attacker.correctAnswers += 1;
  }
  if (successful) {
    target.life = Math.max(0, target.life - 1);
    attacker.successfulAttacks += 1;
    if (target.life === 0) {
      target.alive = false;
      state.eliminatedIds.push(targetId);
    }
  }
  state.eventId += 1;
  state.event = successful
    ? { id: state.eventId, type: target.alive ? 'hit' : 'elimination', username: attacker.name, target: target.name, targetId, district: target.district }
    : { id: state.eventId, type: 'miss', username: attacker.name, target: target.name, targetId };
  state.eventUntil = time + finalResultDurationMs;
  const survivors = state.participants.filter(({ alive }) => alive);
  if (survivors.length <= 1) {
    state.phase = 'victory';
    state.winnerId = survivors[0]?.id ?? null;
    state.activeId = null;
    state.targetId = null;
    state.turn = null;
    return;
  }
  state.phase = 'turn-result';
  state.turn.deadline = null;
  state.turn.resultUntil = time + finalResultDurationMs;
}

export function answerFinalQuestion(state, option, time) {
  const turn = state.turn;
  if (state.phase !== 'battle' || !turn?.deadline || time >= turn.deadline) return false;
  const question = turn.questions[turn.position - 1];
  if (!question) return false;
  turn.answers.push({ option, correct: option === question.correctOption });
  if (turn.answers.length < turn.questionCount) {
    turn.position = turn.answers.length + 1;
    turn.deadline = time + finalQuestionDurationMs;
    return true;
  }
  turn.position = turn.answers.length;
  turn.deadline = null;
  resolveTurn(state, time);
  return true;
}

export function useFinalBomb(state, participantId, bank, randomIndex, time) {
  const participant = getParticipant(state, participantId);
  const turn = state.turn;
  if (state.phase !== 'battle' || !participant?.alive || participant.district !== 9 || !participant.bombAvailable ||
      !turn || participantId === turn.attackerId || turn.bombUsed || turn.position > finalQuestionCount) return false;
  participant.bombAvailable = false;
  participant.bombUsed = true;
  turn.bombUsed = true;
  turn.questionCount = finalBombQuestionCount;
  turn.questions.push(...drawFinalQuestions(state, bank, randomIndex, finalQuestionCount, turn.questions));
  state.eventId += 1;
  state.event = { id: state.eventId, type: 'bomb', username: participant.name, target: getParticipant(state, turn.attackerId).name, targetId: turn.attackerId };
  state.eventUntil = time + 3_000;
  return true;
}

export function advanceFinalBattle(state, bank, randomIndex, time) {
  if (state.phase === 'intro' && time >= state.introUntil) {
    beginTurn(state, bank, randomIndex, time, state.order[0]);
    return true;
  }
  if (state.phase === 'battle' && state.turn.deadline && time >= state.turn.deadline) {
    const recorded = state.turn.answers.push({ option: null, correct: false });
    if (recorded < state.turn.questionCount) {
      state.turn.position = recorded + 1;
      state.turn.deadline = time + finalQuestionDurationMs;
    }
    else {
      state.turn.position = recorded;
      state.turn.deadline = null;
      resolveTurn(state, time);
    }
    return true;
  }
  if (state.phase === 'turn-result' && time >= state.turn.resultUntil) {
    const nextAttacker = nextLiving(state, state.activeId);
    beginTurn(state, bank, randomIndex, time, nextAttacker);
    return true;
  }
  return false;
}

function progressFor(turn) {
  const progress = Array.from({ length: turn.questionCount }, (_, index) => {
    const answer = turn.answers[index];
    if (!answer) return 'pending';
    if (answer.option === null) return 'timeout';
    return answer.correct ? 'correct' : 'incorrect';
  });
  return progress;
}

function rankingFor(state) {
  const winner = state.winnerId === null ? [] : [state.winnerId];
  return [...winner, ...state.eliminatedIds.slice().reverse()];
}

export function finalBattleView(state, participantId, time) {
  const participants = state.participants.map((participant) => ({
    id: participant.id,
    name: participant.name,
    district: participant.district,
    profileId: participant.profileId,
    life: participant.life,
    initialLife: participant.initialLife,
    alive: participant.alive,
    bombAvailable: participant.bombAvailable,
    bombUsed: participant.bombUsed,
    correctAnswers: participant.correctAnswers,
    successfulAttacks: participant.successfulAttacks,
    backpack: participant.backpack,
    rank: rankingFor(state).indexOf(participant.id) + 1 || undefined,
  }));
  const viewer = participants.find(({ id }) => id === participantId);
  const event = state.eventUntil !== null && time < state.eventUntil ? state.event : null;
  const base = { roundId: state.roundId, viewerId: participantId, phase: state.phase, participants, aliveCount: participants.filter(({ alive }) => alive).length,
    eliminatedCount: participants.filter(({ alive }) => !alive).length, event, eventId: state.eventId };
  if (state.phase === 'waiting') return { ...base, waitingFor: state.waitingFor };
  if (state.phase === 'intro') return { ...base, remainingMs: Math.max(0, state.introUntil - time) };
  if (state.phase === 'victory' || state.phase === 'finished') {
    const winner = participants.find(({ id }) => id === state.winnerId);
    return { ...base, phase: state.phase, winner: winner ?? null,
      ranking: rankingFor(state).map((id, index) => ({ rank: index + 1, participant: participants.find(({ id: currentId }) => currentId === id) })) };
  }
  const turn = state.turn;
  const attacker = participants.find(({ id }) => id === turn.attackerId);
  const target = participants.find(({ id }) => id === turn.targetId);
  const view = { ...base, phase: state.phase, attacker, target, turn: turn.number, position: turn.position,
    questionCount: turn.questionCount, progress: progressFor(turn), bombUsedThisTurn: turn.bombUsed,
    canAnswer: state.phase === 'battle' && participantId === turn.attackerId,
    canUseBomb: state.phase === 'battle' && viewer?.alive && viewer.district === 9 && viewer.bombAvailable &&
      participantId !== turn.attackerId && !turn.bombUsed && turn.position <= finalQuestionCount };
  if (state.phase === 'battle') {
    const question = turn.questions[turn.position - 1];
    return { ...view, question: question.question, options: question.options, remainingMs: Math.max(0, turn.deadline - time) };
  }
  return { ...view, attackSucceeded: turn.answers.length === turn.questionCount && turn.answers.every(({ correct }) => correct),
    remainingMs: Math.max(0, turn.resultUntil - time) };
}

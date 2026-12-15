import { randomInt } from 'node:crypto';
import { arenaLife, arenaQuestionCount, backpackFor, backpackIds, countdownMs, readyWindowMs, scoreEscape } from '../domain/arena.mjs';
import { drawQuestions } from '../domain/sponsorship.mjs';

const conflict = (error) => ({ error, status: 409 });

export function arenaGame({ store, bank, profileById, now = Date.now, randomIndex = randomInt }) {
  function lobbyStatus(classId) {
    const time = now();
    const enrolled = store.classSize(classId);
    const round = store.activeRound(classId);
    const ready = store.lobby(classId).filter(({ seenAt }) => time - seenAt <= readyWindowMs);
    return { enrolled, ready, round, canStart: !round && enrolled >= 2 && ready.length === enrolled };
  }

  function studentState(id, district) {
    const entry = store.entry(id);
    if (!entry) return conflict('Enter the Arena from your Sponsorship result.');
    const { roundId, opensAt, closedAt, backpackId, slow, result, questions, answers } = entry;
    const life = arenaLife(slow, result?.escapedSafely);
    if (closedAt === null) {
      const reserved = roundId === null ? [] : store.reservations(roundId);
      return { phase: 'room', serverNow: now(), roundId, opensAt, reserved, selected: backpackId, life };
    }
    const inventory = { roundId, backpack: backpackFor(backpackId, district), slow: Boolean(slow), life };
    if (result) return { phase: 'result', ...inventory, ...result };
    if (!questions) return { phase: 'backpack', ...inventory };
    const { question, options } = questions[answers.length];
    return { phase: 'quiz', ...inventory, position: answers.length + 1, question, options };
  }

  const readStudent = store.read((session) => studentState(session.participant_id, profileById.get(session.profileId).district));

  const enterArena = store.write((session) => {
    const id = session.participant_id;
    if (!store.entry(id)) {
      if (!store.move(id, 'sponsorship-result', 'arena-room')) {
        return conflict('Complete Sponsorship first.');
      }
      store.enter(id, now());
    }
    return studentState(id, profileById.get(session.profileId).district);
  });

  const arenaPresence = store.write((session) => {
    const id = session.participant_id;
    store.markPresent(id, now());
    return studentState(id, profileById.get(session.profileId).district);
  });

  const startArenaRound = store.write((classId) => {
    const status = lobbyStatus(classId);
    if (status.round) return { opensAt: status.round.opensAt };
    if (!status.canStart) return conflict('Aguarde todos os alunos da turma entrarem na Arena.');
    const opensAt = now() + countdownMs;
    const roundId = store.startRound(classId, opensAt);
    for (const { participantId } of status.ready) store.assignRound(participantId, roundId);
    return { opensAt };
  });

  const pickBackpack = store.write((session, input, receivedAt) => {
    const id = session.participant_id;
    const district = profileById.get(session.profileId).district;
    const entry = store.entry(id);
    if (!backpackIds.includes(input?.backpackId)) return { error: 'Invalid backpack.', status: 400 };
    if (!entry?.roundId || entry.roundId !== input.roundId || (receivedAt ?? now()) < entry.opensAt) {
      return conflict('The backpacks are not available yet.');
    }
    if (entry.backpackId === input.backpackId) return studentState(id, district);
    if (entry.backpackId || entry.closedAt !== null || store.participant(id)?.scene !== 'arena-room') {
      return conflict('Your backpack has already been chosen.');
    }
    const reserved = store.reservations(entry.roundId);
    if (reserved.includes(input.backpackId)) return conflict('That backpack was taken. Pick another one.');
    const members = store.roundMembers(entry.roundId);
    const order = reserved.length + 1;
    const slow = order === members.length;
    store.reserve(entry.roundId, id, input.backpackId, order, slow);
    if (slow) {
      store.closeRound(entry.roundId, now());
      for (const member of members) {
        if (!store.move(member, 'arena-room', 'arena-backpack')) throw new Error('Arena participant scene changed.');
      }
    }
    return studentState(id, district);
  });

  const startArenaQuiz = store.write((session, input) => {
    const id = session.participant_id;
    const entry = store.entry(id);
    if (!entry?.roundId || entry.roundId !== input?.roundId || entry.closedAt === null) {
      return conflict('Choose your backpack first.');
    }
    if (!entry.questions) {
      if (!store.move(id, 'arena-backpack', 'arena-quiz')) return conflict('The quiz is unavailable.');
      store.saveQuestions(id, drawQuestions(bank, randomIndex, arenaQuestionCount));
    }
    return studentState(id, profileById.get(session.profileId).district);
  });

  const answerArenaQuiz = store.write((session, input) => {
    const id = session.participant_id;
    const district = profileById.get(session.profileId).district;
    const entry = store.entry(id);
    if (!entry?.questions || entry.roundId !== input?.roundId) return conflict('Start the Arena quiz first.');
    const { questions, answers, result } = entry;
    if (!['A', 'B', 'C', 'D'].includes(input.option) || !Number.isInteger(input.position)) {
      return { error: 'Invalid answer.', status: 400 };
    }
    if (input.position >= 1 && input.position <= answers.length && answers[input.position - 1] === input.option) {
      return studentState(id, district);
    }
    if (result || input.position !== answers.length + 1 || store.participant(id)?.scene !== 'arena-quiz') {
      return conflict('This question has changed. Refresh to resume.');
    }
    answers.push(input.option);
    const outcome = answers.length === arenaQuestionCount ? scoreEscape(questions, answers) : null;
    store.saveAnswer(id, answers, outcome);
    if (outcome && !store.move(id, 'arena-quiz', 'arena-result')) throw new Error('Arena quiz scene changed.');
    return studentState(id, district);
  });

  function arenaClassStatus(classId) {
    const { enrolled, ready, round, canStart } = lobbyStatus(classId);
    return { enrolled, ready: ready.length, inProgress: Boolean(round), canStart };
  }

  function lifeFor(id) {
    const entry = store.entry(id);
    if (!entry) return;
    return arenaLife(entry.slow, entry.result?.escapedSafely);
  }

  return { readArena: readStudent, enterArena, arenaPresence, startArenaRound, pickBackpack,
    startArenaQuiz, answerArenaQuiz, arenaClassStatus, lifeFor };
}

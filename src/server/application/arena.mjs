import { randomInt } from 'node:crypto';
import { arenaLife, arenaQuestionCount, backpackFor, backpackIds, cornucopiaOutcome, countdownMs, readyWindowMs } from '../domain/arena.mjs';
import { nightQuestionCount, nightScene, resolveNight } from '../domain/first-night.mjs';
import { drawQuestions } from '../domain/sponsorship.mjs';
import { nextDayGame } from './next-day.mjs';
import { finalBattleGame } from './final-battle.mjs';

const conflict = (error) => ({ error, status: 409 });

export function arenaGame({ store, bank, profileById, now = Date.now, randomIndex = randomInt }) {
  const finalBattle = finalBattleGame({ store, bank, profileById, now, randomIndex });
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
    const life = arenaLife(slow, result);
    if (closedAt === null) {
      const reserved = roundId === null ? [] : store.reservations(roundId);
      const backpack = backpackId ? backpackFor(backpackId, district) : undefined;
      return { phase: 'room', serverNow: now(), roundId, opensAt, reserved, selected: backpackId, backpack, life };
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
    const outcome = answers.length === arenaQuestionCount
      ? cornucopiaOutcome(questions, answers, arenaLife(entry.slow), Number(Boolean(entry.slow))) : null;
    store.saveAnswer(id, answers, outcome);
    if (outcome && !store.move(id, 'arena-quiz', 'arena-result')) throw new Error('Arena quiz scene changed.');
    return studentState(id, district);
  });

  function arenaClassStatus(classId) {
    const { enrolled, ready, round, canStart } = lobbyStatus(classId);
    return { enrolled, ready: ready.length, inProgress: Boolean(round), canStart };
  }

  function progressFor(id, district) {
    const entry = store.entry(id);
    if (!entry) return {};
    const finalLife = entry.finalBattle?.participants.find(({ id: participantId }) => participantId === id)?.life;
    const life = finalLife ?? entry.nextDay?.life ?? entry.night?.result?.life ?? arenaLife(entry.slow, entry.result);
    const backpack = entry.backpackId ? backpackFor(entry.backpackId, district) : undefined;
    return { life, ...(backpack && { backpack }), ...(entry.nextDay?.outcome && { nextDayOutcome: entry.nextDay.outcome }) };
  }

  function nightState(entry) {
    const { roundId, backpackId, result, slow, night } = entry;
    const life = arenaLife(slow, result);
    const scene = life > 0 ? nightScene(result.damage, backpackId) : 'neutral';
    const summary = { roundId, scene, life };
    if (night?.result) return { ...summary, phase: 'result', choice: night.choice, ...night.result };
    if (night) {
      const position = night.answers.length + 1;
      const { question, options } = night.questions[position - 1];
      const previousCorrect = position > 1
        ? night.answers.at(-1) === night.questions[position - 2].correctOption : undefined;
      return { ...summary, phase: 'quiz', position, question, options, previousCorrect };
    }
    const phase = scene === 'minor' || scene === 'major' ? 'decision' : 'transition';
    return { ...summary, phase };
  }

  function currentNight(id, entry) {
    if (!entry?.result) return;
    const scene = store.participant(id)?.scene;
    if (scene === 'arena-night' || scene === 'arena-next-day' || scene === 'arena-complete') return scene;
  }

  function nightEntry(id, roundId) {
    const entry = store.entry(id);
    if (entry?.roundId === roundId && currentNight(id, entry)) return entry;
  }

  const enterNight = store.write((session, input) => {
    const id = session.participant_id;
    const entry = store.entry(id);
    if (!entry?.result || entry.roundId !== input?.roundId) return conflict('Finish the Cornucopia quiz first.');
    if (!currentNight(id, entry) && !store.move(id, 'arena-result', 'arena-night')) {
      return conflict('The First Night is unavailable.');
    }
    return nightState(entry);
  });

  const readNight = store.read((session) => {
    const id = session.participant_id;
    const entry = store.entry(id);
    if (!currentNight(id, entry)) return conflict('Enter The First Night first.');
    return nightState(entry);
  });

  const chooseNight = store.write((session, input) => {
    const id = session.participant_id;
    const entry = nightEntry(id, input?.roundId);
    if (!entry) return conflict('Enter The First Night first.');
    const { choice } = input;
    if (choice !== 'accept' && choice !== 'decline') return { error: 'Invalid choice.', status: 400 };
    if (entry.night?.choice === choice) return nightState(entry);
    const state = nightState(entry);
    if (store.participant(id)?.scene !== 'arena-night' || state.phase !== 'decision') return conflict('This choice is unavailable.');
    entry.night = { choice, questions: drawQuestions(bank, randomIndex, nightQuestionCount), answers: [] };
    store.saveNight(id, entry.night);
    return nightState(entry);
  });

  const answerNight = store.write((session, input) => {
    const id = session.participant_id;
    const entry = nightEntry(id, input?.roundId);
    if (!entry?.night) return conflict('Choose how to handle your wound first.');
    const { night } = entry;
    const { option, position } = input;
    if (!['A', 'B', 'C', 'D'].includes(option) || !Number.isInteger(position)) {
      return { error: 'Invalid answer.', status: 400 };
    }
    if (position >= 1 && position <= night.answers.length && night.answers[position - 1] === option) {
      return nightState(entry);
    }
    if (night.result || position !== night.answers.length + 1 || store.participant(id)?.scene !== 'arena-night') {
      return conflict('This question has changed. Refresh to resume.');
    }
    night.answers.push(option);
    if (night.answers.length === nightQuestionCount) {
      const correct = night.answers.filter((answer, index) => answer === night.questions[index].correctOption).length;
      const wound = nightScene(entry.result.damage, entry.backpackId);
      night.result = resolveNight(wound, night.choice, correct, arenaLife(entry.slow, entry.result));
    }
    store.saveNight(id, night);
    return nightState(entry);
  });

  const completeNight = store.write((session, input) => {
    const id = session.participant_id;
    const entry = nightEntry(id, input?.roundId);
    if (!entry) return conflict('Enter The First Night first.');
    const state = nightState(entry);
    if (state.phase !== 'transition' && state.phase !== 'result') return conflict('Finish The First Night first.');
    const scene = currentNight(id, entry);
    if (state.life === 0) {
      store.move(id, 'arena-night', 'arena-complete');
      return { scene: 'arena-complete' };
    }
    if (scene === 'arena-complete' && entry.nextDay) return { scene };
    if (scene !== 'arena-next-day') store.move(id, scene, 'arena-next-day');
    return { scene: 'arena-next-day' };
  });

  return { ...nextDayGame({ store, bank, now, randomIndex, finalBattle }), ...finalBattle,
    readArena: readStudent, enterArena, arenaPresence, startArenaRound, pickBackpack,
    startArenaQuiz, answerArenaQuiz, arenaClassStatus, progressFor, readNight, enterNight, chooseNight, answerNight, completeNight,
    sponsorshipGainFor: (id) => store.entry(id)?.night?.result?.sponsorshipGain ?? 0 };
}

import { arenaLife, backpackFor } from '../domain/arena.mjs';
import { advanceFinalBattle, answerFinalQuestion, createFinalBattle, finalBattleView, useFinalBomb } from '../domain/final-battle.mjs';

const unavailable = () => ({ error: 'The Final Battle is unavailable.', status: 409 });
const conflict = (error) => ({ error, status: 409 });

export function finalBattleGame({ store, bank, profileById, now = Date.now, randomIndex }) {
  function participantLife(entry) {
    return entry.nextDay?.life ?? entry.night?.result?.life ?? arenaLife(entry.slow, entry.result);
  }

  function entrantsFor(roundId) {
    return store.roundParticipants(roundId).map((entry) => {
      const district = profileById.get(entry.profileId)?.district;
      const life = participantLife(entry);
      return { id: entry.id, name: entry.name, profileId: entry.profileId, district, life,
        nextDayOutcome: entry.nextDay?.outcome, backpack: entry.backpackId ? backpackFor(entry.backpackId, district) : undefined };
    });
  }

  function resolveState(roundId, participantId) {
    let battle = store.finalBattle(roundId);
    if (!battle) {
      const entrants = entrantsFor(roundId);
      const waitingFor = entrants.filter(({ life, nextDayOutcome }) => life > 0 && !nextDayOutcome).map(({ name }) => name);
      if (waitingFor.length) return { roundId, viewerId: participantId, phase: 'waiting', event: null, eventId: 0, participants: entrants.map((entrant) => ({
        id: entrant.id, name: entrant.name, district: entrant.district, profileId: entrant.profileId,
        life: entrant.life, initialLife: entrant.life, alive: entrant.life > 0, bombAvailable: entrant.district === 9, bombUsed: false,
        correctAnswers: 0, successfulAttacks: 0,
      })), waitingFor, aliveCount: entrants.filter(({ life }) => life > 0).length,
      eliminatedCount: entrants.filter(({ life }) => life <= 0).length };
      battle = createFinalBattle(roundId, entrants, randomIndex, now());
      store.saveFinalBattle(roundId, battle);
      store.moveRoundToFinalBattle(roundId);
    }
    if (advanceFinalBattle(battle, bank, randomIndex, now())) store.saveFinalBattle(roundId, battle);
    return finalBattleView(battle, participantId, now());
  }

  const readFinalBattle = store.write((session) => {
    const participantId = session.participant_id;
    const entry = store.entry(participantId);
    if (!entry?.roundId || !store.participantInRound(entry.roundId, participantId)) return unavailable();
    return resolveState(entry.roundId, participantId);
  });

  const enterFinalBattle = store.write((session, input) => {
    const participantId = session.participant_id;
    const entry = store.entry(participantId);
    if (!entry?.roundId || entry.roundId !== input?.roundId || entry.nextDay?.outcome !== 'victory') return unavailable();
    const scene = store.participant(participantId)?.scene;
    if (scene === 'arena-next-day') store.move(participantId, 'arena-next-day', 'arena-final-battle');
    else if (scene === 'arena-complete') store.move(participantId, 'arena-complete', 'arena-final-battle');
    else if (scene !== 'arena-final-battle') return conflict('The Final Battle is unavailable.');
    resolveState(entry.roundId, participantId);
    return { scene: 'arena-final-battle' };
  });

  const answerFinalBattle = store.write((session, input, receivedAt) => {
    const participantId = session.participant_id;
    const entry = store.entry(participantId);
    if (!entry?.roundId || entry.roundId !== input?.roundId) return unavailable();
    if (!['A', 'B', 'C', 'D'].includes(input.option) || !Number.isInteger(input.position) || !Number.isInteger(input.turn)) {
      return { error: 'Invalid answer.', status: 400 };
    }
    const battle = store.finalBattle(entry.roundId);
    if (!battle) return conflict('The Final Battle has not started.');
    if (advanceFinalBattle(battle, bank, randomIndex, now())) store.saveFinalBattle(entry.roundId, battle);
    const turn = battle.turn;
    const actionTime = receivedAt ?? now();
    if (battle.phase !== 'battle' || !turn || turn.attackerId !== participantId || input.turn !== turn.number) {
      return finalBattleView(battle, participantId, now());
    }
    if (input.position < turn.position) return finalBattleView(battle, participantId, now());
    if (input.position !== turn.position) return conflict('This question has changed. Refresh to resume.');
    if (actionTime >= turn.deadline) {
      advanceFinalBattle(battle, bank, randomIndex, actionTime);
      store.saveFinalBattle(entry.roundId, battle);
      return finalBattleView(battle, participantId, now());
    }
    answerFinalQuestion(battle, input.option, actionTime);
    store.saveFinalBattle(entry.roundId, battle);
    return finalBattleView(battle, participantId, now());
  });

  const useFinalBattleBomb = store.write((session, input) => {
    const participantId = session.participant_id;
    const entry = store.entry(participantId);
    if (!entry?.roundId || entry.roundId !== input?.roundId) return unavailable();
    const battle = store.finalBattle(entry.roundId);
    if (!battle) return conflict('The Final Battle has not started.');
    advanceFinalBattle(battle, bank, randomIndex, now());
    if (!useFinalBomb(battle, participantId, bank, randomIndex, now())) {
      store.saveFinalBattle(entry.roundId, battle);
      return conflict('The bomb is unavailable.');
    }
    store.saveFinalBattle(entry.roundId, battle);
    return finalBattleView(battle, participantId, now());
  });

  return { readFinalBattle, enterFinalBattle, answerFinalBattle, useFinalBattleBomb };
}

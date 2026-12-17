import { arenaLife } from '../domain/arena.mjs';
import { battleView, questionDurationMs, recordBattleAnswer, revealBattle, startBattleRound } from '../domain/next-day.mjs';

const unavailable = () => ({ error: 'The Next Day is unavailable.', status: 409 });

export function nextDayGame({ store, bank, now, randomIndex, finalBattle }) {
  function previousLife(entry) {
    return entry.night?.result?.life ?? arenaLife(entry.slow, entry.result);
  }

  function encounter(id) {
    const entry = store.entry(id);
    if (!entry?.result) return;
    const scene = store.participant(id)?.scene;
    if (scene === 'arena-next-day' || scene === 'arena-final-battle' || (scene === 'arena-complete' && entry.nextDay?.outcome === 'victory')) return entry;
  }

  function view(entry) {
    return battleView(entry.roundId, previousLife(entry), entry.nextDay, now());
  }

  function expireQuestion(id, battle, time) {
    const round = battle?.rounds.at(-1);
    if (!round?.deadline || time < round.deadline) return false;
    if (recordBattleAnswer(battle, null, now())) store.saveNextDay(id, battle);
    return true;
  }

  const readNextDay = store.write((session) => {
    const id = session.participant_id;
    const entry = encounter(id);
    if (!entry) return unavailable();
    expireQuestion(id, entry.nextDay, now());
    return view(entry);
  });

  const revealNextDay = store.write((session, input) => {
    const id = session.participant_id;
    const entry = encounter(id);
    if (!entry || entry.roundId !== input?.roundId || previousLife(entry) <= 0) return unavailable();
    if (!entry.nextDay) {
      entry.nextDay = revealBattle(previousLife(entry), randomIndex, now());
      store.saveNextDay(id, entry.nextDay);
    }
    return view(entry);
  });

  const startNextDayRound = store.write((session, input) => {
    const id = session.participant_id;
    const entry = encounter(id);
    if (!entry || entry.roundId !== input?.roundId || !entry.nextDay) return unavailable();
    const battle = entry.nextDay;
    const time = now();
    if (time < battle.revealAt || battle.outcome || input.round !== battle.rounds.length + 1 ||
        battle.rounds.at(-1)?.deadline) return view(entry);
    startBattleRound(battle, bank, randomIndex, time);
    store.saveNextDay(id, battle);
    return view(entry);
  });

  const answerNextDay = store.write((session, input, receivedAt) => {
    const id = session.participant_id;
    const entry = encounter(id);
    if (!entry || entry.roundId !== input?.roundId || !entry.nextDay) return unavailable();
    if (!['A', 'B', 'C', 'D'].includes(input.option) || !Number.isInteger(input.position) || !Number.isInteger(input.round)) {
      return { error: 'Invalid answer.', status: 400 };
    }
    const battle = entry.nextDay;
    const round = battle.rounds.at(-1);
    const time = receivedAt ?? now();
    if (!round?.deadline || input.round !== battle.rounds.length || input.position !== round.answers.length + 1 ||
        time < round.deadline - questionDurationMs) return view(entry);
    if (!expireQuestion(id, battle, time)) {
      recordBattleAnswer(battle, input.option, now());
      store.saveNextDay(id, battle);
    }
    return view(entry);
  });

  const completeNextDay = (session, input) => {
    const id = session.participant_id;
    const entry = encounter(id);
    if (!entry || entry.roundId !== input?.roundId || entry.nextDay?.outcome !== 'victory') return unavailable();
    if (!finalBattle) return unavailable();
    return finalBattle.enterFinalBattle(session, input);
  };

  return { readNextDay, revealNextDay, startNextDayRound, answerNextDay, completeNextDay };
}

import questionBank from './content/english-review.json' with { type: 'json' };
import { loadQuestions } from './domain/sponsorship.mjs';
import { sponsorshipStore } from './infrastructure/sponsorship-store.mjs';
import { sponsorshipQuiz } from './application/sponsorship.mjs';
import { arenaGame } from './application/arena.mjs';
import { arenaStore } from './infrastructure/arena-store.mjs';
import baseAttributes from '../../shared/tribute-attributes.json' with { type: 'json' };
import { classStore, openDatabase } from './infrastructure/class-store.mjs';
import { profiles } from './domain/progression.mjs';
import { stationRules } from './domain/station-rules.mjs';
import { stationStore } from './infrastructure/station-store.mjs';
import { studentProgress } from './application/student-progress.mjs';
import { studentActions } from './application/student-actions.mjs';
import { stationAccess } from './application/station-access.mjs';
import { stationReviews } from './application/reviews.mjs';
import { sessions } from './application/sessions.mjs';
import { gameStore } from './infrastructure/game-store.mjs';

export function createGame({ password, databasePath }) {
  if (!password) throw new Error('Defina TEACHER_PASSWORD no ambiente ou em .env.');
  const db = openDatabase(databasePath);
  const classrooms = classStore(db);
  const stations = new Map(Object.entries(stationRules).map(([id, rule]) => [id, { id, ...rule, ...stationStore(db, id) }]));
  const profileById = new Map(profiles.map((profile) => [profile.id, profile]));
  const profileByDistrict = new Map(profiles.map((profile) => [profile.district, profile]));
  const store = gameStore(db);
  const session = sessions({ store, password });
  const bank = loadQuestions('english-review', questionBank);
  const sponsorship = sponsorshipQuiz({ store: sponsorshipStore(db), bank });
  const arena = arenaGame({ store: arenaStore(db), bank, profileById });
  function sponsorshipFor(id) {
    const base = sponsorship.sponsorshipFor(id);
    const bonus = arena.sponsorshipGainFor(id);
    if (base !== undefined || bonus > 0) return (base ?? 0) + bonus;
  }
  const progress = studentProgress({ baseAttributes, stations, profileById, findAmpertChoice: store.findAmpertChoice, findInterview: store.findInterview, visitedScenes: store.visitedScenes, sponsorshipFor, arenaProgressFor: arena.progressFor });
  const actions = studentActions({ store, classrooms, profileById, profileByDistrict, createSession: session.createSession, ...progress });
  const reviews = stationReviews({ stations, profileById, attemptOwner: store.attemptOwner });
  return {
    ...session, ...sponsorship, ...progress, ...actions, ...reviews, arena, classrooms, stations, profileById, profileByDistrict, sponsorshipFor,
    baseAttributes, authorizeStation: stationAccess({ stations, profileById }), readSnapshot: store.readSnapshot,
  };
}

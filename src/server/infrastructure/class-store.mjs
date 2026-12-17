import { migrateSponsorship } from './sponsorship-store.mjs';
import { migrateArena } from './arena-store.mjs';
import { migrateSceneHistory } from './scene-history.mjs';
import { randomBytes } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import Database from 'better-sqlite3';

import { profiles } from '../domain/progression.mjs';

const newJoinCode = () => 'J-' + randomBytes(8).toString('hex').toUpperCase();

export function openDatabase(path) {
  mkdirSync(dirname(path), { recursive: true });
  const db = new Database(path);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.transaction(() => {
    const legacy = db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'sword_attempts'").get();
    if (legacy) db.exec(`
      ALTER TABLE sword_attempts RENAME TO station_attempts;
      ALTER TABLE station_attempts ADD COLUMN station TEXT NOT NULL DEFAULT 'sword';
      DROP INDEX IF EXISTS sword_participant_attempt;
      DROP INDEX IF EXISTS sword_one_approval;
    `);
    db.exec(`
    CREATE TABLE IF NOT EXISTS classes (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS class_id_sequence (
      last_id INTEGER NOT NULL
    );
    INSERT INTO class_id_sequence (last_id)
      SELECT COALESCE(MAX(id), 0) FROM classes
      HAVING NOT EXISTS (SELECT 1 FROM class_id_sequence);
    CREATE TABLE IF NOT EXISTS participants (
      id INTEGER PRIMARY KEY,
      class_id INTEGER NOT NULL REFERENCES classes(id),
      name TEXT NOT NULL,
      code TEXT NOT NULL UNIQUE,
      scene TEXT NOT NULL DEFAULT 'intro'
    );
    CREATE TABLE IF NOT EXISTS interviews (
      participant_id INTEGER PRIMARY KEY REFERENCES participants(id) ON DELETE CASCADE,
      questions TEXT NOT NULL,
      position INTEGER NOT NULL CHECK (position BETWEEN 1 AND 6)
    );
    CREATE TABLE IF NOT EXISTS ampert_choices (
      participant_id INTEGER PRIMARY KEY REFERENCES participants(id),
      choice TEXT NOT NULL CHECK(choice IN ('accept', 'decline'))
    );
    CREATE TABLE IF NOT EXISTS station_attempts (
      id INTEGER PRIMARY KEY,
      participant_id INTEGER NOT NULL REFERENCES participants(id),
      station TEXT NOT NULL DEFAULT 'sword',
      status TEXT NOT NULL CHECK(status IN ('editing', 'waiting', 'returned', 'escaped', 'approved')),
      answers TEXT NOT NULL DEFAULT '[]',
      submission TEXT,
      approval TEXT
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      participant_id INTEGER REFERENCES participants(id),
      expires_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS station_participant_attempt
      ON station_attempts (participant_id, station, id DESC);
  `);
    if (!db.pragma('table_info(station_attempts)').some(({ name }) => name === 'reopened_at')) {
      db.exec(`
        ALTER TABLE station_attempts ADD COLUMN reopened_at INTEGER;
        DROP INDEX IF EXISTS station_one_approval;
      `);
    }
    db.exec(`
      CREATE UNIQUE INDEX IF NOT EXISTS station_one_approval
        ON station_attempts (participant_id, station) WHERE status = 'approved' AND reopened_at IS NULL;
    `);
    if (!db.pragma('table_info(classes)').some(({ name }) => name === 'join_code')) {
      db.exec('ALTER TABLE classes ADD COLUMN join_code TEXT');
      const assignJoinCode = db.prepare('UPDATE classes SET join_code = ? WHERE id = ?');
      for (const { id } of db.prepare('SELECT id FROM classes').all()) assignJoinCode.run(newJoinCode(), id);
    }
    db.exec('CREATE UNIQUE INDEX IF NOT EXISTS class_join_code ON classes (join_code)');
    if (!db.pragma('table_info(participants)').some(({ name }) => name === 'profile_id')) {
      db.exec('ALTER TABLE participants ADD COLUMN profile_id TEXT');
      const assignProfile = db.prepare('UPDATE participants SET profile_id = ? WHERE name = ?');
      for (const { id, legacyName } of profiles) assignProfile.run(id, legacyName);
    }
    const relocate = db.prepare(`
      UPDATE participants SET scene = 'training-room'
      WHERE profile_id = ? AND scene IN ('trident', 'axe', 'sword') AND scene <> ?
    `);
    for (const { id, station } of profiles) relocate.run(id, station);
    migrateSceneHistory(db);
    migrateSponsorship(db);
    migrateArena(db);
  }).immediate();
  return db;
}

export function classStore(db) {
  const nextClassId = db.prepare('UPDATE class_id_sequence SET last_id = last_id + 1 RETURNING last_id').pluck();
  const insert = db.prepare('INSERT INTO classes (id, name, created_at, join_code) VALUES (?, ?, ?, ?)');
  const removeSessions = db.prepare('DELETE FROM sessions WHERE participant_id IN (SELECT id FROM participants WHERE class_id = ?)');
  const removeChoices = db.prepare('DELETE FROM ampert_choices WHERE participant_id IN (SELECT id FROM participants WHERE class_id = ?)');
  const removeAttempts = db.prepare('DELETE FROM station_attempts WHERE participant_id IN (SELECT id FROM participants WHERE class_id = ?)');
  const removeParticipants = db.prepare('DELETE FROM participants WHERE class_id = ?');
  const removeClass = db.prepare('DELETE FROM classes WHERE id = ?');
  const participantInClass = db.prepare('SELECT 1 FROM participants WHERE id = ? AND class_id = ?');
  const participantProgress = db.prepare(`
    SELECT p.id, p.profile_id AS profileId, a.choice AS ampertChoice
    FROM participants p LEFT JOIN ampert_choices a ON a.participant_id = p.id
    WHERE p.id = ? AND p.class_id = ?
  `);
  const hasSponsorshipAttempt = db.prepare('SELECT 1 FROM sponsorship_attempts WHERE participant_id = ?');
  const hasArenaEntry = db.prepare('SELECT 1 FROM arena_entries WHERE participant_id = ?');
  const hasOpenArenaRound = db.prepare(`
    SELECT 1 FROM arena_entries e JOIN arena_rounds r ON r.id = e.round_id
    WHERE e.participant_id = ? AND r.closed_at IS NULL
  `);
  const clearArenaEntry = db.prepare('DELETE FROM arena_entries WHERE participant_id = ?');
  const clearClassArenaScenes = db.prepare(`
    DELETE FROM visited_scenes WHERE scene GLOB 'arena-*' AND scene <> 'arena-room'
      AND participant_id IN (SELECT id FROM participants WHERE class_id = ?)
  `);
  const returnClassToArenaRoom = db.prepare(`
    UPDATE participants SET scene = 'arena-room' WHERE class_id = ? AND scene GLOB 'arena-*'
  `);
  const resetClassArenaEntries = db.prepare(`
    UPDATE arena_entries SET round_id = NULL, seen_at = 0, questions = NULL, answers = '[]',
      result = NULL, night = NULL, next_day = NULL
    WHERE participant_id IN (SELECT id FROM participants WHERE class_id = ?)
  `);
  const clearClassArenaReservations = db.prepare(`
    DELETE FROM arena_reservations WHERE round_id IN (SELECT id FROM arena_rounds WHERE class_id = ?)
  `);
  const closeClassArenaRounds = db.prepare('UPDATE arena_rounds SET closed_at = ? WHERE class_id = ? AND closed_at IS NULL');
  const clearClassFinalBattles = db.prepare('UPDATE arena_rounds SET final_battle = NULL WHERE class_id = ?');
  const hasInterview = db.prepare('SELECT 1 FROM interviews WHERE participant_id = ?');
  const latestStationAttempt = db.prepare(`
    SELECT id, status, reopened_at FROM station_attempts
    WHERE participant_id = ? AND station = ? ORDER BY id DESC LIMIT 1
  `);
  const reopenStationAttempt = db.prepare(`
    UPDATE station_attempts SET reopened_at = ? WHERE id = ? AND participant_id = ?
      AND reopened_at IS NULL AND status IN ('approved', 'escaped')
  `);
  const clearInterview = db.prepare('DELETE FROM interviews WHERE participant_id = ?');
  const clearSponsorship = db.prepare('DELETE FROM sponsorship_attempts WHERE participant_id = ?');
  const clearInterviewScenes = db.prepare(`
    DELETE FROM visited_scenes WHERE participant_id = ?
      AND scene IN ('interview', 'interview-complete', 'sponsorship-intro', 'sponsorship-quiz', 'sponsorship-result')
  `);
  const clearSponsorshipScenes = db.prepare(`
    DELETE FROM visited_scenes WHERE participant_id = ?
      AND scene IN ('sponsorship-intro', 'sponsorship-quiz', 'sponsorship-result')
  `);
  const moveStudentTo = db.prepare('UPDATE participants SET scene = ? WHERE id = ? AND class_id = ?');
  const clearStudentChoices = db.prepare('DELETE FROM ampert_choices WHERE participant_id = ?');
  const clearStudentAttempts = db.prepare('DELETE FROM station_attempts WHERE participant_id = ?');
  const clearStudentInterview = db.prepare('DELETE FROM interviews WHERE participant_id = ?');
  const clearStudentSponsorship = db.prepare('DELETE FROM sponsorship_attempts WHERE participant_id = ?');
  const clearStudentHistory = db.prepare('DELETE FROM visited_scenes WHERE participant_id = ?');
  const restartStudent = db.prepare("UPDATE participants SET scene = 'intro' WHERE id = ? AND class_id = ?");
  const rememberIntro = db.prepare("INSERT OR IGNORE INTO visited_scenes (participant_id, scene) VALUES (?, 'intro')");
  const enroll = db.prepare('INSERT INTO participants (class_id, name, code, profile_id) VALUES (?, ?, ?, ?)');
  const findByCode = db.prepare('SELECT id, name FROM classes WHERE join_code = ?');
  const enrollmentCount = db.prepare('SELECT COUNT(*) FROM participants WHERE class_id = ?').pluck();
  const find = db.prepare('SELECT id, name, join_code AS joinCode FROM classes WHERE id = ?');
  const students = db.prepare(`
    SELECT p.id, p.name, p.code, p.scene, p.profile_id AS profileId, a.choice AS ampertChoice
    FROM participants p LEFT JOIN ampert_choices a ON a.participant_id = p.id
    WHERE p.class_id = ? ORDER BY p.id
  `);

  function get(id, { includeScene = false } = {}) {
    const classroom = find.get(id);
    if (!classroom) return undefined;
    const participants = students.all(id);
    return { ...classroom, participants: includeScene ? participants : participants.map(({ scene, ...student }) => student) };
  }

  function reopenablePhase(participantId, classId) {
    const participant = participantProgress.get(participantId, classId);
    if (!participant) return;
    if (hasArenaEntry.get(participantId)) return 'arena';
    if (hasSponsorshipAttempt.get(participantId)) return 'sponsorship';
    if (hasInterview.get(participantId)) return 'interview';
    const station = profiles.find(({ id }) => id === participant.profileId)?.station;
    const attempt = station && latestStationAttempt.get(participantId, station);
    if (attempt && attempt.reopened_at === null && ['approved', 'escaped'].includes(attempt.status)) return 'training';
  }

  return {
    get,
    list: () => db.prepare('SELECT id, name FROM classes ORDER BY id DESC').all(),
    create: db.transaction((name) => {
      const id = nextClassId.get();
      insert.run(id, name, Date.now(), newJoinCode());
      return get(id);
    }),
    remove: db.transaction((id) => {
      removeSessions.run(id);
      removeChoices.run(id);
      removeAttempts.run(id);
      removeParticipants.run(id);
      return removeClass.run(id).changes === 1;
    }).immediate,
    clearStudentProgress: db.transaction((classId, participantId) => {
      if (!participantInClass.get(participantId, classId)) return false;
      if (hasOpenArenaRound.get(participantId)) return 'arena-in-progress';
      clearArenaEntry.run(participantId);
      clearStudentChoices.run(participantId);
      clearStudentAttempts.run(participantId);
      clearStudentInterview.run(participantId);
      clearStudentSponsorship.run(participantId);
      clearStudentHistory.run(participantId);
      restartStudent.run(participantId, classId);
      rememberIntro.run(participantId);
      return true;
    }).immediate,
    reopenablePhase,
    reopenLatestPhase: db.transaction((classId, participantId) => {
      const participant = participantProgress.get(participantId, classId);
      if (!participant) return;
      if (hasArenaEntry.get(participantId)) {
        clearClassArenaScenes.run(classId);
        returnClassToArenaRoom.run(classId);
        resetClassArenaEntries.run(classId);
        clearClassArenaReservations.run(classId);
        clearClassFinalBattles.run(classId);
        // Keep round IDs reserved so requests from before the reset cannot affect a new round.
        closeClassArenaRounds.run(Date.now(), classId);
        return { phase: 'arena', scene: 'arena-room' };
      }

      if (hasSponsorshipAttempt.get(participantId)) {
        clearSponsorship.run(participantId);
        clearSponsorshipScenes.run(participantId);
        moveStudentTo.run('sponsorship-intro', participantId, classId);
        return { phase: 'sponsorship', scene: 'sponsorship-intro' };
      }

      if (hasInterview.get(participantId)) {
        clearInterview.run(participantId);
        clearInterviewScenes.run(participantId);
        const scene = participant.ampertChoice ? 'ampert-pause' : 'training-pause';
        moveStudentTo.run(scene, participantId, classId);
        return { phase: 'interview', scene };
      }

      const station = profiles.find(({ id }) => id === participant.profileId)?.station;
      const attempt = station && latestStationAttempt.get(participantId, station);
      if (!attempt || attempt.reopened_at !== null || !['approved', 'escaped'].includes(attempt.status)) return false;
      if (reopenStationAttempt.run(Date.now(), attempt.id, participantId).changes !== 1) return false;
      moveStudentTo.run('training-room', participantId, classId);
      return { phase: 'training', scene: 'training-room' };
    }).immediate,
    enroll: db.transaction((joinCode, name, profileId) => {
      const classroom = findByCode.get(joinCode);
      if (!classroom) return { status: 'missing' };
      if (enrollmentCount.get(classroom.id) >= profiles.length) return { status: 'full' };
      const code = randomBytes(8).toString('hex').toUpperCase();
      const id = Number(enroll.run(classroom.id, name, code, profileId).lastInsertRowid);
      return { status: 'enrolled', id, classroom: classroom.name };
    }).immediate,
  };
}

import { randomBytes } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import Database from 'better-sqlite3';

import { profiles } from './progression.mjs';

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
    CREATE TABLE IF NOT EXISTS participants (
      id INTEGER PRIMARY KEY,
      class_id INTEGER NOT NULL REFERENCES classes(id),
      name TEXT NOT NULL,
      code TEXT NOT NULL UNIQUE,
      scene TEXT NOT NULL DEFAULT 'intro'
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
  }).immediate();
  return db;
}

export function classStore(db) {
  const insert = db.prepare('INSERT INTO classes (name, created_at) VALUES (?, ?)');
  const enroll = db.prepare('INSERT INTO participants (class_id, name, code) VALUES (?, ?, ?)');
  const find = db.prepare('SELECT id, name FROM classes WHERE id = ?');
  const students = db.prepare(`
    SELECT p.id, p.name, p.code, p.scene, a.choice AS ampertChoice
    FROM participants p LEFT JOIN ampert_choices a ON a.participant_id = p.id
    WHERE p.class_id = ? ORDER BY p.id
  `);

  function get(id, { includeScene = false } = {}) {
    const classroom = find.get(id);
    if (!classroom) return undefined;
    const participants = students.all(id);
    return { ...classroom, participants: includeScene ? participants : participants.map(({ scene, ...student }) => student) };
  }

  return {
    get,
    list: () => db.prepare('SELECT id, name FROM classes ORDER BY id DESC').all(),
    create: db.transaction((name) => {
      const id = Number(insert.run(name, Date.now()).lastInsertRowid);
      for (const { name: participantName } of profiles) {
        enroll.run(id, participantName, randomBytes(8).toString('hex').toUpperCase());
      }
      return get(id);
    }),
  };
}

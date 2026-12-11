import { profiles } from '../domain/progression.mjs';
import { inferVisitedScenes } from '../domain/visited-scenes.mjs';

export function migrateSceneHistory(db) {
  if (db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'visited_scenes'").get()) return;
  db.exec(`
    CREATE TABLE visited_scenes (
      participant_id INTEGER NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
      scene TEXT NOT NULL,
      PRIMARY KEY (participant_id, scene)
    );
    CREATE TRIGGER visit_start_scene AFTER INSERT ON participants BEGIN
      INSERT OR IGNORE INTO visited_scenes VALUES (NEW.id, NEW.scene);
    END;
    CREATE TRIGGER visit_changed_scene AFTER UPDATE OF scene ON participants BEGIN
      INSERT OR IGNORE INTO visited_scenes VALUES (NEW.id, NEW.scene);
    END;
  `);

  const insert = db.prepare('INSERT INTO visited_scenes VALUES (?, ?)');
  const oldParticipants = db.prepare(`
    SELECT p.id, p.scene, p.profile_id AS profileId, a.choice AS ampertChoice
    FROM participants p LEFT JOIN ampert_choices a ON a.participant_id = p.id
  `);
  const attempted = db.prepare('SELECT 1 FROM station_attempts WHERE participant_id = ? AND station = ? LIMIT 1');
  const stationByProfile = new Map(profiles.map(({ id, station }) => [id, station]));
  for (const participant of oldParticipants.all()) {
    const station = stationByProfile.get(participant.profileId);
    const attemptedStation = station && !!attempted.get(participant.id, station);
    for (const scene of inferVisitedScenes({ ...participant, station, attemptedStation })) {
      insert.run(participant.id, scene);
    }
  }
}

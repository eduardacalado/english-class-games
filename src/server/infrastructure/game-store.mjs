export function gameStore(db) {
  const visitedScenes = db.prepare('SELECT scene FROM visited_scenes WHERE participant_id = ? ORDER BY rowid').pluck();
  const findParticipant = db.prepare('SELECT id FROM participants WHERE code = ?');
  const findSession = db.prepare(`
    SELECT s.participant_id, p.name, p.scene, p.profile_id AS profileId, c.name AS class_name
    FROM sessions s
    LEFT JOIN participants p ON p.id = s.participant_id
    LEFT JOIN classes c ON c.id = p.class_id
    WHERE s.token_hash = ? AND s.expires_at > ?
  `);
  const advanceScene = db.prepare('UPDATE participants SET scene = ? WHERE id = ? AND scene = ?');
  const findAmpertChoice = db.prepare('SELECT choice FROM ampert_choices WHERE participant_id = ?').pluck();
  const insertAmpertChoice = db.prepare('INSERT INTO ampert_choices VALUES (?, ?)');
  const chooseAmpert = db.transaction((participantId, choice) => {
    if (advanceScene.run('ampert-pause', participantId, 'ampert').changes !== 1) return false;
    insertAmpertChoice.run(participantId, choice);
    return true;
  });
  const findInterview = db.prepare('SELECT questions, position FROM interviews WHERE participant_id = ?');
  const insertInterview = db.prepare('INSERT INTO interviews VALUES (?, ?, 1)');
  const advanceInterview = db.prepare('UPDATE interviews SET position = position + 1 WHERE participant_id = ? AND position = ?');
  const startInterview = db.transaction((id, scene, questions) => {
    if (advanceScene.run('interview', id, scene).changes !== 1) return false;
    insertInterview.run(id, JSON.stringify(questions));
    return true;
  });
  const stepInterview = db.transaction((id, position) => {
    if (advanceInterview.run(id, position).changes !== 1) return false;
    if (position === 5 && advanceScene.run('interview-complete', id, 'interview').changes !== 1) {
      throw new Error('Interview scene changed unexpectedly.');
    }
    return true;
  });
  const attemptOwner = db.prepare(`
    SELECT p.profile_id FROM station_attempts a JOIN participants p ON p.id = a.participant_id
    WHERE a.id = ? AND p.class_id = ? AND a.station = ?
  `).pluck();
  const insertSession = db.prepare('INSERT INTO sessions VALUES (?, ?, ?)');
  const deleteSession = db.prepare('DELETE FROM sessions WHERE token_hash = ?');
  const pruneSessions = db.prepare('DELETE FROM sessions WHERE expires_at <= ?');

  const replaceSession = db.transaction((previousHash, hash, participantId, maxAge) => {
    pruneSessions.run(Date.now());
    deleteSession.run(previousHash);
    insertSession.run(hash, participantId, Date.now() + maxAge);
  });
  return {
    visitedScenes: (id) => visitedScenes.all(id),
    findParticipant: (code) => findParticipant.get(code),
    findSession: (hash, now) => findSession.get(hash, now),
    advanceScene: (next, id, current) => advanceScene.run(next, id, current).changes === 1,
    findAmpertChoice: (id) => findAmpertChoice.get(id),
    chooseAmpert: (id, choice) => chooseAmpert.immediate(id, choice),
    findInterview: (id) => findInterview.get(id),
    startInterview: (...args) => startInterview.immediate(...args),
    stepInterview: (...args) => stepInterview.immediate(...args),
    attemptOwner: (id, classId, station) => attemptOwner.get(id, classId, station),
    deleteSession: (hash) => deleteSession.run(hash),
    replaceSession,
    writeEnrollment: (operation) => db.transaction(operation).immediate,
    readSnapshot: (operation) => db.transaction(operation),
  };
}

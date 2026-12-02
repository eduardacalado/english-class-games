export function stationStore(db, station) {
  const placed = db.prepare('SELECT scene FROM participants WHERE id = ?').pluck();
  const place = db.prepare('UPDATE participants SET scene = ? WHERE id = ?');
  const latest = db.prepare(`
    SELECT id, status, answers FROM station_attempts WHERE participant_id = ? AND station = ? ORDER BY id DESC LIMIT 1
  `);
  const insert = db.prepare('INSERT INTO station_attempts (participant_id, station, status) VALUES (?, ?, ?)');
  const submit = db.prepare("UPDATE station_attempts SET status = 'waiting', answers = ?, submission = ? WHERE id = ?");
  const reviewAttempt = db.prepare(`
    UPDATE station_attempts SET status = :status, approval = :approval
    WHERE id = :id AND station = :station AND status = 'waiting'
      AND (:approval <> 'written' OR submission = 'written')
      AND participant_id IN (SELECT id FROM participants WHERE class_id = :classId)
  `);
  const waiting = db.prepare(`
    SELECT a.id, p.name, a.answers, a.submission FROM station_attempts a
    JOIN participants p ON p.id = a.participant_id
    WHERE p.class_id = ? AND a.station = ? AND a.status = 'waiting' ORDER BY a.id
  `);

  function state(participantId) {
    const attempt = latest.get(participantId, station);
    return attempt ? { ...attempt, answers: JSON.parse(attempt.answers) } : { status: 'encounter' };
  }

  return {
    state,
    open: db.transaction((id) => {
      if (placed.get(id) !== 'training-room') return false;
      place.run(station, id);
      return true;
    }).immediate,
    leave: db.transaction((id) => {
      if (placed.get(id) !== station || !isCompleted(state(id).status)) return false;
      place.run('training-room', id);
      return true;
    }).immediate,
    choose: db.transaction((id, choice) => {
      if (placed.get(id) !== station || latest.get(id, station)) return false;
      insert.run(id, station, choice === 'fight' ? 'editing' : 'escaped');
      return true;
    }).immediate,
    submit: db.transaction((id, attemptId, submission, answers) => {
      const attempt = latest.get(id, station);
      if (placed.get(id) !== station || attempt?.id !== attemptId ||
          !['editing', 'returned'].includes(attempt.status)) return false;
      const nextId = attempt.status === 'returned' ? insert.run(id, station, 'editing').lastInsertRowid : attemptId;
      submit.run(submission === 'oral' ? attempt.answers : JSON.stringify(answers), submission, nextId);
      return true;
    }).immediate,
    review: (classId, id, action) => reviewAttempt.run({
      classId, id, station,
      status: action === 'return' ? 'returned' : 'approved',
      approval: action === 'return' ? '' : action,
    }).changes === 1,
    waiting: (classId) => waiting.all(classId, station).map((row) => ({ ...row, answers: JSON.parse(row.answers) })),
  };
}

export function validSubmission(submission, answers, materialPending = false) {
  if (!Array.isArray(answers)) return false;
  if (submission === 'oral') return answers.length === 0;
  return !materialPending && submission === 'written' && answers.length === 7 &&
    answers.every((answer) => typeof answer === 'string' && answer.trim().length > 0 && answer.length <= 120);
}

export const stationRules = {
  sword: { reward: 'combat' },
  axe: { reward: 'combat' },
  trident: {
    reward: 'camouflage',
    answerKey: ['Seven', 'Tuesday', 'Thursday', 'Wednesday', 'Saturday and Sunday', 'Thursday', 'Friday'],
  },
};

export function isCompleted(status) {
  return status === 'approved' || status === 'escaped';
}

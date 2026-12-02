export function stationStore(db, station) {
  const placed = db.prepare('SELECT scene FROM participants WHERE id = ?').pluck();
  const place = db.prepare('UPDATE participants SET scene = ? WHERE id = ?');
  const latest = db.prepare(`
    SELECT id, status, answers, reopened_at FROM station_attempts
    WHERE participant_id = ? AND station = ? ORDER BY id DESC LIMIT 1
  `);
  const insert = db.prepare('INSERT INTO station_attempts (participant_id, station, status) VALUES (?, ?, ?)');
  const submit = db.prepare("UPDATE station_attempts SET status = 'waiting', answers = ?, submission = ? WHERE id = ?");
  const reviewAttempt = db.prepare(`
    UPDATE station_attempts SET status = :status, approval = :approval
    WHERE id = :id AND station = :station AND status = 'waiting'
      AND (:approval <> 'written' OR submission = 'written')
      AND participant_id IN (SELECT id FROM participants WHERE class_id = :classId)
  `);
  const reopen = db.prepare(`
    UPDATE station_attempts SET reopened_at = ?
    WHERE id = ? AND participant_id = ? AND station = ? AND reopened_at IS NULL
      AND status IN ('approved', 'escaped')
  `);
  const participantInClass = db.prepare(`
    SELECT p.id, p.scene FROM participants p JOIN station_attempts a ON a.participant_id = p.id
    WHERE p.class_id = ? AND a.id = ? AND a.station = ?
  `);
  const history = db.prepare(`
    SELECT id, status, answers, submission, approval, reopened_at AS reopenedAt
    FROM station_attempts WHERE participant_id = ? AND station = ? ORDER BY id DESC
  `);
  const waiting = db.prepare(`
    SELECT a.id, p.name, p.profile_id AS profileId, a.answers, a.submission FROM station_attempts a
    JOIN participants p ON p.id = a.participant_id
    WHERE p.class_id = ? AND a.station = ? AND a.status = 'waiting' ORDER BY a.id
  `);

  function state(participantId) {
    const attempt = latest.get(participantId, station);
    if (!attempt || attempt.reopened_at !== null) return { status: 'encounter' };
    const { id, status, answers } = attempt;
    return { id, status, answers: JSON.parse(answers) };
  }

  return {
    state,
    history: (id) => history.all(id, station).map((row) => ({ ...row, answers: JSON.parse(row.answers) })),
    reopen: db.transaction((classId, attemptId) => {
      const participant = participantInClass.get(classId, attemptId, station);
      if (!participant || state(participant.id).id !== attemptId) return false;
      if (reopen.run(Date.now(), attemptId, participant.id, station).changes !== 1) return false;
      if (['ampert', 'ampert-pause', 'training-pause'].includes(participant.scene)) {
        place.run('training-room', participant.id);
      }
      return true;
    }).immediate,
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
      if (placed.get(id) !== station || state(id).status !== 'encounter') return false;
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

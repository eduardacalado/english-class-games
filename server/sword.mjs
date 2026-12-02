export function swordStore(db) {
  const placed = db.prepare('SELECT scene FROM participants WHERE id = ?').pluck();
  const place = db.prepare('UPDATE participants SET scene = ? WHERE id = ?');
  const latest = db.prepare(`
    SELECT id, status, answers FROM sword_attempts WHERE participant_id = ? ORDER BY id DESC LIMIT 1
  `);
  const insert = db.prepare('INSERT INTO sword_attempts (participant_id, status) VALUES (?, ?)');
  const submit = db.prepare("UPDATE sword_attempts SET status = 'waiting', answers = ?, submission = ? WHERE id = ?");
  const reviewAttempt = db.prepare(`
    UPDATE sword_attempts SET status = :status, approval = :approval
    WHERE id = :id AND status = 'waiting'
      AND (:approval <> 'written' OR submission = 'written')
      AND participant_id IN (SELECT id FROM participants WHERE class_id = :classId)
  `);
  const waiting = db.prepare(`
    SELECT a.id, p.name, a.answers, a.submission FROM sword_attempts a
    JOIN participants p ON p.id = a.participant_id
    WHERE p.class_id = ? AND a.status = 'waiting' ORDER BY a.id
  `);

  function state(participantId) {
    const attempt = latest.get(participantId);
    return attempt ? { ...attempt, answers: JSON.parse(attempt.answers) } : { status: 'encounter' };
  }

  return {
    state,
    open: db.transaction((id) => {
      if (placed.get(id) !== 'training-room') return false;
      place.run('sword', id);
      return true;
    }).immediate,
    leave: db.transaction((id) => {
      if (placed.get(id) !== 'sword' || !['approved', 'escaped'].includes(state(id).status)) return false;
      place.run('training-room', id);
      return true;
    }).immediate,
    choose: db.transaction((id, choice) => {
      if (placed.get(id) !== 'sword' || latest.get(id)) return false;
      insert.run(id, choice === 'fight' ? 'editing' : 'escaped');
      return true;
    }).immediate,
    submit: db.transaction((id, attemptId, submission, answers) => {
      const attempt = latest.get(id);
      if (placed.get(id) !== 'sword' || attempt?.id !== attemptId ||
          !['editing', 'returned'].includes(attempt.status)) return false;
      const nextId = attempt.status === 'returned' ? insert.run(id, 'editing').lastInsertRowid : attemptId;
      submit.run(submission === 'oral' ? attempt.answers : JSON.stringify(answers), submission, nextId);
      return true;
    }).immediate,
    review: (classId, id, action) => reviewAttempt.run({
      classId, id,
      status: action === 'return' ? 'returned' : 'approved',
      approval: action === 'return' ? '' : action,
    }).changes === 1,
    waiting: (classId) => waiting.all(classId).map((row) => ({ ...row, answers: JSON.parse(row.answers) })),
  };
}

export function validSwordSubmission(submission, answers) {
  if (!Array.isArray(answers)) return false;
  if (submission === 'oral') return answers.length === 0;
  return submission === 'written' && answers.length === 7 &&
    answers.every((answer) => typeof answer === 'string' && answer.trim().length > 0 && answer.length <= 120);
}

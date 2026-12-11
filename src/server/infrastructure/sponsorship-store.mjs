export function migrateSponsorship(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS sponsorship_attempts (
    participant_id INTEGER PRIMARY KEY REFERENCES participants(id) ON DELETE CASCADE,
    deadline INTEGER NOT NULL,
    questions TEXT NOT NULL,
    answers TEXT NOT NULL,
    result TEXT,
    response_times TEXT NOT NULL DEFAULT '[]'
  )`);
  const columns = db.prepare('PRAGMA table_info(sponsorship_attempts)').all();
  if (!columns.some(({ name }) => name === 'response_times')) {
    db.exec("ALTER TABLE sponsorship_attempts ADD COLUMN response_times TEXT NOT NULL DEFAULT '[]'");
  }
}

export function sponsorshipStore(db) {
  const read = db.prepare('SELECT * FROM sponsorship_attempts WHERE participant_id = ?');
  const insert = db.prepare('INSERT INTO sponsorship_attempts (participant_id, deadline, questions, answers, result, response_times) VALUES (?, ?, ?, ?, NULL, ?)');
  const save = db.prepare('UPDATE sponsorship_attempts SET deadline = ?, answers = ?, result = ?, response_times = ? WHERE participant_id = ?');
  const move = db.prepare('UPDATE participants SET scene = ? WHERE id = ? AND scene = ?');
  return {
    transaction: (operation) => db.transaction(operation).immediate,
    move: (id, from, to) => move.run(to, id, from).changes === 1,
    get(id) {
      const row = read.get(id);
      if (row) return { deadline: row.deadline, questions: JSON.parse(row.questions),
        answers: JSON.parse(row.answers), result: JSON.parse(row.result), responseTimes: JSON.parse(row.response_times) };
    },
    insert: (id, deadline, questions) => insert.run(id, deadline, JSON.stringify(questions), '[]', '[]'),
    save: (id, answers, result, deadline, responseTimes) => save.run(deadline, JSON.stringify(answers),
      result ? JSON.stringify(result) : null, JSON.stringify(responseTimes), id),
  };
}

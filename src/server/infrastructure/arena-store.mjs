export function migrateArena(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS arena_rounds (
      id INTEGER PRIMARY KEY,
      class_id INTEGER NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
      opens_at INTEGER NOT NULL,
      closed_at INTEGER,
      final_battle TEXT
    );
    CREATE UNIQUE INDEX IF NOT EXISTS arena_open_round ON arena_rounds (class_id) WHERE closed_at IS NULL;
    CREATE TABLE IF NOT EXISTS arena_entries (
      participant_id INTEGER PRIMARY KEY REFERENCES participants(id) ON DELETE CASCADE,
      round_id INTEGER REFERENCES arena_rounds(id) ON DELETE CASCADE,
      seen_at INTEGER NOT NULL,
      questions TEXT,
      answers TEXT NOT NULL DEFAULT '[]',
      result TEXT
    );
    CREATE TABLE IF NOT EXISTS arena_reservations (
      round_id INTEGER NOT NULL REFERENCES arena_rounds(id) ON DELETE CASCADE,
      participant_id INTEGER NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
      backpack_id INTEGER NOT NULL CHECK (backpack_id BETWEEN 1 AND 3),
      pick_order INTEGER NOT NULL,
      slow INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (round_id, participant_id),
      UNIQUE (round_id, backpack_id),
      UNIQUE (round_id, pick_order)
    );
  `);
  const roundColumns = db.pragma('table_info(arena_rounds)');
  if (!roundColumns.some(({ name }) => name === 'final_battle')) db.exec('ALTER TABLE arena_rounds ADD COLUMN final_battle TEXT');
  const columns = db.pragma('table_info(arena_entries)');
  if (!columns.some(({ name }) => name === 'night')) db.exec('ALTER TABLE arena_entries ADD COLUMN night TEXT');
  if (!columns.some(({ name }) => name === 'next_day')) db.exec('ALTER TABLE arena_entries ADD COLUMN next_day TEXT');
}

export function arenaStore(db) {
  const participant = db.prepare('SELECT class_id AS classId, scene FROM participants WHERE id = ?');
  const entry = db.prepare(`
    SELECT e.round_id AS roundId, r.opens_at AS opensAt, r.closed_at AS closedAt,
      a.backpack_id AS backpackId, a.slow, e.questions, e.answers, e.result, e.night, e.next_day AS nextDay,
      r.final_battle AS finalBattle
    FROM arena_entries e LEFT JOIN arena_rounds r ON r.id = e.round_id
    LEFT JOIN arena_reservations a ON a.round_id = r.id AND a.participant_id = e.participant_id
    WHERE e.participant_id = ?
  `);
  const classSize = db.prepare('SELECT COUNT(*) FROM participants WHERE class_id = ?').pluck();
  const lobby = db.prepare(`
    SELECT e.participant_id AS participantId, e.seen_at AS seenAt
    FROM arena_entries e JOIN participants p ON p.id = e.participant_id
    WHERE p.class_id = ? AND p.scene = 'arena-room' AND e.round_id IS NULL
  `);
  const activeRound = db.prepare('SELECT id, opens_at AS opensAt FROM arena_rounds WHERE class_id = ? AND closed_at IS NULL');
  const enter = db.prepare('INSERT INTO arena_entries (participant_id, seen_at) VALUES (?, ?)');
  const presence = db.prepare('UPDATE arena_entries SET seen_at = ? WHERE participant_id = ? AND round_id IS NULL');
  const insertRound = db.prepare('INSERT INTO arena_rounds (class_id, opens_at) VALUES (?, ?) RETURNING id').pluck();
  const assignRound = db.prepare('UPDATE arena_entries SET round_id = ? WHERE participant_id = ?');
  const roundMembers = db.prepare('SELECT participant_id FROM arena_entries WHERE round_id = ?').pluck();
  const reservations = db.prepare('SELECT backpack_id FROM arena_reservations WHERE round_id = ? ORDER BY pick_order').pluck();
  const reserve = db.prepare('INSERT INTO arena_reservations VALUES (?, ?, ?, ?, ?)');
  const closeRound = db.prepare('UPDATE arena_rounds SET closed_at = ? WHERE id = ?');
  const move = db.prepare('UPDATE participants SET scene = ? WHERE id = ? AND scene = ?');
  const saveQuestions = db.prepare('UPDATE arena_entries SET questions = ? WHERE participant_id = ?');
  const saveAnswer = db.prepare('UPDATE arena_entries SET answers = ?, result = ? WHERE participant_id = ?');
  const saveNight = db.prepare('UPDATE arena_entries SET night = ? WHERE participant_id = ?');

  const saveNextDay = db.prepare('UPDATE arena_entries SET next_day = ? WHERE participant_id = ?');
  const selectFinalBattle = db.prepare('SELECT final_battle FROM arena_rounds WHERE id = ?').pluck();
  const saveFinalBattle = db.prepare('UPDATE arena_rounds SET final_battle = ? WHERE id = ?');
  const participantInRound = db.prepare('SELECT 1 FROM arena_entries WHERE round_id = ? AND participant_id = ?');
  const roundParticipants = db.prepare(`
    SELECT p.id, p.name, p.profile_id AS profileId, a.slow, e.result, e.night, e.next_day AS nextDay,
      a.backpack_id AS backpackId
    FROM arena_entries e JOIN participants p ON p.id = e.participant_id
    LEFT JOIN arena_reservations a ON a.round_id = e.round_id AND a.participant_id = e.participant_id
    WHERE e.round_id = ? ORDER BY p.id
  `);
  const moveRoundToFinalBattle = db.prepare(`
    UPDATE participants SET scene = 'arena-final-battle'
    WHERE id IN (SELECT participant_id FROM arena_entries WHERE round_id = ?) AND scene <> 'arena-final-battle'
  `);

  return {
    read: (operation) => db.transaction(operation),
    write: (operation) => db.transaction(operation).immediate,
    participant: (id) => participant.get(id),
    entry(id) {
      const saved = entry.get(id);
      if (!saved) return;
      return { ...saved, questions: JSON.parse(saved.questions), answers: JSON.parse(saved.answers),
        result: JSON.parse(saved.result), night: JSON.parse(saved.night), nextDay: JSON.parse(saved.nextDay),
        finalBattle: JSON.parse(saved.finalBattle) };
    },
    classSize: (classId) => classSize.get(classId),
    lobby: (classId) => lobby.all(classId),
    activeRound: (classId) => activeRound.get(classId),
    enter: (id, time) => enter.run(id, time),
    markPresent: (id, time) => presence.run(time, id),
    startRound: (classId, opensAt) => insertRound.get(classId, opensAt),
    assignRound: (id, roundId) => assignRound.run(roundId, id),
    roundMembers: (roundId) => roundMembers.all(roundId),
    reservations: (roundId) => reservations.all(roundId),
    reserve: (roundId, id, backpackId, order, slow) => reserve.run(roundId, id, backpackId, order, Number(slow)),
    closeRound: (roundId, time) => closeRound.run(time, roundId),
    move: (id, from, to) => move.run(to, id, from).changes === 1,
    saveQuestions: (id, questions) => saveQuestions.run(JSON.stringify(questions), id),
    saveAnswer: (id, answers, result) => saveAnswer.run(JSON.stringify(answers), result ? JSON.stringify(result) : null, id),
    saveNight: (id, night) => saveNight.run(JSON.stringify(night), id),
    saveNextDay: (id, battle) => saveNextDay.run(JSON.stringify(battle), id),
    finalBattle: (roundId) => {
      const saved = selectFinalBattle.get(roundId);
      return saved ? JSON.parse(saved) : undefined;
    },
    saveFinalBattle: (roundId, battle) => saveFinalBattle.run(JSON.stringify(battle), roundId),
    participantInRound: (roundId, participantId) => Boolean(participantInRound.get(roundId, participantId)),
    roundParticipants: (roundId) => roundParticipants.all(roundId).map((participant) => ({
      ...participant, result: JSON.parse(participant.result), night: JSON.parse(participant.night), nextDay: JSON.parse(participant.nextDay),
    })),
    moveRoundToFinalBattle: (roundId) => moveRoundToFinalBattle.run(roundId),
  };
}

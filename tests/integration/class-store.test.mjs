import assert from 'node:assert/strict';
import { afterEach, expect, test } from '@jest/globals';

import { classStore, openDatabase } from '../../src/server/infrastructure/class-store.mjs';

const cleanups = [];
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup();
});

function setup() {
  const db = openDatabase(':memory:');
  cleanups.push(() => db.close());
  return { db, store: classStore(db) };
}

test('cria turma vazia e gera códigos individuais apenas quando os alunos se inscrevem', () => {
  const { db, store } = setup();
  const classroom = store.create('Turma A');
  expect(classroom.participants).toStrictEqual([]);
  assert.match(classroom.joinCode, /^J-[0-9A-F]{16}$/);

  const profiles = ['wagner', 'sthefanie', 'wagner'];
  for (const profileId of profiles) {
    assert.equal(store.enroll(classroom.joinCode, 'Nome escolhido', profileId).status, 'enrolled');
  }
  const { participants } = store.get(classroom.id, { includeScene: true });
  expect(participants.map(({ profileId }) => profileId)).toStrictEqual(profiles);
  assert.ok(participants.every(({ name, scene }) => name === 'Nome escolhido' && scene === 'intro'));
  const codes = participants.map(({ code }) => code);
  assert.equal(new Set(codes).size, 3);
  for (const code of codes) assert.match(code, /^[0-9A-F]{16}$/);
  expect(store.enroll(classroom.joinCode, 'Sem vaga', 'kethelem')).toStrictEqual({ status: 'full' });
  assert.equal(db.prepare('SELECT COUNT(*) FROM participants').pluck().get(), 3);
});

test('lista e retoma turmas sem misturar inscrições', () => {
  const { store } = setup();
  const first = store.create('Turma A');
  const second = store.create('Turma B');
  assert.notEqual(first.joinCode, second.joinCode);
  expect(store.list()).toStrictEqual([
    { id: second.id, name: 'Turma B' },
    { id: first.id, name: 'Turma A' },
  ]);
  expect(store.enroll('INVÁLIDO', 'Lucas', 'sthefanie')).toStrictEqual({ status: 'missing' });
  store.enroll(second.joinCode, 'Lucas', 'sthefanie');
  expect(store.get(first.id)).toStrictEqual(first);
  assert.equal(store.get(second.id).participants[0].name, 'Lucas');
  assert.equal(store.get(second.id + 1), undefined);
});

test('se a exclusão falhar, preserva a turma e todos os dados ligados a ela', () => {
  const { db, store } = setup();
  const { id, joinCode } = store.create('Turma A');
  const { id: participantId } = store.enroll(joinCode, 'Ana', 'wagner');
  db.prepare("INSERT INTO sessions VALUES ('token', ?, 100)").run(participantId);
  db.prepare("INSERT INTO ampert_choices VALUES (?, 'accept')").run(participantId);
  db.prepare("INSERT INTO station_attempts (participant_id, station, status) VALUES (?, 'sword', 'escaped')").run(participantId);
  db.exec(`
    CREATE TRIGGER prevent_class_delete
    BEFORE DELETE ON classes BEGIN
      SELECT RAISE(ABORT, 'exclusão interrompida');
    END;
  `);
  assert.throws(() => store.remove(id), /exclusão interrompida/);
  assert.equal(store.get(id).participants.length, 1);
  assert.equal(db.prepare('SELECT COUNT(*) FROM sessions').pluck().get(), 1);
  assert.equal(db.prepare('SELECT COUNT(*) FROM ampert_choices').pluck().get(), 1);
  assert.equal(db.prepare('SELECT COUNT(*) FROM station_attempts').pluck().get(), 1);
});

test('limpa o progresso de um aluno da turma sem alterar cadastro ou progresso de outro', () => {
  const { db, store } = setup();
  const firstClass = store.create('Turma A');
  const secondClass = store.create('Turma B');
  const first = store.enroll(firstClass.joinCode, 'Ana', 'wagner');
  const second = store.enroll(secondClass.joinCode, 'Bia', 'sthefanie');
  db.prepare("UPDATE participants SET scene = 'sponsorship-result' WHERE id = ?").run(first.id);
  db.prepare("INSERT INTO sessions VALUES ('student-session', ?, 100)").run(first.id);
  db.prepare("INSERT INTO ampert_choices VALUES (?, 'accept')").run(first.id);
  db.prepare("INSERT INTO interviews VALUES (?, '[]', 6)").run(first.id);
  db.prepare("INSERT INTO station_attempts (participant_id, station, status) VALUES (?, 'sword', 'approved')").run(first.id);
  db.prepare(`INSERT INTO sponsorship_attempts (participant_id, deadline, questions, answers, result)
    VALUES (?, 100, '[]', '[]', '{"sponsorship":2}')`).run(first.id);

  assert.equal(store.clearStudentProgress(secondClass.id, first.id), false);
  assert.equal(store.clearStudentProgress(firstClass.id, first.id), true);
  expect(store.get(firstClass.id, { includeScene: true }).participants[0]).toMatchObject({
    id: first.id, name: 'Ana', code: expect.any(String), profileId: 'wagner', scene: 'intro', ampertChoice: null,
  });
  assert.equal(db.prepare('SELECT COUNT(*) FROM sessions WHERE participant_id = ?').pluck().get(first.id), 1);
  for (const table of ['ampert_choices', 'interviews', 'station_attempts', 'sponsorship_attempts']) {
    assert.equal(db.prepare(`SELECT COUNT(*) FROM ${table} WHERE participant_id = ?`).pluck().get(first.id), 0);
  }
  expect(db.prepare('SELECT scene FROM visited_scenes WHERE participant_id = ?').pluck().all(first.id)).toEqual(['intro']);
  assert.equal(store.get(secondClass.id, { includeScene: true }).participants[0].scene, 'intro');
  assert.equal(store.clearStudentProgress(firstClass.id, first.id), true);
});

test('reabre a fase mais recente entre treinamento, entrevista e patrocínio', () => {
  const { db, store } = setup();
  const classroom = store.create('Turma A');
  const student = store.enroll(classroom.joinCode, 'Ana', 'wagner');
  db.prepare("INSERT INTO station_attempts (participant_id, station, status) VALUES (?, 'sword', 'approved')").run(student.id);

  expect(store.reopenablePhase(student.id, classroom.id)).toBe('training');
  expect(store.reopenLatestPhase(classroom.id, student.id)).toEqual({ phase: 'training', scene: 'training-room' });
  expect(store.reopenablePhase(student.id, classroom.id)).toBeUndefined();
  expect(store.get(classroom.id, { includeScene: true }).participants[0].scene).toBe('training-room');

  db.prepare("INSERT INTO ampert_choices VALUES (?, 'accept')").run(student.id);
  db.prepare("INSERT INTO interviews VALUES (?, '[]', 6)").run(student.id);
  db.prepare("UPDATE participants SET scene = 'interview-complete' WHERE id = ?").run(student.id);
  db.prepare(`INSERT INTO sponsorship_attempts (participant_id, deadline, questions, answers, result)
    VALUES (?, 0, '[]', '[]', '{"sponsorship":2}')`).run(student.id);
  db.prepare("UPDATE participants SET scene = 'sponsorship-result' WHERE id = ?").run(student.id);

  expect(store.reopenablePhase(student.id, classroom.id)).toBe('sponsorship');
  expect(store.reopenLatestPhase(classroom.id, student.id)).toEqual({ phase: 'sponsorship', scene: 'sponsorship-intro' });
  expect(store.reopenablePhase(student.id, classroom.id)).toBe('interview');
  expect(db.prepare('SELECT result FROM sponsorship_attempts WHERE participant_id = ?').get(student.id)).toBeUndefined();
  expect(db.prepare('SELECT scene FROM visited_scenes WHERE participant_id = ?').pluck().all(student.id))
    .toContain('sponsorship-intro');

  expect(store.reopenLatestPhase(classroom.id, student.id)).toEqual({ phase: 'interview', scene: 'ampert-pause' });
  expect(store.reopenablePhase(student.id, classroom.id)).toBeUndefined();
  expect(db.prepare('SELECT 1 FROM interviews WHERE participant_id = ?').get(student.id)).toBeUndefined();
  expect(db.prepare('SELECT scene FROM visited_scenes WHERE participant_id = ?').pluck().all(student.id))
    .not.toContain('interview-complete');
  expect(db.prepare('SELECT scene FROM visited_scenes WHERE participant_id = ?').pluck().all(student.id))
    .not.toContain('sponsorship-intro');
});

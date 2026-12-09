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

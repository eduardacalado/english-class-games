import assert from 'node:assert/strict';
import { test } from 'node:test';
import { classStore, openDatabase } from '../../server/infrastructure/class-store.mjs';

function setup(context) {
  const db = openDatabase(':memory:');
  context.after(() => db.close());
  return { db, store: classStore(db) };
}

test('cria turma vazia e gera códigos individuais apenas quando os alunos se inscrevem', (context) => {
  const { db, store } = setup(context);
  const classroom = store.create('Turma A');
  assert.deepEqual(classroom.participants, []);
  assert.match(classroom.joinCode, /^J-[0-9A-F]{16}$/);

  const profiles = ['wagner', 'sthefanie', 'wagner'];
  for (const profileId of profiles) {
    assert.equal(store.enroll(classroom.joinCode, 'Nome escolhido', profileId).status, 'enrolled');
  }
  const { participants } = store.get(classroom.id, { includeScene: true });
  assert.deepEqual(participants.map(({ profileId }) => profileId), profiles);
  assert.ok(participants.every(({ name, scene }) => name === 'Nome escolhido' && scene === 'intro'));
  const codes = participants.map(({ code }) => code);
  assert.equal(new Set(codes).size, 3);
  for (const code of codes) assert.match(code, /^[0-9A-F]{16}$/);
  assert.deepEqual(store.enroll(classroom.joinCode, 'Sem vaga', 'kethelem'), { status: 'full' });
  assert.equal(db.prepare('SELECT COUNT(*) FROM participants').pluck().get(), 3);
});

test('lista e retoma turmas sem misturar inscrições', (context) => {
  const { store } = setup(context);
  const first = store.create('Turma A');
  const second = store.create('Turma B');
  assert.notEqual(first.joinCode, second.joinCode);
  assert.deepEqual(store.list(), [
    { id: second.id, name: 'Turma B' },
    { id: first.id, name: 'Turma A' },
  ]);
  assert.deepEqual(store.enroll('INVÁLIDO', 'Lucas', 'sthefanie'), { status: 'missing' });
  store.enroll(second.joinCode, 'Lucas', 'sthefanie');
  assert.deepEqual(store.get(first.id), first);
  assert.equal(store.get(second.id).participants[0].name, 'Lucas');
  assert.equal(store.get(second.id + 1), undefined);
});

test('se a exclusão falhar, preserva a turma e todos os dados ligados a ela', (context) => {
  const { db, store } = setup(context);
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

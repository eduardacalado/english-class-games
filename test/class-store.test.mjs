import assert from 'node:assert/strict';
import { test } from 'node:test';
import { classStore, openDatabase } from '../server/db.mjs';

function setup(context) {
  const db = openDatabase(':memory:');
  context.after(() => db.close());
  return { db, store: classStore(db) };
}

test('cria três participantes com códigos individuais e cena inicial', (context) => {
  const { db, store } = setup(context);
  const classroom = store.create('Turma A');

  assert.deepEqual(classroom.participants.map(({ name }) => name), [
    'Sthefanie Fernanda', 'Kethelem', 'Wagner Lucas',
  ]);
  const codes = classroom.participants.map(({ code }) => code);
  assert.equal(new Set(codes).size, 3);
  for (const code of codes) assert.match(code, /^[0-9A-F]{16}$/);
  assert.deepEqual(db.prepare('SELECT DISTINCT scene FROM participants WHERE class_id = ?')
    .pluck().all(classroom.id), ['intro']);
});

test('lista e retoma turmas sem misturar participantes ou códigos', (context) => {
  const { store } = setup(context);
  const first = store.create('Turma A');
  const second = store.create('Turma B');

  assert.deepEqual(store.list(), [
    { id: second.id, name: 'Turma B' },
    { id: first.id, name: 'Turma A' },
  ]);
  assert.deepEqual(store.get(first.id), first);
  assert.deepEqual(store.get(second.id), second);
  assert.equal(store.get(second.id + 1), undefined);
  const codes = [...first.participants, ...second.participants].map(({ code }) => code);
  assert.equal(new Set(codes).size, 6);
});

test('devolve a transação inteira quando uma matrícula falha', (context) => {
  const { db, store } = setup(context);
  db.exec(`
    CREATE TRIGGER reject_enrollment
    BEFORE INSERT ON participants
    WHEN NEW.name = 'Kethelem'
    BEGIN
      SELECT RAISE(ABORT, 'matrícula recusada');
    END;
  `);

  assert.throws(() => store.create('Turma incompleta'), /matrícula recusada/);
  assert.deepEqual(store.list(), []);
  assert.equal(db.prepare('SELECT COUNT(*) FROM participants').pluck().get(), 0);
});

import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, expect, test } from '@jest/globals';

import { classStore, openDatabase } from '../../src/server/infrastructure/class-store.mjs';
import { stationStore } from '../../src/server/infrastructure/station-store.mjs';
import { validSubmission as validSwordSubmission } from '../../src/server/domain/station-rules.mjs';

const cleanups = [];
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup();
});

const answers = ['first', 'second', 'third', 'twelfth', 'fifth', 'twenty-fifth', 'eighth'];

test('valida sete respostas escritas ou pedido oral sem respostas', () => {
  assert.equal(validSwordSubmission('written', answers), true);
  assert.equal(validSwordSubmission('written', answers.slice(1)), false);
  assert.equal(validSwordSubmission('written', [' ', ...answers.slice(1)]), false);
  assert.equal(validSwordSubmission('written', ['a'.repeat(121), ...answers.slice(1)]), false);
  assert.equal(validSwordSubmission('oral', []), true);
  assert.equal(validSwordSubmission('oral', answers), false);
  assert.equal(validSwordSubmission('written', answers, true), false);
  assert.equal(validSwordSubmission('oral', [], true), true);
  assert.equal(validSwordSubmission('other', []), false);
});

test('uma devolução conserva respostas e invalida a aprovação da tentativa antiga', () => {
  const db = openDatabase(':memory:');
  cleanups.push(() => db.close());
  const store = classStore(db);
  const { id: classId, joinCode } = store.create('Teste');
  const { id } = store.enroll(joinCode, 'Wagner Lucas', 'wagner');
  const sword = stationStore(db, 'sword');

  assert.equal(sword.open(id), false);
  db.prepare("UPDATE participants SET scene = 'training-room' WHERE id = ?").run(id);
  assert.equal(sword.open(id), true);
  assert.equal(sword.choose(id, 'fight'), true);
  assert.equal(sword.leave(id), false);
  const attemptId = sword.state(id).id;
  assert.equal(sword.submit(id, attemptId, 'written', answers), true);
  assert.equal(sword.review(classId + 1, attemptId, 'return'), false);
  assert.equal(sword.review(classId, attemptId, 'return'), true);
  expect(sword.state(id)).toStrictEqual({ id: attemptId, status: 'returned', answers });
  assert.equal(sword.submit(id, attemptId, 'oral', []), true);
  const next = sword.state(id);
  assert.notEqual(next.id, attemptId);
  expect(next.answers).toStrictEqual(answers);
  assert.equal(sword.review(classId, attemptId, 'written'), false);
  assert.equal(sword.review(classId, next.id, 'written'), false);
  assert.equal(sword.review(classId, next.id, 'oral'), true);
  assert.equal(sword.review(classId, next.id, 'oral'), false);
  assert.equal(sword.leave(id), true);
  assert.equal(sword.open(id), true);
  assert.equal(sword.choose(id, 'escape'), false);
  assert.equal(sword.state(id).status, 'approved');
});

test('preserva a aprovação da Espada quando migra uma turma anterior', () => {
  const directory = mkdtempSync(join(tmpdir(), 'sword-migration-'));
  let db;
  cleanups.push(() => {
    db?.close();
    rmSync(directory, { recursive: true, force: true });
  });
  const path = join(directory, 'class.sqlite');
  db = openDatabase(path);
  const store = classStore(db);
  const { id: classId, joinCode } = store.create('Turma anterior');
  const { id } = store.enroll(joinCode, 'Wagner Lucas', 'wagner');
  db.exec(`
    DROP INDEX station_participant_attempt;
    DROP INDEX station_one_approval;
    ALTER TABLE station_attempts DROP COLUMN station;
    ALTER TABLE station_attempts DROP COLUMN reopened_at;
    ALTER TABLE station_attempts RENAME TO sword_attempts;
    CREATE UNIQUE INDEX sword_one_approval ON sword_attempts (participant_id) WHERE status = 'approved';
  `);
  db.prepare("INSERT INTO sword_attempts VALUES (42, ?, 'approved', ?, 'written', 'written')")
    .run(id, JSON.stringify(answers));
  db.prepare("UPDATE participants SET scene = 'training-room' WHERE id = ?").run(id);
  db.close();
  db = undefined;

  db = openDatabase(path);
  const sword = stationStore(db, 'sword');
  const axe = stationStore(db, 'axe');
  expect(sword.state(id)).toStrictEqual({ id: 42, status: 'approved', answers });
  assert.equal(axe.open(id), true);
  assert.equal(axe.choose(id, 'fight'), true);
  const attempt = axe.state(id).id;
  assert.equal(axe.submit(id, attempt, 'oral', []), true);
  assert.equal(sword.review(classId, attempt, 'oral'), false);
  assert.equal(axe.review(classId, attempt, 'oral'), true);
  assert.equal(sword.state(id).status, 'approved');
});

test('reabrir um resultado preserva respostas, invalida a aprovação antiga e libera outra tentativa', () => {
  const db = openDatabase(':memory:');
  cleanups.push(() => db.close());
  const store = classStore(db);
  const { id: classId, joinCode } = store.create('Reabertura');
  const { id } = store.enroll(joinCode, 'Wagner Lucas', 'wagner');
  const sword = stationStore(db, 'sword');
  db.prepare("UPDATE participants SET scene = 'sword' WHERE id = ?").run(id);
  assert.equal(sword.choose(id, 'fight'), true);
  const original = sword.state(id).id;
  assert.equal(sword.submit(id, original, 'written', answers), true);
  assert.equal(sword.reopen(classId, original), false);
  assert.equal(sword.review(classId, original, 'written'), true);
  assert.equal(sword.reopen(classId + 1, original), false);
  assert.equal(sword.reopen(classId, original), true);
  assert.equal(sword.reopen(classId, original), false);
  expect(sword.state(id)).toStrictEqual({ status: 'encounter' });
  const [saved] = sword.history(id);
  assert.equal(saved.status, 'approved');
  assert.equal(saved.approval, 'written');
  expect(saved.answers).toStrictEqual(answers);
  assert.ok(Number.isInteger(saved.reopenedAt));
  assert.equal(sword.choose(id, 'fight'), true);
  const retry = sword.state(id).id;
  assert.notEqual(retry, original);
  assert.equal(sword.submit(id, retry, 'oral', []), true);
  assert.equal(sword.review(classId, original, 'oral'), false);
  assert.equal(sword.review(classId, retry, 'oral'), true);
  expect(sword.history(id).map(({ id, approval }) => [id, approval])).toEqual([[retry, 'oral'], [original, 'written']]);
});

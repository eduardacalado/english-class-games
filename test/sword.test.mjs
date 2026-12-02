import assert from 'node:assert/strict';
import { test } from 'node:test';
import { classStore, openDatabase } from '../server/db.mjs';
import { swordStore, validSwordSubmission } from '../server/sword.mjs';

const answers = ['first', 'second', 'third', 'twelfth', 'fifth', 'twenty-fifth', 'eighth'];

test('valida sete respostas escritas ou pedido oral sem respostas', () => {
  assert.equal(validSwordSubmission('written', answers), true);
  assert.equal(validSwordSubmission('written', answers.slice(1)), false);
  assert.equal(validSwordSubmission('written', [' ', ...answers.slice(1)]), false);
  assert.equal(validSwordSubmission('written', ['a'.repeat(121), ...answers.slice(1)]), false);
  assert.equal(validSwordSubmission('oral', []), true);
  assert.equal(validSwordSubmission('oral', answers), false);
  assert.equal(validSwordSubmission('other', []), false);
});

test('uma devolução conserva respostas e invalida a aprovação da tentativa antiga', (context) => {
  const db = openDatabase(':memory:');
  context.after(() => db.close());
  const { id: classId, participants: [{ id }] } = classStore(db).create('Teste');
  const sword = swordStore(db);

  assert.equal(sword.open(id), false);
  db.prepare("UPDATE participants SET scene = 'training-room' WHERE id = ?").run(id);
  assert.equal(sword.open(id), true);
  assert.equal(sword.choose(id, 'fight'), true);
  assert.equal(sword.leave(id), false);
  const attemptId = sword.state(id).id;
  assert.equal(sword.submit(id, attemptId, 'written', answers), true);
  assert.equal(sword.review(classId + 1, attemptId, 'return'), false);
  assert.equal(sword.review(classId, attemptId, 'return'), true);
  assert.deepEqual(sword.state(id), { id: attemptId, status: 'returned', answers });
  assert.equal(sword.submit(id, attemptId, 'oral', []), true);
  const next = sword.state(id);
  assert.notEqual(next.id, attemptId);
  assert.deepEqual(next.answers, answers);
  assert.equal(sword.review(classId, attemptId, 'written'), false);
  assert.equal(sword.review(classId, next.id, 'written'), false);
  assert.equal(sword.review(classId, next.id, 'oral'), true);
  assert.equal(sword.review(classId, next.id, 'oral'), false);
  assert.equal(sword.leave(id), true);
  assert.equal(sword.open(id), true);
  assert.equal(sword.choose(id, 'escape'), false);
  assert.equal(sword.state(id).status, 'approved');
});

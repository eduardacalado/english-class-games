import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { afterEach, expect, test } from '@jest/globals';
import { openDatabase } from '../../src/server/infrastructure/class-store.mjs';

const password = 'final-battle-test-password';
const cleanups = [];
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup();
});

async function startServer(database) {
  const child = spawn(process.execPath, ['scripts/start-next.mjs'], {
    env: { ...process.env, TEACHER_PASSWORD: password, DATABASE_PATH: database, HOST: '127.0.0.1', PORT: '0', COOKIE_SECURE: 'false' },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const closed = once(child, 'close');
  const stop = async () => { child.kill(); await closed; };
  const lines = createInterface({ input: child.stdout });
  try {
    for await (const line of lines) {
      const address = /^HTTP listening on (http:\/\/\S+)$/.exec(line)?.[1];
      if (address) return { address, stop };
    }
    throw new Error('The Final Battle server failed to start.');
  } catch (error) {
    await stop();
    throw error;
  }
}

function client(getServer) {
  let cookie = '';
  return async (path, status, body, method = body === undefined ? 'GET' : 'POST') => {
    const headers = cookie ? { Cookie: cookie } : {};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const response = await fetch(getServer().address + '/api' + path, { method, headers,
      body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(5_000) });
    assert.equal(response.status, status, path);
    const auth = response.headers.get('set-cookie');
    if (auth) cookie = auth.split(';')[0];
    if (status === 204) return;
    return response.json();
  };
}

test('shares turns, answers, bomb, elimination, reconnect and victor across independent student sessions', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'hunger-games-final-battle-'));
  const database = join(directory, 'class.sqlite');
  let server = await startServer(database);
  cleanups.push(async () => {
    try { await server.stop(); }
    finally { await rm(directory, { recursive: true, force: true }); }
  });
  const teacher = client(() => server);
  await teacher('/login/teacher', 204, { password });
  const classroom = await teacher('/admin/classes', 201, { name: 'Final Battle Class' });
  const students = [];
  for (const [name, district] of [['Maya', 7], ['Lucas', 9], ['Eduarda', 4]]) {
    const student = client(() => server);
    await student('/register/student', 201, { joinCode: classroom.joinCode, name, district });
    students.push(student);
  }
  const { participants } = await teacher(`/admin/classes/${classroom.id}`, 200);
  const db = openDatabase(database);
  const roundId = Number(db.prepare('INSERT INTO arena_rounds (class_id, opens_at, closed_at) VALUES (?, ?, ?) RETURNING id').pluck()
    .get(classroom.id, Date.now() - 10_000, Date.now() - 9_000));
  const saveEntry = db.prepare(`INSERT INTO arena_entries (participant_id, round_id, seen_at, answers, result, night, next_day)
    VALUES (?, ?, ?, '[]', ?, ?, ?)`);
  const saveReservation = db.prepare('INSERT INTO arena_reservations (round_id, participant_id, backpack_id, pick_order, slow) VALUES (?, ?, ?, ?, 0)');
  for (const [index, participant] of participants.entries()) {
    db.prepare("UPDATE participants SET scene = 'arena-next-day' WHERE id = ?").run(participant.id);
    saveEntry.run(participant.id, roundId, Date.now(), JSON.stringify({ life: 1, correct: 10, escapedSafely: true }),
      JSON.stringify({ result: { life: 1 } }), JSON.stringify({ life: 1, outcome: 'victory' }));
    saveReservation.run(roundId, participant.id, index + 1, index + 1);
  }
  db.close();

  const finalPath = '/student/arena/final-battle';
  const firstIntro = await students[0](finalPath, 200);
  expect(firstIntro).toMatchObject({ phase: 'intro', aliveCount: 3 });
  const introState = JSON.parse((() => {
    const connection = openDatabase(database);
    try { return connection.prepare('SELECT final_battle FROM arena_rounds WHERE id = ?').pluck().get(roundId); }
    finally { connection.close(); }
  })());
  introState.introUntil = Date.now() - 1;
  const stateDb = openDatabase(database);
  stateDb.prepare('UPDATE arena_rounds SET final_battle = ? WHERE id = ?').run(JSON.stringify(introState), roundId);
  stateDb.close();
  const started = await students[0](finalPath, 200);
  expect(started).toMatchObject({ phase: 'battle', turn: 1, position: 1, questionCount: 3, remainingMs: expect.any(Number) });

  const idsByDistrict = new Map([[7, participants[0].id], [9, participants[1].id], [4, participants[2].id]]);
  const mayaId = idsByDistrict.get(7);
  const lucasId = idsByDistrict.get(9);
  const eduardaId = idsByDistrict.get(4);
  const battleState = JSON.parse((() => {
    const connection = openDatabase(database);
    try { return connection.prepare('SELECT final_battle FROM arena_rounds WHERE id = ?').pluck().get(roundId); }
    finally { connection.close(); }
  })());
  battleState.order = [mayaId, eduardaId, lucasId];
  battleState.activeId = mayaId;
  battleState.targetId = eduardaId;
  battleState.turn.attackerId = mayaId;
  battleState.turn.targetId = eduardaId;
  battleState.turn.deadline = Date.now() + 10_000;
  const fixtureDb = openDatabase(database);
  fixtureDb.prepare('UPDATE arena_rounds SET final_battle = ? WHERE id = ?').run(JSON.stringify(battleState), roundId);
  fixtureDb.close();

  const [mayaView, lucasView, eduardaView] = await Promise.all(students.map((student) => student(finalPath, 200)));
  expect(mayaView).toMatchObject({ phase: 'battle', attacker: { id: mayaId }, target: { id: eduardaId }, canAnswer: true });
  expect(lucasView).toMatchObject({ phase: 'battle', attacker: { id: mayaId }, target: { id: eduardaId }, canAnswer: false, canUseBomb: true });
  expect(eduardaView).toMatchObject({ phase: 'battle', attacker: { id: mayaId }, target: { id: eduardaId }, canAnswer: false });

  const deadline = battleState.turn.deadline;
  const bombed = await students[1]('/student/arena/final-battle/bomb', 200, { roundId });
  expect(bombed).toMatchObject({ phase: 'battle', questionCount: 6, position: 1, remainingMs: expect.any(Number), event: { type: 'bomb', username: 'Lucas' } });
  expect(await students[1]('/student/arena/final-battle/bomb', 409, { roundId })).toMatchObject({ error: 'The bomb is unavailable.' });
  expect(await students[0]('/student/arena/final-battle/bomb', 409, { roundId })).toMatchObject({ error: 'The bomb is unavailable.' });
  const preserved = JSON.parse((() => {
    const connection = openDatabase(database);
    try { return connection.prepare('SELECT final_battle FROM arena_rounds WHERE id = ?').pluck().get(roundId); }
    finally { connection.close(); }
  })());
  expect(preserved.turn.deadline).toBe(deadline);

  const firstQuestion = preserved.turn.questions[0];
  const firstAnswer = { roundId, turn: 1, position: 1, option: firstQuestion.correctOption };
  const duplicateAnswers = await Promise.all([
    students[0]('/student/arena/final-battle/answer', 200, firstAnswer),
    students[0]('/student/arena/final-battle/answer', 200, firstAnswer),
  ]);
  expect(duplicateAnswers[0].position).toBe(2);
  expect(duplicateAnswers[1].position).toBe(2);
  await students[2]('/student/arena/final-battle/answer', 200, { ...firstAnswer, position: 2 });
  const questions = preserved.turn.questions;
  for (let position = 2; position <= 6; position++) {
    await students[0]('/student/arena/final-battle/answer', 200, {
      roundId, turn: 1, position, option: questions[position - 1].correctOption,
    });
  }
  const hit = await students[1](finalPath, 200);
  expect(hit).toMatchObject({ phase: 'turn-result', attackSucceeded: true, target: { id: eduardaId, life: 0, alive: false } });
  expect((await students[2]('/session', 200)).life).toBe(0);

  const savedHit = JSON.parse((() => {
    const connection = openDatabase(database);
    try { return connection.prepare('SELECT final_battle FROM arena_rounds WHERE id = ?').pluck().get(roundId); }
    finally { connection.close(); }
  })());
  savedHit.turn.resultUntil = Date.now() - 1;
  const advanceDb = openDatabase(database);
  advanceDb.prepare('UPDATE arena_rounds SET final_battle = ? WHERE id = ?').run(JSON.stringify(savedHit), roundId);
  advanceDb.close();
  const nextTurn = await students[1](finalPath, 200);
  expect(nextTurn).toMatchObject({ phase: 'battle', attacker: { id: lucasId }, target: { id: mayaId }, turn: 2 });

  await server.stop();
  server = await startServer(database);
  const resumed = await students[1](finalPath, 200);
  expect(resumed).toMatchObject({ phase: 'battle', attacker: { id: lucasId }, target: { id: mayaId }, turn: 2 });
  const roundTwo = JSON.parse((() => {
    const connection = openDatabase(database);
    try { return connection.prepare('SELECT final_battle FROM arena_rounds WHERE id = ?').pluck().get(roundId); }
    finally { connection.close(); }
  })());
  const finalQuestions = roundTwo.turn.questions;
  for (let position = 1; position <= 3; position++) {
    await students[1]('/student/arena/final-battle/answer', 200, {
      roundId, turn: 2, position, option: finalQuestions[position - 1].correctOption,
    });
  }
  const victor = await students[0](finalPath, 200);
  expect(victor).toMatchObject({ phase: 'victory', winner: { id: lucasId, name: 'Lucas', district: 9, life: 1 } });
  const finalSession = await students[1]('/session', 200);
  expect(finalSession).toMatchObject({ scene: 'arena-final-battle', life: 1 });
});

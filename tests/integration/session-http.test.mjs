import { interviewQuestions } from '../../src/server/domain/interview.mjs';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { setTimeout as delay } from 'node:timers/promises';
import { afterEach, expect, jest, test } from '@jest/globals';

import { classStore, openDatabase } from '../../src/server/infrastructure/class-store.mjs';

jest.setTimeout(90_000);

const cleanups = [];
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup();
});

async function startServer(database, { secure = false } = {}) {
  const child = spawn(process.execPath, ['scripts/start-next.mjs'], {
    env: {
      ...process.env,
      TEACHER_PASSWORD: 'senha-apenas-para-o-teste',
      DATABASE_PATH: database,
      HOST: '127.0.0.1',
      PORT: '0',
      COOKIE_SECURE: String(secure),
    },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const exited = once(child, 'close');
  async function stop() {
    child.kill();
    await exited;
  }
  const lines = createInterface({ input: child.stdout });
  try {
    for await (const line of lines) {
      const address = /^HTTP listening on (http:\/\/\S+)$/.exec(line)?.[1];
      if (address) return { address, stop };
    }
    throw new Error('Servidor encerrou antes de anunciar o endereço.');
  } catch (error) {
    await stop();
    throw error;
  }
}

function client(server) {
  let cookie = '';
  return async (path, status, body, method = body === undefined ? 'GET' : 'POST') => {
    const headers = cookie ? { Cookie: cookie } : {};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const response = await fetch(server().address + '/api' + path, {
      headers,
      method,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(5_000),
    });
    assert.equal(response.status, status, `${path}: ${response.status === status ? '' : await response.clone().text()}`);
    const auth = response.headers.get('set-cookie');
    if (auth) cookie = auth.split(';')[0];
    if (status !== 204) return response.json();
  };
}

async function createClass(teacher, server, name) {
  const classroom = await teacher('/admin/classes', 201, { name });
  for (const [studentName, district] of [['Sthefanie Fernanda', 4], ['Kethelem', 7], ['Wagner Lucas', 9]]) {
    await client(server)('/register/student', 201, { name: studentName, district, joinCode: classroom.joinCode });
  }
  return teacher('/admin/classes/' + classroom.id, 200);
}

test('runs isolated Arena rounds and resumes a private quiz after a server restart', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'hunger-games-arena-'));
  const database = join(directory, 'class.sqlite');
  let server = await startServer(database);
  cleanups.push(async () => {
    try {
      await server.stop();
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });
  const teacher = client(() => server);
  const anonymous = client(() => server);
  await teacher('/login/teacher', 204, { password: 'senha-apenas-para-o-teste' });
  const arenaPath = '/student/arena';
  const nightPath = arenaPath + '/night';
  await anonymous(arenaPath, 401);
  await teacher(arenaPath, 403);
  await anonymous(nightPath, 401);
  await teacher(nightPath, 403);

  async function prepareClass(name, districts) {
    const classroom = await teacher('/admin/classes', 201, { name });
    const students = [];
    for (const district of districts) {
      const student = client(() => server);
      await student('/register/student', 201, { name: 'Tribute ' + district, district, joinCode: classroom.joinCode });
      students.push(student);
    }
    const classPath = '/admin/classes/' + classroom.id;
    const { participants } = await teacher(classPath, 200);
    const db = openDatabase(database);
    const markSponsorshipComplete = db.prepare("UPDATE participants SET scene = 'sponsorship-result' WHERE class_id = ?");
    markSponsorshipComplete.run(classroom.id);
    db.close();
    return { classPath, participants, students };
  }

  const main = await prepareClass('Arena principal', [4, 7, 9]);
  const other = await prepareClass('Outra Arena', [4, 7]);
  const [first, second, third] = main.students;
  const reopenArena = main.classPath + '/participants/' + main.participants[2].id + '/reopen-latest-phase';
  const dashboardPath = main.classPath + '/dashboard';
  expect((await teacher(dashboardPath, 200)).participants[2]).not.toHaveProperty('life');
  await first(main.classPath + '/arena/start', 403, {});
  await teacher(main.classPath + '/arena/start', 409, {});
  await Promise.all([...main.students, ...other.students].map(async (student) => {
    const room = await student(arenaPath + '/enter', 200, {});
    expect(room).toMatchObject({ phase: 'room', life: 7, roundId: null, reserved: [] });
  }));
  const { opensAt } = await teacher(main.classPath + '/arena/start', 200, {});
  await teacher(other.classPath + '/arena/start', 200, {});
  const room = await first(arenaPath, 200);
  expect(room.opensAt).toBe(opensAt);
  expect((await third(arenaPath, 200)).roundId).toBe(room.roundId);
  const mainChoice = (backpackId) => ({ backpackId, roundId: room.roundId });
  await first(arenaPath + '/backpack', 409, mainChoice(1));
  await first(arenaPath + '/quiz/start', 409, { roundId: room.roundId });
  const firstProgress = main.classPath + '/participants/' + main.participants[0].id + '/progress';
  await teacher(firstProgress, 409, undefined, 'DELETE');
  await delay(Math.max(0, opensAt + 100 - Date.now()));

  const concurrent = await Promise.allSettled([
    first(arenaPath + '/backpack', 200, mainChoice(1)),
    second(arenaPath + '/backpack', 200, mainChoice(1)),
  ]);
  expect(concurrent.filter(({ status }) => status === 'fulfilled')).toHaveLength(1);
  const losingClient = concurrent[0].status === 'fulfilled' ? second : first;
  expect(concurrent.find(({ status }) => status === 'rejected').reason.actual).toBe(409);
  expect(await losingClient(arenaPath, 200)).toMatchObject({ reserved: [1], selected: null, life: 7 });
  expect(await losingClient(arenaPath + '/backpack', 200, mainChoice(2))).toMatchObject({ phase: 'room', selected: 2 });
  const [otherFirst, otherLast] = other.students;
  const otherRoom = await otherFirst(arenaPath, 200);
  expect(otherRoom.reserved).toEqual([]);
  await otherFirst(arenaPath + '/backpack', 409, mainChoice(1));
  await otherFirst(arenaPath + '/backpack', 200, { roundId: otherRoom.roundId, backpackId: 1 });
  expect(await otherLast(arenaPath + '/backpack', 200, { roundId: otherRoom.roundId, backpackId: 2 }))
    .toMatchObject({ phase: 'backpack', life: 6, slow: true });

  await third('/logout', 204, {});
  expect(await first(arenaPath, 200)).toMatchObject({ phase: 'room', reserved: [1, 2], life: 7 });
  await third('/login/student', 204, { code: main.participants[2].code });
  const backpack = await third(arenaPath + '/backpack', 200, mainChoice(3));
  expect(backpack).toMatchObject({ phase: 'backpack', slow: true, life: 6, backpack: { id: 3 } });
  expect(backpack.backpack.items).toContain('1 sunflower-shaped bomb');
  expect(await third(arenaPath + '/backpack', 200, mainChoice(3))).toEqual(backpack);
  expect(await first(arenaPath, 200)).toMatchObject({ phase: 'backpack', slow: false, life: 7 });
  expect(await third('/session', 200)).toMatchObject({ scene: 'arena-backpack', life: 6 });

  const quizStart = { roundId: room.roundId };
  const initial = await third(arenaPath + '/quiz/start', 200, quizStart);
  await first(arenaPath + '/quiz/start', 200, quizStart);
  expect(initial).toMatchObject({ phase: 'quiz', position: 1 });
  expect(initial).not.toHaveProperty('correctOption');
  const db = openDatabase(database);
  const questionList = db.prepare('SELECT questions FROM arena_entries WHERE participant_id = ?').pluck();
  const firstQuestions = JSON.parse(questionList.get(main.participants[0].id));
  const thirdQuestions = JSON.parse(questionList.get(main.participants[2].id));
  db.close();
  expect(new Set(thirdQuestions.map(({ id }) => id)).size).toBe(10);

  async function answer(student, questions, position, correct) {
    const { correctOption } = questions[position - 1];
    const option = correct ? correctOption : (correctOption === 'A' ? 'B' : 'A');
    return student(arenaPath + '/quiz/answer', 200, { ...quizStart, position, option });
  }
  expect(await answer(third, thirdQuestions, 1, true)).toMatchObject({ position: 2 });
  await server.stop();
  server = await startServer(database);
  expect(await answer(third, thirdQuestions, 1, true)).toMatchObject({ position: 2 });

  for (let position = 1; position <= 10; position++) {
    const state = await answer(first, firstQuestions, position, position <= 8);
    if (position === 10) expect(state).toMatchObject({ phase: 'result', correct: 8, escapedSafely: true, life: 7 });
  }
  for (let position = 2; position <= 10; position++) {
    const state = await answer(third, thirdQuestions, position, position <= 7);
    if (position === 10) expect(state).toMatchObject({ phase: 'result', correct: 7, escapedSafely: false, life: 5 });
  }
  expect(await answer(third, thirdQuestions, 10, false)).toMatchObject({ phase: 'result', life: 5 });

  function storedQuestions(participantId, night = false) {
    const connection = openDatabase(database);
    try {
      if (night) return JSON.parse(connection.prepare('SELECT night FROM arena_entries WHERE participant_id = ?').pluck().get(participantId)).questions;
      return JSON.parse(connection.prepare('SELECT questions FROM arena_entries WHERE participant_id = ?').pluck().get(participantId));
    } finally {
      connection.close();
    }
  }

  async function exitCornucopia(student, participantId, roundId, score, life, damage) {
    await student(arenaPath + '/quiz/start', 200, { roundId });
    for (const [index, { options, correctOption }] of storedQuestions(participantId).entries()) {
      const option = index < score ? correctOption : Object.keys(options).find((key) => key !== correctOption);
      const state = await student(arenaPath + '/quiz/answer', 200, { roundId, position: index + 1, option });
      if (index === 9) expect(state).toMatchObject({ phase: 'result', correct: score, life, damage });
      else expect(state.life).toBe(life + damage.escape);
    }
  }

  async function answerNight(student, participantId, roundId, accepted, score, startingLife, outcome, restart = false) {
    const choice = accepted ? 'accept' : 'decline';
    const selection = await student(nightPath + '/choice', 200, { roundId, choice });
    expect(selection).toMatchObject({ phase: 'quiz', position: 1, life: startingLife });
    expect(selection).not.toHaveProperty('correctOption');
    expect(await student(nightPath + '/choice', 200, { roundId, choice })).toEqual(selection);
    await student(nightPath + '/choice', 409, { roundId, choice: accepted ? 'decline' : 'accept' });
    await student(nightPath + '/continue', 409, { roundId });
    const questions = storedQuestions(participantId, true);
    expect(new Set(questions.map(({ id }) => id)).size).toBe(5);
    for (const [index, { options, correctOption }] of questions.entries()) {
      const option = index < score ? correctOption : Object.keys(options).find((key) => key !== correctOption);
      const payload = { roundId, option, position: index + 1 };
      const state = await student(nightPath + '/answer', 200, payload);
      if (index < 4) expect(state).toMatchObject({ phase: 'quiz', position: index + 2, life: startingLife });
      else expect(state).toMatchObject({ phase: 'result', correct: score, ...outcome });
      if (index === 1 && restart) {
        await server.stop();
        server = await startServer(database);
      }
      expect(await student(nightPath + '/answer', 200, payload)).toEqual(state);
      expect(await student(nightPath, 200)).toEqual(state);
    }
  }

  expect(await first(nightPath + '/enter', 200, quizStart)).toMatchObject({ phase: 'transition', scene: 'safe', life: 7 });
  await first(nightPath + '/choice', 409, { ...quizStart, choice: 'accept' });
  expect(await first(nightPath + '/continue', 200, quizStart)).toEqual({ scene: 'arena-next-day' });
  expect(await third(nightPath + '/enter', 200, quizStart)).toMatchObject({ phase: 'decision', scene: 'major', life: 5 });
  await answerNight(third, main.participants[2].id, room.roundId, true, 5, 5,
    { life: 6, lifeChange: 1, sponsorshipGain: 1 }, true);
  expect(await third('/session', 200)).toMatchObject({ scene: 'arena-night', life: 6, sponsorship: 1 });
  expect(await first('/session', 200)).toMatchObject({ scene: 'arena-next-day', life: 7 });
  expect(await third(nightPath + '/continue', 200, quizStart)).toEqual({ scene: 'arena-next-day' });
  expect(await third(nightPath + '/continue', 200, quizStart)).toEqual({ scene: 'arena-next-day' });
  expect(await third(nightPath, 200)).toMatchObject({ phase: 'result', life: 6, sponsorshipGain: 1 });

  const otherRound = { roundId: otherRoom.roundId };
  await exitCornucopia(otherLast, other.participants[1].id, otherRoom.roundId, 9, 6, { backpack: 1, escape: 0 });
  expect(await otherLast(nightPath + '/enter', 200, otherRound)).toMatchObject({ phase: 'decision', scene: 'minor', life: 6 });
  await answerNight(otherLast, other.participants[1].id, otherRoom.roundId, true, 5, 6,
    { life: 7, lifeChange: 1, sponsorshipGain: 0 });
  expect((await otherLast('/session', 200)).backpack.items).toContain('Bandages');

  await exitCornucopia(otherFirst, other.participants[0].id, otherRoom.roundId, 10, 7, { backpack: 0, escape: 0 });
  await exitCornucopia(second, main.participants[1].id, room.roundId, 7, 6, { backpack: 0, escape: 1 });
  const secondArena = await second(arenaPath, 200);
  const lowLifeDamage = { backpack: Number(secondArena.backpack.id !== 2), escape: 1 };
  const legacy = openDatabase(database);
  const saveFixtureResult = legacy.prepare('UPDATE arena_entries SET result = ? WHERE participant_id = ?');
  saveFixtureResult.run(JSON.stringify({ correct: 10, escapedSafely: true }), other.participants[0].id);
  saveFixtureResult.run(JSON.stringify({ correct: 7, escapedSafely: false, damage: lowLifeDamage, life: 1 }), main.participants[1].id);
  legacy.close();
  expect(await otherFirst(nightPath + '/enter', 200, otherRound)).toMatchObject({ phase: 'transition', scene: 'neutral', life: 7 });

  expect(await second(nightPath + '/enter', 200, quizStart)).toMatchObject({ phase: 'decision', life: 1 });
  await answerNight(second, main.participants[1].id, room.roundId, false, 0, 1,
    { life: 0, lifeChange: -1, sponsorshipGain: 0 });
  await second(nightPath + '/continue', 200, quizStart);
  expect(await second('/session', 200)).toMatchObject({ scene: 'arena-complete', life: 0 });

  const nextDayPath = arenaPath + '/next-day';
  await second(nextDayPath + '/reveal', 409, quizStart);
  expect(await first(nextDayPath, 200)).toMatchObject({ phase: 'intro', life: 7 });
  expect(await third(nextDayPath, 200)).toMatchObject({ phase: 'intro', life: 6 });
  const firstReveal = await first(nextDayPath + '/reveal', 200, quizStart);
  expect(firstReveal.phase).toBe('reveal');
  expect(await third(nextDayPath, 200)).toMatchObject({ phase: 'intro' });
  await third(nextDayPath + '/reveal', 200, quizStart);
  await delay(1_550);
  const revealed = await third(nextDayPath, 200);
  const firstReady = await first(nextDayPath, 200);
  expect(['squirrels', 'pink-birds', 'porcupine']).toContain(revealed.mutt);
  expect(revealed).toMatchObject({ phase: 'ready', life: 6, muttLife: 7 });
  expect(await first(nextDayPath + '/reveal', 200, quizStart)).toEqual(firstReady);
  expect(await third(nextDayPath + '/reveal', 200, quizStart)).toEqual(revealed);

  function storedBattle(participantId) {
    const connection = openDatabase(database);
    try {
      return JSON.parse(connection.prepare('SELECT next_day FROM arena_entries WHERE participant_id = ?').pluck().get(participantId));
    } finally {
      connection.close();
    }
  }

  const used = new Set();
  for (let round = 1; round <= 7; round++) {
    const payload = { ...quizStart, round };
    const question = await third(nextDayPath + '/round', 200, payload);
    const saved = storedBattle(main.participants[2].id).rounds.at(-1);
    expect(question).toMatchObject({ phase: 'question', position: 1, round });
    expect(question.remainingMs).toBeGreaterThan(0);
    expect(question.remainingMs).toBeLessThanOrEqual(10_000);
    expect(question).not.toHaveProperty('correctOption');
    if (round === 1) {
      await server.stop();
      server = await startServer(database);
      expect(await third(nextDayPath, 200)).toMatchObject({ position: 1, question: question.question, mutt: revealed.mutt });
      expect(storedBattle(main.participants[2].id).rounds.at(-1).deadline).toBe(saved.deadline);
    }
    for (const [index, { id, correctOption }] of saved.questions.entries()) {
      expect(used.has(id)).toBe(false);
      used.add(id);
      const answer = { ...payload, position: index + 1, option: correctOption };
      const scored = await third(nextDayPath + '/answer', 200, answer);
      if (index < 2) expect(scored).toMatchObject({ position: index + 2, muttLife: 8 - round });
      else {
        expect(scored).toMatchObject({ muttLife: 7 - round, life: 6, attack: 'tribute' });
        expect(await third(nextDayPath + '/answer', 200, answer)).toEqual(scored);
        expect(scored.phase).toBe(round === 7 ? 'finished' : 'round-result');
      }
    }
  }

  expect(await third(nextDayPath, 200)).toMatchObject({ outcome: 'victory', life: 6 });
  expect(await third(nextDayPath + '/continue', 200, quizStart)).toEqual({ scene: 'arena-final-battle' });
  expect(await third(nextDayPath + '/continue', 200, quizStart)).toEqual({ scene: 'arena-final-battle' });

  await first(nextDayPath + '/round', 200, { ...quizStart, round: 1 });
  expect(storedBattle(main.participants[0].id)).toMatchObject({ life: 7, muttLife: 7, mutt: firstReady.mutt });
  await teacher(firstProgress, 204, undefined, 'DELETE');
  expect(await first('/session', 200)).toMatchObject({ scene: 'intro' });
  await first(nextDayPath, 409);
  expect(await third('/session', 200)).toMatchObject({ scene: 'arena-final-battle', life: 6, sponsorship: 1, nextDayOutcome: 'victory' });
  expect(await third(arenaPath, 200)).toMatchObject({ phase: 'result', life: 5 });

  const dashboard = await teacher(dashboardPath, 200);
  expect(dashboard.participants.map(({ life }) => life)).toEqual([undefined, 0, 6]);
  expect(dashboard.participants[2].reopenablePhase).toBe('arena');
  await anonymous(reopenArena, 401, {});
  await third(reopenArena, 403, {});
  expect(await teacher(reopenArena, 200, {})).toEqual({ phase: 'arena', scene: 'arena-room' });
  expect(await first('/session', 200)).toMatchObject({ scene: 'intro' });
  for (const student of [second, third]) {
    const session = await student('/session', 200);
    expect(session).toMatchObject({ scene: 'arena-room', life: 7 });
    expect(session).not.toHaveProperty('backpack');
    expect(session).not.toHaveProperty('nextDayOutcome');
    const journey = await student('/student/journey', 200);
    expect(journey.scenes).toContain('sponsorship-result');
    expect(journey.scenes.filter((scene) => scene.startsWith('arena-'))).toEqual(['arena-room']);
    expect(await student(arenaPath, 200)).toMatchObject({ roundId: null, reserved: [], life: 7 });
  }
  expect((await third('/session', 200)).sponsorship ?? 0).toBe(0);
  expect(await otherLast(nightPath, 200)).toMatchObject({ phase: 'result', life: 7 });

  const reopenOtherArena = other.classPath + '/participants/' + other.participants[0].id + '/reopen-latest-phase';
  await teacher(reopenOtherArena, 200, {});
  await teacher(other.classPath + '/arena/start', 409, {});
  await otherFirst(arenaPath + '/presence', 200, {});
  await otherLast(arenaPath + '/presence', 200, {});
  await teacher(other.classPath + '/arena/start', 200, {});
  const freshRound = await otherFirst(arenaPath, 200);
  expect(freshRound.roundId).not.toBe(otherRoom.roundId);
  await otherFirst(arenaPath + '/backpack', 409, { ...otherRound, backpackId: 1 });
  await teacher(reopenOtherArena, 200, {});
  expect((await teacher(other.classPath + '/dashboard', 200)).arena).toMatchObject({ inProgress: false, ready: 0 });
});

test('autentica clientes separados e preserva a turma e as sessões após reinício', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'hunger-games-test-'));
  const database = join(directory, 'class.sqlite');
  let server;
  cleanups.push(async () => {
    try {
      await server?.stop();
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });
  const teacher = client(() => server);
  const first = client(() => server);
  const second = client(() => server);
  const third = client(() => server);
  const anonymous = client(() => server);

  server = await startServer(database);
  await anonymous('/admin/classes', 401);
  await teacher('/login/teacher', 401, { password: 'incorreta' });
  await teacher('/login/teacher', 204, { password: 'senha-apenas-para-o-teste' });
  const classroom = await createClass(teacher, () => server, 'Turma A');
  const [sthefanie, kethelem, wagner] = classroom.participants;

  await anonymous('/login/student', 401, { code: 'inválido' });
  await first('/login/student', 204, { code: sthefanie.code });
  await second('/login/student', 204, { code: kethelem.code });
  await third('/login/student', 204, { code: wagner.code });
  await first('/admin/classes', 403);
  await first('/admin/classes', 403, { name: 'Turma sem autorização' });
  const expected = classroom.participants.map(({ name }, index) => ({
    role: 'student', name, classroom: 'Turma A', scene: 'intro',
    profileId: ['sthefanie', 'kethelem', 'wagner'][index], combat: [3, 2, 1][index],
    camouflage: [1, 3, 2][index], completedStations: [],
    availableStation: ['trident', 'axe', 'sword'][index],
  }));
  const sessions = () => Promise.all([first, second, third].map((student) => student('/session', 200)));
  expect(await sessions()).toStrictEqual(expected);

  await anonymous('/student/advance', 401, { scene: 'intro' });
  await teacher('/student/advance', 403, { scene: 'intro' });
  await first('/student/advance', 409, { scene: 'mentor' });
  const scenes = ['intro', 'district', 'profile', 'mentor', 'training-room'];
  for (const [index, scene] of scenes.slice(0, -1).entries()) {
    const next = scenes[index + 1];
    expect(await first('/student/advance', 200, { scene })).toStrictEqual({ scene: next });
    await first('/student/advance', 409, { scene });
    expected[0].scene = next;
    expect(await sessions()).toStrictEqual(expected);
  }
  await first('/student/advance', 409, { scene: 'training-room' });

  await server.stop();
  server = await startServer(database);
  expect(await teacher('/session', 200)).toStrictEqual({ role: 'teacher' });
  const another = await teacher('/admin/classes', 201, { name: 'Turma B' });
  assert.notEqual(another.id, classroom.id);
  expect(await teacher('/admin/classes/' + classroom.id, 200)).toStrictEqual(classroom);
  expect(await sessions()).toStrictEqual(expected);

  await first('/logout', 204, {});
  await first('/session', 401);
  expect(await second('/session', 200)).toStrictEqual(expected[1]);
  await first('/login/student', 204, { code: sthefanie.code });
  expect(await first('/session', 200)).toStrictEqual(expected[0]);
});

test('Espada: isola tentativas de Wagner em turmas distintas, preserva devolução e registra fuga', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'hunger-games-sword-'));
  let server;
  cleanups.push(async () => {
    try {
      await server?.stop();
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });
  server = await startServer(join(directory, 'class.sqlite'));
  const teacher = client(() => server);
  await teacher('/login/teacher', 204, { password: 'senha-apenas-para-o-teste' });
  const classrooms = [];
  for (const name of ['Espada A', 'Espada B', 'Espada C']) {
    classrooms.push(await createClass(teacher, () => server, name));
  }
  const review = '/admin/classes/' + classrooms[0].id + '/sword';
  const secondReview = '/admin/classes/' + classrooms[1].id + '/sword';
  const station = '/student/sword';
  const [approved, waiting, escaping] = await Promise.all(classrooms.map(async ({ participants }) => {
    const { code } = participants[2];
    const student = client(() => server);
    await student('/login/student', 204, { code });
    for (const scene of ['intro', 'district', 'profile', 'mentor']) {
      await student('/student/advance', 200, { scene });
    }
    assert.equal((await student(station + '/open', 200, {})).scene, 'sword');
    return student;
  }));

  const answers = ['first', 'second', 'third', 'twelfth', 'fifth', 'twenty-fifth', 'eighth'];
  const submit = (student, attemptId, values = answers) => student(station + '/submit', 200, {
    attemptId, submission: 'written', answers: values,
  });
  const first = await approved(station + '/choice', 200, { choice: 'fight' });
  const second = await waiting(station + '/choice', 200, { choice: 'fight' });
  assert.equal(first.combat, 1);
  assert.equal(second.combat, 1);
  await waiting(station + '/submit', 409, { attemptId: first.id, submission: 'written', answers });
  await submit(approved, first.id);
  await submit(waiting, second.id);
  expect((await teacher(review, 200)).map(({ name }) => name)).toStrictEqual(['Wagner Lucas']);
  await approved(review + '/' + second.id, 403, { action: 'written' });
  await teacher(review + '/' + first.id, 204, { action: 'written' });
  await teacher(review + '/' + first.id, 409, { action: 'written' });
  expect(await approved(station, 200)).toStrictEqual({ id: first.id, status: 'approved', answers, combat: 2, camouflage: 2, completedStations: ['sword'] });
  expect(await waiting(station, 200)).toStrictEqual({ id: second.id, status: 'waiting', answers, combat: 1, camouflage: 2, completedStations: [] });
  assert.equal((await approved('/session', 200)).combat, 2);
  assert.equal((await waiting('/session', 200)).combat, 1);

  await teacher(review + '/' + second.id, 409, { action: 'return' });
  await teacher(secondReview + '/' + second.id, 204, { action: 'return' });
  expect(await waiting(station, 200)).toStrictEqual({ id: second.id, status: 'returned', answers, combat: 1, camouflage: 2, completedStations: [] });
  const retry = await submit(waiting, second.id);
  assert.notEqual(retry.id, second.id);
  await teacher(secondReview + '/' + second.id, 409, { action: 'written' });
  await teacher(secondReview + '/' + retry.id, 204, { action: 'oral' });
  assert.equal((await waiting(station, 200)).combat, 2);

  const escape = await escaping(station + '/choice', 200, { choice: 'escape' });
  assert.equal(escape.status, 'escaped');
  assert.equal(escape.combat, 1);
  assert.equal((await approved(station + '/leave', 200, {})).scene, 'training-room');
  assert.equal((await escaping(station + '/leave', 200, {})).scene, 'training-room');
  await approved(station + '/open', 200, {});
  await escaping(station + '/open', 200, {});
  assert.equal((await approved(station, 200)).combat, 2);
  expect(await escaping(station, 200)).toStrictEqual(escape);
});

test('Machado e Tridente: quatro resultados persistem com os bônus corretos', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'hunger-games-stations-'));
  let server;
  cleanups.push(async () => {
    try {
      await server?.stop();
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });
  server = await startServer(join(directory, 'class.sqlite'));
  const teacher = client(() => server);
  await teacher('/login/teacher', 204, { password: 'senha-apenas-para-o-teste' });
  const rooms = [];
  for (const name of ['Treinamento A', 'Treinamento B']) {
    rooms.push(await createClass(teacher, () => server, name));
  }
  async function login({ code }) {
    const student = client(() => server);
    await student('/login/student', 204, { code });
    for (const scene of ['intro', 'district', 'profile', 'mentor']) {
      await student('/student/advance', 200, { scene });
    }
    return student;
  }
  const axe = ['What', 'Which', 'What', 'Which', 'What', 'Which', 'What'];
  const trident = ['Seven', 'Tuesday', 'Thursday', 'Wednesday', 'Saturday and Sunday', 'Thursday', 'Friday'];
  for (const [station, answers, index, combat, camouflage, baseCombat, baseCamouflage] of [
    ['axe', axe, 1, 3, 3, 2, 3],
    ['trident', trident, 0, 3, 2, 3, 1],
  ]) {
    const [accepted, declined] = await Promise.all(rooms.map(({ participants }) => login(participants[index])));
    const endpoint = '/student/' + station;
    const review = '/admin/classes/' + rooms[0].id + '/' + station;
    await accepted(endpoint + '/open', 200, {});
    await declined(endpoint + '/open', 200, {});
    const { id: attemptId } = await accepted(endpoint + '/choice', 200, { choice: 'fight' });
    const submission = await accepted(endpoint + '/submit', 200, { attemptId, submission: 'written', answers });
    assert.equal(submission.answerKey, undefined);
    await accepted(review, 403);
    const [pending] = await teacher(review, 200);
    expect(pending.answers).toStrictEqual(answers);
    expect(pending.answerKey).toStrictEqual(station === 'trident' ? trident : undefined);
    await teacher(review + '/' + attemptId, 204, { action: 'written' });
    await teacher(review + '/' + attemptId, 409, { action: 'oral' });
    await declined(endpoint + '/choice', 200, { choice: 'escape' });
    for (const [student, status, expectedCombat, expectedCamouflage] of [
      [accepted, 'approved', combat, camouflage],
      [declined, 'escaped', baseCombat, baseCamouflage],
    ]) {
      const result = await student(endpoint, 200);
      assert.equal(result.status, status);
      assert.equal(result.combat, expectedCombat);
      assert.equal(result.camouflage, expectedCamouflage);
      const room = await student(endpoint + '/leave', 200, {});
      assert.equal(room.scene, 'training-room');
      expect(room.completedStations).toStrictEqual([station]);
      await student(endpoint + '/open', 200, {});
      expect(await student(endpoint, 200)).toStrictEqual(result);
      await student(endpoint + '/leave', 200, {});
    }
  }
});

test('saída: exige concluir a estação, preserva pausas e registra escolhas individuais de Ampert', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'hunger-games-exit-'));
  const database = join(directory, 'class.sqlite');
  let server;
  cleanups.push(async () => {
    try {
      await server?.stop();
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });
  server = await startServer(database);
  const teacher = client(() => server);
  const anonymous = client(() => server);
  const choicePath = '/student/ampert/choice';
  const advancePath = '/student/advance';
  const exit = { scene: 'training-room' };
  await anonymous(choicePath, 401, { choice: 'accept' });
  await teacher('/login/teacher', 204, { password: 'senha-apenas-para-o-teste' });
  await teacher(choicePath, 403, { choice: 'accept' });
  const { id, participants } = await createClass(teacher, () => server, 'Saída');
  const [sthefanie, kethelem, wagner] = await Promise.all(participants.map(async ({ code }) => {
    const student = client(() => server);
    await student('/login/student', 204, { code });
    for (const scene of ['intro', 'district', 'profile', 'mentor']) {
      await student(advancePath, 200, { scene });
    }
    return student;
  }));

  for (const [student, available] of [[sthefanie, 'trident'], [kethelem, 'axe'], [wagner, 'sword']]) {
    assert.equal((await student('/session', 200)).availableStation, available);
    for (const restricted of ['trident', 'axe', 'sword'].filter((station) => station !== available)) {
      const path = '/student/' + restricted;
      await student(path + '/open', 403, { profileId: 'sthefanie' });
      await student(path, 403);
      await student(path + '/choice', 403, { choice: 'fight' });
      await student(path + '/submit', 403, { attemptId: 1, submission: 'oral', answers: [] });
      await student(path + '/leave', 403, {});
    }
  }
  await kethelem(choicePath, 409, { choice: 'accept' });
  await kethelem(advancePath, 409, exit);
  await kethelem(advancePath, 409, { ...exit, confirmPending: true });
  assert.equal((await kethelem('/session', 200)).scene, 'training-room');
  for (const [student, station] of [[sthefanie, 'trident'], [kethelem, 'axe'], [wagner, 'sword']]) {
    const path = '/student/' + station;
    assert.equal((await student(path + '/open', 200, {})).scene, station);
    assert.equal((await student(path, 200)).status, 'encounter');
    await student(path + '/choice', 200, { choice: 'escape' });
    await student(path + '/leave', 200, {});
  }
  const sthefanieBefore = await sthefanie('/session', 200);
  const kethelemBefore = await kethelem('/session', 200);
  const wagnerBefore = await wagner('/session', 200);
  expect(wagnerBefore.completedStations).toStrictEqual(['sword']);

  expect(await sthefanie(advancePath, 200, { ...exit, profileId: 'wagner' })).toStrictEqual({ scene: 'training-pause' });
  await sthefanie(choicePath, 409, { choice: 'accept' });
  expect(await kethelem(advancePath, 200, exit)).toStrictEqual({ scene: 'ampert' });
  expect(await wagner(advancePath, 200, exit)).toStrictEqual({ scene: 'ampert' });
  await kethelem(choicePath, 400, { choice: 'fight' });
  const accepted = { ...kethelemBefore, scene: 'ampert-pause', ampertChoice: 'accept' };
  const declined = { ...wagnerBefore, scene: 'ampert-pause', ampertChoice: 'decline' };
  expect(await kethelem(choicePath, 200, { choice: 'accept' })).toStrictEqual(accepted);
  expect(await wagner(choicePath, 200, { choice: 'decline' })).toStrictEqual(declined);
  await kethelem(choicePath, 409, { choice: 'decline' });
  await wagner('/student/sword/open', 409, {});
  await wagner(advancePath, 409, { scene: 'ampert-pause' });

  async function verifySaved() {
    expect(await sthefanie('/session', 200)).toStrictEqual({ ...sthefanieBefore, scene: 'training-pause' });
    expect(await kethelem('/session', 200)).toStrictEqual(accepted);
    expect(await wagner('/session', 200)).toStrictEqual(declined);
    const classroom = await teacher('/admin/classes/' + id, 200);
    expect(classroom.participants.map(({ ampertChoice }) => ampertChoice)).toStrictEqual([null, 'accept', 'decline']);
  }

  await verifySaved();
  await server.stop();
  server = await startServer(database);
  await verifySaved();

  const interviewPath = '/student/interview';
  await anonymous(interviewPath, 401, { position: 0 });
  await teacher(interviewPath, 403, { position: 0 });
  const interviews = [[sthefanie, 4], [kethelem, 7], [wagner, 9]];
  const started = await Promise.all(interviews.map(([student]) => student(interviewPath, 200, { position: 0 })));
  await server.stop();
  server = await startServer(database);

  for (const [index, [student, district]] of interviews.entries()) {
    expect(await student('/session', 200)).toStrictEqual(started[index]);
    await student(interviewPath, 409, { position: 0 });
    const questions = new Set();
    let state = started[index];
    for (let position = 1; position <= 5; position++) {
      assert.equal(state.interview.position, position);
      assert.ok(interviewQuestions[district].includes(state.interview.question));
      expect(Object.keys(state.interview).sort()).toStrictEqual(['position', 'question']);
      questions.add(state.interview.question);
      state = await student(interviewPath, 200, { position });
      await student(interviewPath, 409, { position });
    }
    assert.equal(questions.size, 5);
    assert.equal(state.scene, 'interview-complete');
    assert.equal(state.interview, undefined);
  }
  const classroom = await teacher('/admin/classes/' + id + '/dashboard', 200);
  assert.ok(classroom.participants.every(({ scene }) => scene === 'interview-complete'));
});

test('painel acompanha, reabre e reaprove uma estação, com histórico após reinício', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'hunger-games-dashboard-'));
  const database = join(directory, 'class.sqlite');
  let server;
  cleanups.push(async () => {
    try {
      await server?.stop();
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });
  server = await startServer(database);
  const first = client(() => server);
  const second = client(() => server);
  const student = client(() => server);
  const anonymous = client(() => server);
  for (const teacher of [first, second]) {
    await teacher('/login/teacher', 204, { password: 'senha-apenas-para-o-teste' });
  }
  const { id, participants } = await createClass(first, () => server, 'Painel');
  const other = await first('/admin/classes', 201, { name: 'Outra turma' });
  const path = '/admin/classes/' + id;
  const dashboard = path + '/dashboard';
  const trident = '/student/trident';
  const review = (attempt) => path + '/trident/' + attempt;
  await anonymous(dashboard, 401);
  await student('/login/student', 204, { code: participants[0].code });
  await student(dashboard, 403);
  for (const scene of ['intro', 'district', 'profile', 'mentor']) {
    await student('/student/advance', 200, { scene });
  }
  await student(trident + '/open', 200, {});
  const attempt = (await student(trident + '/choice', 200, { choice: 'fight' })).id;
  await student(trident + '/submit', 200, { attemptId: attempt, submission: 'oral', answers: [] });
  expect((await first(dashboard, 200)).pending.map(({ id }) => id)).toStrictEqual([attempt]);
  await first(review(attempt), 204, { action: 'oral' });
  assert.equal((await student('/session', 200)).camouflage, 2);
  await student(trident + '/leave', 200, {});
  await student('/student/advance', 200, { scene: 'training-room' });
  assert.equal((await student('/session', 200)).scene, 'training-pause');
  await first('/admin/classes/' + other.id + '/trident/' + attempt, 409, { action: 'reopen' });
  await student(review(attempt), 403, { action: 'reopen' });
  await second(review(attempt), 204, { action: 'reopen' });
  await first(review(attempt), 409, { action: 'reopen' });
  const reopened = await student('/session', 200);
  assert.equal(reopened.scene, 'training-room');
  assert.equal(reopened.camouflage, 1);
  expect(reopened.completedStations).toStrictEqual([]);
  const snapshot = await first(dashboard, 200);
  expect(await second(dashboard, 200)).toStrictEqual(snapshot);
  const encounter = snapshot.participants[0].encounters.find(({ station }) => station === 'trident');
  assert.equal(encounter.status, 'encounter');
  assert.equal(encounter.history[0].status, 'approved');
  assert.ok(encounter.history[0].reopenedAt);
  assert.equal(snapshot.participants[0].attributes[4], 1);
  await student(trident + '/open', 200, {});
  const retry = (await student(trident + '/choice', 200, { choice: 'fight' })).id;
  assert.notEqual(retry, attempt);
  await student(trident + '/submit', 200, { attemptId: retry, submission: 'oral', answers: [] });
  await second(review(attempt), 409, { action: 'oral' });
  assert.equal((await student(trident, 200)).status, 'waiting');
  await first(review(retry), 204, { action: 'oral' });
  assert.equal((await student(trident, 200)).camouflage, 2);
  const final = await first(dashboard, 200);
  expect(await second(dashboard, 200)).toStrictEqual(final);
  assert.equal(final.participants[0].encounters.find(({ station }) => station === 'trident').history.length, 2);

  await server.stop();
  server = await startServer(database);
  expect(await first(dashboard, 200)).toStrictEqual(final);
  expect(await second(dashboard, 200)).toStrictEqual(final);
  assert.equal((await student('/session', 200)).camouflage, 2);
});

test('modo de aula informa quando a porta escolhida já está ocupada', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'hunger-games-port-'));
  const server = await startServer(join(directory, 'running.sqlite'));
  cleanups.push(async () => {
    try {
      await server.stop();
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });
  const port = new URL(server.address).port;
  const child = spawn(process.execPath, ['scripts/start-next.mjs'], {
    env: {
      ...process.env,
      HOST: '127.0.0.1',
      PORT: port,
      TEACHER_PASSWORD: 'senha-apenas-para-o-teste',
      DATABASE_PATH: join(directory, 'second.sqlite'),
    },
    stdio: ['ignore', 'ignore', 'pipe'],
  });
  let errorOutput = '';
  child.stderr.setEncoding('utf8').on('data', (chunk) => { errorOutput += chunk; });
  const [exitCode] = await once(child, 'close');
  assert.equal(exitCode, 1);
  assert.ok(errorOutput.includes('Não foi possível iniciar o servidor em 127.0.0.1:' + port));
  assert.match(errorOutput, /EADDRINUSE/);
});

test('turma antiga mantém resultados e bônus e retoma na sala quando a estação mudou', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'hunger-games-legacy-district-'));
  const database = join(directory, 'class.sqlite');
  let server;
  cleanups.push(async () => {
    try {
      await server?.stop();
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });
  const db = openDatabase(database);
  const store = classStore(db);
  const { id, joinCode } = store.create('Turma anterior');
  const sthefanie = store.enroll(joinCode, 'Sthefanie Fernanda', 'sthefanie');
  const { code } = store.get(id).participants[0];
  db.prepare("UPDATE participants SET scene = 'sword' WHERE id = ?").run(sthefanie.id);
  db.prepare(`
    INSERT INTO station_attempts (id, participant_id, station, status, submission, approval)
    VALUES (41, ?, 'sword', 'approved', 'oral', 'oral'), (42, ?, 'axe', 'waiting', 'oral', NULL)
  `).run(sthefanie.id, sthefanie.id);
  db.exec(`
    ALTER TABLE participants DROP COLUMN profile_id;
    DROP INDEX class_join_code;
    ALTER TABLE classes DROP COLUMN join_code;
  `);
  db.close();

  server = await startServer(database);
  const student = client(() => server);
  await student('/login/student', 204, { code });
  const session = await student('/session', 200);
  assert.equal(session.scene, 'training-room');
  assert.equal(session.availableStation, 'trident');
  assert.equal(session.combat, 4);
  expect(session.completedStations).toStrictEqual([]);
  await student('/student/sword/open', 403, {});
  await student('/student/advance', 409, { scene: 'training-room' });

  const teacher = client(() => server);
  await teacher('/login/teacher', 204, { password: 'senha-apenas-para-o-teste' });
  const endpoint = '/admin/classes/' + id;
  const summary = await teacher(endpoint + '/dashboard', 200);
  assert.match(summary.joinCode, /^J-[0-9A-F]{16}$/);
  assert.equal(summary.participants[0].code, code);
  expect(summary.pending).toStrictEqual([]);
  const oldAttempt = summary.participants[0].encounters.find(({ station }) => station === 'sword');
  assert.equal(oldAttempt.available, false);
  assert.equal(oldAttempt.history[0].id, 41);
  await teacher(endpoint + '/sword/41', 409, { action: 'reopen' });
  await teacher(endpoint + '/axe/42', 409, { action: 'oral' });
});

test('alunos escolhem distrito e a professora recebe códigos individuais para retomada', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'hunger-games-enrollment-'));
  const database = join(directory, 'class.sqlite');
  let server;
  cleanups.push(async () => {
    try {
      await server?.stop();
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });
  server = await startServer(database);
  const teacher = client(() => server);
  const enroll = '/register/student';
  await teacher('/login/teacher', 204, { password: 'senha-apenas-para-o-teste' });
  const { id, joinCode, participants } = await teacher('/admin/classes', 201, { name: 'Novos alunos' });
  expect(participants).toStrictEqual([]);
  const anonymous = client(() => server);
  await anonymous(enroll, 400, { joinCode, name: '  ', district: 4 });
  await anonymous(enroll, 400, { joinCode, name: 'Joana', district: 1 });
  await anonymous(enroll, 404, { joinCode: 'INVALID', name: 'Joana', district: 4 });
  await anonymous('/login/student', 401, { code: joinCode });

  const student = client(() => server);
  const input = { joinCode: joinCode.toLowerCase(), name: ' Joana ', district: 9 };
  const registered = await student(enroll, 201, input);
  assert.equal(registered.name, 'Joana');
  assert.equal(registered.availableStation, 'sword');
  assert.equal(registered.code, undefined);
  assert.equal(registered.joinCode, undefined);
  expect(await student('/session', 200)).toStrictEqual(registered);
  await student(enroll, 409, input);
  await student('/admin/classes/' + id, 403);
  const competing = await Promise.all([4, 7].map((district) =>
    client(() => server)(enroll, 201, { joinCode, name: 'Joana', district })
  ));
  expect(competing.map(({ availableStation }) => availableStation)).toStrictEqual(['trident', 'axe']);
  await anonymous(enroll, 409, { joinCode, name: 'Turma cheia', district: 4 });
  const dashboard = await teacher('/admin/classes/' + id + '/dashboard', 200);
  assert.equal(dashboard.joinCode, joinCode);
  expect(dashboard.participants.map(({ district }) => district).sort()).toStrictEqual([4, 7, 9]);
  const { code } = dashboard.participants.find(({ district }) => district === 9);
  assert.match(code, /^[0-9A-F]{16}$/);
  await student('/student/advance', 200, { scene: 'intro' });

  await server.stop();
  server = await startServer(database);
  const returning = client(() => server);
  await returning('/login/student', 204, { code });
  expect(await returning('/session', 200)).toStrictEqual({ ...registered, scene: 'district' });
});

test('somente a professora exclui uma turma e invalida inscrições e sessões dessa turma', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'hunger-games-delete-class-'));
  const database = join(directory, 'class.sqlite');
  let server;
  cleanups.push(async () => {
    try {
      await server?.stop();
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });
  server = await startServer(database);
  const teacher = client(() => server);
  const student = client(() => server);
  const otherStudent = client(() => server);
  const anonymous = client(() => server);
  await teacher('/login/teacher', 204, { password: 'senha-apenas-para-o-teste' });
  const keep = await teacher('/admin/classes', 201, { name: 'Manter turma' });
  const target = await teacher('/admin/classes', 201, { name: 'Excluir turma' });
  const endpoint = '/admin/classes/' + target.id;
  await otherStudent('/register/student', 201, { joinCode: keep.joinCode, name: 'Ana', district: 4 });
  await student('/register/student', 201, { joinCode: target.joinCode, name: 'Bruno', district: 7 });
  const { participants: [{ code }] } = await teacher(endpoint, 200);
  for (const scene of ['intro', 'district', 'profile', 'mentor']) {
    await student('/student/advance', 200, { scene });
  }
  await student('/student/axe/open', 200, {});
  await student('/student/axe/choice', 200, { choice: 'escape' });
  await student('/student/axe/leave', 200, {});
  await student('/student/advance', 200, { scene: 'training-room' });
  await student('/student/ampert/choice', 200, { choice: 'accept' });

  await anonymous(endpoint, 401, undefined, 'DELETE');
  await student(endpoint, 403, undefined, 'DELETE');
  await teacher(endpoint, 204, undefined, 'DELETE');
  await teacher(endpoint, 404, undefined, 'DELETE');
  await teacher(endpoint + '/dashboard', 404);
  await student('/session', 401);
  await student('/login/student', 401, { code });
  await anonymous('/register/student', 404, { joinCode: target.joinCode, name: 'Bruno', district: 7 });
  assert.equal((await otherStudent('/session', 200)).name, 'Ana');

  await server.stop();
  server = await startServer(database);
  expect(await teacher('/admin/classes', 200)).toStrictEqual([{ id: keep.id, name: keep.name }]);
  const replacement = await teacher('/admin/classes', 201, { name: 'Nova turma' });
  assert.ok(replacement.id > target.id);
  await teacher(endpoint, 404, undefined, 'DELETE');
});

test('Next serves the student and teacher URLs and API from the same origin', async () => {
  const server = await startServer(':memory:');
  cleanups.push(server.stop);
  for (const path of ['/', '/cadastro', '/jogo', '/professora', '/professora/turmas/1']) {
    const response = await fetch(server.address + path, { headers: { Host: 'classroom.ngrok-free.app' } });
    assert.equal(response.status, 200, path);
    const language = path.startsWith('/professora') ? 'pt-BR' : 'en';
    assert.ok((await response.text()).includes('<html lang="' + language + '">'), path);
  }
  for (const path of ['/.env', '/data/class.sqlite', '/src/server/domain/station-rules.mjs']) {
    const response = await fetch(server.address + path);
    assert.equal(response.status, 404, path);
  }
  const response = await fetch(server.address + '/api/session');
  assert.equal(response.status, 401);
  expect(await response.json()).toStrictEqual({ error: 'Session required.' });
});

test('HTTP preserves methods, session cookies and cache policy', async () => {
  const server = await startServer(':memory:');
  cleanups.push(server.stop);
  const request = (path, init) => fetch(server.address + '/api' + path, init);
  const login = await request('/login/teacher', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: 'senha-apenas-para-o-teste' }),
  });
  assert.equal(login.status, 204);
  assert.equal(login.headers.get('cache-control'), 'no-store');
  const setCookie = login.headers.get('set-cookie');
  assert.match(setCookie, /^english_class_session=[0-9a-f]{64};/);
  for (const attribute of ['HttpOnly', 'SameSite=Strict', 'Path=/', 'Max-Age=604800']) {
    assert.ok(setCookie.includes(attribute));
  }
  assert.ok(!setCookie.includes('Secure'));
  const headers = { Cookie: setCookie.split(';')[0] };
  const head = await request('/session', { method: 'HEAD', headers });
  assert.equal(head.status, 200);
  assert.equal(await head.text(), '');
  const wrongMethod = await request('/session', { method: 'DELETE', headers });
  assert.equal(wrongMethod.status, 404);
  expect(await wrongMethod.json()).toStrictEqual({ error: 'Endpoint not found.' });
  const oversized = await request('/login/teacher', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: 'x'.repeat(8192) }),
  });
  assert.equal(oversized.status, 413);
  assert.equal(oversized.headers.get('cache-control'), 'no-store');
  expect(await oversized.json()).toStrictEqual({ error: 'Request body too large.' });
  const malformed = await request('/login/teacher', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{"password":',
  });
  assert.equal(malformed.status, 400);
  assert.equal(malformed.headers.get('cache-control'), 'no-store');
  expect(await malformed.json()).toStrictEqual({ error: 'Invalid JSON.' });
  const logout = await request('/logout', { method: 'POST', headers });
  assert.equal(logout.status, 204);
  assert.match(logout.headers.get('set-cookie'), /^english_class_session=;/);
  const expired = await request('/session', { headers });
  assert.equal(expired.status, 401);
  assert.equal(expired.headers.get('cache-control'), 'no-store');
});

test('HTTPS mode marks login and logout cookies Secure', async () => {
  const server = await startServer(':memory:', { secure: true });
  cleanups.push(server.stop);
  for (const path of ['/login/teacher', '/logout']) {
    const response = await fetch(server.address + '/api' + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: 'senha-apenas-para-o-teste' }),
    });
    assert.equal(response.status, 204);
    assert.match(response.headers.get('set-cookie'), /; Secure(?:;|$)/);
  }
});

test('the journey exposes only visited scenes and students cannot use it to change progress', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'hunger-games-journey-'));
  const database = join(directory, 'journey.sqlite');
  let server = await startServer(database);
  cleanups.push(async () => {
    await server.stop();
    await rm(directory, { recursive: true, force: true });
  });
  const teacher = client(() => server);
  const student = client(() => server);
  const anonymous = client(() => server);
  const journeyPath = '/student/journey';
  await anonymous(journeyPath, 401);
  await teacher('/login/teacher', 204, { password: 'senha-apenas-para-o-teste' });
  await teacher(journeyPath, 403);
  const { joinCode } = await teacher('/admin/classes', 201, { name: 'Journey test' });
  await student('/register/student', 201, { joinCode, district: 4, name: 'Reader' });
  expect(await student(journeyPath, 200)).toEqual({ scenes: ['intro'] });
  await student('/student/advance', 200, { scene: 'intro' });
  expect(await student(journeyPath, 200)).toEqual({ scenes: ['intro', 'district'] });
  await student('/student/advance', 409, { scene: 'intro' });
  expect((await student('/session', 200)).scene).toBe('district');

  await server.stop();
  server = await startServer(database);
  expect(await student(journeyPath, 200)).toEqual({ scenes: ['intro', 'district'] });
});

test('a database from before scene history recovers visited scenes on upgrade', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'hunger-games-journey-upgrade-'));
  const database = join(directory, 'class.sqlite');
  const db = openDatabase(database);
  const classes = classStore(db);
  const { id: classId, joinCode } = classes.create('Legacy journey');
  const { id } = classes.enroll(joinCode, 'Legacy student', 'wagner');
  const [{ code }] = classes.get(classId).participants;
  db.prepare("UPDATE participants SET scene = 'ampert-pause' WHERE id = ?").run(id);
  db.prepare("INSERT INTO ampert_choices VALUES (?, 'accept')").run(id);
  db.prepare("INSERT INTO station_attempts (participant_id, station, status) VALUES (?, 'sword', 'escaped')").run(id);
  db.exec('DROP TRIGGER visit_start_scene; DROP TRIGGER visit_changed_scene; DROP TABLE visited_scenes;');
  db.close();

  const server = await startServer(database);
  cleanups.push(async () => {
    await server.stop();
    await rm(directory, { recursive: true, force: true });
  });
  const student = client(() => server);
  await student('/login/student', 204, { code });
  expect(await student('/student/journey', 200)).toEqual({
    scenes: ['intro', 'district', 'profile', 'mentor', 'training-room', 'sword', 'ampert', 'ampert-pause'],
    stationResult: { status: 'escaped', answers: [] },
  });
  expect((await student('/session', 200)).scene).toBe('ampert-pause');
});

test('sponsorship survives restart, hides the answer key and finalizes once at the deadline', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'hunger-games-sponsorship-'));
  const database = join(directory, 'class.sqlite');
  let server = await startServer(database);
  cleanups.push(async () => {
    await server.stop();
    await rm(directory, { recursive: true, force: true });
  });
  const student = client(() => server);
  const teacher = client(() => server);
  await teacher('/login/teacher', 204, { password: 'senha-apenas-para-o-teste' });
  const { id, joinCode } = await teacher('/admin/classes', 201, { name: 'Quiz class' });
  await student('/register/student', 201, { joinCode, district: 4, name: 'Quiz player' });
  const path = '/student/sponsorship';
  await student(path + '/start', 409, {});
  await teacher(path, 403);

  const db = openDatabase(database);
  try {
    db.prepare("UPDATE participants SET scene = 'interview-complete' WHERE class_id = ?").run(id);
    expect(await student('/student/advance', 200, { scene: 'interview-complete' })).toEqual({ scene: 'sponsorship-intro' });
    await student(path, 409);
    const first = await student(path + '/start', 200, {});
    expect(Object.keys(first).sort()).toEqual(['options', 'position', 'question', 'remainingMs']);
    const firstDeadline = db.prepare('SELECT deadline FROM sponsorship_attempts').get().deadline;
    const answer = { position: 1, option: 'A' };
    expect((await student(path + '/answer', 200, answer)).position).toBe(2);
    expect(db.prepare('SELECT deadline FROM sponsorship_attempts').get().deadline).toBeGreaterThan(firstDeadline);
    expect((await student(path + '/answer', 200, answer)).position).toBe(2);
    await server.stop();
    server = await startServer(database);
    db.prepare('UPDATE sponsorship_attempts SET deadline = 0').run();
    const { result } = await student(path + '/answer', 200, { position: 2, option: 'A' });
    expect(result).toMatchObject({ score: 1, bonus: 0, sponsorship: 0 });
    expect(await student(path + '/start', 200, {})).toEqual({ result });
    expect((await student('/session', 200)).scene).toBe('sponsorship-result');
    expect((await teacher('/admin/classes/' + id + '/dashboard', 200)).participants[0].attributes.at(-1)).toBe(0);
  } finally {
    db.close();
  }
});

test('only the teacher can reopen the latest phase and clear progress in her own class', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'hunger-games-clear-progress-'));
  const database = join(directory, 'class.sqlite');
  let server = await startServer(database);
  cleanups.push(async () => {
    await server.stop();
    await rm(directory, { recursive: true, force: true });
  });
  const teacher = client(() => server);
  const student = client(() => server);
  const anonymous = client(() => server);
  await teacher('/login/teacher', 204, { password: 'senha-apenas-para-o-teste' });
  const classroom = await teacher('/admin/classes', 201, { name: 'Reset class' });
  await student('/register/student', 201, {
    joinCode: classroom.joinCode, name: 'Reset player', district: 9,
  });
  const participantId = (await teacher(`/admin/classes/${classroom.id}/dashboard`, 200)).participants[0].id;
  const db = openDatabase(database);
  try {
    db.prepare("UPDATE participants SET scene = 'sponsorship-result' WHERE id = ?").run(participantId);
    db.prepare(`INSERT INTO sponsorship_attempts (participant_id, deadline, questions, answers, result)
      VALUES (?, 0, '[]', '[]', '{"sponsorship":2}')`).run(participantId);
    const reopenPath = `/admin/classes/${classroom.id}/participants/${participantId}/reopen-latest-phase`;
    await anonymous(reopenPath, 401, {}, 'POST');
    await student(reopenPath, 403, {}, 'POST');
    await teacher(`/admin/classes/${classroom.id + 100}/participants/${participantId}/reopen-latest-phase`, 404, {}, 'POST');
    expect(await teacher(reopenPath, 200, {})).toEqual({ phase: 'sponsorship', scene: 'sponsorship-intro' });
    expect((await student('/session', 200)).scene).toBe('sponsorship-intro');
    expect(db.prepare('SELECT 1 FROM sponsorship_attempts WHERE participant_id = ?').get(participantId)).toBeUndefined();

    db.prepare("UPDATE participants SET scene = 'sponsorship-result' WHERE id = ?").run(participantId);
    db.prepare(`INSERT INTO sponsorship_attempts (participant_id, deadline, questions, answers, result)
      VALUES (?, 0, '[]', '[]', '{"sponsorship":2}')`).run(participantId);
    const path = `/admin/classes/${classroom.id}/participants/${participantId}/progress`;
    await anonymous(path, 401, undefined, 'DELETE');
    await student(path, 403, undefined, 'DELETE');
    await teacher(`/admin/classes/${classroom.id + 100}/participants/${participantId}/progress`, 404, undefined, 'DELETE');
    await teacher(path, 204, undefined, 'DELETE');
    expect((await student('/session', 200)).scene).toBe('intro');
    const dashboard = await teacher(`/admin/classes/${classroom.id}/dashboard`, 200);
    expect(dashboard.participants[0]).toMatchObject({ scene: 'intro' });
    expect(dashboard.participants[0].attributes).toHaveLength(5);
    expect(db.prepare('SELECT result FROM sponsorship_attempts WHERE participant_id = ?').get(participantId)).toBeUndefined();
    expect(db.prepare('SELECT scene FROM visited_scenes WHERE participant_id = ?').pluck().all(participantId)).toEqual(['intro']);
    await teacher(reopenPath, 409, {}, 'POST');
  } finally {
    db.close();
  }
});

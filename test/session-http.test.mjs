import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { test } from 'node:test';

async function startServer(database) {
  const child = spawn(process.execPath, ['server/index.mjs'], {
    env: {
      ...process.env,
      TEACHER_PASSWORD: 'senha-apenas-para-o-teste',
      DATABASE_PATH: database,
      HOST: '127.0.0.1',
      PORT: '0',
      COOKIE_SECURE: 'false',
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
  return async (path, status, body) => {
    const headers = cookie ? { Cookie: cookie } : {};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const response = await fetch(server().address + '/api' + path, {
      headers,
      method: body === undefined ? 'GET' : 'POST',
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(5_000),
    });
    assert.equal(response.status, status, path);
    const auth = response.headers.get('set-cookie');
    if (auth) cookie = auth.split(';')[0];
    if (status !== 204) return response.json();
  };
}

test('autentica clientes separados e preserva a turma e as sessões após reinício', { timeout: 20_000 }, async (context) => {
  const directory = await mkdtemp(join(tmpdir(), 'hunger-games-test-'));
  const database = join(directory, 'class.sqlite');
  let server;
  context.after(async () => {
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
  const classroom = await teacher('/admin/classes', 201, { name: 'Turma A' });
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
  }));
  const sessions = () => Promise.all([first, second, third].map((student) => student('/session', 200)));
  assert.deepEqual(await sessions(), expected);

  await anonymous('/student/advance', 401, { scene: 'intro' });
  await teacher('/student/advance', 403, { scene: 'intro' });
  await first('/student/advance', 409, { scene: 'mentor' });
  const scenes = ['intro', 'district', 'profile', 'mentor', 'training-room'];
  for (const [index, scene] of scenes.slice(0, -1).entries()) {
    const next = scenes[index + 1];
    assert.deepEqual(await first('/student/advance', 200, { scene }), { scene: next });
    await first('/student/advance', 409, { scene });
    expected[0].scene = next;
    assert.deepEqual(await sessions(), expected);
  }
  await first('/student/advance', 409, { scene: 'training-room' });

  await server.stop();
  server = await startServer(database);
  assert.deepEqual(await teacher('/session', 200), { role: 'teacher' });
  const another = await teacher('/admin/classes', 201, { name: 'Turma B' });
  assert.notEqual(another.id, classroom.id);
  assert.deepEqual(await teacher('/admin/classes/' + classroom.id, 200), classroom);
  assert.deepEqual(await sessions(), expected);

  await first('/logout', 204, {});
  await first('/session', 401);
  assert.deepEqual(await second('/session', 200), expected[1]);
});

test('Espada: aprova Sthefanie, mantém Wagner em espera, preserva devolução e registra fuga', { timeout: 20_000 }, async (context) => {
  const directory = await mkdtemp(join(tmpdir(), 'hunger-games-sword-'));
  let server;
  context.after(async () => {
    try {
      await server?.stop();
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });
  server = await startServer(join(directory, 'class.sqlite'));
  const teacher = client(() => server);
  await teacher('/login/teacher', 204, { password: 'senha-apenas-para-o-teste' });
  const classroom = await teacher('/admin/classes', 201, { name: 'Espada' });
  const review = '/admin/classes/' + classroom.id + '/sword';
  const station = '/student/sword';
  const [sthefanie, kethelem, wagner] = await Promise.all(classroom.participants.map(async ({ code }) => {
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
  const first = await sthefanie(station + '/choice', 200, { choice: 'fight' });
  const second = await wagner(station + '/choice', 200, { choice: 'fight' });
  assert.equal(first.combat, 3);
  assert.equal(second.combat, 1);
  await wagner(station + '/submit', 409, { attemptId: first.id, submission: 'written', answers });
  await submit(sthefanie, first.id);
  await submit(wagner, second.id);
  assert.deepEqual((await teacher(review, 200)).map(({ name }) => name), ['Sthefanie Fernanda', 'Wagner Lucas']);
  await sthefanie(review + '/' + second.id, 403, { action: 'written' });
  await teacher(review + '/' + first.id, 204, { action: 'written' });
  await teacher(review + '/' + first.id, 409, { action: 'written' });
  assert.deepEqual(await sthefanie(station, 200), { id: first.id, status: 'approved', answers, combat: 4, camouflage: 1, completedStations: ['sword'] });
  assert.deepEqual(await wagner(station, 200), { id: second.id, status: 'waiting', answers, combat: 1, camouflage: 2, completedStations: [] });
  assert.equal((await sthefanie('/session', 200)).combat, 4);
  assert.equal((await wagner('/session', 200)).combat, 1);

  await teacher(review + '/' + second.id, 204, { action: 'return' });
  assert.deepEqual(await wagner(station, 200), { id: second.id, status: 'returned', answers, combat: 1, camouflage: 2, completedStations: [] });
  const retry = await submit(wagner, second.id);
  assert.notEqual(retry.id, second.id);
  await teacher(review + '/' + second.id, 409, { action: 'written' });
  await teacher(review + '/' + retry.id, 204, { action: 'oral' });
  assert.equal((await wagner(station, 200)).combat, 2);

  const escape = await kethelem(station + '/choice', 200, { choice: 'escape' });
  assert.equal(escape.status, 'escaped');
  assert.equal(escape.combat, 2);
  assert.equal((await sthefanie(station + '/leave', 200, {})).scene, 'training-room');
  assert.equal((await kethelem(station + '/leave', 200, {})).scene, 'training-room');
  await sthefanie(station + '/open', 200, {});
  await kethelem(station + '/open', 200, {});
  assert.equal((await sthefanie(station, 200)).combat, 4);
  assert.deepEqual(await kethelem(station, 200), escape);
});

test('Machado e Tridente: quatro resultados persistem com os bônus corretos', { timeout: 20_000 }, async (context) => {
  const directory = await mkdtemp(join(tmpdir(), 'hunger-games-stations-'));
  let server;
  context.after(async () => {
    try {
      await server?.stop();
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });
  server = await startServer(join(directory, 'class.sqlite'));
  const teacher = client(() => server);
  await teacher('/login/teacher', 204, { password: 'senha-apenas-para-o-teste' });
  const { id, participants } = await teacher('/admin/classes', 201, { name: 'Treinamento' });
  const [accepted, declined] = await Promise.all(participants.slice(0, 2).map(async ({ code }) => {
    const student = client(() => server);
    await student('/login/student', 204, { code });
    for (const scene of ['intro', 'district', 'profile', 'mentor']) {
      await student('/student/advance', 200, { scene });
    }
    return student;
  }));
  const axe = ['What', 'Which', 'What', 'Which', 'What', 'Which', 'What'];
  const trident = ['Seven', 'Tuesday', 'Thursday', 'Wednesday', 'Saturday and Sunday', 'Thursday', 'Friday'];
  const completed = [];
  for (const [station, answers, combat, camouflage] of [['axe', axe, 4, 1], ['trident', trident, 4, 2]]) {
    const endpoint = '/student/' + station;
    const review = '/admin/classes/' + id + '/' + station;
    await accepted(endpoint + '/open', 200, {});
    await declined(endpoint + '/open', 200, {});
    const { id: attemptId } = await accepted(endpoint + '/choice', 200, { choice: 'fight' });
    const submission = await accepted(endpoint + '/submit', 200, { attemptId, submission: 'written', answers });
    assert.equal(submission.answerKey, undefined);
    await accepted(review, 403);
    const [pending] = await teacher(review, 200);
    assert.deepEqual(pending.answers, answers);
    assert.deepEqual(pending.answerKey, station === 'trident' ? trident : undefined);
    await teacher(review + '/' + attemptId, 204, { action: 'written' });
    await teacher(review + '/' + attemptId, 409, { action: 'oral' });
    await declined(endpoint + '/choice', 200, { choice: 'escape' });
    completed.push(station);
    for (const [student, status, expectedCombat, expectedCamouflage] of [
      [accepted, 'approved', combat, camouflage],
      [declined, 'escaped', 2, 3],
    ]) {
      const result = await student(endpoint, 200);
      assert.equal(result.status, status);
      assert.equal(result.combat, expectedCombat);
      assert.equal(result.camouflage, expectedCamouflage);
      const room = await student(endpoint + '/leave', 200, {});
      assert.equal(room.scene, 'training-room');
      assert.deepEqual(room.completedStations, completed);
      await student(endpoint + '/open', 200, {});
      assert.deepEqual(await student(endpoint, 200), result);
      await student(endpoint + '/leave', 200, {});
    }
  }
});

test('saída: confirma pendências, preserva pausas e registra escolhas individuais de Ampert', { timeout: 20_000 }, async (context) => {
  const directory = await mkdtemp(join(tmpdir(), 'hunger-games-exit-'));
  const database = join(directory, 'class.sqlite');
  let server;
  context.after(async () => {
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
  const { id, participants } = await teacher('/admin/classes', 201, { name: 'Saída' });
  const [sthefanie, kethelem, wagner] = await Promise.all(participants.map(async ({ code }) => {
    const student = client(() => server);
    await student('/login/student', 204, { code });
    for (const scene of ['intro', 'district', 'profile', 'mentor']) {
      await student(advancePath, 200, { scene });
    }
    return student;
  }));

  for (const station of ['axe', 'sword', 'trident']) {
    const path = '/student/' + station;
    await wagner(path + '/open', 200, {});
    await wagner(path + '/choice', 200, { choice: 'escape' });
    await wagner(path + '/leave', 200, {});
  }
  const sthefanieBefore = await sthefanie('/session', 200);
  const kethelemBefore = await kethelem('/session', 200);
  const wagnerBefore = await wagner('/session', 200);
  assert.equal(wagnerBefore.completedStations.length, 3);

  await kethelem(choicePath, 409, { choice: 'accept' });
  await kethelem(advancePath, 409, exit);
  await kethelem(advancePath, 409, { ...exit, confirmPending: 'true' });
  assert.deepEqual(await kethelem('/session', 200), kethelemBefore);
  assert.deepEqual(await sthefanie(advancePath, 200, { ...exit, confirmPending: true, profileId: 'wagner' }), { scene: 'training-pause' });
  await sthefanie(choicePath, 409, { choice: 'accept' });
  assert.deepEqual(await kethelem(advancePath, 200, { ...exit, confirmPending: true }), { scene: 'ampert' });
  assert.deepEqual(await wagner(advancePath, 200, exit), { scene: 'ampert' });
  await kethelem(choicePath, 400, { choice: 'fight' });
  const accepted = { ...kethelemBefore, scene: 'ampert-pause', ampertChoice: 'accept' };
  const declined = { ...wagnerBefore, scene: 'ampert-pause', ampertChoice: 'decline' };
  assert.deepEqual(await kethelem(choicePath, 200, { choice: 'accept' }), accepted);
  assert.deepEqual(await wagner(choicePath, 200, { choice: 'decline' }), declined);
  await kethelem(choicePath, 409, { choice: 'decline' });
  await wagner('/student/sword/open', 409, {});
  await wagner(advancePath, 409, { scene: 'ampert-pause' });

  async function verifySaved() {
    assert.deepEqual(await sthefanie('/session', 200), { ...sthefanieBefore, scene: 'training-pause' });
    assert.deepEqual(await kethelem('/session', 200), accepted);
    assert.deepEqual(await wagner('/session', 200), declined);
    const classroom = await teacher('/admin/classes/' + id, 200);
    assert.deepEqual(classroom.participants.map(({ ampertChoice }) => ampertChoice), [null, 'accept', 'decline']);
  }

  await verifySaved();
  await server.stop();
  server = await startServer(database);
  await verifySaved();
});

test('painel acompanha, reabre e reaprove uma estação, com histórico após reinício', { timeout: 20_000 }, async (context) => {
  const directory = await mkdtemp(join(tmpdir(), 'hunger-games-dashboard-'));
  const database = join(directory, 'class.sqlite');
  let server;
  context.after(async () => {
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
  const { id, participants } = await first('/admin/classes', 201, { name: 'Painel' });
  const other = await first('/admin/classes', 201, { name: 'Outra turma' });
  const path = '/admin/classes/' + id;
  const dashboard = path + '/dashboard';
  const sword = '/student/sword';
  const review = (attempt) => path + '/sword/' + attempt;
  await anonymous(dashboard, 401);
  await student('/login/student', 204, { code: participants[0].code });
  await student(dashboard, 403);
  for (const scene of ['intro', 'district', 'profile', 'mentor']) {
    await student('/student/advance', 200, { scene });
  }
  await student(sword + '/open', 200, {});
  const attempt = (await student(sword + '/choice', 200, { choice: 'fight' })).id;
  await student(sword + '/submit', 200, { attemptId: attempt, submission: 'oral', answers: [] });
  assert.deepEqual((await first(dashboard, 200)).pending.map(({ id }) => id), [attempt]);
  await first(review(attempt), 204, { action: 'oral' });
  assert.equal((await student('/session', 200)).combat, 4);
  await student(sword + '/leave', 200, {});
  await student('/student/advance', 200, { scene: 'training-room', confirmPending: true });
  assert.equal((await student('/session', 200)).scene, 'training-pause');
  await first('/admin/classes/' + other.id + '/sword/' + attempt, 409, { action: 'reopen' });
  await student(review(attempt), 403, { action: 'reopen' });
  await second(review(attempt), 204, { action: 'reopen' });
  await first(review(attempt), 409, { action: 'reopen' });
  const reopened = await student('/session', 200);
  assert.equal(reopened.scene, 'training-room');
  assert.equal(reopened.combat, 3);
  assert.deepEqual(reopened.completedStations, []);
  const snapshot = await first(dashboard, 200);
  assert.deepEqual(await second(dashboard, 200), snapshot);
  const encounter = snapshot.participants[0].encounters.find(({ station }) => station === 'sword');
  assert.equal(encounter.status, 'encounter');
  assert.equal(encounter.history[0].status, 'approved');
  assert.ok(encounter.history[0].reopenedAt);
  assert.equal(snapshot.participants[0].attributes[2], 3);
  await student(sword + '/open', 200, {});
  const retry = (await student(sword + '/choice', 200, { choice: 'fight' })).id;
  assert.notEqual(retry, attempt);
  await student(sword + '/submit', 200, { attemptId: retry, submission: 'oral', answers: [] });
  await second(review(attempt), 409, { action: 'oral' });
  assert.equal((await student(sword, 200)).status, 'waiting');
  await first(review(retry), 204, { action: 'oral' });
  assert.equal((await student(sword, 200)).combat, 4);
  const final = await first(dashboard, 200);
  assert.deepEqual(await second(dashboard, 200), final);
  assert.equal(final.participants[0].encounters.find(({ station }) => station === 'sword').history.length, 2);

  await server.stop();
  server = await startServer(database);
  assert.deepEqual(await first(dashboard, 200), final);
  assert.deepEqual(await second(dashboard, 200), final);
  assert.equal((await student('/session', 200)).combat, 4);
});

test('modo de aula informa quando a porta escolhida já está ocupada', { timeout: 20_000 }, async (context) => {
  const directory = await mkdtemp(join(tmpdir(), 'hunger-games-port-'));
  const server = await startServer(join(directory, 'running.sqlite'));
  context.after(async () => {
    try {
      await server.stop();
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });
  const port = new URL(server.address).port;
  const child = spawn(process.execPath, ['server/index.mjs'], {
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

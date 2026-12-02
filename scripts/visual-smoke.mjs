import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';

function launch(context, command, args, options) {
  const child = spawn(command, args, options);
  const closed = once(child, 'close').catch(() => {});
  context.after(async () => {
    child.kill();
    await closed;
  });
  return child;
}

function devtools(chrome) {
  const requests = new Map();
  let nextId = 0;
  let buffer = '';
  chrome.stdio[3].on('error', () => {});
  const fail = (reason) => {
    for (const { reject } of requests.values()) reject(reason);
    requests.clear();
  };
  chrome.on('error', fail);
  chrome.on('close', () => fail(new Error('O navegador encerrou antes do fim do teste.')));
  chrome.stdio[4].setEncoding('utf8').on('data', (chunk) => {
    buffer += chunk;
    const messages = buffer.split('\0');
    buffer = messages.pop();
    for (const message of messages) {
      const { id, error, result } = JSON.parse(message);
      const request = requests.get(id);
      if (!request) continue;
      requests.delete(id);
      if (error) request.reject(new Error(error.message));
      else request.resolve(result);
    }
  });
  return (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    const id = ++nextId;
    requests.set(id, { resolve, reject });
    chrome.stdio[3].write(JSON.stringify({ id, method, params, sessionId }) + '\0');
  });
}

test('as artes da jornada carregam e o fundo da sala e do formulário é pintado em celular e desktop', { timeout: 45_000 }, async (context) => {
  const directory = await mkdtemp(join(tmpdir(), 'hunger-games-visual-'));
  const password = 'senha-de-teste-visual';
  const server = launch(context, process.execPath, ['server/index.mjs'], {
    env: { ...process.env, TEACHER_PASSWORD: password, DATABASE_PATH: join(directory, 'test.sqlite'),
      HOST: '127.0.0.1', PORT: '0', COOKIE_SECURE: 'false' },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const chrome = launch(context, process.env.CHROME_BIN || 'google-chrome', [
    '--headless', '--disable-dev-shm-usage', '--remote-debugging-pipe',
    '--user-data-dir=' + join(directory, 'chrome'),
    ...(process.env.CHROME_NO_SANDBOX === '1' ? ['--no-sandbox'] : []),
  ], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
  context.after(() => rm(directory, { recursive: true, force: true }));
  const send = devtools(chrome);
  let address;
  for await (const line of createInterface({ input: server.stdout })) {
    address = /^HTTP listening on (http:\/\/\S+)$/.exec(line)?.[1];
    if (address) break;
  }
  assert.ok(address, 'O servidor deve iniciar para o teste visual.');

  async function post(path, body, status, cookie) {
    const response = await fetch(address + '/api' + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
      body: JSON.stringify(body),
    });
    assert.equal(response.status, status, path);
    return response;
  }
  const teacher = (await post('/login/teacher', { password }, 204)).headers.get('set-cookie').split(';')[0];
  const { id: classId, joinCode } = await (await post('/admin/classes', { name: 'Turma visual' }, 201, teacher)).json();
  const registered = await post('/register/student', { joinCode, name: 'Aluna de teste', district: 4 }, 201);
  const [cookieName, cookieValue] = registered.headers.get('set-cookie').split(';')[0].split('=');
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const page = (method, params) => send(method, params, sessionId);
  await page('Network.setCookie', { name: cookieName, value: cookieValue, url: address });

  async function evaluate(fn, ...args) {
    const expression = '(' + fn.toString() + ')(...' + JSON.stringify(args) + ')';
    const { result, exceptionDetails } = await page('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    assert.ok(!exceptionDetails, exceptionDetails?.exception?.description ?? exceptionDetails?.text);
    return result.value;
  }
  async function find(fn, description, ...args) {
    for (let attempt = 0; attempt < 60; attempt++) {
      const result = await evaluate(fn, ...args);
      if (result) return result;
      await delay(100);
    }
    assert.fail(description);
  }
  const click = (label) => find((text) => {
    const button = [...document.querySelectorAll('button')].find((item) => item.textContent === text && !item.disabled);
    button?.click();
    return !!button;
  }, 'Botão indisponível: ' + label, label);

  async function checkImage(selector, asset) {
    await find((selector, asset) => {
      const image = document.querySelector(selector);
      if (!image?.complete || !image.naturalWidth) return false;
      if (!image.currentSrc.includes('/assets/' + asset + '-')) return false;
      const bounds = image.getBoundingClientRect();
      const style = getComputedStyle(image);
      return bounds.width > 0 && bounds.height > 0 && style.visibility === 'visible' &&
        Number(style.opacity) > 0 && new URL(image.currentSrc).origin === location.origin;
    }, 'Arte indisponível ou invisível: ' + asset, selector, asset);
  }

  const viewport = (width, height, mobile) => page('Emulation.setDeviceMetricsOverride', {
    width, height, mobile, deviceScaleFactor: 1,
  });
  await viewport(320, 640, true);
  await page('Page.navigate', { url: address });
  await checkImage('.story--intro img', 'banner');
  await click('Meet your district');
  await checkImage('.story--district img', 'district-4');
  await click('View your tribute profile');
  await checkImage('.story--profile img', 'district-4');
  await click('Meet your mentor');
  await checkImage('.story--mentor img', 'mags');
  await click('Enter the training room');

  async function backgroundPixels(width, height) {
    await evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const { data } = await page('Page.captureScreenshot', {
      format: 'png',
      clip: { x: Math.floor(width * .75), y: 16, width: Math.floor(width * .2), height: Math.floor(height * .15), scale: 1 },
    });
    return createHash('sha256').update(data).digest('hex');
  }
  async function checkTrainingBackground(scene, width, height, mobile) {
    await viewport(width, height, mobile);
    const selector = `.story--${scene} .training-background`;
    await checkImage(selector, 'training-room');
    const size = await evaluate((selector) => {
      window.scrollTo(0, 0);
      const image = document.querySelector(selector);
      const bounds = image.getBoundingClientRect();
      const scene = image.parentElement.getBoundingClientRect();
      return { matchesScene: bounds.x === scene.x && bounds.y === scene.y &&
        bounds.width === scene.width && bounds.height === scene.height,
        width: bounds.width, height: bounds.height, viewportWidth: document.documentElement.clientWidth,
        fit: getComputedStyle(image).objectFit };
    }, selector);
    assert.equal(size.matchesScene, true, scene);
    assert.equal(size.width, size.viewportWidth, scene);
    assert.ok(size.height >= height, scene);
    assert.equal(size.fit, 'cover', scene);
    const painted = await backgroundPixels(width, height);
    await evaluate((selector) => { document.querySelector(selector).style.visibility = 'hidden'; }, selector);
    const hidden = await backgroundPixels(width, height);
    await evaluate((selector) => { document.querySelector(selector).style.removeProperty('visibility'); }, selector);
    assert.notEqual(painted, hidden, `O fundo de ${scene} deve alterar os pixels renderizados.`);
    assert.equal(await backgroundPixels(width, height), painted);
  }

  const sizes = [[320, 640, true], [1440, 900, false]];
  for (const size of sizes) await checkTrainingBackground('training-room', ...size);
  await click('Next');
  await checkImage('.story--trident .story-split img', 'maritte-encounter');
  await click('Train with her');
  const answers = ['Seven', 'Tuesday', 'Thursday', 'Wednesday', 'Saturday and Sunday', 'Thursday', 'Friday'];
  await find(() => document.querySelectorAll('.station-form input').length === 7, 'Formulário do Tridente indisponível.');
  for (const size of sizes) await checkTrainingBackground('trident', ...size);
  await evaluate((answers) => {
    document.querySelectorAll('.station-form input').forEach((input, index) => { input.value = answers[index]; });
  }, answers);
  await click('Submit answers');
  await find(() => document.body.innerText.includes('Waiting for your teacher'), 'O envio deve aguardar revisão.');
  await checkTrainingBackground('trident', ...sizes[0]);
  const reviewPath = '/admin/classes/' + classId + '/trident';
  const pending = await fetch(address + '/api' + reviewPath, { headers: { Cookie: teacher } });
  assert.equal(pending.status, 200);
  const [attempt] = await pending.json();
  assert.deepEqual(attempt.answers, answers);
  await post(reviewPath + '/' + attempt.id, { action: 'written' }, 204, teacher);
  await checkImage('.story--trident .story-split img', 'maritte-approved');
});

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

test('artes, recompensa de Ampert e navegação entre as entradas', { timeout: 45_000 }, async (context) => {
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
  await checkImage('[data-scene="intro"] img', 'banner');
  await click('Meet your district');
  await checkImage('[data-scene="district"] img', 'district-4');
  await click('View your tribute profile');
  await checkImage('[data-scene="profile"] img', 'district-4');
  await page('Page.reload');
  await checkImage('[data-scene="profile"] img', 'district-4');
  await click('Meet your mentor');
  await checkImage('[data-scene="mentor"] img', 'mags');
  await find(() => document.activeElement === document.querySelector('[data-scene="mentor"] h1'),
    'O título da cena do mentor deveria receber foco após a transição.');
  await click('Enter the training room');

  async function backgroundPixels(width, height) {
    await evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const sceneTop = await evaluate(() => document.querySelector('[data-scene]').getBoundingClientRect().top);
    const { data } = await page('Page.captureScreenshot', {
      format: 'png',
      clip: { x: Math.floor(width * .75), y: Math.ceil(sceneTop) + 16, width: Math.floor(width * .2), height: Math.floor(height * .15), scale: 1 },
    });
    return createHash('sha256').update(data).digest('hex');
  }
  async function checkTrainingBackground(scene, width, height, mobile) {
    await viewport(width, height, mobile);
    const selector = `[data-scene="${scene}"] [class*="_training-background_"]`;
    await checkImage(selector, 'training-room');
    const size = await evaluate((selector) => {
      window.scrollTo(0, 0);
      const image = document.querySelector(selector);
      const bounds = image.getBoundingClientRect();
      const scene = image.parentElement.getBoundingClientRect();
      return { matchesScene: bounds.x === scene.x && bounds.y === scene.y &&
        bounds.width === scene.width && bounds.height === scene.height,
        width: bounds.width, height: bounds.height, top: bounds.top, viewportWidth: document.documentElement.clientWidth,
        fit: getComputedStyle(image).objectFit };
    }, selector);
    assert.equal(size.matchesScene, true, scene);
    assert.equal(size.width, size.viewportWidth, scene);
    assert.ok(size.top + size.height >= height, scene);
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
  await checkImage('[data-scene="trident"] [class*="_story-split_"] img', 'maritte-encounter');
  for (const size of sizes) {
    await viewport(...size);
    const height = await evaluate(() => document.querySelector('[data-scene="trident"] [class*="_story-split_"] img')
      .getBoundingClientRect().height);
    assert.ok(height > (size[2] ? 160 : 336));
  }
  async function measurePortrait(width, height, mobile) {
    await viewport(width, height, mobile);
    return evaluate(() => {
      const image = document.querySelector('[data-scene="trident"] [class*="_story-split_"] img');
      const bounds = image.getBoundingClientRect();
      const scale = Math.min(bounds.width / image.naturalWidth, bounds.height / image.naturalHeight);
      const controls = image.parentElement.querySelector('button').getBoundingClientRect();
      return {
        area: image.naturalWidth * image.naturalHeight * scale ** 2,
        contains: getComputedStyle(image).objectFit === 'contain',
        fits: document.documentElement.scrollWidth === document.documentElement.clientWidth,
        separated: bounds.left >= controls.right || bounds.top >= controls.bottom,
      };
    });
  }
  const landscape = await measurePortrait(640, 320, true);
  const desktop = await measurePortrait(1440, 900, false);
  const wide = await measurePortrait(1920, 1080, false);
  for (const portrait of [landscape, desktop, wide]) {
    assert.ok(portrait.contains && portrait.fits && portrait.separated);
  }
  assert.ok(wide.area > desktop.area, 'O retrato deve ocupar mais área em monitor largo.');
  await viewport(...sizes[0]);
  await click('Train with her');
  const answers = ['Seven', 'Tuesday', 'Thursday', 'Wednesday', 'Saturday and Sunday', 'Thursday', 'Friday'];
  await find(() => document.querySelectorAll('[class*="_station-form_"] input').length === 7, 'Formulário do Tridente indisponível.');
  for (const size of sizes) await checkTrainingBackground('trident', ...size);
  await evaluate((answers) => {
    document.querySelectorAll('[class*="_station-form_"] input').forEach((input, index) => { input.value = answers[index]; });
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
  await checkImage('[data-scene="trident"] [class*="_story-split_"] img', 'maritte-approved');

  const rewardImage = '[data-scene="ampert-pause"] img[alt="Tributes from District 9"]';
  const rewardMessage = 'congratulations! all the tributes from your district gained secret sunflower shaped bombs, remember to keep it a secret!';
  for (const choice of ['Accept', 'Decline']) {
    const tribute = await post('/register/student', { joinCode, name: 'Tribute ' + choice, district: 9 }, 201);
    const [name, value] = tribute.headers.get('set-cookie').split(';')[0].split('=');
    await page('Network.setCookie', { name, value, url: address });
    await viewport(...sizes[0]);
    await page('Page.navigate', { url: address });
    for (const label of ['Meet your district', 'View your tribute profile', 'Meet your mentor',
      'Enter the training room', 'Next', 'Run away', 'Back to training room', 'Next']) {
      await click(label);
    }
    if (choice === 'Accept') {
      for (const size of sizes) await checkTrainingBackground('ampert', ...size);
      await viewport(...sizes[0]);
    }
    await click(choice);
    const checkChoice = async () => {
      const confirmation = choice === 'Accept' ? 'You accepted' : 'You declined';
      await find((text) => document.querySelector('[data-scene="ampert-pause"]')?.innerText.includes(text),
        'A escolha deve aparecer na pausa.', confirmation);
      assert.equal(await evaluate((text) => document.body.innerText.includes(text), rewardMessage), choice === 'Accept');
      if (choice === 'Accept') {
        await checkImage(rewardImage, 'district-9-tributes');
        assert.ok(await evaluate(() => document.documentElement.scrollWidth === document.documentElement.clientWidth));
      } else {
        assert.equal(await evaluate((selector) => !!document.querySelector(selector), rewardImage), false);
      }
    };
    await checkChoice();
    if (choice === 'Accept') {
      for (const size of sizes) {
        await checkTrainingBackground('ampert-pause', ...size);
        const layout = await evaluate((selector) => {
          const image = document.querySelector(selector);
          const row = image.parentElement.parentElement;
          const message = row.querySelector('p');
          const imageBounds = image.getBoundingClientRect();
          const textBounds = message.getBoundingClientRect();
          return {
            widthRatio: imageBounds.width / row.clientWidth,
            onRight: imageBounds.left >= textBounds.right,
            below: imageBounds.top >= textBounds.bottom,
            fontSize: parseFloat(getComputedStyle(message).fontSize),
            documentFits: document.documentElement.scrollHeight === document.documentElement.clientHeight,
            sceneFits: row.parentElement.scrollHeight === row.parentElement.clientHeight,
            cropped: imageBounds.height < imageBounds.width * image.naturalHeight / image.naturalWidth,
            objectFit: getComputedStyle(image).objectFit,
          };
        }, rewardImage);
        assert.ok(layout.fontSize >= 22);
        assert.ok(layout.documentFits);
        assert.ok(layout.sceneFits);
        assert.ok(layout.cropped);
        assert.equal(layout.objectFit, 'cover');
        if (size[2]) {
          assert.ok(layout.below);
          assert.equal(layout.widthRatio, 1);
        } else {
          assert.ok(layout.onRight);
          assert.ok(layout.widthRatio >= .44 && layout.widthRatio < .5);
        }
      }
      await viewport(...sizes[0]);
    }
    await page('Page.reload');
    await checkChoice();
  }

  const dashboard = await fetch(address + '/api/admin/classes/' + classId, { headers: { Cookie: teacher } });
  assert.equal(dashboard.status, 200);
  const { participants } = await dashboard.json();
  const code = participants.find(({ name }) => name === 'Tribute Decline').code;
  await evaluate(() => document.querySelector('summary').focus());
  await page('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
  await page('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
  await find(() => !!document.querySelector('[aria-label="Student menu"]')?.getClientRects().length,
    'O menu lateral deve estar visível.');
  await click('Sign out');
  const loginVisible = () => find(() => !!document.querySelector('input[name="code"]'), 'A tela de login deve aparecer.');
  await loginVisible();
  await page('Page.reload');
  await loginVisible();
  await evaluate(() => {
    const link = document.querySelector('a[href="/professora"]');
    if (link?.textContent === 'Teacher access') link.click();
  });
  await find(() => location.pathname === '/professora' && !!document.querySelector('input[name="password"]'),
    'Teacher access deve abrir o formulário de senha da professora.');
  await evaluate(() => document.querySelector('nav a[href="/"]').click());
  await loginVisible();
  await evaluate((code) => { document.querySelector('input[name="code"]').value = code; }, code);
  await click('Join');
  await find(() => document.querySelector('[data-scene="ampert-pause"]')?.innerText.includes('You declined'),
    'O código individual deve retomar o progresso salvo.');
  await click('Start interview');
  await checkImage('[data-scene="interview"] img[alt=""]', 'interview-background');
  await checkImage('[data-scene="interview"] img[alt="Ceaser Flickerman"]', 'ceaser-flickerman');
  for (const size of sizes) {
    await viewport(...size);
    const portrait = await evaluate(() => {
      const image = document.querySelector('img[alt="Ceaser Flickerman"]');
      return {
        height: image.getBoundingClientRect().height,
        fits: document.documentElement.scrollWidth === document.documentElement.clientWidth,
      };
    });
    assert.ok(portrait.height > (size[2] ? 160 : 336));
    assert.ok(portrait.fits);
  }
  const heading = () => evaluate(() => document.querySelector('[data-scene="interview"] h1')?.textContent);
  const checkQuestion = (position) => find((step) => {
    const scene = document.querySelector('[data-scene="interview"]');
    return scene?.querySelectorAll('h1').length === 1 && scene.innerText.includes('Question ' + step + ' of 5');
  }, 'A pergunta atual deve ser exibida.', position);
  await checkQuestion(1);
  const firstQuestion = await heading();
  await page('Page.reload');
  await checkQuestion(1);
  assert.equal(await heading(), firstQuestion);
  for (let position = 1; position <= 5; position++) {
    await viewport(...sizes[position % sizes.length]);
    await checkQuestion(position);
    await click(position === 5 ? 'Finish interview' : 'Next');
  }
  await find(() => document.querySelector('[data-scene="interview-complete"] h1')?.textContent === 'Interview complete',
    'A conclusão da entrevista deve ser exibida.');

  const [teacherCookie, teacherToken] = teacher.split('=');
  await page('Network.setCookie', { name: teacherCookie, value: teacherToken, url: address });
  await page('Page.navigate', { url: address + '/professora' });
  await click('Retomar');
  await find(() => document.body.innerText.includes('Entrevista concluída'), 'O painel deve mostrar a conclusão.');
  for (const size of [[320, 640, true], [640, 320, true], [1440, 900, false], [1920, 1080, false]]) {
    await viewport(...size);
    assert.ok(await evaluate(() => document.documentElement.scrollWidth === document.documentElement.clientWidth &&
      getComputedStyle(document.documentElement).backgroundColor === 'rgb(0, 0, 0)'));
  }
  await click('Excluir turma');
  await find(() => document.activeElement?.textContent === 'Cancelar' &&
    !!document.querySelector('[role="alertdialog"]'), 'Cancelar deve receber o foco inicial.');
  await page('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await find(() => !document.querySelector('[role="alertdialog"]') &&
    document.activeElement?.textContent === 'Excluir turma', 'Fechar deve devolver o foco ao botão de exclusão.');
});

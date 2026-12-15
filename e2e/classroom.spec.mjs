import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import Database from 'better-sqlite3';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { setTimeout as delay } from 'node:timers/promises';
import { expect, test } from '@playwright/test';

const password = 'visual-test-password';

const visualTest = test.extend({
  classroomServer: async ({}, use) => {
    const directory = await mkdtemp(join(tmpdir(), 'hunger-games-visual-'));
    let closeServer;
    async function launch(port) {
      const child = spawn(process.execPath, ['scripts/start-next.mjs'], {
        env: { ...process.env, TEACHER_PASSWORD: password, DATABASE_PATH: join(directory, 'test.sqlite'),
          HOST: '127.0.0.1', PORT: String(port), COOKIE_SECURE: 'false' },
        stdio: ['ignore', 'pipe', 'inherit'],
      });
      const closed = once(child, 'close');
      const stop = async () => {
        child.kill();
        await closed;
      };
      const lines = createInterface({ input: child.stdout });
      try {
        for await (const line of lines) {
          if (line.startsWith('HTTP listening on ')) {
            return { address: line.slice('HTTP listening on '.length), stop };
          }
        }
        throw new Error('The test server must start.');
      } catch (error) {
        await stop();
        throw error;
      }
    }
    try {
      const server = await launch(0);
      closeServer = server.stop;
      await use({
        address: server.address,
        prepareArena(classId) {
          const db = new Database(join(directory, 'test.sqlite'));
          try {
            db.transaction(() => {
              const participants = db.prepare('SELECT id FROM participants WHERE class_id = ?').pluck().all(classId);
              const finishSponsorship = db.prepare("UPDATE participants SET scene = 'sponsorship-result' WHERE id = ?");
              const saveSponsorship = db.prepare(
                'INSERT INTO sponsorship_attempts (participant_id, deadline, questions, answers, result) VALUES (?, ?, ?, ?, ?)',
              );
              for (const id of participants) {
                saveSponsorship.run(id, Date.now(), '[]', '[]', JSON.stringify({ score: 8, correct: 6, bonus: 2, sponsorship: 1 }));
                finishSponsorship.run(id);
              }
            })();
          } finally {
            db.close();
          }
        },
        arenaQuestions(participantId) {
          const db = new Database(join(directory, 'test.sqlite'), { readonly: true });
          try {
            return JSON.parse(db.prepare('SELECT questions FROM arena_entries WHERE participant_id = ?').pluck().get(participantId));
          } finally {
            db.close();
          }
        },
        expireSession(token) {
          const db = new Database(join(directory, 'test.sqlite'));
          try {
            const hash = createHash('sha256').update(token).digest('hex');
            assert.equal(db.prepare('UPDATE sessions SET expires_at = 0 WHERE token_hash = ?').run(hash).changes, 1);
          } finally {
            db.close();
          }
        },
        async restart() {
          await closeServer();
          const restarted = await launch(Number(new URL(server.address).port));
          closeServer = restarted.stop;
        },
      });
    } finally {
      await closeServer?.();
      await rm(directory, { recursive: true, force: true });
    }
  },
  address: async ({ classroomServer }, use) => use(classroomServer.address),
});

visualTest('Arena synchronizes backpack selection and resumes the individual escape quiz', async ({ browser, classroomServer, address }) => {
  const contexts = [];
  async function openSession(path, credentials, viewport, hasTouch = false) {
    const context = await browser.newContext({ baseURL: address, viewport, hasTouch });
    contexts.push(context);
    const response = await context.request.post('/api' + path, { data: credentials });
    expect(response.ok()).toBe(true);
    return context.newPage();
  }

  try {
    const teacher = await openSession('/login/teacher', { password }, { width: 1280, height: 720 });
    const classResponse = await teacher.request.post('/api/admin/classes', { data: { name: 'Turma Arena' } });
    expect(classResponse.status()).toBe(201);
    const { id, joinCode } = await classResponse.json();
    const viewport = { width: 320, height: 640 };
    const first = await openSession('/register/student', { joinCode, name: 'First tribute', district: 4 }, viewport);
    const second = await openSession('/register/student', { joinCode, name: 'Second tribute', district: 7 }, viewport, true);
    const last = await openSession('/register/student', { joinCode, name: 'Last tribute', district: 9 }, viewport, true);
    const classroom = await (await teacher.request.get('/api/admin/classes/' + id)).json();
    classroomServer.prepareArena(id);

    await teacher.goto('/professora/turmas/' + id);
    const start = teacher.getByRole('button', { name: 'Iniciar Arena' });
    await expect(start).toBeDisabled();
    for (const student of [first, second, last]) {
      await student.goto('/jogo');
      await student.getByRole('button', { name: 'Enter the Arena' }).click();
      await expect(student.getByText('Waiting for your teacher to start.')).toBeVisible();
    }
    await first.getByText('Menu', { exact: true }).click();
    await expect(first.getByRole('list', { name: 'Attributes' })).toContainText('Life 7');
    await expect(first.getByRole('list', { name: 'Attributes' })).toContainText('Sponsorship 1');
    await first.getByText('Menu', { exact: true }).click();
    await expect(start).toBeEnabled();
    await start.click();
    await expect(first.getByRole('timer')).toBeVisible();
    for (const student of [first, second, last]) {
      await expect(student.getByRole('heading', { name: 'You reached the cornucopia! Pick a backpack' })).toBeVisible();
    }
    const imagesLoaded = await first.locator('[data-scene="arena-room"] img').evaluateAll((images) =>
      images.length === 4 && images.every((image) => image.complete && image.naturalWidth > 0));
    expect(imagesLoaded).toBe(true);
    const firstBackpack = first.getByRole('button', { name: 'Backpack 1', exact: true });
    await firstBackpack.focus();
    await first.keyboard.press('Enter');
    await expect(second.getByRole('button', { name: 'Backpack 1 · Taken' })).toBeDisabled();
    await second.getByRole('button', { name: 'Backpack 2', exact: true }).tap();
    await last.reload();
    await expect(last.getByRole('button', { name: 'Backpack 2 · Taken' })).toBeDisabled();
    await last.getByRole('button', { name: 'Backpack 3', exact: true }).tap();

    await expect(first.getByRole('heading', { name: 'Backpack 1 · Survival' })).toBeVisible();
    await expect(second.getByRole('heading', { name: 'Backpack 2 · Combat and Protection' })).toBeVisible();
    await expect(last.getByRole('heading', { name: 'Backpack 3 · Exploration and Strategy' })).toBeVisible();
    await expect(last.getByText('Too slow, they hit you! -1 life')).toBeVisible();
    await expect(last.getByText('Sunflower shaped bombs (3)')).toBeVisible();
    await expect(first.getByText('Sunflower shaped bombs (3)')).toHaveCount(0);
    await last.getByText('Menu', { exact: true }).tap();
    await expect(last.getByRole('list', { name: 'Attributes' })).toContainText('Life 6');
    await last.getByText('Menu', { exact: true }).tap();
    await last.getByRole('button', { name: 'Start quiz' }).tap();
    await expect(last.getByText('Question 1 of 10')).toBeVisible();
    const lastParticipant = classroom.participants.find(({ name }) => name === 'Last tribute');
    const questions = classroomServer.arenaQuestions(lastParticipant.id);
    for (const [index, { options, correctOption }] of questions.entries()) {
      await expect(last.getByText('Question ' + (index + 1) + ' of 10')).toBeVisible();
      const option = index < 7 ? correctOption : Object.keys(options).find((key) => key !== correctOption);
      await last.getByRole('button', { name: options[option], exact: true }).tap();
      if (index === 0) {
        await expect(last.getByText('Question 2 of 10')).toBeVisible();
        await last.reload();
      }
    }
    await expect(last.getByText('Someone hit you while you ran. -1 life')).toBeVisible();
    expect(await last.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await last.getByText('Menu', { exact: true }).tap();
    await expect(last.getByRole('list', { name: 'Attributes' })).toContainText('Life 5');
  } finally {
    await Promise.all(contexts.map((context) => context.close()));
  }
});

visualTest('classroom visuals, Ampert rewards and entry navigation', async ({ page: initialPage, browser, address }) => {
  test.setTimeout(180_000);
  let page = initialPage;
  const extraContexts = [];
  const isolatedPage = async () => {
    const context = await browser.newContext();
    extraContexts.push(context);
    return context.newPage();
  };
  try {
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
    await page.context().addCookies([{ name: cookieName, value: cookieValue, url: address }]);
    const evaluate = (fn, arg) => page.evaluate(fn, arg);
    async function find(fn, description, arg, targetPage = page) {
      for (let attempt = 0; attempt < 60; attempt++) {
        const result = await targetPage.evaluate(fn, arg);
        if (result) return result;
        await delay(100);
      }
      assert.fail(description);
    }
    const click = (label) => page.getByRole('button', { name: label, exact: true }).click();

    async function checkImage(selector, asset, targetPage = page) {
      await find(({ selector, asset }) => {
        const image = document.querySelector(selector);
        if (!image?.complete || !image.naturalWidth) return false;
        if (![asset + '-', asset + '.'].some((prefix) => new URL(image.currentSrc).pathname.split('/').at(-1).startsWith(prefix))) return false;
        const bounds = image.getBoundingClientRect();
        const style = getComputedStyle(image);
        return bounds.width > 0 && bounds.height > 0 && style.visibility === 'visible' &&
          Number(style.opacity) > 0 && new URL(image.currentSrc).origin === location.origin;
      }, 'Image missing or invisible: ' + asset, { selector, asset }, targetPage);
    }

    const viewport = (width, height) => page.setViewportSize({ width, height });
    await viewport(320, 640, true);
    await page.goto(address);
    await checkImage('[data-scene="intro"] img', 'banner');
    await expect(page).toHaveURL(address + '/jogo/abertura');
    await click('Meet your district');
    await checkImage('[data-scene="district"] img', 'district-4');
    await expect(page).toHaveURL(address + '/jogo/distrito');
    await page.goBack();
    await expect(page).toHaveURL(address + '/jogo/abertura');
    await checkImage('[data-scene="intro"] img', 'banner');
    await expect(page.getByText('Read-only scene.', { exact: false })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Meet your district' })).toHaveCount(0);
    await page.reload();
    await expect(page.getByText('Read-only scene.', { exact: false })).toBeVisible();
    await page.getByRole('link', { name: 'Return to current scene' }).click();
    await expect(page).toHaveURL(address + '/jogo/distrito');
    await page.goto(address + '/jogo/entrevista');
    await expect(page).toHaveURL(address + '/jogo/distrito');
    await click('View your tribute profile');
    await checkImage('[data-scene="profile"] img', 'district-4');
    await page.reload();
    await checkImage('[data-scene="profile"] img', 'district-4');
    await click('Meet your mentor');
    await checkImage('[data-scene="mentor"] img', 'mags');
    await expect(page.locator('[data-scene="mentor"]')).toHaveText(/^Mentor · District 4/);
    await find(() => document.activeElement === document.querySelector('[data-scene="mentor"] h1'),
      'O título da cena do mentor deveria receber foco após a transição.');
    await click('Enter the training room');

    async function backgroundPixels(width, height) {
      await evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      const sceneTop = await evaluate(() => document.querySelector('[data-scene]').getBoundingClientRect().top);
      const data = await page.screenshot({
        clip: { x: Math.floor(width * .75), y: Math.ceil(sceneTop) + 16, width: Math.floor(width * .2), height: Math.floor(height * .15) },
      });
      return createHash('sha256').update(data).digest('hex');
    }
    async function checkTrainingBackground(scene, width, height, mobile) {
      await viewport(width, height, mobile);
      const selector = `[data-scene="${scene}"] [class*="training-background"]`;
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
    await checkImage('[data-scene="trident"] [class*="story-split"] img', 'maritte-encounter');
    for (const size of sizes) {
      await viewport(...size);
      const height = await evaluate(() => document.querySelector('[data-scene="trident"] [class*="story-split"] img')
        .getBoundingClientRect().height);
      assert.ok(height > (size[2] ? 160 : 336));
    }
    async function measurePortrait(width, height, mobile) {
      await viewport(width, height, mobile);
      return evaluate(() => {
        const image = document.querySelector('[data-scene="trident"] [class*="story-split"] img');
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
    await find(() => document.querySelectorAll('[class*="station-form"] input').length === 7, 'Formulário do Tridente indisponível.');
    for (const size of sizes) await checkTrainingBackground('trident', ...size);
    await evaluate((answers) => {
      document.querySelectorAll('[class*="station-form"] input').forEach((input, index) => { input.value = answers[index]; });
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
    await checkImage('[data-scene="trident"] [class*="story-split"] img', 'maritte-approved');

    const rewardImage = '[data-scene="ampert-pause"] img[alt="Tributes from District 9"]';
    const rewardMessage = 'congratulations! all the tributes from your district gained secret sunflower shaped bombs, remember to keep it a secret!';
    for (const choice of ['Accept', 'Decline']) {
      const tribute = await post('/register/student', { joinCode, name: 'Tribute ' + choice, district: 9 }, 201);
      const [name, value] = tribute.headers.get('set-cookie').split(';')[0].split('=');
      page = await isolatedPage();
      await page.context().addCookies([{ name, value, url: address }]);
      await viewport(...sizes[0]);
      await page.goto(address);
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
      await page.reload();
      await checkChoice();
    }

    const dashboard = await fetch(address + '/api/admin/classes/' + classId, { headers: { Cookie: teacher } });
    assert.equal(dashboard.status, 200);
    const { participants } = await dashboard.json();
    const code = participants.find(({ name }) => name === 'Tribute Decline').code;
    await evaluate(() => document.querySelector('summary').focus());
    await page.keyboard.press('Enter');
    await find(() => !!document.querySelector('[aria-label="Student menu"]')?.getClientRects().length,
      'O menu lateral deve estar visível.');
    await click('Sign out');
    const loginVisible = () => find(() => !!document.querySelector('input[name="code"]'), 'A tela de login deve aparecer.');
    await loginVisible();
    await page.reload();
    await loginVisible();
    await page.getByRole('link', { name: 'Teacher access' }).click();
    await expect(page).toHaveURL(address + '/professora');
    await expect(page.locator('input[name="password"]')).toBeVisible();
    await page.locator('nav a[href="/"]').click();
    await expect(page).toHaveURL(address + '/');
    await loginVisible();
    await page.getByLabel('Access code').fill(code);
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
    await page.reload();
    await checkQuestion(1);
    assert.equal(await heading(), firstQuestion);
    for (let position = 1; position <= 5; position++) {
      await viewport(...sizes[position % sizes.length]);
      await checkQuestion(position);
      await click(position === 5 ? 'Finish interview' : 'Next');
    }
    await find(() => document.querySelector('[data-scene="interview-complete"] h1')?.textContent === 'Interview complete',
      'A conclusão da entrevista deve ser exibida.');
    await page.goBack();
    await expect(page).toHaveURL(address + '/jogo/entrevista');
    await expect(page.getByText('Read-only scene.', { exact: false })).toBeVisible();
    await expect(page.locator('[data-scene="interview"] ol li')).toHaveCount(5);
    await expect(page.getByRole('button', { name: 'Next', exact: true })).toHaveCount(0);


    const quizStudent = page;
    const [teacherCookie, teacherToken] = teacher.split('=');
    page = await isolatedPage();
    await page.context().addCookies([{ name: teacherCookie, value: teacherToken, url: address }]);
    await page.goto(address + '/professora');
    await page.getByText('Retomar', { exact: true }).click();
    await find(() => document.body.innerText.includes('Entrevista concluída'), 'O painel deve mostrar a conclusão.');
    for (const size of [[320, 640, true], [640, 320, true], [1440, 900, false], [1920, 1080, false]]) {
      await viewport(...size);
      assert.ok(await evaluate(() => document.documentElement.scrollWidth === document.documentElement.clientWidth &&
        getComputedStyle(document.documentElement).backgroundColor === 'rgb(0, 0, 0)'));
    }
    await click('Excluir turma');
    await find(() => document.activeElement?.textContent === 'Cancelar' &&
      !!document.querySelector('[role="alertdialog"]'), 'Cancelar deve receber o foco inicial.');
    await page.keyboard.press('Escape');
    await find(() => !document.querySelector('[role="alertdialog"]') &&
      document.activeElement?.textContent === 'Excluir turma', 'Fechar deve devolver o foco ao botão de exclusão.');
    await quizStudent.getByRole('link', { name: 'Return to current scene' }).click();
    await quizStudent.getByRole('button', { name: 'Next', exact: true }).press('Enter');
    await expect(quizStudent.getByRole('heading', { name: 'Sponsorship challenge' })).toBeVisible();
    await checkImage('[data-scene="sponsorship-intro"] img', 'sponsorship-background', quizStudent);
    await expect(quizStudent.getByRole('timer')).toHaveCount(0);
    await quizStudent.getByRole('button', { name: 'Start quiz' }).press('Enter');
    await expect(quizStudent.getByRole('timer')).toBeVisible();
    await checkImage('[data-scene="sponsorship-quiz"] img', 'sponsorship-background', quizStudent);
    await expect(quizStudent.getByText('Question 1 of 7')).toBeVisible();
    await quizStudent.getByRole('region', { name: 'Class story' }).getByRole('button').first().press('Enter');
    await expect(quizStudent.getByText('Question 2 of 7')).toBeVisible();
    for (let position = 2; position <= 7; position++) {
      await quizStudent.getByRole('region', { name: 'Class story' }).getByRole('button').first().press('Enter');
      if (position < 7) await expect(quizStudent.getByText(`Question ${position + 1} of 7`)).toBeVisible();
    }
    await expect(quizStudent.getByRole('heading', { name: 'Sponsorship result' })).toBeVisible();
    await expect(quizStudent.locator('dd').first()).toHaveText(/^\d+ \/ 12$/);
    await checkImage('[data-scene="sponsorship-result"] img', 'sponsorship-background', quizStudent);
    await quizStudent.goto(address + '/jogo/sponsorship');
    await expect(quizStudent.getByText('Read-only scene.', { exact: false })).toBeVisible();
    await expect(quizStudent.getByRole('link', { name: 'View quiz result' })).toBeVisible();
    const studentCard = page.locator('article').filter({ hasText: 'Tribute Decline' });
    await studentCard.getByRole('button', { name: 'Reabrir última fase' }).click();
    const reopenDialog = page.getByRole('alertdialog');
    await expect(reopenDialog.getByText('Reabrir Patrocínio de Tribute Decline?')).toBeVisible();
    await reopenDialog.getByRole('button', { name: 'Reabrir fase' }).click();
    await quizStudent.goto(address + '/jogo');
    await expect(quizStudent).toHaveURL(address + '/jogo/sponsorship/introducao');
    await studentCard.getByRole('button', { name: 'Limpar fases' }).click();
    const resetDialog = page.getByRole('alertdialog');
    await expect(resetDialog.getByText('Limpar as fases de Tribute Decline?')).toBeVisible();
    await resetDialog.getByRole('button', { name: 'Limpar fases' }).click();
    await expect(studentCard.getByText('Abertura', { exact: true })).toBeVisible();

  } finally {
    await Promise.all(extraContexts.map((context) => context.close()));
  }
});

visualTest('four browsers complete the class and resume using the same database', async ({
  page: teacher, browser, classroomServer,
}) => {
  const { address, restart } = classroomServer;
  const contexts = [];
  const press = (page, name) => page.getByRole('button', { name, exact: true }).click();
  const students = [
    { name: 'Joana', district: '4', station: 'Trident', action: 'Train with her' },
    { name: 'Rafa', district: '7', station: 'Axe', action: 'Intimidate her back' },
    { name: 'Alex', district: '9', station: 'Sword', action: 'Run away' },
  ];

  try {
    await teacher.goto(address + '/professora');
    await teacher.getByLabel('Senha').fill(password);
    await press(teacher, 'Entrar');
    await teacher.getByLabel('Nome da turma').fill('Ensaio de aula');
    await press(teacher, 'Criar turma');
    await expect(teacher).toHaveURL(/\/professora\/turmas\/\d+$/);
    const dashboardUrl = teacher.url();
    const joinCode = await teacher.locator('p').filter({ hasText: 'Código de inscrição da turma' }).locator('code').innerText();

    const directContext = await browser.newContext({ viewport: { width: 320, height: 640 } });
    contexts.push(directContext);
    const direct = await directContext.newPage();
    await direct.goto(dashboardUrl);
    await direct.getByLabel('Senha').fill(password);
    await press(direct, 'Entrar');
    await expect(direct).toHaveURL(dashboardUrl);
    await expect(direct.getByRole('heading', { name: 'Ensaio de aula' })).toBeVisible();
    await direct.reload();
    await expect(direct.getByRole('heading', { name: 'Ensaio de aula' })).toBeVisible();
    await direct.getByRole('link', { name: 'Voltar para turmas' }).click();
    await expect(direct.getByRole('heading', { name: 'Turmas' })).toBeVisible();
    await direct.goBack();
    await expect(direct).toHaveURL(dashboardUrl);
    await direct.goto(address + '/professora/turmas/999999');
    await expect(direct.getByText('Turma não encontrada.')).toBeVisible();
    await expect(direct.getByRole('link', { name: 'Voltar para turmas' })).toBeVisible();

    for (const student of students) {
      const context = await browser.newContext({ viewport: { width: 320, height: 640 } });
      contexts.push(context);
      const page = student.page = await context.newPage();
      await page.goto(address + '/jogo');
      await expect(page).toHaveURL(address + '/');
      await expect(page.getByLabel('Access code')).toBeVisible();
      await page.keyboard.press('Tab');
      await expect(page.getByLabel('Access code')).toBeFocused();
      await press(page, 'Register for the first time');
      await expect(page).toHaveURL(address + '/cadastro');
      await page.goBack();
      await expect(page.getByRole('heading', { name: 'Join your class' })).toBeVisible();
      await page.goForward();
      await expect(page.getByRole('heading', { name: 'Register for your class' })).toBeVisible();
      await page.getByLabel('Class registration code').fill(joinCode);
      await page.getByLabel('Your name').fill(student.name);
      await page.getByRole('combobox', { name: /District/ }).selectOption(student.district);
      await press(page, 'Save and join');
      await expect(page).toHaveURL(address + '/jogo/abertura');
      for (const label of ['Meet your district', 'View your tribute profile', 'Meet your mentor', 'Enter the training room', 'Next']) {
        await press(page, label);
      }
      await expect(page.getByRole('heading', { name: student.station })).toBeVisible();
      await press(page, student.action);
    }

    const [trident, axe, sword] = students.map(({ page }) => page);
    const answers = ['Seven', 'Tuesday', 'Thursday', 'Wednesday', 'Saturday and Sunday', 'Thursday', 'Friday'];
    for (const [index, answer] of answers.entries()) {
      await trident.locator(`input[name="answer-${index}"]`).fill(answer);
    }
    await trident.locator('summary').click();
    await trident.getByRole('navigation', { name: 'Visited scenes' }).getByRole('link', { name: 'Opening' }).click();
    await expect(trident.getByText('Read-only scene.', { exact: false })).toBeVisible();
    await trident.getByRole('link', { name: 'Return to current scene' }).click();
    await expect(trident.locator('input[name="answer-0"]')).toHaveValue('Seven');
    await press(trident, 'Submit answers');
    const reviews = teacher.getByRole('region', { name: 'Aguardando revisão' });
    const tridentReview = reviews.locator('article').filter({ hasText: 'Joana' });
    await tridentReview.getByRole('button', { name: 'Devolver para correção' }).click();
    await expect(trident.getByText('Your teacher returned your work.', { exact: false })).toBeVisible();
    await expect(trident.locator('input[name="answer-0"]')).toHaveValue('Seven');
    await press(trident, 'Submit answers');
    await tridentReview.getByRole('button', { name: 'Aprovar por escrito' }).click();
    await expect(trident.getByText('+1 in camouflage')).toBeVisible();

    await press(axe, 'Ask for oral review');
    await reviews.locator('article').filter({ hasText: 'Rafa' }).getByRole('button', { name: 'Aprovar oralmente' }).click();
    await expect(axe.getByText('+1 in combat')).toBeVisible();
    await expect(sword.getByText('Your points stay the same.')).toBeVisible();

    for (const { page } of students) {
      await press(page, 'Back to training room');
      await press(page, 'Next');
    }
    await press(sword, 'Accept');
    await expect(sword).toHaveURL(address + '/jogo/pausa-do-convite');
    await expect(sword.getByText('You accepted', { exact: false })).toBeVisible();
    await sword.goBack();
    await expect(sword).toHaveURL(address + '/jogo/convite');
    await expect(sword.getByRole('heading', { name: 'Ampert’s invitation' })).toBeVisible();
    await expect(sword.getByRole('button', { name: 'Accept', exact: true })).toHaveCount(0);
    await sword.getByRole('link', { name: 'Return to current scene' }).click();
    await expect(sword).toHaveURL(address + '/jogo/pausa-do-convite');
    await restart();
    await teacher.reload();
    await expect(teacher.getByRole('heading', { name: 'Ensaio de aula' })).toBeVisible();
    await trident.goto(address + '/jogo/estacao/tridente');
    await expect(trident.getByText('Read-only scene.', { exact: false })).toBeVisible();
    await expect(trident.getByText('Seven', { exact: true })).toBeVisible();
    await expect(trident.getByRole('button', { name: 'Submit answers' })).toHaveCount(0);
    await trident.getByRole('link', { name: 'Return to current scene' }).click();
    await expect(trident).toHaveURL(address + '/jogo/pausa-do-treino');
    await sword.reload();
    await expect(sword.getByText('You accepted', { exact: false })).toBeVisible();

    const axeCode = await teacher.locator('article').filter({ hasText: 'Rafa · Distrito 7' }).locator('code').innerText();
    const cookies = await axe.context().cookies(address);
    const sessionCookie = cookies.find(({ name }) => name === 'english_class_session');
    classroomServer.expireSession(sessionCookie.value);
    await expect(axe).toHaveURL(address + '/');
    await axe.getByLabel('Access code').fill(axeCode);
    await press(axe, 'Join');
    await expect(axe).toHaveURL(address + '/jogo/convite');
    await expect(axe.getByRole('heading', { name: 'Ampert’s invitation' })).toBeVisible();
  } finally {
    await Promise.all(contexts.map((context) => context.close()));
  }
});

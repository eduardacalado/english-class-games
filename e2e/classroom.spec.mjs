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
        prepareFinalBattle(classId) {
          const db = new Database(join(directory, 'test.sqlite'));
          try {
            const participants = db.prepare('SELECT id, name, profile_id AS profileId FROM participants WHERE class_id = ? ORDER BY id').all(classId);
            const roundId = db.prepare('INSERT INTO arena_rounds (class_id, opens_at, closed_at) VALUES (?, ?, ?) RETURNING id').pluck()
              .get(classId, Date.now() - 10_000, Date.now() - 9_000);
            const insertEntry = db.prepare(`INSERT INTO arena_entries (participant_id, round_id, seen_at, answers, result, night, next_day)
              VALUES (?, ?, ?, '[]', ?, ?, ?)`);
            const insertReservation = db.prepare('INSERT INTO arena_reservations (round_id, participant_id, backpack_id, pick_order, slow) VALUES (?, ?, ?, ?, 0)');
            participants.forEach((participant, index) => {
              db.prepare("UPDATE participants SET scene = 'arena-next-day' WHERE id = ?").run(participant.id);
              insertEntry.run(participant.id, roundId, Date.now(), JSON.stringify({ life: 7, correct: 10, escapedSafely: true }),
                JSON.stringify({ result: { life: 7 } }), JSON.stringify({ life: 7, outcome: 'victory' }));
              insertReservation.run(roundId, participant.id, index + 1, index + 1);
            });
            return { roundId, participants };
          } finally {
            db.close();
          }
        },
        readFinalBattle(roundId) {
          const db = new Database(join(directory, 'test.sqlite'), { readonly: true });
          try {
            const saved = db.prepare('SELECT final_battle FROM arena_rounds WHERE id = ?').pluck().get(roundId);
            return saved ? JSON.parse(saved) : undefined;
          } finally {
            db.close();
          }
        },
        saveFinalBattle(roundId, battle) {
          const db = new Database(join(directory, 'test.sqlite'));
          try { db.prepare('UPDATE arena_rounds SET final_battle = ? WHERE id = ?').run(JSON.stringify(battle), roundId); }
          finally { db.close(); }
        },
        arenaQuestions(participantId) {
          const db = new Database(join(directory, 'test.sqlite'), { readonly: true });
          try {
            return JSON.parse(db.prepare('SELECT questions FROM arena_entries WHERE participant_id = ?').pluck().get(participantId));
          } finally {
            db.close();
          }
        },
        nightQuestions(participantId) {
          const db = new Database(join(directory, 'test.sqlite'), { readonly: true });
          try {
            return JSON.parse(db.prepare('SELECT night FROM arena_entries WHERE participant_id = ?').pluck().get(participantId)).questions;
          } finally {
            db.close();
          }
        },
        battleQuestions(participantId) {
          const db = new Database(join(directory, 'test.sqlite'), { readonly: true });
          try {
            return JSON.parse(db.prepare('SELECT next_day FROM arena_entries WHERE participant_id = ?').pluck().get(participantId)).rounds.at(-1).questions;
          } finally {
            db.close();
          }
        },
        setBattleMutt(participantId, mutt) {
          const db = new Database(join(directory, 'test.sqlite'));
          try {
            db.prepare("UPDATE arena_entries SET next_day = json_set(next_day, '$.mutt', ?) WHERE participant_id = ?")
              .run(mutt, participantId);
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

visualTest('student entry displays its artwork and keeps the access actions reachable', async ({ page, address }, testInfo) => {
  await page.setViewportSize({ width: 1672, height: 941 });
  await page.goto(address);
  const heading = page.getByRole('heading', { name: 'Join your class' });
  await expect(heading).toBeVisible();
  await expect.poll(() => page.locator('img[src="/student-access/crest.webp"]').evaluate((crest) => crest.naturalWidth)).toBeGreaterThan(0);
  const landscape = await page.request.get(address + '/student-access/valley.webp');
  expect(landscape.ok()).toBe(true);
  expect(await page.locator('main').evaluate((entry) => getComputedStyle(entry).backgroundImage)).toContain('/student-access/valley.webp');
  await page.screenshot({ path: testInfo.outputPath('entrada-desktop.png'), animations: 'disabled' });

  await page.setViewportSize({ width: 360, height: 640 });
  const accessCode = page.getByLabel('Access code');
  const join = page.getByRole('button', { name: 'Join', exact: true });
  const register = page.getByRole('button', { name: 'Register for the first time' });
  const teacherAccess = page.getByRole('link', { name: 'Teacher access' });
  await expect(register).toBeInViewport();
  await expect(teacherAccess).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await page.screenshot({ path: testInfo.outputPath('entrada-celular.png'), animations: 'disabled' });

  for (const control of [accessCode, join, register, teacherAccess]) {
    await page.keyboard.press('Tab');
    await expect(control).toBeFocused();
  }
  await accessCode.fill('INVALID');
  await accessCode.press('Enter');
  await expect(page.getByRole('region', { name: 'Join your class' }).getByRole('alert')).toHaveText('Invalid access code.');
  await expect(heading).toBeVisible();
  await register.click();
  await expect(page.getByRole('heading', { name: 'Register for your class' })).toBeVisible();
  for (const [width, height, label] of [[360, 640, 'celular'], [1672, 941, 'desktop']]) {
    await page.setViewportSize({ width, height });
    await expect(page.getByRole('button', { name: 'Save and join' })).toBeInViewport();
    await expect(page.getByRole('button', { name: 'Back to sign in' })).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await page.screenshot({ path: testInfo.outputPath(`cadastro-${label}.png`), animations: 'disabled' });
  }
});

visualTest('Arena synchronizes backpacks and preserves life and answers through The First Night', async ({ browser, classroomServer, address }, testInfo) => {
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
    const start = teacher.getByRole('button', { name: 'Iniciar Arena', exact: true });
    await expect(start).toBeDisabled();
    for (const student of [first, second, last]) {
      await student.goto('/jogo');
      await student.getByRole('button', { name: 'Enter the Arena' }).click();
      await expect(student.getByText('Waiting for your teacher to start.')).toBeVisible();
    }
    const arenaLobby = first.getByRole('region', { name: 'Class story' });
    const lobbyBackdrop = arenaLobby.locator('img[src="/arena/cornucopia-sunset.webp"]');
    await expect.poll(() => lobbyBackdrop.evaluate((image) => image.naturalWidth)).toBeGreaterThan(0);
    await expect(first.locator('header img[src="/student-access/crest.webp"]')).toBeVisible();
    for (const size of [viewport, { width: 1672, height: 941 }]) {
      await first.setViewportSize(size);
      await expect(arenaLobby.getByRole('heading', { name: 'The Arena' })).toBeInViewport();
      await expect(arenaLobby.getByRole('status')).toBeInViewport();
      await expect(first.getByRole('button', { name: 'Backpack', exact: true })).toBeInViewport();
      expect(await first.evaluate(() => document.documentElement.scrollWidth)).toBe(size.width);
      await first.screenshot({ path: testInfo.outputPath(`arena-lobby-${size.width}.png`), animations: 'disabled' });
    }
    await first.setViewportSize(viewport);
    await first.getByText('Menu', { exact: true }).click();
    await expect(first.getByRole('complementary', { name: 'Student menu' }).getByRole('list').first().getByRole('listitem').filter({ hasText: 'Life' }).locator('strong')).toHaveText('7');
    await expect(first.getByRole('complementary', { name: 'Student menu' }).locator('ul li svg')).toHaveCount(7);
    const studentMenu = first.getByRole('complementary', { name: 'Student menu' });
    await expect(studentMenu.getByRole('heading', { name: 'Tribute stats' })).toBeVisible();
    await expect(studentMenu.getByRole('heading', { name: 'Journey' })).toBeVisible();
    await expect(studentMenu.getByRole('navigation', { name: 'Journey' }).getByRole('link', { name: 'The Arena' })).toHaveAttribute('aria-current', 'page');
    await first.setViewportSize({ width: 1672, height: 941 });
    await first.screenshot({ path: testInfo.outputPath('student-menu-desktop.png'), animations: 'disabled' });
    await first.setViewportSize({ width: 320, height: 640 });
    await first.screenshot({ path: testInfo.outputPath('student-menu-mobile.png'), animations: 'disabled' });
    await first.setViewportSize(viewport);
    await first.getByText('Menu', { exact: true }).click();
    await first.getByRole('button', { name: 'Backpack', exact: true }).click();
    await expect(first.getByRole('dialog', { name: 'No backpack yet' })).toBeVisible();
    await expect(first.getByRole('img', { name: '7 of 7 lives' }).locator('svg')).toHaveCount(7);
    await first.keyboard.press('Escape');
    await expect(first.getByRole('button', { name: 'Backpack', exact: true })).toBeFocused();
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
    await expect(first.getByRole('button', { name: 'Backpack 1 · Yours' })).toBeVisible();
    await first.getByRole('button', { name: 'Backpack', exact: true }).click();
    await expect(first.getByRole('dialog', { name: 'Backpack 1 · Survival' })).toBeVisible();
    await first.getByRole('button', { name: 'Close backpack' }).click();
    await expect(first.getByRole('button', { name: 'Backpack', exact: true })).toBeFocused();
    await expect(second.getByRole('button', { name: 'Backpack 1 · Taken' })).toBeDisabled();
    await second.getByRole('button', { name: 'Backpack 2', exact: true }).tap();
    await expect(second.getByRole('button', { name: 'Backpack 2 · Yours' })).toBeVisible();
    const savedRoom = await (await second.request.get('/api/student/arena')).json();
    const arenaEndpoint = '**/api/student/arena';
    await second.route(arenaEndpoint, (route) => {
      if (new URL(second.url()).pathname === '/jogo/arena') return route.fulfill({ json: savedRoom });
      return route.continue();
    });
    await last.reload();
    await expect(last.getByRole('button', { name: 'Backpack 2 · Taken' })).toBeDisabled();
    await last.getByRole('button', { name: 'Backpack 3', exact: true }).tap();

    await expect(first.getByRole('heading', { name: 'Backpack 1 · Survival' })).toBeVisible();
    await expect(second.getByRole('heading', { name: 'Backpack 2 · Combat and Protection' })).toBeVisible();
    await second.unroute(arenaEndpoint);
    await expect(last.getByRole('heading', { name: 'Backpack 3 · Exploration and Strategy' })).toBeVisible();
    await expect(last.getByText('−1 Life', { exact: true })).toBeVisible();
    await expect(last.getByRole('region', { name: 'Class story' }).getByText('1 sunflower-shaped bomb')).toBeVisible();
    await expect(first.getByText('1 sunflower-shaped bomb')).toHaveCount(0);
    await last.getByText('Menu', { exact: true }).tap();
    await expect(last.getByRole('complementary', { name: 'Student menu' }).getByRole('list').first().getByRole('listitem').filter({ hasText: 'Life' }).locator('strong')).toHaveText('6');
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
    await expect(last.getByText('−1 Life', { exact: true })).toBeVisible();
    expect(await last.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await last.getByText('Menu', { exact: true }).tap();
    await expect(last.getByRole('complementary', { name: 'Student menu' }).getByRole('list').first().getByRole('listitem').filter({ hasText: 'Life' }).locator('strong')).toHaveText('5');
    await last.getByText('Menu', { exact: true }).tap();
    await last.getByRole('button', { name: 'Continue' }).tap();
    await expect(last.getByRole('heading', { name: 'The First Night' })).toBeVisible();
    await expect(last.getByText('You’ll answer five questions either way.')).toBeVisible();
    await expect(last.getByRole('img', { name: '5 of 7 lives' })).toBeVisible();
    await last.getByRole('button', { name: 'Ask for a sponsor gift' }).tap();
    await expect(last.getByText('Get all five right to succeed.')).toBeVisible();
    await last.getByRole('button', { name: 'Leave it untreated' }).tap();
    await expect(last.getByText('You’ll lose 2 Lives after the questions.')).toBeVisible();

    const nightViewports = [{ width: 360, height: 800 }, { width: 1366, height: 768 }];
    const titleTopByWidth = new Map();
    async function captureNight(stage, action) {
      for (const size of nightViewports) {
        await last.setViewportSize(size);
        const title = await last.getByRole('heading', { name: 'The First Night' }).boundingBox();
        if (stage === 'decision') titleTopByWidth.set(size.width, title.y);
        else expect(title.y).toBe(titleTopByWidth.get(size.width));
        const bounds = await action.boundingBox();
        expect(bounds.height).toBeGreaterThanOrEqual(44);
        expect(bounds.y).toBeGreaterThan(60);
        expect(bounds.y + bounds.height).toBeLessThan(size.height - 64);
        expect(await last.evaluate(() => document.documentElement.scrollWidth)).toBe(size.width);
        await last.screenshot({ path: testInfo.outputPath(`${stage}-${size.width}.png`), animations: 'disabled' });
      }
      await last.setViewportSize(nightViewports[0]);
    }

    const startQuestions = last.getByRole('button', { name: 'Start questions' });
    await captureNight('decision', startQuestions);
    await startQuestions.tap();
    await expect(last.getByText('Question 1 of 5')).toBeVisible();
    const nightQuestions = classroomServer.nightQuestions(lastParticipant.id);
    const longest = [...nightQuestions].sort((left, right) => right.question.length - left.question.length)[0];
    const backpackButton = last.getByRole('button', { name: 'Backpack', exact: true });
    const inventory = last.getByRole('dialog', { name: 'Backpack 3 · Exploration and Strategy' });
    for (const [index, question] of nightQuestions.entries()) {
      await expect(last.getByText('Question ' + (index + 1) + ' of 5')).toBeVisible();
      await expect(last.locator('[data-scene="arena-night"] [data-filled]')).toHaveCount(5);
      await expect(last.locator('[data-scene="arena-night"] [data-filled="true"]')).toHaveCount(index + 1);
      await expect(last.getByRole('img', { name: '5 of 7 lives' })).toBeVisible();
      if (question.id === longest.id) {
        const lastOption = last.getByRole('button', { name: question.options.D, exact: true });
        await captureNight('question', lastOption);
      }
      if (index === 2) {
        await backpackButton.tap();
        await expect(inventory).toBeVisible();
        await expect(inventory.getByText('1 sunflower-shaped bomb')).toBeVisible();
        await expect(last.getByRole('img', { name: '5 of 7 lives' })).toBeVisible();
        for (const size of nightViewports) {
          await last.setViewportSize(size);
          await last.screenshot({ path: testInfo.outputPath(`backpack-${size.width}.png`), animations: 'disabled' });
        }
        await last.keyboard.press('Escape');
        await expect(backpackButton).toBeFocused();
        await backpackButton.click();
        await last.mouse.click(16, 140);
        await expect(inventory).toBeHidden();
        await expect(backpackButton).toBeFocused();
        await last.setViewportSize(nightViewports[0]);
        await last.reload();
        await expect(last.getByText('Question 3 of 5')).toBeVisible();
      }
      await last.getByRole('button', { name: question.options[question.correctOption], exact: true }).tap();
    }
    await expect(last.getByRole('heading', { name: 'You have a big untreated wound.' })).toBeVisible();
    await expect(last.getByText('−2 Lives')).toBeVisible();
    await expect(last.getByRole('img', { name: '3 of 7 lives' })).toBeVisible();
    const continueButton = last.getByRole('button', { name: 'Continue' });
    await captureNight('result', continueButton);
    await last.reload();
    await expect(last.getByText('−2 Lives')).toBeVisible();
    await expect(last.getByRole('img', { name: '3 of 7 lives' })).toBeVisible();
    await continueButton.tap();
    await expect(last.getByRole('heading', { name: 'The Next Day' })).toBeVisible();
    await last.goBack();
    await expect(last.getByText('−2 Lives')).toBeVisible();
    await expect(last.getByRole('img', { name: '3 of 7 lives' })).toBeVisible();
    await expect(continueButton).toHaveCount(0);

    async function enterBattle(student, life, prepareOpponent) {
      const combatants = student.getByRole('complementary', { name: 'Combatants' });
      await expect(student.getByRole('heading', { name: 'The Next Day' })).toBeVisible();
      await expect(combatants.getByRole('progressbar').first()).toHaveAttribute('value', String(life));
      await student.getByRole('button', { name: 'Continue', exact: true }).click();
      await expect(student.getByText('A MUTT is approaching...')).toBeVisible();
      prepareOpponent?.();
      await expect(student.getByText(/You are facing:/)).toBeVisible();
      const opponent = await student.getByText(/You are facing:/).innerText();
      await student.reload();
      await expect(student.getByText(opponent, { exact: true })).toBeVisible();
      await expect(combatants.getByRole('progressbar').nth(1)).toHaveAttribute('value', '7');
      await expect.poll(() => combatants.locator('img').last().evaluate((image) => image.naturalWidth)).toBeGreaterThan(0);
      await student.getByRole('button', { name: 'Start combat' }).click();
    }

    async function answerBattleRound(student, participantId, { wrongFirst = false, from = 0 } = {}) {
      await expect(student.getByText(`Question ${from + 1} of 3`, { exact: true })).toBeVisible();
      const questions = classroomServer.battleQuestions(participantId);
      for (const [index, { options, correctOption }] of questions.entries()) {
        if (index < from) continue;
        const option = wrongFirst && index === 0 ? Object.keys(options).find((key) => key !== correctOption) : correctOption;
        await expect(student.getByText(`Question ${index + 1} of 3`, { exact: true })).toBeVisible();
        await student.getByRole('region', { name: 'Class story' }).getByRole('button', { name: options[option], exact: true }).click();
      }
    }

    await last.goto('/jogo/arena/next-day');
    const introCombatants = last.getByRole('complementary', { name: 'Combatants' });
    await expect(introCombatants.locator('img').first()).toHaveAttribute('src', /district-9[.-]/);
    await last.screenshot({ path: testInfo.outputPath('next-day-district-crest.png'), fullPage: true, animations: 'disabled' });
    await enterBattle(last, 3);
    await expect(last.getByRole('timer')).toContainText('10 seconds remaining');
    const mobileCombatants = last.getByRole('complementary', { name: 'Combatants' });
    const statusPosition = await mobileCombatants.boundingBox();
    const battleBackpack = last.getByRole('button', { name: 'Backpack', exact: true });
    const backpackPosition = await battleBackpack.boundingBox();
    expect(backpackPosition.y + backpackPosition.height).toBeLessThan(statusPosition.y);
    const mobileCrest = await last.locator('.game-quiz-hud img').boundingBox();
    expect(backpackPosition.x).toBeGreaterThan(mobileCrest.x + mobileCrest.width);
    await expect(last.getByRole('img', { name: '3 of 7 lives' })).toHaveCount(0);
    await last.screenshot({ path: testInfo.outputPath('next-day-mobile.png'), fullPage: true, animations: 'disabled' });
    expect(await last.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
    await expect(last.getByText('Question 2 of 3', { exact: true })).toBeVisible({ timeout: 14_000 });
    await expect(last.getByText('Time expired')).toBeVisible();
    await answerBattleRound(last, lastParticipant.id, { from: 1 });
    await expect(last.getByText('The MUTT attacks you! You lose 1 health point.')).toBeVisible();
    await expect(mobileCombatants.getByRole('progressbar').first()).toHaveAttribute('value', '2');
    const tributeImpact = mobileCombatants.locator('[data-battle-impact="tribute"]');
    await expect(tributeImpact.getByText('−1 HP', { exact: true })).toHaveCount(1);
    await expect(tributeImpact).toHaveCSS('animation-name', 'next-day-hit');
    await expect(last.locator('[data-opponent-motion="tribute"]')).toHaveCSS('animation-name', 'next-day-mutt-lunge');
    await last.reload();
    await expect(mobileCombatants.getByRole('progressbar').first()).toHaveAttribute('value', '2');
    await expect(tributeImpact).toHaveCount(0);
    await battleBackpack.click();
    await expect(inventory).toBeVisible();
    await last.keyboard.press('Escape');
    await expect(battleBackpack).toBeFocused();

    await last.emulateMedia({ reducedMotion: 'reduce' });
    for (const lives of [1, 0]) {
      await last.getByRole('button', { name: 'Next round' }).click();
      await answerBattleRound(last, lastParticipant.id, { wrongFirst: true });
      await expect(mobileCombatants.getByRole('progressbar').first()).toHaveAttribute('value', String(lives));
      await expect(tributeImpact.getByText('−1 HP', { exact: true })).toBeVisible();
      await expect(tributeImpact).toHaveCSS('animation-name', 'none');
    }
    await expect(last.getByText(/You have been eliminated/)).toBeVisible();
    await expect(last.getByRole('timer')).toHaveCount(0);
    await expect(last.getByRole('button', { name: 'Continue', exact: true })).toHaveCount(0);
    await last.reload();
    await expect(last.getByText(/You have been eliminated/)).toBeVisible();
    await expect(last.getByText('−1 Life', { exact: true })).toBeVisible();

    async function finishCornucopia(student, participant, score) {
      const arena = await (await student.request.get('/api/student/arena')).json();
      const { roundId } = arena;
      expect((await student.request.post('/api/student/arena/quiz/start', { data: { roundId } })).ok()).toBe(true);
      for (const [index, { options, correctOption }] of classroomServer.arenaQuestions(participant.id).entries()) {
        const option = index < score ? correctOption : Object.keys(options).find((key) => key !== correctOption);
        const response = await student.request.post('/api/student/arena/quiz/answer', { data: { roundId, option, position: index + 1 } });
        expect(response.ok()).toBe(true);
      }
      await student.goto('/jogo/arena/result');
      await student.getByRole('button', { name: 'Continue' }).click();
      await expect(student.getByRole('heading', { name: 'The First Night' })).toBeVisible();
    }

    const firstParticipant = classroom.participants.find(({ name }) => name === 'First tribute');
    await finishCornucopia(first, firstParticipant, 10);
    await expect(first.getByText('You made it out safely. Night falls.')).toBeVisible();
    await expect(first.getByRole('img', { name: '7 of 7 lives' })).toBeVisible();
    await first.getByRole('button', { name: 'Continue' }).click();
    await first.setViewportSize({ width: 1440, height: 900 });
    await enterBattle(first, 7, () => classroomServer.setBattleMutt(firstParticipant.id, 'pink-birds'));
    await expect(first.getByText('Question 1 of 3', { exact: true })).toBeVisible();
    const flight = first.locator('img[src="/next-day/pink-bird-flight.webp"]');
    await expect(flight).toHaveCount(2);
    await expect.poll(() => flight.first().evaluate((image) => image.naturalWidth)).toBeGreaterThan(0);
    await first.screenshot({ path: testInfo.outputPath('next-day-desktop.png'), fullPage: true, animations: 'disabled' });
    expect(await first.evaluate(() => document.documentElement.scrollWidth)).toBe(1440);
    await first.reload();
    await expect(first.getByText('Question 1 of 3', { exact: true })).toBeVisible();
    for (let round = 1; round <= 7; round++) {
      await answerBattleRound(first, firstParticipant.id);
      await expect(first.getByText('Successful attack! The MUTT loses 1 health point.')).toBeVisible();
      await expect(first.getByRole('complementary', { name: 'Combatants' }).getByRole('progressbar').nth(1)).toHaveAttribute('value', String(7 - round));
      if (round === 1) {
        const muttImpact = first.locator('[data-battle-impact="mutt"]');
        const opponent = first.locator('[data-opponent-motion="mutt"]');
        await expect(muttImpact.getByText('−1 HP', { exact: true })).toHaveCount(1);
        await expect(opponent).toHaveCSS('animation-name', 'next-day-mutt-recoil');
        expect(await opponent.evaluate((element) => getComputedStyle(element, '::after').animationName)).toBe('next-day-strike');
        await first.screenshot({ path: testInfo.outputPath('next-day-round-result.png'), fullPage: true, animations: 'disabled' });
      }
      if (round < 7) await first.getByRole('button', { name: 'Next round' }).click();
    }
    await expect(first.getByRole('heading', { name: 'You did it!' })).toBeVisible();
    await expect(first.getByRole('timer')).toHaveCount(0);
    await first.getByRole('button', { name: 'Continue' }).click();
    await expect(first.getByRole('heading', { name: 'The Final Battle' })).toBeVisible();
    await expect(first.getByText('The Final Battle will begin when every surviving tribute finishes The Next Day.')).toBeVisible();

    const secondParticipant = classroom.participants.find(({ name }) => name === 'Second tribute');
    await second.setViewportSize(nightViewports[0]);
    await second.emulateMedia({ reducedMotion: 'reduce' });
    await finishCornucopia(second, secondParticipant, 7);
    await expect(second.getByRole('img', { name: '6 of 7 lives' })).toBeVisible();
    await second.getByRole('button', { name: 'Use bandages and antiseptic' }).tap();
    await second.getByRole('button', { name: 'Start questions' }).tap();
    await expect(second.getByText('Question 1 of 5')).toBeVisible();
    for (const { correctOption } of classroomServer.nightQuestions(secondParticipant.id)) {
      await second.locator('.game-quiz-answer').nth(['A', 'B', 'C', 'D'].indexOf(correctOption)).tap();
    }
    await expect(second.getByRole('heading', { name: 'Your wound is now well treated.' })).toBeVisible();
    await expect(second.getByText('+1 Life')).toBeVisible();
    const restoredHearts = second.getByRole('img', { name: '7 of 7 lives' });
    await expect(restoredHearts).toBeVisible();
    expect(await restoredHearts.evaluate((hearts) => hearts.getAnimations({ subtree: true }))).toHaveLength(0);

    const lastCard = teacher.getByRole('article', { name: 'Last tribute · Distrito 9' });
    await expect(lastCard.getByRole('list', { name: 'Atributos' }).getByRole('listitem').filter({ hasText: 'Life' }).locator('strong')).toHaveText('0');
    await lastCard.getByRole('button', { name: 'Reiniciar Arena' }).click();
    const resetDialog = teacher.getByRole('alertdialog', { name: 'Reiniciar a Arena da turma?' });
    await expect(resetDialog).toContainText('Todos os alunos');
    await resetDialog.getByRole('button', { name: 'Reiniciar Arena' }).click();
    for (const student of [first, second, last]) {
      await expect(student.getByText('Waiting for your teacher to start.')).toBeVisible();
    }
    await expect(lastCard.getByRole('list', { name: 'Atributos' }).getByRole('listitem').filter({ hasText: 'Life' }).locator('strong')).toHaveText('7');
    await expect(start).toBeEnabled();
    await last.getByText('Menu', { exact: true }).tap();
  } finally {
    await Promise.all(contexts.map((context) => context.close()));
  }
});

visualTest('classroom visuals, Ampert rewards and entry navigation', async ({ page: initialPage, browser, address }, testInfo) => {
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
    await page.getByRole('link', { name: 'Entrada do aluno' }).click();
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
    await checkImage('[data-scene="sponsorship-quiz"] img', 'sponsorship-quiz-background', quizStudent);
    await expect(quizStudent.getByText('Question 1 of 7')).toBeVisible();
    await expect(quizStudent.locator('[data-scene="sponsorship-quiz"] [data-filled]')).toHaveCount(7);
    await expect(quizStudent.locator('[data-scene="sponsorship-quiz"] [data-filled="true"]')).toHaveCount(1);
    for (const [width, height, label] of [[360, 800, 'celular'], [1672, 941, 'desktop']]) {
      await quizStudent.setViewportSize({ width, height });
      expect(await quizStudent.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      await quizStudent.screenshot({ path: testInfo.outputPath(`patrocinio-${label}.png`), animations: 'disabled' });
    }
    await quizStudent.getByRole('region', { name: 'Class story' }).getByRole('button').first().press('Enter');
    await expect(quizStudent.getByText('Question 2 of 7')).toBeVisible();
    for (let position = 2; position <= 7; position++) {
      await quizStudent.getByRole('region', { name: 'Class story' }).getByRole('button').first().press('Enter');
      if (position < 7) await expect(quizStudent.getByText(`Question ${position + 1} of 7`)).toBeVisible();
    }
    await expect(quizStudent.getByRole('heading', { name: 'Sponsorship result' })).toBeVisible();
    await expect(quizStudent.locator('dd').first()).toHaveText(/^\d+ \/ 12$/);
    await checkImage('[data-scene="sponsorship-result"] img', 'sponsorship-background', quizStudent);
    const result = quizStudent.getByRole('region', { name: 'Class story' });
    await expect(result.locator('dt')).toHaveText(['Score', 'Correct answers', 'Speed bonus', 'Sponsorship']);
    for (const [width, height] of [[360, 800], [1672, 941]]) {
      await quizStudent.setViewportSize({ width, height });
      await expect(result.getByRole('button', { name: 'Enter the Arena' })).toBeInViewport();
      expect(await quizStudent.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      if (width === 1672) {
        const titleFits = await result.getByRole('heading', { name: 'Sponsorship result' }).evaluate((title) =>
          title.clientHeight <= Number.parseFloat(getComputedStyle(title).lineHeight) + 1);
        expect(titleFits).toBe(true);
      }
      await quizStudent.screenshot({ path: testInfo.outputPath(`sponsorship-result-${width}.png`), animations: 'disabled' });
    }
    await quizStudent.goto(address + '/jogo/sponsorship/introducao');
    const challenge = quizStudent.getByRole('region', { name: 'Class story' });
    const returnToResult = challenge.getByRole('link', { name: 'Return to current scene' });
    await expect(challenge.getByText('Read-only scene.')).toBeVisible();
    await expect(challenge.getByRole('button', { name: 'Start quiz' })).toHaveCount(0);
    for (const [width, height] of [[360, 800], [1672, 941]]) {
      await quizStudent.setViewportSize({ width, height });
      await expect(returnToResult).toBeInViewport();
      expect(await quizStudent.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      await quizStudent.screenshot({ path: testInfo.outputPath(`sponsorship-challenge-${width}.png`), animations: 'disabled' });
    }
    await returnToResult.click();
    await expect(quizStudent).toHaveURL(address + '/jogo/sponsorship/resultado');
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
    await teacher.getByRole('button', { name: 'Revelar código de inscrição da turma' }).click();
    const joinCode = await teacher.locator('code').first().innerText();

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
    await trident.getByRole('navigation', { name: 'Journey' }).getByRole('link', { name: 'Opening' }).click();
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
    const history = teacher.getByRole('article', { name: /Joana/ }).locator('details').filter({ hasText: 'Histórico' });
    const historyDisclosure = history.locator('summary');
    await historyDisclosure.click();
    await expect(history).toContainText('Aprovação escrita');
    await teacher.waitForResponse((response) => response.url().endsWith('/dashboard') && response.ok());
    await expect(history).toHaveAttribute('open', '');
    await expect(historyDisclosure).toBeFocused();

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

    const axeCard = teacher.getByRole('article', { name: 'Rafa · Distrito 7' });
    await axeCard.getByRole('button', { name: 'Revelar código individual' }).click();
    const axeCode = await axeCard.locator('code').innerText();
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

visualTest('The Final Battle synchronizes three student browsers and fits required viewports', async ({ browser, classroomServer, address }, testInfo) => {
  const contexts = [];
  try {
    const teacher = await browser.newContext({ baseURL: address });
    contexts.push(teacher);
    await teacher.request.post('/api/login/teacher', { data: { password } });
    const classResponse = await teacher.request.post('/api/admin/classes', { data: { name: 'Final Battle visuals' } });
    expect(classResponse.status()).toBe(201);
    const classroom = await classResponse.json();
    const tributes = [];
    for (const [name, district] of [['Maya', 7], ['Lucas', 9], ['Eduarda', 4]]) {
      const context = await browser.newContext({ baseURL: address, viewport: { width: 1366, height: 768 } });
      contexts.push(context);
      const registration = await context.request.post('/api/register/student', { data: { joinCode: classroom.joinCode, name, district } });
      expect(registration.ok()).toBe(true);
      tributes.push({ name, district, context, page: await context.newPage() });
    }
    const { roundId, participants } = classroomServer.prepareFinalBattle(classroom.id);
    for (const tribute of tributes) {
      const response = await tribute.context.request.post('/api/student/arena/next-day/continue', { data: { roundId } });
      expect(response.ok()).toBe(true);
      await tribute.page.goto('/jogo/arena/final-battle');
    }
    const leader = tributes[0];
    await expect(leader.page.getByRole('heading', { name: 'THE FINAL BATTLE', exact: true })).toBeVisible();
    await expect.poll(async () => {
      const response = await leader.context.request.get('/api/student/arena/final-battle');
      return (await response.json()).phase;
    }, { timeout: 12_000 }).toBe('battle');
    const stateResponse = await leader.context.request.get('/api/student/arena/final-battle');
    const state = await stateResponse.json();
    const activeIndex = participants.findIndex(({ id }) => id === state.attacker.id);
    const activeTribute = tributes[activeIndex];
    for (const participant of [state.attacker, state.target]) {
      await expect(activeTribute.page.locator(`[data-testid="fighter-${participant.id}"] img`))
        .toHaveAttribute('src', new RegExp(`district-${participant.district}[.-]`));
    }
    await expect(activeTribute.page.getByText('Question 1 of 3')).toBeVisible();
    await expect(activeTribute.page.getByText('Target:', { exact: false })).toBeVisible();

    for (const [width, height, label] of [[360, 800, 'mobile-360'], [390, 844, 'mobile-390'], [1366, 768, 'notebook'], [1920, 1080, 'desktop']]) {
      await activeTribute.page.setViewportSize({ width, height });
      await expect(activeTribute.page.getByText('Question 1 of 3')).toBeVisible();
      expect(await activeTribute.page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      await activeTribute.page.screenshot({ path: testInfo.outputPath(`final-battle-${label}.png`), animations: 'disabled', fullPage: true });
    }
    for (const tribute of tributes.filter(({ page }) => page !== activeTribute.page)) {
      await expect(tribute.page.getByText('Question 1 of 3')).toBeVisible();
      await expect(tribute.page.getByRole('region', { name: 'Battle question' }).getByRole('button')).toHaveCount(4);
      await expect(tribute.page.getByRole('region', { name: 'Battle question' }).getByRole('button').first()).toBeDisabled();
    }
  } finally {
    await Promise.all(contexts.map((context) => context.close()));
  }
});


visualTest('teacher dashboard conceals codes and adapts to narrow screens', async ({
  browser, address,
}, testInfo) => {
  const context = await browser.newContext({ baseURL: address, viewport: { width: 1536, height: 1024 } });
  const firstStudent = await browser.newContext({ baseURL: address });
  const secondStudent = await browser.newContext({ baseURL: address });
  try {
    const page = await context.newPage();
    const browserErrors = [];
    page.on('pageerror', (error) => browserErrors.push(error.message));
    await page.goto('/professora');
    await page.getByLabel('Senha').fill(password);
    await page.getByRole('button', { name: 'Entrar' }).click();
    await page.getByText('Nenhuma turma cadastrada.').waitFor();
    await page.getByLabel('Nome da turma').fill('Turma de inglês');
    await page.getByRole('button', { name: 'Criar turma' }).click();
    await expect(page.getByRole('heading', { name: 'Turma de inglês' })).toBeVisible();
    await expect(page.getByText('Nenhum aluno inscrito.')).toBeVisible();
    await expect(page.locator('code')).toHaveCount(0);

    const revealJoinCode = page.getByRole('button', { name: 'Revelar código de inscrição da turma' });
    await revealJoinCode.click();
    const joinCode = await page.locator('code').innerText();
    await page.getByRole('button', { name: 'Ocultar código de inscrição da turma' }).click();
    await expect(page.locator('code')).toHaveCount(0);

    for (const [student, name, district] of [[firstStudent, 'Lia Alves', 9], [secondStudent, 'Rafa Costa', 7]]) {
      const response = await student.request.post('/api/register/student', { data: { joinCode, name, district } });
      expect(response.ok()).toBe(true);
      const studentPage = await student.newPage();
      await studentPage.goto('/jogo');
      for (const label of ['Meet your district', 'View your tribute profile', 'Meet your mentor', 'Enter the training room', 'Next']) {
        await studentPage.getByRole('button', { name: label, exact: true }).click();
      }
      if (district === 9) {
        await studentPage.getByRole('button', { name: 'Run away', exact: true }).click();
      } else {
        await studentPage.getByRole('button', { name: 'Intimidate her back', exact: true }).click();
        await studentPage.getByRole('button', { name: 'Ask for oral review', exact: true }).click();
        await page.getByRole('button', { name: 'Aprovar oralmente', exact: true }).click();
      }
      await studentPage.getByRole('button', { name: 'Back to training room', exact: true }).click();
    }

    const students = page.getByRole('region', { name: 'Progresso dos alunos' });
    await expect(students.getByRole('article')).toHaveCount(2);
    await expect(students.getByRole('list', { name: 'Atributos' }).first()).toContainText('Camuflagem');
    const card = students.getByRole('article', { name: /Lia Alves/ });
    const copyButton = card.getByRole('button', { name: 'Copiar código individual' });
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
        writeText: async (code) => { document.body.dataset.copiedCode = code; },
      } });
    });
    await copyButton.click();
    await expect(card.getByRole('status')).toHaveText('Código copiado.');
    await expect(card.locator('code')).toHaveCount(0);
    await card.getByRole('button', { name: 'Revelar código individual' }).click();
    await expect(card.locator('code')).toHaveText(await page.locator('body').getAttribute('data-copied-code'));
    await card.getByRole('button', { name: 'Ocultar código individual' }).click();
    await expect(card.locator('code')).toHaveCount(0);
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined });
      document.execCommand = () => false;
    });
    await copyButton.click();
    await expect(card.getByRole('status')).toHaveText('Não foi possível copiar. Revele o código para copiar manualmente.');
    await expect(copyButton).toBeFocused();

    await page.getByLabel('Nome da turma').fill('Segunda turma');
    await page.getByRole('button', { name: 'Criar turma' }).click();
    await expect(page.getByRole('heading', { name: 'Segunda turma' })).toBeVisible();
    await page.getByRole('link', { name: 'Retomar Turma de inglês' }).click();
    await expect(students.getByRole('article')).toHaveCount(2);
    await expect(page.getByRole('link', { name: 'Turma de inglês', exact: true })).toHaveAttribute('aria-current', 'page');
    await expect(page.getByRole('button', { name: 'Iniciar Arena' })).toBeDisabled();
    for (const asset of ['arena-banner.webp', 'capital.webp']) {
      const response = await context.request.get('/teacher/' + asset);
      expect(response.ok()).toBe(true);
    }

    await page.screenshot({ path: testInfo.outputPath('painel-desktop.png'), fullPage: true });
    for (const [width, height] of [[820, 1180], [390, 844], [360, 800]]) {
      await page.setViewportSize({ width, height });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    const classesToggle = page.getByRole('button', { name: 'Turmas', exact: true });
    await expect(classesToggle).toHaveAttribute('aria-expanded', 'false');
    await classesToggle.click();
    await expect(page.getByRole('link', { name: 'Retomar Segunda turma' })).toBeVisible();
    await classesToggle.click();
    await expect(page.getByRole('link', { name: 'Retomar Segunda turma' })).toBeHidden();
    await page.screenshot({ path: testInfo.outputPath('painel-mobile.png'), fullPage: true });

    await classesToggle.click();
    await page.getByRole('button', { name: 'Excluir turma', exact: true }).click();
    const dialog = page.getByRole('alertdialog');
    await expect(dialog.getByRole('button', { name: 'Cancelar' })).toBeFocused();
    await dialog.getByRole('button', { name: 'Excluir definitivamente' }).click();
    await expect(page.getByText('Turma “Turma de inglês” excluída.')).toBeVisible();
    await page.getByRole('button', { name: 'Sair' }).click();
    await expect(page.getByRole('heading', { name: 'Acesso da professora' })).toBeVisible();
    expect(browserErrors).toEqual([]);
  } finally {
    await Promise.all([context.close(), firstStudent.close(), secondStudent.close()]);
  }
});

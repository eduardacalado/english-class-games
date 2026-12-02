import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import express from 'express';
import { classStore, openDatabase } from './db.mjs';
import { nextScene, profiles } from './progression.mjs';
import { swordStore, validSwordSubmission } from './sword.mjs';

const baseAttributes = JSON.parse(readFileSync(new URL('../src/tribute-attributes.json', import.meta.url), 'utf8'));

const password = process.env.TEACHER_PASSWORD;
if (!password) throw new Error('Defina TEACHER_PASSWORD no ambiente ou em .env.');

const db = openDatabase(process.env.DATABASE_PATH || 'data/class.sqlite');
const classrooms = classStore(db);
const sword = swordStore(db);
const app = express();
app.disable('x-powered-by');

const api = express.Router();
api.use(express.json({ limit: '8kb' }));
api.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

const digest = (text) => createHash('sha256').update(text).digest('hex');
const teacherHash = Buffer.from(digest(password), 'hex');
const cookieName = 'english_class_session';
const cookieOptions = {
  httpOnly: true,
  sameSite: 'strict',
  secure: process.env.COOKIE_SECURE === 'true',
  path: '/',
};
const maxAge = 7 * 24 * 60 * 60 * 1000;
const findParticipant = db.prepare('SELECT id FROM participants WHERE code = ?');
const findSession = db.prepare(`
  SELECT s.participant_id, p.name, p.scene, c.name AS class_name
  FROM sessions s
  LEFT JOIN participants p ON p.id = s.participant_id
  LEFT JOIN classes c ON c.id = p.class_id
  WHERE s.token_hash = ? AND s.expires_at > ?
`);
const advanceScene = db.prepare('UPDATE participants SET scene = ? WHERE id = ? AND scene = ?');
const profileIds = new Map(profiles.map(({ name, id }) => [name, id]));
function combatFor(session, swordState = sword.state(session.participant_id)) {
  return baseAttributes[profileIds.get(session.name)][2] + Number(swordState.status === 'approved');
}

const insertSession = db.prepare('INSERT INTO sessions VALUES (?, ?, ?)');
const deleteSession = db.prepare('DELETE FROM sessions WHERE token_hash = ?');
const pruneSessions = db.prepare('DELETE FROM sessions WHERE expires_at <= ?');

function sessionHash(req) {
  const cookie = req.headers.cookie?.split(';').map((value) => value.trim())
    .find((value) => value.startsWith(cookieName + '='));
  return cookie ? digest(cookie.slice(cookieName.length + 1)) : '';
}

function authenticate(req, res, participantId) {
  const token = randomBytes(32).toString('hex');
  db.transaction(() => {
    pruneSessions.run(Date.now());
    deleteSession.run(sessionHash(req));
    insertSession.run(digest(token), participantId, Date.now() + maxAge);
  })();
  res.cookie(cookieName, token, { ...cookieOptions, maxAge });
  res.sendStatus(204);
}

api.post('/login/teacher', (req, res) => {
  const guess = req.body?.password;
  if (typeof guess !== 'string' || !timingSafeEqual(Buffer.from(digest(guess), 'hex'), teacherHash)) {
    return res.status(401).json({ error: 'Senha inválida.' });
  }
  authenticate(req, res, null);
});

api.post('/login/student', (req, res) => {
  const code = req.body?.code;
  const student = typeof code === 'string' && findParticipant.get(code.trim().toUpperCase());
  if (!student) return res.status(401).json({ error: 'Invalid access code.' });
  authenticate(req, res, student.id);
});

api.post('/logout', (req, res) => {
  deleteSession.run(sessionHash(req));
  res.clearCookie(cookieName, cookieOptions).sendStatus(204);
});

api.use((req, _res, next) => {
  req.session = findSession.get(sessionHash(req), Date.now());
  next();
});

function studentSession(session) {
  return {
    role: 'student',
    name: session.name,
    profileId: profileIds.get(session.name),
    classroom: session.class_name,
    scene: session.scene,
    combat: combatFor(session),
  };
}

api.get('/session', (req, res) => {
  const session = req.session;
  if (!session) return res.status(401).json({ error: 'Session required.' });
  if (session.participant_id === null) return res.json({ role: 'teacher' });
  res.json(studentSession(session));
});

api.post('/student/advance', (req, res) => {
  const session = req.session;
  if (!session) return res.status(401).json({ error: 'Session required.' });
  if (session.participant_id === null) {
    return res.status(403).json({ error: 'Student access required.' });
  }
  const next = nextScene(session.scene);
  if (req.body?.scene !== session.scene || !next) {
    return res.status(409).json({ error: 'This scene cannot be advanced. Refresh to resume.' });
  }
  const result = advanceScene.run(next, session.participant_id, session.scene);
  if (result.changes !== 1) {
    return res.status(409).json({ error: 'Your scene changed. Refresh to resume.' });
  }
  res.json({ scene: next });
});

const swordApi = express.Router();
swordApi.use((req, res, next) => {
  if (!req.session) return res.status(401).json({ error: 'Session required.' });
  if (req.session.participant_id === null) {
    return res.status(403).json({ error: 'Student access required.' });
  }
  next();
});
const swordConflict = (res) => res.status(409).json({ error: 'This action is no longer available. Refresh to resume.' });
function sendSwordState(req, res) {
  const state = sword.state(req.session.participant_id);
  res.json({ ...state, combat: combatFor(req.session, state) });
}
swordApi.post('/open', (req, res) => {
  if (!sword.open(req.session.participant_id)) return swordConflict(res);
  res.json(studentSession({ ...req.session, scene: 'sword' }));
});
swordApi.post('/leave', (req, res) => {
  if (!sword.leave(req.session.participant_id)) return swordConflict(res);
  res.json(studentSession({ ...req.session, scene: 'training-room' }));
});
swordApi.get('/', (req, res) => {
  if (req.session.scene !== 'sword') return swordConflict(res);
  sendSwordState(req, res);
});
swordApi.post('/choice', (req, res) => {
  const choice = req.body?.choice;
  if (choice !== 'fight' && choice !== 'escape') return res.status(400).json({ error: 'Invalid choice.' });
  if (!sword.choose(req.session.participant_id, choice)) return swordConflict(res);
  sendSwordState(req, res);
});
swordApi.post('/submit', (req, res) => {
  const { attemptId, submission, answers } = req.body ?? {};
  if (!Number.isSafeInteger(attemptId) || !validSwordSubmission(submission, answers)) {
    return res.status(400).json({ error: 'Check your answers and try again.' });
  }
  if (!sword.submit(req.session.participant_id, attemptId, submission, answers.map((answer) => answer.trim()))) {
    return swordConflict(res);
  }
  sendSwordState(req, res);
});
api.use('/student/sword', swordApi);

const admin = express.Router();
admin.use((req, res, next) => {
  if (!req.session) return res.status(401).json({ error: 'Entre como professora.' });
  if (req.session.participant_id !== null) {
    return res.status(403).json({ error: 'Acesso exclusivo da professora.' });
  }
  next();
});
admin.get('/classes', (_req, res) => res.json(classrooms.list()));
admin.get('/classes/:id', (req, res) => {
  const classroom = classrooms.get(req.params.id);
  if (!classroom) return res.status(404).json({ error: 'Turma não encontrada.' });
  res.json(classroom);
});
admin.post('/classes', (req, res) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  if (!name || name.length > 100) {
    return res.status(400).json({ error: 'Informe um nome de até 100 caracteres.' });
  }
  res.status(201).json(classrooms.create(name));
});
admin.get('/classes/:id/sword', (req, res) => {
  res.json(sword.waiting(req.params.id));
});
admin.post('/classes/:id/sword/:attemptId', (req, res) => {
  const action = req.body?.action;
  if (!['written', 'oral', 'return'].includes(action)) {
    return res.status(400).json({ error: 'Selecione uma ação de revisão válida.' });
  }
  if (!sword.review(req.params.id, req.params.attemptId, action)) {
    return res.status(409).json({ error: 'O envio já foi revisado ou esta ação não se aplica.' });
  }
  res.sendStatus(204);
});
api.use('/admin', admin);
api.use((_req, res) => res.status(404).json({ error: 'Endpoint not found.' }));
app.use('/api', api);

if (process.argv.includes('--dev')) {
  const { createServer } = await import('vite');
  const vite = await createServer({
    publicDir: false,
    server: {
      middlewareMode: true,
      fs: { allow: ['src', 'index.html', 'node_modules', 'package.json'].map((path) => resolve(path)) },
    },
    appType: 'spa',
  });
  app.use(vite.middlewares);
} else {
  app.use(express.static(resolve('dist')));
  app.get(['/','/professora'], (_req, res) => res.sendFile(resolve('dist/index.html')));
}

const host = process.env.HOST || '127.0.0.1';
const port = Number(process.env.PORT || 3000);
const server = app.listen(port, host, () => {
  console.log(`HTTP listening on http://${host}:${server.address().port}`);
});

import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import express from 'express';
import { classStore, openDatabase } from './db.mjs';
import { nextScene, profiles, trainingExitScene } from './progression.mjs';
import { isCompleted, stationRules, stationStore, validSubmission } from './stations.mjs';

const baseAttributes = JSON.parse(readFileSync(new URL('../src/tribute-attributes.json', import.meta.url), 'utf8'));

const password = process.env.TEACHER_PASSWORD;
if (!password) throw new Error('Defina TEACHER_PASSWORD no ambiente ou em .env.');

const db = openDatabase(process.env.DATABASE_PATH || 'data/class.sqlite');
const classrooms = classStore(db);
const stations = new Map(Object.entries(stationRules).map(([id, rule]) => [id, { id, ...rule, ...stationStore(db, id) }]));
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
  SELECT s.participant_id, p.name, p.scene, p.profile_id AS profileId, c.name AS class_name
  FROM sessions s
  LEFT JOIN participants p ON p.id = s.participant_id
  LEFT JOIN classes c ON c.id = p.class_id
  WHERE s.token_hash = ? AND s.expires_at > ?
`);
const advanceScene = db.prepare('UPDATE participants SET scene = ? WHERE id = ? AND scene = ?');
const findAmpertChoice = db.prepare('SELECT choice FROM ampert_choices WHERE participant_id = ?').pluck();
const insertAmpertChoice = db.prepare('INSERT INTO ampert_choices VALUES (?, ?)');
const chooseAmpert = db.transaction((participantId, choice) => {
  if (advanceScene.run('ampert-pause', participantId, 'ampert').changes !== 1) return false;
  insertAmpertChoice.run(participantId, choice);
  return true;
});
const profileById = new Map(profiles.map((profile) => [profile.id, profile]));
const profileByDistrict = new Map(profiles.map((profile) => [profile.district, profile]));
const attemptOwner = db.prepare(`
  SELECT p.profile_id FROM station_attempts a JOIN participants p ON p.id = a.participant_id
  WHERE a.id = ? AND p.class_id = ? AND a.station = ?
`).pluck();
function stationProgress(session) {
  const attributes = baseAttributes[session.profileId];
  const progress = { combat: attributes[2], camouflage: attributes[4], completedStations: [] };
  for (const station of stations.values()) {
    const { status } = station.state(session.participant_id);
    if (status === 'approved') progress[station.reward] += 1;
    if (station.id === profileById.get(session.profileId).station && isCompleted(status)) progress.completedStations.push(station.id);
  }
  return progress;
}

const insertSession = db.prepare('INSERT INTO sessions VALUES (?, ?, ?)');
const deleteSession = db.prepare('DELETE FROM sessions WHERE token_hash = ?');
const pruneSessions = db.prepare('DELETE FROM sessions WHERE expires_at <= ?');

function sessionHash(req) {
  const cookie = req.headers.cookie?.split(';').map((value) => value.trim())
    .find((value) => value.startsWith(cookieName + '='));
  return cookie ? digest(cookie.slice(cookieName.length + 1)) : '';
}

function createSession(req, participantId) {
  const token = randomBytes(32).toString('hex');
  db.transaction(() => {
    pruneSessions.run(Date.now());
    deleteSession.run(sessionHash(req));
    insertSession.run(digest(token), participantId, Date.now() + maxAge);
  })();
  return token;
}

function authenticate(req, res, participantId) {
  res.cookie(cookieName, createSession(req, participantId), { ...cookieOptions, maxAge });
}

api.post('/login/teacher', (req, res) => {
  const guess = req.body?.password;
  if (typeof guess !== 'string' || !timingSafeEqual(Buffer.from(digest(guess), 'hex'), teacherHash)) {
    return res.status(401).json({ error: 'Senha inválida.' });
  }
  authenticate(req, res, null);
  res.sendStatus(204);
});

api.post('/login/student', (req, res) => {
  const code = req.body?.code;
  const student = typeof code === 'string' && findParticipant.get(code.trim().toUpperCase());
  if (!student) return res.status(401).json({ error: 'Invalid access code.' });
  authenticate(req, res, student.id);
  res.sendStatus(204);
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
    profileId: session.profileId,
    classroom: session.class_name,
    scene: session.scene,
    availableStation: profileById.get(session.profileId).station,
    ...stationProgress(session),
    ampertChoice: findAmpertChoice.get(session.participant_id),
  };
}

const registerStudent = db.transaction((req, joinCode, name, profileId) => {
  const enrollment = classrooms.enroll(joinCode, name, profileId);
  if (enrollment.status !== 'enrolled') return enrollment;
  return { ...enrollment, token: createSession(req, enrollment.id) };
});

api.post('/register/student', (req, res) => {
  if (req.session?.participant_id != null) {
    return res.status(409).json({ error: 'You are already registered. Sign out to register another student.' });
  }
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const joinCode = typeof req.body?.joinCode === 'string' ? req.body.joinCode.trim().toUpperCase() : '';
  const profile = profileByDistrict.get(req.body?.district);
  if (!name || name.length > 100 || !joinCode || !profile) {
    return res.status(400).json({ error: 'Enter your class registration code and name, then choose a district.' });
  }
  const enrollment = registerStudent.immediate(req, joinCode, name, profile.id);
  if (enrollment.status === 'missing') return res.status(404).json({ error: 'Class registration code not found.' });
  if (enrollment.status === 'full') return res.status(409).json({ error: 'This class already has three students.' });
  res.cookie(cookieName, enrollment.token, { ...cookieOptions, maxAge });
  res.status(201).json(studentSession({
    participant_id: enrollment.id, name, profileId: profile.id, class_name: enrollment.classroom, scene: 'intro',
  }));
});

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
  const leavingTraining = session.scene === 'training-room';
  const next = leavingTraining
    ? (findAmpertChoice.get(session.participant_id) ? 'ampert-pause' : trainingExitScene(session.profileId))
    : nextScene(session.scene);
  if (req.body?.scene !== session.scene || !next) {
    return res.status(409).json({ error: 'This scene cannot be advanced. Refresh to resume.' });
  }
  if (leavingTraining && req.body?.confirmPending !== true &&
      stationProgress(session).completedStations.length === 0) {
    return res.status(409).json({ error: 'Confirm leaving with unfinished stations.' });
  }
  const result = advanceScene.run(next, session.participant_id, session.scene);
  if (result.changes !== 1) {
    return res.status(409).json({ error: 'Your scene changed. Refresh to resume.' });
  }
  res.json({ scene: next });
});

api.post('/student/ampert/choice', (req, res) => {
  const session = req.session;
  if (!session) return res.status(401).json({ error: 'Session required.' });
  if (session.participant_id === null) return res.status(403).json({ error: 'Student access required.' });
  const choice = req.body?.choice;
  if (choice !== 'accept' && choice !== 'decline') {
    return res.status(400).json({ error: 'Invalid choice.' });
  }
  if (trainingExitScene(session.profileId) !== 'ampert' ||
      !chooseAmpert.immediate(session.participant_id, choice)) {
    return res.status(409).json({ error: 'This invitation is no longer available. Refresh to resume.' });
  }
  res.json(studentSession({ ...session, scene: 'ampert-pause' }));
});

const stationApi = express.Router({ mergeParams: true });
stationApi.use((req, res, next) => {
  if (!req.session) return res.status(401).json({ error: 'Session required.' });
  if (req.session.participant_id === null) {
    return res.status(403).json({ error: 'Student access required.' });
  }
  req.station = stations.get(req.params.station);
  if (!req.station) return res.status(404).json({ error: 'Station not found.' });
  if (req.station.id !== profileById.get(req.session.profileId).station) {
    return res.status(403).json({ error: 'This station is reserved for another district.' });
  }
  next();
});
const stationConflict = (res) => res.status(409).json({ error: 'This action is no longer available. Refresh to resume.' });
function sendStationState(req, res) {
  const state = req.station.state(req.session.participant_id);
  res.json({ ...state, ...stationProgress(req.session), materialPending: req.station.materialPending });
}
stationApi.post('/open', (req, res) => {
  if (!req.station.open(req.session.participant_id)) return stationConflict(res);
  res.json(studentSession({ ...req.session, scene: req.station.id }));
});
stationApi.post('/leave', (req, res) => {
  if (!req.station.leave(req.session.participant_id)) return stationConflict(res);
  res.json(studentSession({ ...req.session, scene: 'training-room' }));
});
stationApi.get('/', (req, res) => {
  if (req.session.scene !== req.station.id) return stationConflict(res);
  sendStationState(req, res);
});
stationApi.post('/choice', (req, res) => {
  const choice = req.body?.choice;
  if (choice !== 'fight' && choice !== 'escape') return res.status(400).json({ error: 'Invalid choice.' });
  if (!req.station.choose(req.session.participant_id, choice)) return stationConflict(res);
  sendStationState(req, res);
});
stationApi.post('/submit', (req, res) => {
  const { attemptId, submission, answers } = req.body ?? {};
  if (!Number.isSafeInteger(attemptId) || !validSubmission(submission, answers, req.station.materialPending)) {
    return res.status(400).json({ error: 'Check your answers and try again.' });
  }
  if (!req.station.submit(req.session.participant_id, attemptId, submission, answers.map((answer) => answer.trim()))) {
    return stationConflict(res);
  }
  sendStationState(req, res);
});
api.use('/student/:station', stationApi);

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
admin.delete('/classes/:id', (req, res) => {
  if (!classrooms.remove(req.params.id)) return res.status(404).json({ error: 'Turma não encontrada.' });
  res.sendStatus(204);
});
admin.post('/classes', (req, res) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  if (!name || name.length > 100) {
    return res.status(400).json({ error: 'Informe um nome de até 100 caracteres.' });
  }
  res.status(201).json(classrooms.create(name));
});
const eligibleReviews = (station, classId) =>
  station.waiting(classId).filter(({ profileId }) => profileById.get(profileId).station === station.id);
const classroomDashboard = db.transaction((id) => {
  const classroom = classrooms.get(id, { includeScene: true });
  if (!classroom) return undefined;
  return {
    ...classroom,
    participants: classroom.participants.map((participant) => {
      const { combat, camouflage } = stationProgress({ profileId: participant.profileId, participant_id: participant.id });
      const attributes = [...baseAttributes[participant.profileId]];
      attributes[2] = combat;
      attributes[4] = camouflage;
      const encounters = [...stations.values()].flatMap((station) => {
        const available = station.id === profileById.get(participant.profileId).station;
        const history = station.history(participant.id);
        return available || history.length ? [{
          station: station.id, available, ...station.state(participant.id), history,
        }] : [];
      });
      return { ...participant, district: profileById.get(participant.profileId).district, attributes, encounters };
    }),
    pending: [...stations.values()].flatMap((station) => eligibleReviews(station, id).map((item) => ({
      ...item, station: station.id, answerKey: station.answerKey, materialPending: station.materialPending,
    }))).sort((first, second) => first.id - second.id),
  };
});
admin.get('/classes/:id/dashboard', (req, res) => {
  const dashboard = classroomDashboard(req.params.id);
  if (!dashboard) return res.status(404).json({ error: 'Turma não encontrada.' });
  res.json(dashboard);
});
admin.get('/classes/:id/:station', (req, res) => {
  const station = stations.get(req.params.station);
  if (!station) return res.status(404).json({ error: 'Estação não encontrada.' });
  res.json(eligibleReviews(station, req.params.id).map((item) => ({
    ...item, answerKey: station.answerKey, materialPending: station.materialPending,
  })));
});
admin.post('/classes/:id/:station/:attemptId', (req, res) => {
  const action = req.body?.action;
  if (!['written', 'oral', 'return', 'reopen'].includes(action)) {
    return res.status(400).json({ error: 'Selecione uma ação de revisão válida.' });
  }
  const station = stations.get(req.params.station);
  if (!station) return res.status(404).json({ error: 'Estação não encontrada.' });
  const attemptId = Number(req.params.attemptId);
  const owner = Number.isSafeInteger(attemptId) && attemptId > 0
    ? attemptOwner.get(attemptId, req.params.id, station.id) : undefined;
  const changed = owner && profileById.get(owner).station === station.id && (action === 'reopen'
    ? station.reopen(req.params.id, attemptId)
    : station.review(req.params.id, attemptId, action));
  if (!changed) {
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
const server = app.listen(port, host, (error) => {
  if (error) {
    console.error(`Não foi possível iniciar o servidor em ${host}:${port}. ${error.message}`);
    process.exitCode = 1;
    return;
  }
  console.log(`HTTP listening on http://${host}:${server.address().port}`);
});

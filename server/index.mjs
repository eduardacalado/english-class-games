import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import express from 'express';
import { classStore, openDatabase } from './infrastructure/class-store.mjs';
import { profiles } from './domain/progression.mjs';
import { stationRules } from './domain/station-rules.mjs';
import { stationStore } from './infrastructure/station-store.mjs';
import { studentProgress } from './application/student-progress.mjs';
import { mountStudentRoutes } from './http/student-routes.mjs';
import { mountStationRoutes } from './http/station-routes.mjs';
import { mountAdminRoutes } from './http/admin-routes.mjs';
import { gameStore } from './infrastructure/game-store.mjs';
import { mountSessionRoutes } from './http/session-routes.mjs';
import { studentActions } from './application/student-actions.mjs';

const baseAttributes = JSON.parse(readFileSync(new URL('../shared/tribute-attributes.json', import.meta.url), 'utf8'));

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

const profileById = new Map(profiles.map((profile) => [profile.id, profile]));
const profileByDistrict = new Map(profiles.map((profile) => [profile.district, profile]));
const store = gameStore(db);
const session = mountSessionRoutes(api, { store, password, secure: process.env.COOKIE_SECURE === 'true' });
const progress = studentProgress({ baseAttributes, stations, profileById, findAmpertChoice: store.findAmpertChoice, findInterview: store.findInterview });
const actions = studentActions({ store, classrooms, profileById, createSession: session.createSession, ...progress });
mountStudentRoutes(api, { ...progress, ...actions, ...session, profileByDistrict });
mountStationRoutes(api, { ...progress, stations, profileById });
mountAdminRoutes(api, {
  ...progress, classrooms, stations, profileById, baseAttributes,
  attemptOwner: store.attemptOwner, readSnapshot: store.readSnapshot,
});
api.use((_req, res) => res.status(404).json({ error: 'Endpoint not found.' }));
app.use('/api', api);

if (process.argv.includes('--dev')) {
  const { createServer } = await import('vite');
  const vite = await createServer({
    publicDir: false,
    server: {
      middlewareMode: true,
      allowedHosts: ['5d3a-2804-2c14-39-8580-c846-2713-378e-cd0c.ngrok-free.app'],
      fs: { allow: ['src', 'shared', 'index.html', 'node_modules', 'package.json'].map((path) => resolve(path)) },
    },
    appType: 'spa',
  });
  app.use(vite.middlewares);
} else {
  app.use(express.static(resolve('dist')));
  app.get(['/', '/professora'], (_req, res) => res.sendFile(resolve('dist/index.html')));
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

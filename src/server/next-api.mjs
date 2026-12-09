import 'server-only';
import { createGame } from './create-game.mjs';
import { createApi } from './transport/api.mjs';

let api;

export function handleApiRequest(request, path) {
  api ??= createApi(createGame({
    password: process.env.TEACHER_PASSWORD,
    databasePath: process.env.DATABASE_PATH || 'data/class.sqlite',
  }), { secure: process.env.COOKIE_SECURE === 'true' });
  return api(request, path);
}

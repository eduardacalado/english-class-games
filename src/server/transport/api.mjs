import { parseCookie, stringifySetCookie } from 'cookie';
import { sessionAccess, sessionLifetime } from '../application/sessions.mjs';
import { teacherErrorResponse, studentErrorResponse } from './access.mjs';
import { mountSessionRoutes } from './session-routes.mjs';
import { mountProgressRoutes } from './progress-routes.mjs';
import { mountStationRoutes } from './station-routes.mjs';
import { mountAdminRoutes } from './admin-routes.mjs';
import { mountArenaRoutes } from './arena-routes.mjs';
import { json } from './result.mjs';

const cookieName = 'english_class_session';
const bodyLimit = 8 * 1024;

async function readJson(request) {
  if (!request.body || request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') return {};
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let size = 0;
  let text = '';
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > bodyLimit) {
        void reader.cancel().catch(() => {});
        return { error: json({ error: 'Request body too large.' }, 413) };
      }
      text += decoder.decode(value, { stream: true });
    }
    text += decoder.decode();
    if (!text) return {};
    const body = JSON.parse(text);
    if (body === null || typeof body !== 'object') throw new SyntaxError('Expected a JSON object or array');
    return { body };
  } catch {
    return { error: json({ error: 'Invalid JSON.' }, 400) };
  } finally {
    reader.releaseLock();
  }
}

function matchRoute(routes, method, segments) {
  for (const route of routes) {
    if (route.method !== method || route.segments.length !== segments.length) continue;
    const params = Object.create(null);
    const matches = route.segments.every((part, index) => {
      if (!part.startsWith(':')) return part === segments[index].toLowerCase();
      params[part.slice(1)] = segments[index];
      return true;
    });
    if (matches) return { handle: route.handle, params };
  }
}

export function createApi(game, { secure }) {
  const routes = [];
  const register = (method) => (path, handle) => {
    routes.push({ method, segments: path.slice(1).split('/'), handle });
  };
  const api = { get: register('GET'), post: register('POST'), delete: register('DELETE') };
  mountSessionRoutes(api, game);
  mountProgressRoutes(api, game);
  mountArenaRoutes(api, game.arena, game.classrooms);
  mountStationRoutes(api, game);
  mountAdminRoutes(api, game);

  function respond(result, head) {
    const headers = new Headers({ 'Cache-Control': 'no-store' });
    if (result.sessionToken !== undefined) {
      const options = { name: cookieName, httpOnly: true, sameSite: 'strict', secure, path: '/' };
      headers.set('Set-Cookie', result.sessionToken === null
        ? stringifySetCookie({ ...options, value: '', expires: new Date(0) })
        : stringifySetCookie({ ...options, value: result.sessionToken, maxAge: sessionLifetime / 1000,
          expires: new Date(Date.now() + sessionLifetime) }));
    }
    if (result.body !== undefined) headers.set('Content-Type', 'application/json; charset=utf-8');
    return new Response(head || result.body === undefined ? null : JSON.stringify(result.body), {
      status: result.status, headers,
    });
  }

  return async function handleRequest(request, segments) {
    const receivedAt = Date.now();
    const head = request.method === 'HEAD';
    try {
      const { body, error } = await readJson(request);
      if (error) return respond(error, head);
      const token = parseCookie(request.headers.get('cookie') ?? '')[cookieName];
      const sessionHash = game.sessionHash(token);
      const session = game.currentSession(sessionHash);
      const route = matchRoute(routes, head ? 'GET' : request.method, segments);
      if (route) return respond(route.handle({ body, session, sessionHash, receivedAt, params: route.params }), head);
      const prefix = segments[0]?.toLowerCase();
      const accessError = prefix === 'admin' ? teacherErrorResponse(sessionAccess(session, 'teacher'))
        : prefix === 'student' && segments.length > 1 ? studentErrorResponse(game.authorizeStation(session, segments[1]).error) : undefined;
      return respond(accessError ?? json({ error: 'Endpoint not found.' }, 404), head);
    } catch (error) {
      console.error({ error });
      return respond(json({ error: 'Internal server error.' }, 500), head);
    }
  };
}

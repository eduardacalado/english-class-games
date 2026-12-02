import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

export function mountSessionRoutes(api, { store, password, secure }) {
  const digest = (text) => createHash('sha256').update(text).digest('hex');
  const teacherHash = Buffer.from(digest(password), 'hex');
  const cookieName = 'english_class_session';
  const cookieOptions = {
    httpOnly: true,
    sameSite: 'strict',
    secure: secure,
    path: '/',
  };
  const maxAge = 7 * 24 * 60 * 60 * 1000;
  function sessionHash(req) {
    const cookie = req.headers.cookie?.split(';').map((value) => value.trim())
      .find((value) => value.startsWith(cookieName + '='));
    return cookie ? digest(cookie.slice(cookieName.length + 1)) : '';
  }

  function createSession(previousHash, participantId) {
    const token = randomBytes(32).toString('hex');
    store.replaceSession(previousHash, digest(token), participantId, maxAge);
    return token;
  }

  function authenticate(req, res, participantId) {
    res.cookie(cookieName, createSession(sessionHash(req), participantId), { ...cookieOptions, maxAge });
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
    const student = typeof code === 'string' && store.findParticipant(code.trim().toUpperCase());
    if (!student) return res.status(401).json({ error: 'Invalid access code.' });
    authenticate(req, res, student.id);
    res.sendStatus(204);
  });

  api.post('/logout', (req, res) => {
    store.deleteSession(sessionHash(req));
    res.clearCookie(cookieName, cookieOptions).sendStatus(204);
  });

  api.use((req, _res, next) => {
    req.session = store.findSession(sessionHash(req), Date.now());
    next();
  });


  return { cookieName, cookieOptions, maxAge, sessionHash, createSession };
}

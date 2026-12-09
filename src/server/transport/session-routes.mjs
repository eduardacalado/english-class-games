import { json } from './result.mjs';

export function mountSessionRoutes(api, { teacherLogin, studentLogin, logout, enrollStudent, studentSession }) {
  api.post('/login/teacher', ({ sessionHash, body }) => {
    const sessionToken = teacherLogin(sessionHash, body?.password);
    if (!sessionToken) return { status: 401, body: { error: 'Senha inválida.' } };
    return { status: 204, sessionToken };
  });

  api.post('/login/student', ({ sessionHash, body }) => {
    const sessionToken = studentLogin(sessionHash, body?.code);
    if (!sessionToken) return { status: 401, body: { error: 'Invalid access code.' } };
    return { status: 204, sessionToken };
  });

  api.post('/logout', ({ sessionHash }) => {
    logout(sessionHash);
    return { status: 204, sessionToken: null };
  });

  api.post('/register/student', ({ session, sessionHash, body }) => {
    const enrollment = enrollStudent(session, sessionHash, body);
    if (enrollment.status === 'registered') {
      return json({ error: 'You are already registered. Sign out to register another student.' }, 409);
    }
    if (enrollment.status === 'invalid') {
      return json({ error: 'Enter your class registration code and name, then choose a district.' }, 400);
    }
    if (enrollment.status === 'missing') return json({ error: 'Class registration code not found.' }, 404);
    if (enrollment.status === 'full') return json({ error: 'This class already has three students.' }, 409);
    return { status: 201, sessionToken: enrollment.token, body: enrollment.session };
  });

  api.get('/session', ({ session }) => {
    if (!session) return json({ error: 'Session required.' }, 401);
    if (session.participant_id === null) return json({ role: 'teacher' });
    return json(studentSession(session));
  });
}

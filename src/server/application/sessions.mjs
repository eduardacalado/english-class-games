import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

export const sessionLifetime = 7 * 24 * 60 * 60 * 1000;
const digest = (value) => createHash('sha256').update(value).digest('hex');

export function sessions({ store, password, now = Date.now }) {
  const teacherHash = Buffer.from(digest(password), 'hex');
  const sessionHash = (token) => token ? digest(token) : '';

  function createSession(previousHash, participantId) {
    const token = randomBytes(32).toString('hex');
    store.replaceSession(previousHash, digest(token), participantId, sessionLifetime);
    return token;
  }

  function teacherLogin(previousHash, guess) {
    if (typeof guess === 'string' && timingSafeEqual(Buffer.from(digest(guess), 'hex'), teacherHash)) {
      return createSession(previousHash, null);
    }
  }

  function studentLogin(previousHash, code) {
    const student = typeof code === 'string' && store.findParticipant(code.trim().toUpperCase());
    if (student) return createSession(previousHash, student.id);
  }

  function currentSession(hash) {
    return store.findSession(hash, now());
  }

  return { sessionHash, createSession, teacherLogin, studentLogin, currentSession, logout: store.deleteSession };
}

export function sessionAccess(session, expectedRole) {
  if (!session) return 'missing-session';
  const role = session.participant_id === null ? 'teacher' : 'student';
  if (role !== expectedRole) return 'wrong-role';
}

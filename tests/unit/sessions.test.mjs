import { createHash } from 'node:crypto';
import { expect, jest, test } from '@jest/globals';
import { sessions, sessionLifetime, sessionAccess } from '../../src/server/application/sessions.mjs';

test('login replaces the previous session only after authenticating', () => {
  const store = {
    replaceSession: jest.fn(),
    findParticipant: jest.fn((code) => code === 'A-TEST' ? { id: 17 } : undefined),
    findSession: jest.fn(),
    deleteSession: jest.fn(),
  };
  const service = sessions({ store, password: 'class-password', now: () => 12345 });
  expect(service.teacherLogin('old', 'wrong')).toBeUndefined();
  expect(service.studentLogin('old', 'not-a-student')).toBeUndefined();
  expect(store.replaceSession).not.toHaveBeenCalled();

  const teacherToken = service.teacherLogin('old', 'class-password');
  const teacherHash = createHash('sha256').update(teacherToken).digest('hex');
  expect(store.replaceSession).toHaveBeenCalledWith('old', teacherHash, null, sessionLifetime);
  const studentToken = service.studentLogin(teacherHash, ' a-test ');
  const studentHash = service.sessionHash(studentToken);
  expect(store.replaceSession).toHaveBeenLastCalledWith(teacherHash, studentHash, 17, sessionLifetime);
  service.currentSession(studentHash);
  expect(store.findSession).toHaveBeenCalledWith(studentHash, 12345);
  service.logout(studentHash);
  expect(store.deleteSession).toHaveBeenCalledWith(studentHash);
});

test('session permissions distinguish students, teachers and anonymous clients', () => {
  const teacher = { participant_id: null };
  const student = { participant_id: 17 };
  expect(sessionAccess(undefined, 'student')).toBe('missing-session');
  expect(sessionAccess(undefined, 'teacher')).toBe('missing-session');
  expect(sessionAccess(teacher, 'student')).toBe('wrong-role');
  expect(sessionAccess(student, 'teacher')).toBe('wrong-role');
  expect(sessionAccess(student, 'student')).toBeUndefined();
  expect(sessionAccess(teacher, 'teacher')).toBeUndefined();
});

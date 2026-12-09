import assert from 'node:assert/strict';
import { test } from '@jest/globals';
import { studentActions } from '../../src/server/application/student-actions.mjs';

test('impede sair da sala antes da conclusão e resolve a transição de uma sessão desatualizada', () => {
  const session = { participant_id: 7, profileId: 'sthefanie', scene: 'training-room' };
  const updates = [];
  let completedStations = [];
  const { advanceStudent } = studentActions({
    store: {
      writeEnrollment: (operation) => operation,
      findAmpertChoice: () => undefined,
      advanceScene: (...update) => { updates.push(update); return false; },
    },
    stationProgress: () => ({ completedStations }),
  });

  assert.deepEqual(advanceStudent(session, 'training-room'), {
    error: 'Complete your training station before leaving.',
  });
  assert.deepEqual(updates, []);

  completedStations = ['trident'];
  assert.deepEqual(advanceStudent(session, 'training-room'), {
    error: 'Your scene changed. Refresh to resume.',
  });
  assert.deepEqual(updates, [['training-pause', 7, 'training-room']]);
});

test('enrollment normalizes input, uses the selected profile and replaces the session', () => {
  const events = [];
  const { enrollStudent } = studentActions({
    store: { writeEnrollment: (operation) => operation },
    classrooms: { enroll: (...args) => {
      events.push(args);
      return { status: 'enrolled', id: 7, classroom: 'Class A' };
    } },
    profileByDistrict: new Map([[4, { id: 'sthefanie' }]]),
    createSession: (...args) => { events.push(args); return 'student-token'; },
    studentSession: (session) => session,
  });
  const input = { joinCode: ' j-example ', name: ' Joana ', district: 4 };
  assert.deepEqual(enrollStudent({ participant_id: 3 }, '', input), { status: 'registered' });
  assert.deepEqual(enrollStudent(undefined, '', { ...input, district: 1 }), { status: 'invalid' });
  assert.deepEqual(events, []);

  assert.deepEqual(enrollStudent(undefined, 'previous', input), {
    status: 'enrolled',
    token: 'student-token',
    session: { participant_id: 7, name: 'Joana', profileId: 'sthefanie', class_name: 'Class A', scene: 'intro' },
  });
  assert.deepEqual(events, [['J-EXAMPLE', 'Joana', 'sthefanie'], ['previous', 7]]);
});

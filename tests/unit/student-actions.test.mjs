import assert from 'node:assert/strict';
import { test } from 'node:test';
import { studentActions } from '../../server/application/student-actions.mjs';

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

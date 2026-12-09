import { expect, test } from '@jest/globals';
import { stationAccess } from '../../src/server/application/station-access.mjs';

test('a student can only access the station assigned to their profile', () => {
  const axe = { id: 'axe' };
  const authorize = stationAccess({
    stations: new Map([['axe', axe], ['sword', { id: 'sword' }]]),
    profileById: new Map([['kethelem', { station: 'axe' }]]),
  });
  const student = { participant_id: 5, profileId: 'kethelem' };

  expect(authorize(undefined, 'axe').error).toBe('missing-session');
  expect(authorize({ participant_id: null }, 'axe').error).toBe('wrong-role');
  expect(authorize(student, 'missing').error).toBe('missing-station');
  expect(authorize(student, 'sword').error).toBe('wrong-district');
  expect(authorize(student, 'axe')).toEqual({ station: axe });
});

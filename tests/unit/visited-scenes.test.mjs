import { expect, test } from '@jest/globals';
import { inferVisitedScenes } from '../../src/server/domain/visited-scenes.mjs';

test('legacy progress recovers the opening and only the station and branches supported by saved data', () => {
  expect(inferVisitedScenes({ scene: 'profile', profileId: 'wagner', station: 'sword' }))
    .toEqual(['intro', 'district', 'profile']);
  expect(inferVisitedScenes({ scene: 'training-room', profileId: 'kethelem', station: 'axe' }))
    .toEqual(['intro', 'district', 'profile', 'mentor', 'training-room']);
  expect(inferVisitedScenes({
    scene: 'interview-complete', profileId: 'wagner', station: 'sword', attemptedStation: true, ampertChoice: 'decline',
  })).toEqual(['intro', 'district', 'profile', 'mentor', 'training-room', 'sword', 'ampert',
    'ampert-pause', 'interview', 'interview-complete']);
  expect(inferVisitedScenes({
    scene: 'training-room', profileId: 'wagner', station: 'sword', attemptedStation: true, ampertChoice: 'accept',
  })).toEqual(['intro', 'district', 'profile', 'mentor', 'training-room', 'sword', 'ampert', 'ampert-pause']);
});

import { expect, jest, test } from '@jest/globals';
import { stationReviews } from '../../src/server/application/reviews.mjs';

test('reviews only affect attempts assigned to the requested station and class', () => {
  const station = { id: 'axe', review: jest.fn(() => true), reopen: jest.fn(() => true) };
  const stations = new Map([['axe', station]]);
  const profileById = new Map([['mentor', { station: 'axe' }], ['other', { station: 'sword' }]]);
  const attemptOwner = jest.fn((id, classId) => classId === '3' ? (id === 5 ? 'mentor' : 'other') : undefined);
  const { reviewAttempt } = stationReviews({ stations, profileById, attemptOwner });

  expect(reviewAttempt('3', 'axe', '5', 'unknown')).toBe('invalid');
  expect(reviewAttempt('3', 'unknown', '5', 'oral')).toBe('missing');
  expect(reviewAttempt('3', 'axe', '0', 'oral')).toBe('conflict');
  expect(attemptOwner).not.toHaveBeenCalled();
  expect(reviewAttempt('2', 'axe', '5', 'oral')).toBe('conflict');
  expect(reviewAttempt('3', 'axe', '7', 'oral')).toBe('conflict');
  expect(station.review).not.toHaveBeenCalled();

  expect(reviewAttempt('3', 'axe', '5', 'oral')).toBe('updated');
  expect(station.review).toHaveBeenCalledWith('3', 5, 'oral');
  expect(reviewAttempt('3', 'axe', '5', 'reopen')).toBe('updated');
  expect(station.reopen).toHaveBeenCalledWith('3', 5);
  station.review.mockReturnValueOnce(false);
  expect(reviewAttempt('3', 'axe', '5', 'written')).toBe('conflict');
});

import { expect, test } from '@jest/globals';
import { nightScene, resolveNight } from '../../src/server/domain/first-night.mjs';

test.each([
  [{ backpack: 0, escape: 0 }, 1, 'safe'],
  [{ backpack: 0, escape: 0 }, 2, 'safe'],
  [{ backpack: 1, escape: 0 }, 2, 'minor'],
  [{ backpack: 0, escape: 1 }, 2, 'minor'],
  [{ backpack: 1, escape: 1 }, 3, 'major'],
  [{ backpack: 1, escape: 0 }, 3, 'neutral'],
  [{ backpack: 1, escape: 1 }, 2, 'neutral'],
  [undefined, 2, 'neutral'],
])('selects a scene from recorded damage %j and backpack %i', (damage, backpack, scene) => {
  expect(nightScene(damage, backpack)).toBe(scene);
});

test.each([
  ['minor', 'accept', 5, 6, 7, 1, 0, 'Your wound is now well treated.'],
  ['minor', 'accept', 4, 6, 5, -1, 0, "You couldn't treat your wound."],
  ['minor', 'accept', 0, 6, 5, -1, 0, "You couldn't treat your wound."],
  ['minor', 'decline', 5, 6, 5, -1, 0, 'You have an untreated wound.'],
  ['minor', 'decline', 0, 6, 5, -1, 0, 'You have an untreated wound.'],
  ['major', 'accept', 5, 5, 6, 1, 1, 'Your sponsors liked your performance and sent you medicine for your wound.'],
  ['major', 'accept', 4, 5, 4, -1, 0, "The sponsors didn't like your performance."],
  ['major', 'accept', 0, 5, 4, -1, 0, "The sponsors didn't like your performance."],
  ['major', 'decline', 5, 5, 3, -2, 0, 'You have a big untreated wound.'],
  ['major', 'decline', 0, 5, 3, -2, 0, 'You have a big untreated wound.'],
  ['major', 'decline', 5, 1, 0, -1, 0, 'You have a big untreated wound.'],
  ['minor', 'accept', 5, 7, 7, 0, 0, 'Your wound is now well treated.'],
])('resolves %s wound with %s, %i correct and %i life', (scene, choice, correct, startLife, life, lifeChange, sponsorshipGain, message) => {
  expect(resolveNight(scene, choice, correct, startLife)).toEqual({ correct, life, lifeChange, sponsorshipGain, message });
});

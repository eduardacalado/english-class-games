import assert from 'node:assert/strict';
import { test } from '@jest/globals';
import { nextScene, profiles, trainingExitScene } from '../../src/server/domain/progression.mjs';

test('a abertura avança por distrito, ficha e mentor antes da sala', () => {
  const scenes = ['intro', 'district', 'profile', 'mentor', 'training-room'];
  assert.deepEqual(scenes.slice(0, -1).map(nextScene), scenes.slice(1));
});

test('a sala e cenas desconhecidas não avançam pela introdução', () => {
  for (const scene of ['training-room', 'sword', 'constructor', undefined]) {
    assert.equal(nextScene(scene), undefined);
  }
});

test('a saída encaminha somente os perfis previstos e as pausas aguardam continuação', () => {
  assert.equal(trainingExitScene('sthefanie'), 'training-pause');
  assert.equal(trainingExitScene('kethelem'), 'ampert');
  assert.equal(trainingExitScene('wagner'), 'ampert');
  assert.equal(trainingExitScene('constructor'), undefined);
  for (const scene of ['ampert', 'ampert-pause', 'training-pause']) {
    assert.equal(nextScene(scene), undefined);
  }
});

test('cada perfil tem apenas a estação do distrito correspondente', () => {
  assert.deepEqual(profiles.map(({ id, station }) => [id, station]), [
    ['sthefanie', 'trident'], ['kethelem', 'axe'], ['wagner', 'sword'],
  ]);
});

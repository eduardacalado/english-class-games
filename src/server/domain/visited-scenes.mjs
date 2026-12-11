import { trainingExitScene } from './progression.mjs';

const opening = ['intro', 'district', 'profile', 'mentor', 'training-room'];

export function inferVisitedScenes({ scene, profileId, station, attemptedStation, ampertChoice }) {
  const openingIndex = opening.indexOf(scene);
  const visited = openingIndex === -1 ? [...opening] : opening.slice(0, openingIndex + 1);
  if (station && (attemptedStation || station === scene)) visited.push(station);

  if (['ampert', 'ampert-pause', 'training-pause', 'interview', 'interview-complete'].includes(scene) || ampertChoice) {
    const exit = trainingExitScene(profileId);
    if (exit) visited.push(exit);
    if (ampertChoice) visited.push('ampert-pause');
  }
  if (scene === 'interview-complete') visited.push('interview');

  return [...new Set([...visited, scene])];
}

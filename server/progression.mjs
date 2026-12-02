export const profiles = [
  { id: 'sthefanie', name: 'Sthefanie Fernanda' },
  { id: 'kethelem', name: 'Kethelem' },
  { id: 'wagner', name: 'Wagner Lucas' },
];

const nextScenes = new Map([
  ['intro', 'district'],
  ['district', 'profile'],
  ['profile', 'mentor'],
  ['mentor', 'training-room'],
]);

export function trainingExitScene(profileId) {
  if (profileId === 'sthefanie') return 'training-pause';
  if (profileId === 'kethelem' || profileId === 'wagner') return 'ampert';
}

export function nextScene(current) {
  return nextScenes.get(current);
}

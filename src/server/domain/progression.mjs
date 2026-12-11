export const profiles = [
  { id: 'sthefanie', legacyName: 'Sthefanie Fernanda', district: 4, station: 'trident' },
  { id: 'kethelem', legacyName: 'Kethelem', district: 7, station: 'axe' },
  { id: 'wagner', legacyName: 'Wagner Lucas', district: 9, station: 'sword' },
];

const nextScenes = new Map([
  ['interview-complete', 'sponsorship-intro'],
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

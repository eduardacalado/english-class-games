export const arenaQuestionCount = 10;
export const countdownMs = 3000;
export const readyWindowMs = 10000;

const backpacks = {
  1: {
    name: 'Survival',
    items: ['Water bottle (1 liter)', '3 cereal bars', '5-meter rope', 'Lighter', 'Thermal blanket', 'Water purification tablets'],
  },
  2: {
    name: 'Combat and Protection',
    items: ['Survival knife', 'Protective gloves', 'Forearm guards', 'Bandages', 'Antiseptic', 'Small food ration', 'Thermal blanket'],
  },
  3: {
    name: 'Exploration and Strategy',
    items: ['Binoculars', 'Compass', 'Flashlight', 'Illustrated guide to poisonous plants', 'Protective breathing mask', 'Single-use antidote', 'Thermal blanket'],
  },
};

export const backpackIds = [1, 2, 3];

export function backpackFor(backpackId, district) {
  const { name, items } = backpacks[backpackId];
  const inventory = district === 9 ? [...items, 'Sunflower shaped bombs (3)'] : items;
  return { id: backpackId, name, items: inventory };
}

export function scoreEscape(questions, answers) {
  const correct = answers.filter((option, index) => questions[index].correctOption === option).length;
  const escapedSafely = correct >= 8;
  return { correct, escapedSafely };
}

export function arenaLife(slow, escapedSafely) {
  return 7 - Number(Boolean(slow)) - Number(escapedSafely === false);
}

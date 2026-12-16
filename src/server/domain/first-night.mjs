import { maxLife } from './arena.mjs';

export const nightQuestionCount = 5;

const woundOutcomes = {
  minor: {
    success: { message: 'Your wound is now well treated.', lifeChange: 1, sponsorshipGain: 0 },
    failure: { message: "You couldn't treat your wound.", lifeChange: -1, sponsorshipGain: 0 },
    untreated: { message: 'You have an untreated wound.', lifeChange: -1, sponsorshipGain: 0 },
  },
  major: {
    success: {
      message: 'Your sponsors liked your performance and sent you medicine for your wound.',
      lifeChange: 1,
      sponsorshipGain: 1,
    },
    failure: { message: "The sponsors didn't like your performance.", lifeChange: -1, sponsorshipGain: 0 },
    untreated: { message: 'You have a big untreated wound.', lifeChange: -2, sponsorshipGain: 0 },
  },
};

export function nightScene(damage, backpackId) {
  if (!damage) return 'neutral';
  const lostLife = damage.backpack + damage.escape;
  if (lostLife === 0) return 'safe';
  if (lostLife === 1 && backpackId === 2) return 'minor';
  if (lostLife === 2 && backpackId !== 2) return 'major';
  return 'neutral';
}

export function resolveNight(scene, choice, correct, life) {
  const outcome = choice === 'decline' ? 'untreated' : correct === nightQuestionCount ? 'success' : 'failure';
  const { message, lifeChange, sponsorshipGain } = woundOutcomes[scene][outcome];
  const remainingLife = Math.max(0, Math.min(maxLife, life + lifeChange));
  return { message, correct, life: remainingLife, lifeChange: remainingLife - life, sponsorshipGain };
}

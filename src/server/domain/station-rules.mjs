export function validSubmission(submission, answers, materialPending = false) {
  if (!Array.isArray(answers)) return false;
  if (submission === 'oral') return answers.length === 0;
  return !materialPending && submission === 'written' && answers.length === 7 &&
    answers.every((answer) => typeof answer === 'string' && answer.trim().length > 0 && answer.length <= 120);
}

export const stationRules = {
  sword: { reward: 'combat' },
  axe: { reward: 'combat' },
  trident: {
    reward: 'camouflage',
    answerKey: ['Seven', 'Tuesday', 'Thursday', 'Wednesday', 'Saturday and Sunday', 'Thursday', 'Friday'],
  },
};

export function isCompleted(status) {
  return status === 'approved' || status === 'escaped';
}

import { randomInt } from 'node:crypto';
import { drawQuestions, durationMs, questionCount, scoreQuiz } from '../domain/sponsorship.mjs';

export function sponsorshipQuiz({ store, bank, now = Date.now, randomIndex = randomInt }) {
  const quiz = store.transaction((session, action, input, receivedAt) => {
    const id = session.participant_id;
    let attempt = store.get(id);
    if (!attempt && action === 'start' && store.move(id, 'sponsorship-intro', 'sponsorship-quiz')) {
      store.insert(id, now() + durationMs, drawQuestions(bank, randomIndex));
      attempt = store.get(id);
    }
    if (!attempt) return;

    const { answers, questions, deadline, responseTimes } = attempt;
    let { result } = attempt;
    if (result) return { result };

    const time = receivedAt ?? now();
    const acceptsAnswer = action === 'answer' && time < deadline &&
      input?.position === answers.length + 1 && ['A', 'B', 'C', 'D'].includes(input?.option);
    if (acceptsAnswer) {
      answers.push(input.option);
      responseTimes.push(deadline - time);
    }

    if (time >= deadline || answers.length === questionCount) {
      const averageRemainingMs = answers.length === questionCount
        ? responseTimes.reduce((sum, remaining) => sum + remaining, 0) / questionCount
        : 0;
      result = scoreQuiz(questions, answers, averageRemainingMs);
      store.save(id, answers, result, deadline, responseTimes);
      store.move(id, 'sponsorship-quiz', 'sponsorship-result');
      return { result };
    }
    if (acceptsAnswer) {
      const nextDeadline = time + durationMs;
      store.save(id, answers, null, nextDeadline, responseTimes);
      attempt.deadline = nextDeadline;
    }
    const { question, options } = questions[answers.length];
    return { position: answers.length + 1, question, options, remainingMs: Math.max(0, attempt.deadline - now()) };
  });
  return { quiz, sponsorshipFor: (id) => store.get(id)?.result?.sponsorship };
}

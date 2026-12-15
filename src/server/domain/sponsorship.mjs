export const questionCount = 7;
export const durationMs = 15_000;

export function loadQuestions(collection, bank) {
  const questions = bank.categories.flatMap((category) => category.questions.map((question) => ({
    ...question, id: collection + ':' + question.id,
  })));
  if (questions.length < questionCount || questions.length !== bank.totalQuestions ||
      new Set(questions.map(({ id }) => id)).size !== questions.length ||
      questions.some(({ question, options, correctOption, correctAnswer }) =>
        !question?.trim() || Object.keys(options).length !== 4 ||
        !['A', 'B', 'C', 'D'].every((key) => typeof options[key] === 'string' && options[key].trim()) ||
        !Object.hasOwn(options, correctOption) || options[correctOption] !== correctAnswer)) {
    throw new Error('Invalid question bank.');
  }
  return questions;
}

export function drawQuestions(bank, randomIndex, count = questionCount) {
  const pool = [...bank];
  return Array.from({ length: count }, () => pool.splice(randomIndex(pool.length), 1)[0]);
}

export function scoreQuiz(questions, answers, remainingMs) {
  const correct = answers.filter((answer, index) => answer === questions[index].correctOption).length;
  const bonus = answers.length === questionCount ? Math.floor(Math.min(10_000, Math.max(0, remainingMs)) / 2000) : 0;
  const score = Math.max(1, correct + bonus);
  return { correct, bonus, score, sponsorship: score >= 11 ? 2 : score >= 9 ? 1 : 0 };
}

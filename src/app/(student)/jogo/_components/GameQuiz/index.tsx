import { Button } from '@/components/ui';

export const quizCardClass = 'game-quiz-card relative isolate w-full max-w-[47rem] px-[clamp(1.35rem,3.25vw,3.45rem)] py-[clamp(1.2rem,3.2vh,2.75rem)]';

export function QuizProgress({ position, questionCount, seconds }: {
  position: number;
  questionCount: number;
  seconds?: number;
}) {
  return <div className="grid gap-2 text-[#ffd27d] [font-family:Georgia,serif]">
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <p className="m-0 text-[clamp(1rem,2.75vh,1.65rem)] font-bold">Question {position} of {questionCount}</p>
      {seconds !== undefined && <p role="timer" className="m-0 inline-flex items-center gap-2 rounded-full border border-solid border-[#c9913f] px-3 py-1.5 text-[clamp(.85rem,2.3vh,1.25rem)] font-bold">
        <svg className="size-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
          <circle cx="12" cy="12" r="9" /><path d="M12 6v6l4 2" />
        </svg>
        {seconds} seconds remaining
      </p>}
    </div>
    <div aria-hidden="true" className="flex w-full gap-1.5 sm:gap-2.5">
      {Array.from({ length: questionCount }, (_, index) => <span key={index} data-filled={index < position}
        className="h-1.5 min-w-0 flex-1 rounded-full bg-[#272b2a] data-[filled=true]:bg-linear-to-b data-[filled=true]:from-[#ffe4a3] data-[filled=true]:to-[#c2862e] sm:h-2" />)}
    </div>
  </div>;
}

export function QuizAnswers({ options, disabled, onAnswer, compact = false }: {
  options: Record<string, string>;
  disabled: boolean;
  onAnswer: (option: string) => void;
  compact?: boolean;
}) {
  const optionSize = compact
    ? 'text-lg! sm:text-[clamp(1.05rem,3.3vh,1.85rem)]!'
    : 'text-[clamp(1.05rem,3.3vh,1.85rem)]!';
  return <ul className="m-0 grid list-none gap-[clamp(.45rem,1.35vh,.85rem)] p-0">
    {Object.entries(options).map(([option, label], index) => <li key={option}>
      <Button variant="secondary" className={`game-quiz-answer relative isolate w-full justify-start! gap-3 rounded-none! border-0! bg-transparent! px-3! py-[clamp(.48rem,1.3vh,.85rem)]! text-start leading-[1.25]! text-[#f6efe3]! [font-family:Georgia,serif]! sm:gap-5 sm:px-5! ${optionSize}`} disabled={disabled}
        onClick={() => onAnswer(option)}>
        <span aria-hidden="true" className="w-8 shrink-0 border-0 border-e border-solid border-[#c9934c] pe-2 text-center font-bold text-[#f7c36c] sm:w-14 sm:pe-3">{String.fromCharCode(65 + index)}</span>
        <span className="min-w-0 [overflow-wrap:anywhere]">{label}</span>
      </Button>
    </li>)}
  </ul>;
}

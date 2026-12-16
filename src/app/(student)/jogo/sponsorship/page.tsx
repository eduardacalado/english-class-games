'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { Alert, Button } from '@/components/ui';
import { GameScene } from '../_components/GameScene';
import { QuizAnswers, QuizProgress, quizCardClass } from '../_components/GameQuiz';
import { gamePath } from '../_components/gameRoutes';
import { useSponsorshipQuiz } from './useSponsorshipQuiz';

function Quiz({ readOnly }: { readOnly: boolean }) {
  const { state, seconds, busy, error, answer, refresh } = useSponsorshipQuiz(readOnly);
  const position = state && 'position' in state ? state.position : undefined;
  const question = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (position) question.current?.focus(); }, [position]);

  if (readOnly) return <Link href={gamePath('sponsorship-result')}>View quiz result</Link>;
  return <>
    {error && <><Alert>{error}</Alert><Button disabled={busy} onClick={() => void refresh()}>Retry</Button></>}
    {state && 'position' in state && <>
      <QuizProgress position={state.position} questionCount={7} seconds={seconds} />
      <h2 tabIndex={-1} ref={question} className="my-[clamp(.65rem,2.45vh,1.5rem)] text-[clamp(1.25rem,3.7vh,2.1rem)] leading-tight text-balance focus:outline-none!">{state.question}</h2>
      <QuizAnswers options={state.options} disabled={busy || seconds === 0} onAnswer={answer} />
    </>}
  </>;
}

export default function Page() {
  return <GameScene scene="sponsorship-quiz">{({ heading, readOnly }) =>
    <div className={quizCardClass}>
      <div className="mb-[clamp(.85rem,3vh,1.6rem)] [&>h1]:m-0! [&>h1]:text-[clamp(1.95rem,8.3vw,2.65rem)]! sm:[&>h1]:text-[clamp(2.5rem,7vh,4.15rem)]! [&>h1]:text-[#f4e7d1]">
        {heading('Sponsorship quiz')}
      </div>
      <Quiz readOnly={readOnly} />
    </div>
  }</GameScene>;
}

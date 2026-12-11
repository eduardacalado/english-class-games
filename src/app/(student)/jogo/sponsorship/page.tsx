'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { Alert, Button } from '@/components/ui';
import { GameScene } from '../_components/GameScene';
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
      <p role="timer">{seconds} seconds remaining</p>
      <p>Question {state.position} of 7</p>
      <h2 tabIndex={-1} ref={question}>{state.question}</h2>
      <ul>{Object.entries(state.options).map(([key, label]) => <li key={key}>
        <Button disabled={busy || seconds === 0} onClick={() => answer(key)}>{label}</Button>
      </li>)}</ul>
    </>}
  </>;
}

export default function Page() {
  return <GameScene scene="sponsorship-quiz">{({ heading, readOnly }) => <>
    {heading('Sponsorship quiz')}
    <Quiz readOnly={readOnly} />
  </>}</GameScene>;
}

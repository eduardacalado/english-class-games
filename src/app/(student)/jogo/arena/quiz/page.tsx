'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { Alert, Button } from '@/components/ui';
import { answerArenaQuiz } from '@/http/operations';
import { GameScene } from '../../_components/GameScene';
import { gamePath } from '../../_components/gameRoutes';
import { styles } from '../style';
import { useArena } from '../useArena';

function ArenaQuiz() {
  const { arena, busy, loadError, actionError, refresh, submitArenaAction } = useArena();
  const question = useRef<HTMLHeadingElement>(null);
  const phase = arena?.phase;
  const position = arena?.phase === 'quiz' ? arena.position : undefined;
  useEffect(() => {
    if (position !== undefined) question.current?.focus();
  }, [position]);
  useEffect(() => {
    if (phase === 'result') window.location.replace(gamePath('arena-result'));
  }, [phase]);

  return <>
    {loadError && <><Alert>{loadError}</Alert><Button onClick={refresh}>Retry</Button></>}
    {actionError && <Alert>{actionError}</Alert>}
    {!arena && !loadError && <p role="status">Loading…</p>}
    {arena?.phase === 'quiz' && <>
      <p>Question {arena.position} of 10</p>
      <h2 ref={question} tabIndex={-1}>{arena.question}</h2>
      <ul className={styles.answers}>{Object.entries(arena.options).map(([option, label]) => <li key={option}>
        <Button disabled={busy || Boolean(loadError)}
          onClick={() => void submitArenaAction(() => answerArenaQuiz(arena.roundId, arena.position, option))}>{label}</Button>
      </li>)}</ul>
    </>}
  </>;
}

export default function Page() {
  return <GameScene scene="arena-quiz">{({ heading, readOnly }) => <>
    {heading('Cornucopia quiz')}
    {readOnly ? <Link href={gamePath('arena-result')}>View quiz result</Link> : <ArenaQuiz />}
  </>}</GameScene>;
}

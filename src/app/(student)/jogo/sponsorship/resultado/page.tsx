'use client';

import { useState } from 'react';
import { GameScene } from '../../_components/GameScene';
import { gamePath } from '../../_components/gameRoutes';
import { useSponsorshipQuiz } from '../useSponsorshipQuiz';
import { Alert, Button } from '@/components/ui';
import { enterArena } from '@/http/operations';
import { quizCardClass } from '../../_components/GameQuiz';
import { Laurel } from '../_components/Laurel';
import '../sponsorship-stage.css';

const resultIcons = {
  correct: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM12 1v5m0 12v5M1 12h5m12 0h5',
  speed: 'M14 2 4 14h7l-1 8L20 9h-7l1-7Z',
  sponsorship: 'm2 7 3-3 4 2 3-1 3 1 4-2 3 3-3 6-2-1-1 5-6 3-6-6-2-7Zm7-1-3 4 3 2 3-3 5 3m-9 3 4 4m-1-6 4 4',
};

function Result({ readOnly }: { readOnly: boolean }) {
  const { state, error, refresh, busy } = useSponsorshipQuiz(true);
  const [enteringArena, setEnteringArena] = useState(false);
  const [arenaError, setArenaError] = useState('');

  async function joinArena() {
    setEnteringArena(true);
    setArenaError('');
    try {
      await enterArena();
      window.location.assign(gamePath('arena-room'));
    } catch (error) {
      setArenaError(error instanceof Error ? error.message : 'Could not enter the Arena.');
      setEnteringArena(false);
    }
  }

  if (error) return <><Alert>{error}</Alert><Button disabled={busy} onClick={() => void refresh()}>Retry</Button></>;
  if (!state || !('result' in state)) return <p role="status">Loading…</p>;
  const { score, correct, bonus, sponsorship } = state.result;
  const metrics = [
    { name: 'Correct answers', value: `${correct} / 7`, icon: resultIcons.correct },
    { name: 'Speed bonus', value: bonus, icon: resultIcons.speed },
    { name: 'Sponsorship', value: sponsorship, icon: resultIcons.sponsorship },
  ];
  return <>
    <dl className="m-0 grid gap-2 sm:gap-3">
      <div className="mb-[clamp(.75rem,2.7vh,1.75rem)] grid text-center">
        <dt className="z-1 col-start-1 row-start-1 self-start text-lg font-semibold text-foreground sm:text-[clamp(1.55rem,3vh,1.85rem)]">Score</dt>
        <dd className="col-start-1 row-start-1 m-0 flex items-center justify-center gap-3 font-serif text-[clamp(2.5rem,6vw,4.85rem)] leading-none font-bold text-primary tabular-nums sm:gap-6">
          <Laurel className="h-[clamp(4.75rem,13vh,8.5rem)] w-[clamp(1.75rem,5vw,4.25rem)]" />
          <span className="pt-6">{score} / 12</span>
          <Laurel className="h-[clamp(4.75rem,13vh,8.5rem)] w-[clamp(1.75rem,5vw,4.25rem)] -scale-x-100" />
        </dd>
      </div>
      {metrics.map(({ name, value, icon }) => <div key={name}
        className="game-quiz-answer relative isolate grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-3 py-3 text-base font-semibold sm:gap-5 sm:px-7 sm:py-3.5 sm:text-[clamp(1.2rem,2vw,1.7rem)]">
        <dt className="flex items-center gap-3 sm:gap-5">
          <svg aria-hidden="true" className="size-5 shrink-0 text-primary sm:size-9"
            viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
            <path d={icon} />
          </svg>
          {name}
        </dt>
        <dd className="m-0 text-primary tabular-nums">{value}</dd>
      </div>)}
    </dl>
    {!readOnly && <Button className="sponsorship-action game-quiz-answer relative isolate mt-[clamp(.9rem,2.7vh,1.65rem)] min-h-[clamp(3.25rem,9vh,5.15rem)]! w-full rounded-none! border-0! bg-transparent! px-10! text-lg! font-bold text-primary-foreground! sm:text-[clamp(1.4rem,2.35vw,2.15rem)]!"
      disabled={enteringArena} onClick={() => void joinArena()}>
      Enter the Arena
      <span aria-hidden="true" className="absolute end-4 text-[1.45em] leading-none sm:end-7">→</span>
    </Button>}
    {arenaError && <Alert>{arenaError}</Alert>}
  </>;
}

export default function Page() {
  return <GameScene scene="sponsorship-result" inlineReadOnlyNotice>{({ heading, readOnly, readOnlyNotice }) =>
    <div className={`${quizCardClass} max-w-[48rem] [@media(max-width:640px)]:px-4 [@media(min-width:641px)]:w-[53%]`}>
      <div className="mb-[clamp(1rem,4vh,2.5rem)] text-center [&>h1]:m-0! [&>h1]:text-[clamp(2rem,3.85vw,4.05rem)]! [&>h1]:text-balance [&>h1]:outline-none!">
        {heading('Sponsorship result')}
      </div>
      {readOnlyNotice && <div className="mb-5 text-center">{readOnlyNotice}</div>}
      <Result readOnly={readOnly} />
    </div>
  }</GameScene>;
}

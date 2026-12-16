'use client';

import { useEffect, useRef, useState } from 'react';
import { Alert, Button } from '@/components/ui';
import type { NightChoice } from '@/http/contracts';
import { answerFirstNight, chooseFirstNight, completeFirstNight } from '@/http/operations';
import { GameScene } from '../../_components/GameScene';
import { gamePath } from '../../_components/gameRoutes';
import { QuizAnswers, QuizProgress, quizCardClass } from '../../_components/GameQuiz';
import { useFirstNight } from './useFirstNight';

const nightOptionClass = 'w-full justify-start! border-[#ac7943]! bg-[#141b1a]! text-start text-[#f4e7d1]! aria-pressed:border-[#f4c67b]! aria-pressed:bg-[#483420]!';

function lifeEffect(life: number) {
  const sign = life > 0 ? '+' : '−';
  const amount = Math.abs(life);
  const unit = amount === 1 ? 'Life' : 'Lives';
  return `${sign}${amount} ${unit}`;
}

function FirstNight({ readOnly }: { readOnly: boolean }) {
  const { night, busy, error, submit, refresh } = useFirstNight();
  const [choice, setChoice] = useState<NightChoice>();
  const stageHeading = useRef<HTMLHeadingElement>(null);
  const phase = night?.phase;
  const position = night?.phase === 'quiz' ? night.position : undefined;

  useEffect(() => {
    if (phase === 'quiz' || phase === 'result') stageHeading.current?.focus();
  }, [phase, position]);

  function continueGame(roundId: number) {
    return submit(async () => {
      const { scene } = await completeFirstNight(roundId);
      window.location.assign(gamePath(scene));
    });
  }

  const minor = night?.scene === 'minor';
  const controlsDisabled = busy || Boolean(error) || readOnly;
  const eliminated = night?.life === 0;
  const loss = minor ? '1 Life' : '2 Lives';

  return <div className="grid content-start gap-[clamp(.75rem,2.2vh,1.6rem)] [&>p]:m-0!">
    {error && <div className="grid justify-items-start gap-2">
      <Alert>{error}</Alert>
      <Button type="button" disabled={busy} onClick={refresh}>Retry</Button>
    </div>}
    {!night && !error && <p role="status">Loading…</p>}
    {night?.phase === 'transition' && <>
      <p className="m-0 text-[clamp(1.15rem,2.4vw,1.8rem)] leading-snug text-[#f4e7d1]">{night.scene === 'safe' ? 'You made it out safely. Night falls.' : 'Night falls.'}</p>
      {eliminated && <p role="status">You have been eliminated.</p>}
      {!readOnly && <Button disabled={controlsDisabled} onClick={() => void continueGame(night.roundId)}>Continue</Button>}
    </>}
    {night?.phase === 'decision' && <>
      <p className="m-0 text-[clamp(1.15rem,2.4vw,1.8rem)] leading-snug text-[#f4e7d1]" id="night-wound">{minor
        ? 'You have a small wound. Do you want to use your bandages and antiseptic?'
        : 'You have a big wound. Do you want to try for a sponsor gift?'}</p>
      <p>You’ll answer five questions either way.</p>
      <div className="grid gap-2 sm:grid-cols-2" role="group" aria-labelledby="night-wound">
        <Button variant="secondary" className={nightOptionClass} aria-pressed={choice === 'accept'} disabled={controlsDisabled}
          onClick={() => setChoice('accept')}>{minor ? 'Use bandages and antiseptic' : 'Ask for a sponsor gift'}</Button>
        <Button variant="secondary" className={nightOptionClass} aria-pressed={choice === 'decline'} disabled={controlsDisabled}
          onClick={() => setChoice('decline')}>Leave it untreated</Button>
      </div>
      <div className="grid justify-items-start gap-2">
        <p className="min-h-[1.5em] text-[#e3c798]" aria-live="polite">{choice === 'accept' ? 'Get all five right to succeed.'
          : choice === 'decline' ? `You’ll lose ${loss} after the questions.` : ''}</p>
        <Button disabled={controlsDisabled || !choice} onClick={() => {
          if (choice) void submit(() => chooseFirstNight(night.roundId, choice));
        }}>Start questions</Button>
      </div>
    </>}
    {night?.phase === 'quiz' && <>
      <QuizProgress position={night.position} questionCount={5} />
      <h2 ref={stageHeading} tabIndex={-1} className="m-0 text-[clamp(1.25rem,3.7vh,2.1rem)] leading-tight text-balance focus:outline-none!">{night.question}</h2>
      <QuizAnswers options={night.options} disabled={controlsDisabled}
        onAnswer={(option) => void submit(() => answerFirstNight(night.roundId, night.position, option))} />
      <p className="min-h-[1.2em] text-sm text-[#e3c798] empty:hidden" role="status">{night.previousCorrect === true ? 'Previous answer: correct.'
        : night.previousCorrect === false ? 'Previous answer: incorrect.' : ''}</p>
    </>}
    {night?.phase === 'result' && <>
      <p className="font-semibold text-[#f4c67b]">Correct answers · {night.correct} / 5</p>
      <h2 className="m-0 text-[clamp(1.15rem,2.4vw,1.8rem)] leading-snug text-[#f4e7d1]" ref={stageHeading} tabIndex={-1}>{night.message}</h2>
      {(night.lifeChange !== 0 || night.sponsorshipGain > 0) && <ul className="m-0 flex list-none flex-wrap gap-2 p-0 [&>li]:rounded-sm [&>li]:border [&>li]:border-solid [&>li]:border-current [&>li]:px-2.5 [&>li]:py-1 [&>li]:font-bold [&>li[data-effect=gain]]:text-[#c5edd2] [&>li[data-effect=loss]]:text-[#ffc6c6]">
        {night.lifeChange !== 0 && <li data-effect={night.lifeChange < 0 ? 'loss' : 'gain'}>{lifeEffect(night.lifeChange)}</li>}
        {night.sponsorshipGain > 0 && <li data-effect="gain">+{night.sponsorshipGain} Sponsorship</li>}
      </ul>}
      {eliminated && <p role="status">You have been eliminated.</p>}
      {!readOnly && <Button disabled={controlsDisabled} onClick={() => void continueGame(night.roundId)}>Continue</Button>}
    </>}
  </div>;
}

export default function Page() {
  return <GameScene scene="arena-night">{({ heading, readOnly }) =>
    <div className={quizCardClass}>
      <div className="mb-[clamp(.85rem,3vh,1.65rem)] [&>h1]:m-0! [&>h1]:text-[clamp(1.95rem,8.3vw,2.65rem)]! sm:[&>h1]:text-[clamp(2.5rem,7vh,4.15rem)]! [&>h1]:text-[#f4e7d1]">
        {heading('The First Night')}
      </div>
      <FirstNight readOnly={readOnly} />
    </div>
  }</GameScene>;
}

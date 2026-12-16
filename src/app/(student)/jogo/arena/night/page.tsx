'use client';

import { useEffect, useRef, useState } from 'react';
import { Alert, Button } from '@/components/ui';
import type { NightChoice } from '@/http/contracts';
import { answerFirstNight, chooseFirstNight, completeFirstNight } from '@/http/operations';
import { GameScene } from '../../_components/GameScene';
import { gamePath } from '../../_components/gameRoutes';
import { styles } from './style';
import { useFirstNight } from './useFirstNight';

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

  return <div className={styles.stage}>
    {error && <div className={styles.retry}>
      <Alert>{error}</Alert>
      <Button type="button" disabled={busy} onClick={refresh}>Retry</Button>
    </div>}
    {!night && !error && <p role="status">Loading…</p>}
    {night?.phase === 'transition' && <>
      <p className={styles.lead}>{night.scene === 'safe' ? 'You made it out safely. Night falls.' : 'Night falls.'}</p>
      {eliminated && <p role="status">You have been eliminated.</p>}
      {!readOnly && <Button disabled={controlsDisabled} onClick={() => void continueGame(night.roundId)}>Continue</Button>}
    </>}
    {night?.phase === 'decision' && <>
      <p className={styles.lead} id="night-wound">{minor
        ? 'You have a small wound. Do you want to use your bandages and antiseptic?'
        : 'You have a big wound. Do you want to try for a sponsor gift?'}</p>
      <p>You’ll answer five questions either way.</p>
      <div className={styles.choices} role="group" aria-labelledby="night-wound">
        <Button variant="secondary" className={styles.option} aria-pressed={choice === 'accept'} disabled={controlsDisabled}
          onClick={() => setChoice('accept')}>{minor ? 'Use bandages and antiseptic' : 'Ask for a sponsor gift'}</Button>
        <Button variant="secondary" className={styles.option} aria-pressed={choice === 'decline'} disabled={controlsDisabled}
          onClick={() => setChoice('decline')}>Leave it untreated</Button>
      </div>
      <div className={styles.confirm}>
        <p className={styles.guidance} aria-live="polite">{choice === 'accept' ? 'Get all five right to succeed.'
          : choice === 'decline' ? `You’ll lose ${loss} after the questions.` : ''}</p>
        <Button disabled={controlsDisabled || !choice} onClick={() => {
          if (choice) void submit(() => chooseFirstNight(night.roundId, choice));
        }}>Start questions</Button>
      </div>
    </>}
    {night?.phase === 'quiz' && <>
      <p className={styles.progress}>Question {night.position} of 5</p>
      <h2 ref={stageHeading} tabIndex={-1}>{night.question}</h2>
      <ul className={styles.answers}>{Object.entries(night.options).map(([option, label]) => <li key={option}>
        <Button variant="secondary" className={styles.option} disabled={controlsDisabled}
          onClick={() => void submit(() => answerFirstNight(night.roundId, night.position, option))}>{label}</Button>
      </li>)}</ul>
      <p className={styles.feedback} role="status">{night.previousCorrect === true ? 'Previous answer: correct.'
        : night.previousCorrect === false ? 'Previous answer: incorrect.' : ''}</p>
    </>}
    {night?.phase === 'result' && <>
      <p className={styles.progress}>Correct answers · {night.correct} / 5</p>
      <h2 className={styles.lead} ref={stageHeading} tabIndex={-1}>{night.message}</h2>
      {(night.lifeChange !== 0 || night.sponsorshipGain > 0) && <ul className={styles.effects}>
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
    <div className={styles.content}>
      {heading('The First Night')}
      <FirstNight readOnly={readOnly} />
    </div>
  }</GameScene>;
}

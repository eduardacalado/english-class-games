'use client';

import { useState } from 'react';
import { GameScene } from '../../_components/GameScene';
import { gamePath } from '../../_components/gameRoutes';
import { useSponsorshipQuiz } from '../useSponsorshipQuiz';
import { Alert, Button } from '@/components/ui';
import { enterArena } from '@/http/operations';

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
  return <><dl>
    <dt>Score</dt><dd>{score} / 12</dd>
    <dt>Correct answers</dt><dd>{correct} / 7</dd>
    <dt>Speed bonus</dt><dd>{bonus}</dd>
    <dt>Sponsorship</dt><dd>{sponsorship}</dd>
  </dl>
    {!readOnly && <Button disabled={enteringArena} onClick={() => void joinArena()}>Enter the Arena</Button>}
    {arenaError && <Alert>{arenaError}</Alert>}
  </>;
}

export default function Page() {
  return <GameScene scene="sponsorship-result">{({ heading, readOnly }) => <>
    {heading('Sponsorship result')}
    <Result readOnly={readOnly} />
  </>}</GameScene>;
}

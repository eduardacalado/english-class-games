'use client';

import { Alert, Button } from '@/components/ui';
import { enterFirstNight } from '@/http/operations';
import { LifeChange } from '../../_components/GameHud';
import { GameScene } from '../../_components/GameScene';
import { gamePath } from '../../_components/gameRoutes';
import { useArena } from '../useArena';
import { useRef, useState } from 'react';

function ArenaResult({ readOnly }: { readOnly: boolean }) {
  const { arena, loadError, refresh } = useArena();
  const entering = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (loadError) return <><Alert>{loadError}</Alert><Button onClick={refresh}>Retry</Button></>;
  if (arena?.phase !== 'result') return <p role="status">Loading…</p>;
  const escapeDamage = arena.damage?.escape ?? Number(!arena.escapedSafely);

  async function enterNight(roundId: number) {
    if (entering.current) return;
    entering.current = true;
    setBusy(true);
    setError('');
    try {
      await enterFirstNight(roundId);
      window.location.assign(gamePath('arena-night'));
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Connection failed.');
      entering.current = false;
      setBusy(false);
    }
  }

  return <>
    <p role="status">
      {arena.escapedSafely ? 'You got out of the cornucopia safely' : 'Someone hit you while you ran.'}
      {escapeDamage > 0 && <> <LifeChange change={-escapeDamage} /></>}
    </p>
    <dl><dt>Correct answers</dt><dd>{arena.correct} / 10</dd><dt>Life</dt><dd>{arena.life}</dd></dl>
    {error && <Alert>{error}</Alert>}
    {!readOnly && <Button disabled={busy} onClick={() => void enterNight(arena.roundId)}>Continue</Button>}
  </>;
}

export default function Page() {
  return <GameScene scene="arena-result">{({ heading, readOnly }) => <>
    {heading('Cornucopia result')}
    <ArenaResult readOnly={readOnly} />
  </>}</GameScene>;
}

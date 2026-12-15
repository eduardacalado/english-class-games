'use client';

import { Alert, Button } from '@/components/ui';
import { GameScene } from '../../_components/GameScene';
import { useArena } from '../useArena';

function ArenaResult() {
  const { arena, loadError, refresh } = useArena();
  if (loadError) return <><Alert>{loadError}</Alert><Button onClick={refresh}>Retry</Button></>;
  if (arena?.phase !== 'result') return <p role="status">Loading…</p>;
  return <>
    <p role="status">{arena.escapedSafely ? 'You got out of the cornucopia safely' : 'Someone hit you while you ran. -1 life'}</p>
    <dl><dt>Correct answers</dt><dd>{arena.correct} / 10</dd><dt>Life</dt><dd>{arena.life}</dd></dl>
  </>;
}

export default function Page() {
  return <GameScene scene="arena-result">{({ heading }) => <>
    {heading('Cornucopia result')}
    <ArenaResult />
  </>}</GameScene>;
}

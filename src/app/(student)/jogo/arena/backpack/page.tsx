'use client';

import { useEffect } from 'react';
import { Alert, Button } from '@/components/ui';
import { startArenaQuiz } from '@/http/operations';
import { LifeChange } from '../../_components/GameHud';
import { GameScene } from '../../_components/GameScene';
import { gamePath } from '../../_components/gameRoutes';
import { useArena } from '../useArena';

function Backpack({ readOnly }: { readOnly: boolean }) {
  const { arena, busy, loadError, actionError, refresh, submitArenaAction } = useArena();
  const phase = arena?.phase;
  useEffect(() => {
    if (readOnly) return;
    if (phase === 'quiz') window.location.assign(gamePath('arena-quiz'));
    if (phase === 'result') window.location.replace(gamePath('arena-result'));
  }, [phase, readOnly]);

  return <>
    {loadError && <><Alert>{loadError}</Alert><Button onClick={refresh}>Retry</Button></>}
    {actionError && <Alert>{actionError}</Alert>}
    {!arena && !loadError && <p role="status">Loading…</p>}
    {arena && arena.phase !== 'room' && <>
      {arena.slow && <p role="status">Too slow, they hit you! <LifeChange change={-1} /></p>}
      <h2>Backpack {arena.backpack.id} · {arena.backpack.name}</h2>
      <ul>{arena.backpack.items.map((item) => <li key={item}>{item}</li>)}</ul>
      {!readOnly && arena.phase === 'backpack' &&
        <Button disabled={busy} onClick={() => void submitArenaAction(() => startArenaQuiz(arena.roundId))}>Start quiz</Button>}
    </>}
  </>;
}

export default function Page() {
  return <GameScene scene="arena-backpack">{({ heading, readOnly }) => <>
    {heading('Your backpack')}
    <Backpack readOnly={readOnly} />
  </>}</GameScene>;
}

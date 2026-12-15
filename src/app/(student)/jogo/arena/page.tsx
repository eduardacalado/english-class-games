'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import backpackImage from '@/assets/arena-backpack.png';
import { Alert, Button } from '@/components/ui';
import type { BackpackId } from '@/http/contracts';
import { pickArenaBackpack } from '@/http/operations';
import { GameScene } from '../_components/GameScene';
import { gamePath } from '../_components/gameRoutes';
import { styles } from './style';
import { useArena, useArenaCountdown } from './useArena';

const backpackIds: BackpackId[] = [1, 2, 3];

function ArenaRoom() {
  const { arena, busy, loadError, actionError, refresh, submitArenaAction } = useArena({ sharedRoom: true });
  const room = arena?.phase === 'room' ? arena : undefined;
  const seconds = useArenaCountdown(room?.opensAt ?? null, room?.serverNow);

  useEffect(() => {
    if (arena && arena.phase !== 'room') window.location.replace(gamePath('arena-backpack'));
  }, [arena]);

  const roundId = room?.roundId;
  return <>
    {loadError && <><Alert>{loadError}</Alert><Button onClick={refresh}>Retry</Button></>}
    {actionError && <Alert>{actionError}</Alert>}
    {!room && !loadError && <p role="status">Loading…</p>}
    {room && roundId === null && <p role="status">Waiting for your teacher to start.</p>}
    {room && seconds !== undefined && seconds > 0 &&
      <p className={styles.countdown} role="timer" aria-label="Seconds until the Arena opens">{seconds}</p>}
    {room && roundId != null && seconds === 0 && <>
      <h2>You reached the cornucopia! Pick a backpack</h2>
      <ul aria-label="Backpacks" className={styles.backpacks}>{backpackIds.map((backpackId) => {
        const reserved = room.reserved.includes(backpackId);
        const selected = room.selected === backpackId;
        const status = selected ? ' · Yours' : reserved ? ' · Taken' : '';
        return <li key={backpackId}>
          <Button variant="secondary" className={styles.backpackButton}
            disabled={busy || Boolean(loadError) || room.selected !== null || reserved}
            onClick={() => void submitArenaAction(() => pickArenaBackpack(roundId, backpackId))}>
            <img src={backpackImage.src} alt="" />
            <span>Backpack {backpackId}{status}</span>
          </Button>
        </li>;
      })}</ul>
      {room.selected !== null && <p role="status">Waiting for the other tributes to choose.</p>}
    </>}
  </>;
}

export default function Page() {
  return <GameScene scene="arena-room">{({ heading, readOnly }) => <div className={styles.room}>
    {heading('The Arena')}
    {readOnly ? <Link href={gamePath('arena-backpack')}>View your backpack</Link> : <ArenaRoom />}
  </div>}</GameScene>;
}

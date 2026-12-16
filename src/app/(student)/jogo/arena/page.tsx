'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import backpackImage from '@/assets/arena-backpack.png';
import { Alert, Button } from '@/components/ui';
import type { BackpackId } from '@/http/contracts';
import { pickArenaBackpack } from '@/http/operations';
import { GameScene } from '../_components/GameScene';
import { gamePath } from '../_components/gameRoutes';
import { useGame } from '../_components/useGame';
import { useArena, useArenaCountdown } from './useArena';
import './arena-room.css';

const backpackIds: BackpackId[] = [1, 2, 3];

function ArenaRoom() {
  const { updateArenaProgress } = useGame();
  const { arena, busy, loadError, actionError, refresh, submitArenaAction } = useArena({ sharedRoom: true });
  const room = arena?.phase === 'room' ? arena : undefined;
  const seconds = useArenaCountdown(room?.opensAt ?? null, room?.serverNow);

  useEffect(() => {
    if (arena && arena.phase !== 'room') window.location.replace(gamePath('arena-backpack'));
  }, [arena]);

  const roundId = room?.roundId;
  function pickBackpack(roundId: number, backpackId: BackpackId) {
    return submitArenaAction(async () => {
      const state = await pickArenaBackpack(roundId, backpackId);
      updateArenaProgress({ backpack: state.backpack, life: state.life });
      return state;
    });
  }

  return <>
    {loadError && <><Alert>{loadError}</Alert><Button onClick={refresh}>Retry</Button></>}
    {actionError && <Alert>{actionError}</Alert>}
    {!room && !loadError && <p role="status">Loading…</p>}
    {room && roundId === null && <p role="status"
      className="game-quiz-backpack arena-room-waiting relative isolate m-0! inline-flex max-w-full! items-center justify-center gap-3 px-5 py-3 text-left text-base leading-snug! text-foreground sm:gap-4 sm:px-9 sm:py-4 sm:text-2xl">
      <span aria-hidden="true" className="arena-room-hourglass relative size-7 shrink-0 text-primary sm:size-9" />
      Waiting for your teacher to start.
    </p>}
    {room && seconds !== undefined && seconds > 0 &&
      <p className="m-0 text-[clamp(4rem,15vw,9rem)] leading-none! font-bold text-primary tabular-nums"
        role="timer" aria-label="Seconds until the Arena opens">{seconds}</p>}
    {room && roundId != null && seconds === 0 && <>
      <h2 className="m-0 text-lg text-foreground sm:text-2xl">You reached the cornucopia! Pick a backpack</h2>
      <ul aria-label="Backpacks" className="m-0 grid w-full max-w-xl list-none grid-cols-3 gap-[clamp(.35rem,2vw,1rem)] p-0">{backpackIds.map((backpackId) => {
        const reserved = room.reserved.includes(backpackId);
        const selected = room.selected === backpackId;
        const status = selected ? ' · Yours' : reserved ? ' · Taken' : '';
        return <li key={backpackId}>
          <Button variant="secondary"
            className="game-quiz-backpack relative isolate h-full w-full flex-col gap-1 rounded-none! border-0! bg-transparent! p-[clamp(.3rem,1.5vw,.65rem)]! text-xs whitespace-normal text-foreground! sm:text-base"
            disabled={busy || Boolean(loadError) || room.selected !== null || reserved}
            onClick={() => void pickBackpack(roundId, backpackId)}>
            <img className="max-h-[min(25dvh,12rem)] w-full rounded-sm object-contain" src={backpackImage.src} alt="" />
            <span>Backpack {backpackId}{status}</span>
          </Button>
        </li>;
      })}</ul>
      {room.selected !== null && <p role="status">Waiting for the other tributes to choose.</p>}
    </>}
  </>;
}

export default function Page() {
  const { student } = useGame();
  const wasInRoom = useRef(false);
  const scene = student?.scene;

  useEffect(() => {
    if (scene === 'arena-room') wasInRoom.current = true;
    if (scene === 'arena-backpack' && wasInRoom.current) {
      window.location.replace(gamePath('arena-backpack'));
    }
  }, [scene]);

  return <GameScene scene="arena-room">{({ heading, readOnly }) => <div className="mx-auto grid max-w-4xl justify-items-center gap-3 text-center">
    <div className="flex w-full items-center justify-center gap-5 sm:gap-12 [&>h1]:m-0! [&>h1]:shrink-0 [&>h1]:text-[clamp(2.3rem,5vw,4.3rem)]! [&>h1]:text-foreground [&>h1]:outline-none!">
      <span aria-hidden="true" className="arena-room-title-rule h-px max-w-28 flex-1 bg-primary" />
      {heading('The Arena')}
      <span aria-hidden="true" className="arena-room-title-rule h-px max-w-28 flex-1 bg-primary" />
    </div>
    {readOnly ? <Link href={gamePath('arena-backpack')}>View your backpack</Link> : <ArenaRoom />}
  </div>}</GameScene>;
}

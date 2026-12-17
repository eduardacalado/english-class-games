'use client';

import Image from 'next/image';
import { useState } from 'react';
import { Alert, Button } from '@/components/ui';
import { startSponsorship } from '@/http/operations';
import { GameScene } from '../../_components/GameScene';
import { gamePath } from '../../_components/gameRoutes';
import { Laurel } from '../_components/Laurel';
import '../sponsorship-stage.css';

export default function Page() {
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState('');

  async function start() {
    setStarting(true);
    setError('');
    try {
      const state = await startSponsorship();
      window.location.assign(gamePath('result' in state ? 'sponsorship-result' : 'sponsorship-quiz'));
    } catch {
      setError('Could not start the quiz. Try again.');
      setStarting(false);
    }
  }

  return <GameScene scene="sponsorship-intro" inlineReadOnlyNotice>{({ heading, readOnly, readOnlyNotice }) =>
    <div className="grid w-full max-w-[41rem] justify-items-center gap-4 pt-[clamp(1.25rem,8vw,4rem)] text-center min-[641px]:w-[54%]">
      <div className="flex w-full max-w-lg items-center justify-center gap-3 sm:gap-4">
        <span aria-hidden="true" className="h-px flex-1 bg-linear-to-r from-transparent to-primary" />
        <span className="relative grid size-[clamp(3.5rem,6vw,5rem)] shrink-0 place-items-center text-primary">
          <Laurel className="absolute inset-y-0 start-0 h-full w-[43%]" />
          <Image src="/student-access/crest.webp" width={72} height={72} unoptimized alt="" className="size-3/4 object-contain" />
          <Laurel className="absolute inset-y-0 end-0 h-full w-[43%] -scale-x-100" />
        </span>
        <span aria-hidden="true" className="h-px flex-1 bg-linear-to-l from-transparent to-primary" />
      </div>
      <div className="mb-[clamp(.5rem,4vw,2.25rem)] max-w-[37rem] [&>h1]:m-0! [&>h1]:text-[clamp(2.25rem,4.85vw,4.9rem)]! [&>h1]:text-balance [&>h1]:outline-none!">
        {heading('Sponsorship challenge')}
      </div>
      {readOnlyNotice}
      {!readOnly && <>
        <p className="m-0 max-w-[34ch]! text-base text-foreground sm:text-lg">Answer each of the seven questions within 15 seconds. The timer starts when you select Start quiz.</p>
        <Button className="sponsorship-action game-quiz-answer relative isolate min-w-36 rounded-none! border-0! bg-transparent! px-6! font-bold text-primary-foreground!"
          disabled={starting} onClick={() => void start()}>Start quiz</Button>
      </>}
      {error && <Alert>{error}</Alert>}
    </div>
  }</GameScene>;
}

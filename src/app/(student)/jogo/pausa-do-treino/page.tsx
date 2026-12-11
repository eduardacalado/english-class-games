'use client';

import { GameScene } from '../_components/GameScene';

export default function Page() {
  return <GameScene scene="training-pause">{({ heading, next }) => (
    <>
      {heading('A pause after training')}
      <p>You leave the training room and take a moment to rest.</p>
      {next('Start interview', { interviewPosition: 0 })}
    </>
  )}</GameScene>;
}

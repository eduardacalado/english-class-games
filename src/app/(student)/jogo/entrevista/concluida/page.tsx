'use client';

import { GameScene } from '../../_components/GameScene';

export default function Page() {
  return <GameScene scene="interview-complete">{({ heading, next }) => <>
    {heading('Interview complete')}
    {next('Next')}
  </>}</GameScene>;
}

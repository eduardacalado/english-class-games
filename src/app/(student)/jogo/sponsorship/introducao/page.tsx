'use client';

import { useState } from 'react';
import { Alert, Button } from '@/components/ui';
import { startSponsorship } from '@/http/operations';
import { GameScene } from '../../_components/GameScene';
import { gamePath } from '../../_components/gameRoutes';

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

  return <GameScene scene="sponsorship-intro">{({ heading, readOnly }) => <>
    {heading('Sponsorship challenge')}
    {!readOnly && <>
      <p>Answer each of the seven questions within 15 seconds. The timer starts when you select Start quiz.</p>
      <Button disabled={starting} onClick={() => void start()}>Start quiz</Button>
    </>}
    {error && <Alert>{error}</Alert>}
  </>}</GameScene>;
}

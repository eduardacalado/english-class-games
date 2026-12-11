'use client';

import { GameScene } from '../../_components/GameScene';
import { useSponsorshipQuiz } from '../useSponsorshipQuiz';
import { Alert, Button } from '@/components/ui';

function Result() {
  const { state, error, refresh, busy } = useSponsorshipQuiz(true);
  if (error) return <><Alert>{error}</Alert><Button disabled={busy} onClick={() => void refresh()}>Retry</Button></>;
  if (!state || !('result' in state)) return <p role="status">Loading…</p>;
  const { score, correct, bonus, sponsorship } = state.result;
  return <dl>
    <dt>Score</dt><dd>{score} / 12</dd>
    <dt>Correct answers</dt><dd>{correct} / 7</dd>
    <dt>Speed bonus</dt><dd>{bonus}</dd>
    <dt>Sponsorship</dt><dd>{sponsorship}</dd>
  </dl>;
}

export default function Page() {
  return <GameScene scene="sponsorship-result">{({ heading }) => <>
    {heading('Sponsorship result')}
    <Result />
  </>}</GameScene>;
}

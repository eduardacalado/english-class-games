'use client';

import { Button } from '@/components/ui';
import { completeFirstNight } from '@/http/operations';
import { GameScene } from '../../_components/GameScene';
import { gamePath } from '../../_components/gameRoutes';
import { useFirstNight } from '../night/useFirstNight';
import { styles } from '../night/style';

function ResumeNextDay() {
  const { night, busy, error, submit, refresh } = useFirstNight();
  return <>
    {error && <p role="alert">{error}</p>}
    <Button disabled={busy || (!night && !error)} onClick={() => {
      if (!night) {
        refresh();
        return;
      }
      void submit(async () => {
        const { scene } = await completeFirstNight(night.roundId);
        window.location.assign(gamePath(scene));
      });
    }}>Continue to The Next Day</Button>
  </>;
}

export default function Page() {
  return <GameScene scene="arena-complete">{({ heading, student, readOnly }) =>
    <div className={styles.content}>
      {heading(student.life === 0 ? 'You have been eliminated.' : 'End of the game')}
      {student.life !== 0 && <p className={styles.lead}>{student.nextDayOutcome === 'victory'
        ? 'You survived another day in the arena.' : 'You made it through the first night.'}</p>}
      {!readOnly && !!student.life && !student.nextDayOutcome && <ResumeNextDay />}
    </div>
  }</GameScene>;
}

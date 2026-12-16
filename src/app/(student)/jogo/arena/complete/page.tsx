'use client';

import { GameScene } from '../../_components/GameScene';
import { styles } from '../night/style';

export default function Page() {
  return <GameScene scene="arena-complete">{({ heading, student }) =>
    <div className={styles.content}>
      {heading(student.life === 0 ? 'You have been eliminated.' : 'End of the game')}
      {student.life !== 0 && <p className={styles.lead}>You made it through the first night.</p>}
    </div>
  }</GameScene>;
}

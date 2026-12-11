'use client';

import district9Tributes from '@/assets/district-9-tributes.png';
import { GameScene } from '../_components/GameScene';
import styles from '@/styles/story.module.css';

export default function Page() {
  return <GameScene scene="ampert-pause">{({ student, profile, heading, next }) => {
    const showsAmpertReward = profile.district === 9 && student.ampertChoice === 'accept';
    return <>
      {heading('Ampert’s invitation')}
      <p>{student.ampertChoice === 'accept' ? 'You accepted Ampert’s invitation.' : 'You declined Ampert’s invitation.'}</p>
      {showsAmpertReward && <div className={styles['ampert-reward']}>
        <p>congratulations! all the tributes from your district gained secret sunflower shaped bombs, remember to keep it a secret!</p>
        <div className={styles['ampert-reward-art']}>
          <img src={district9Tributes.src} alt="Tributes from District 9" />
        </div>
      </div>}
      {next('Start interview', { interviewPosition: 0 })}
    </>;
  }}</GameScene>;
}

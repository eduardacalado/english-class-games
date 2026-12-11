'use client';

import { Dialogue } from '@/components/shared/Dialogue';
import styles from '@/styles/story.module.css';
import { GameScene } from '../_components/GameScene';

export default function Page() {
  return <GameScene scene="mentor">{({ profile, heading, next }) => (
    <div className={styles['story-split']}>
      <div>
.        <p className={styles['story-kicker']}>Mentor · District {profile.mentor.district}</p>
        {heading(profile.mentor.name)}
        <Dialogue speaker={profile.mentor.name}>{profile.mentor.speech}</Dialogue>
        {next('Enter the training room')}
      </div>
      <img className={styles['mentor-portrait']} src={profile.mentor.portrait} alt="" />
    </div>
  )}</GameScene>;
}

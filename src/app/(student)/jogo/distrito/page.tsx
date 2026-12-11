'use client';

import { GameScene } from '../_components/GameScene';
import styles from '@/styles/story.module.css';

export default function Page() {
  return <GameScene scene="district">{({ student, profile, heading, next }) => (
    <div className={styles['story-split']}>
      <div>
        <p className={styles['story-kicker']}>{student.name}</p>
        {heading(`District ${profile.district}`)}
        <p className={styles['district-industry']}>{profile.industry}</p>
        <p>{profile.description}</p>
        {next('View your tribute profile')}
      </div>
      <img className={styles['district-crest']} src={profile.crest} alt="" />
    </div>
  )}</GameScene>;
}

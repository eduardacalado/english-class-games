'use client';

import banner from '@/assets/banner.webp';
import { GameScene } from '../_components/GameScene';
import styles from '@/styles/story.module.css';

export default function Page() {
  return <GameScene scene="intro">{({ student, heading, next }) => (
    <div className={styles['story-split']}>
      <div>
        <p className={styles['story-kicker']}>{student.classroom}</p>
        {heading(`Welcome, ${student.name}`)}
        <p>Meet your district and mentor before you enter the training room.</p>
        {next('Meet your district')}
      </div>
      <img className={styles['story-banner']} src={banner.src} alt="" />
    </div>
  )}</GameScene>;
}

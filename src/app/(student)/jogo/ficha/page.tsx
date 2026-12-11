'use client';

import { AttributeChart } from '../_components/AttributeChart';
import { GameScene } from '../_components/GameScene';
import styles from '@/styles/story.module.css';

export default function Page() {
  return <GameScene scene="profile">{({ student, profile, heading, next }) => (
    <div className={styles['story-split']}>
      <div>
        <p className={styles['story-kicker']}>District {profile.district} · Tribute profile</p>
        {heading(student.name)}
        <AttributeChart values={profile.attributes} />
        {student.sponsorship !== undefined && <p>Sponsorship <strong>{student.sponsorship}</strong></p>}
        {next('Meet your mentor')}
      </div>
      <img className={styles['district-crest']} src={profile.crest} alt="" />
    </div>
  )}</GameScene>;
}

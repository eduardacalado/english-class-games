'use client';

import { AttributeChart } from '../_components/AttributeChart';
import { GameScene } from '../_components/GameScene';
import styles from '@/styles/story.module.css';

export default function Page() {
  return <GameScene scene="training-room">{({ student, profile, heading, next }) => {
    const [swimming, strength, , speed] = profile.attributes;
    const station = student.availableStation;
    const openStation = student.completedStations.includes(station) ? undefined : { station, action: 'open' as const };
    return <div className={styles['room-content']}>
      <p className={styles['story-kicker']}>{student.name}</p>
      {heading('Training room')}
      <AttributeChart values={[swimming, strength, student.combat, speed, student.camouflage]} />
      {next('Next', openStation)}
    </div>;
  }}</GameScene>;
}

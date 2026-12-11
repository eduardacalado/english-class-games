'use client';

import ampert from '@/assets/ampert.webp';
import { Choices } from '@/components/shared/Choices';
import { Dialogue } from '@/components/shared/Dialogue';
import { GameScene } from '../_components/GameScene';
import styles from '@/styles/story.module.css';

export default function Page() {
  return <GameScene scene="ampert">{({ student, busy, advance, heading, readOnly }) => (
    <div className={styles['story-split']}>
      <div>
        <p className={styles['story-kicker']}>District 3</p>
        {heading('Ampert’s invitation')}
        <Dialogue speaker="Ampert">Will you team up with me against the Careers?</Dialogue>
        {!readOnly && <Choices disabled={busy} options={[
          { label: 'Accept', onChoose: () => void advance({ ampertChoice: 'accept' }) },
          { label: 'Decline', onChoose: () => void advance({ ampertChoice: 'decline' }) },
        ]} />}
        {readOnly && student.ampertChoice && <p>{student.ampertChoice === 'accept' ? 'You accepted' : 'You declined'}</p>}
      </div>
      <img className={styles['mentor-portrait']} src={ampert.src} alt="" />
    </div>
  )}</GameScene>;
}

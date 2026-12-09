import assetAmpert from '../../../assets/ampert.webp';
import { Dialogue } from '../../../components/shared/Dialogue';
import { Choices } from '../../../components/shared/Choices';
import type { StoryAction } from '../../../api/contracts';
import type { StoryHeading } from '../StudentStory/sceneTypes';
import { styles } from './style';

const ampert = assetAmpert.src;

type AmpertInvitationProps = {
  busy: boolean;
  advance: (destination?: StoryAction) => Promise<void>;
  heading: StoryHeading;
};

export function AmpertInvitation({ busy, advance, heading }: AmpertInvitationProps) {
  return <div className={styles['story-split']}>
    <div>
      <p className={styles['story-kicker']}>District 3</p>
      {heading('Ampert’s invitation')}
      <Dialogue speaker="Ampert">Will you team up with me against the Careers?</Dialogue>
      <Choices disabled={busy} options={[
        { label: 'Accept', onChoose: () => void advance({ ampertChoice: 'accept' }) },
        { label: 'Decline', onChoose: () => void advance({ ampertChoice: 'decline' }) },
      ]} />
    </div>
    <img className={styles['mentor-portrait']} src={ampert} alt="" />
  </div>;
}

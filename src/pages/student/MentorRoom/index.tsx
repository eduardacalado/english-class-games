import { Dialogue } from '../../../components/shared/Dialogue';
import type { StoryHeading, StoryNext, TributeProfileDetails } from '../StudentStory/sceneTypes';
import { styles } from './style';

type MentorRoomProps = {
  profile: TributeProfileDetails;
  heading: StoryHeading;
  next: StoryNext;
};

export function MentorRoom({ profile, heading, next }: MentorRoomProps) {
  return <div className={styles['story-split']}>
    <div>
      <p className={styles['story-kicker']}>Mentor · District {profile.mentor.district}</p>
      {heading(profile.mentor.name)}
      <Dialogue speaker={profile.mentor.name}>{profile.mentor.speech}</Dialogue>
      {next('Enter the training room')}
    </div>
    <img className={styles['mentor-portrait']} src={profile.mentor.portrait} alt="" />
  </div>;
}

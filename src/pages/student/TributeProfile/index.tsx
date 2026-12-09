import { AttributeChart } from '../../../components/student/AttributeChart';
import type { StoryHeading, StoryNext, TributeProfileDetails } from '../StudentStory/sceneTypes';
import { styles } from './style';

type TributeProfileProps = {
  name: string;
  profile: TributeProfileDetails;
  heading: StoryHeading;
  next: StoryNext;
};

export function TributeProfile({ name, profile, heading, next }: TributeProfileProps) {
  return <div className={styles['story-split']}>
    <div>
      <p className={styles['story-kicker']}>District {profile.district} · Tribute profile</p>
      {heading(name)}
      <AttributeChart values={profile.attributes} />
      {next('Meet your mentor')}
    </div>
    <img className={styles['district-crest']} src={profile.crest} alt="" />
  </div>;
}

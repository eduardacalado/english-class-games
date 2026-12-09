import type { StoryHeading, StoryNext, TributeProfileDetails } from '../StudentStory/sceneTypes';
import { styles } from './style';

type DistrictOverviewProps = {
  name: string;
  profile: TributeProfileDetails;
  heading: StoryHeading;
  next: StoryNext;
};

export function DistrictOverview({ name, profile, heading, next }: DistrictOverviewProps) {
  return <div className={styles['story-split']}>
    <div>
      <p className={styles['story-kicker']}>{name}</p>
      {heading(`District ${profile.district}`)}
      <p className={styles['district-industry']}>{profile.industry}</p>
      <p>{profile.description}</p>
      {next('View your tribute profile')}
    </div>
    <img className={styles['district-crest']} src={profile.crest} alt="" />
  </div>;
}

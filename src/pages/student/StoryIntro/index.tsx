import type { StoryHeading, StoryNext } from '../StudentStory/sceneTypes';
import { styles } from './style';

const banner = new URL('../../../assets/banner.webp', import.meta.url).href;

type StoryIntroProps = {
  classroom: string;
  name: string;
  heading: StoryHeading;
  next: StoryNext;
};

export function StoryIntro({ classroom, name, heading, next }: StoryIntroProps) {
  return <div className={styles['story-split']}>
    <div>
      <p className={styles['story-kicker']}>{classroom}</p>
      {heading(`Welcome, ${name}`)}
      <p>Meet your district and mentor before you enter the training room.</p>
      {next('Meet your district')}
    </div>
    <img className={styles['story-banner']} src={banner} alt="" />
  </div>;
}

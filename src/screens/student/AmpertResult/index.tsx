import assetDistrict9Tributes from '../../../assets/district-9-tributes.png';
import type { StudentSession } from '../../../api/contracts';
import type { StoryHeading, StoryNext } from '../StudentStory/sceneTypes';
import { styles } from './style';

const district9Tributes = assetDistrict9Tributes.src;

type AmpertResultProps = {
  ampertChoice: StudentSession["ampertChoice"];
  showsAmpertReward: boolean;
  heading: StoryHeading;
  next: StoryNext;
};

export function AmpertResult({ ampertChoice, showsAmpertReward, heading, next }: AmpertResultProps) {
  return <>
    {heading('Ampert’s invitation')}
    <p>{ampertChoice === 'accept' ? 'You accepted Ampert’s invitation.' : 'You declined Ampert’s invitation.'}</p>
    {showsAmpertReward && <div className={styles['ampert-reward']}>
      <p>congratulations! all the tributes from your district gained secret sunflower shaped bombs, remember to keep it a secret!</p>
      <div className={styles['ampert-reward-art']}>
        <img src={district9Tributes} alt="Tributes from District 9" />
      </div>
    </div>}
    {next('Start interview', { interviewPosition: 0 })}
  </>;
}

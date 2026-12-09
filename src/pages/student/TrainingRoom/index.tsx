import { AttributeChart } from '../../../components/student/AttributeChart';
import type { StoryAction } from '../../../api/contracts';
import type { StoryHeading, StoryNext } from '../StudentStory/sceneTypes';
import { styles } from './style';

type TrainingRoomProps = {
  name: string;
  attributes: readonly number[];
  openStation: Extract<StoryAction, { station: unknown }> | undefined;
  heading: StoryHeading;
  next: StoryNext;
};

export function TrainingRoom({ name, attributes, openStation, heading, next }: TrainingRoomProps) {
  return <div className={styles['room-content']}>
    <p className={styles['story-kicker']}>{name}</p>
    {heading('Training room')}
    <AttributeChart values={attributes} />
    {next('Next', openStation)}
  </div>;
}

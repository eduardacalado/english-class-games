import type { StudentSession } from '../../../api/contracts';
import type { StoryHeading, StoryNext } from '../StudentStory/sceneTypes';
import { styles } from './style';

const interviewer = new URL('../../../assets/ceaser-flickerman.png', import.meta.url).href;

type InterviewProps = {
  interview: NonNullable<StudentSession["interview"]>;
  heading: StoryHeading;
  next: StoryNext;
};

export function Interview({ interview, heading, next }: InterviewProps) {
  return <div className={styles['story-split'] + ' ' + styles['portrait-split']}>
    <div>
      <p>Question {interview.position} of 5</p>
      {heading(interview.question)}
      <p>Answer aloud before continuing.</p>
      {next(interview.position === 5 ? 'Finish interview' : 'Next',
        { interviewPosition: interview.position })}
    </div>
    <img src={interviewer} alt="Ceaser Flickerman" />
  </div>;
}

import type { StoryHeading, StoryNext } from '../StudentStory/sceneTypes';

type TrainingPauseProps = {
  heading: StoryHeading;
  next: StoryNext;
};

export function TrainingPause({ heading, next }: TrainingPauseProps) {
  return <>
    {heading('A pause after training')}
    <p>You leave the training room and take a moment to rest.</p>
    {next('Start interview', { interviewPosition: 0 })}
  </>;
}

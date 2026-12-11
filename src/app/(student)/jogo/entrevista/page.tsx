'use client';

import interviewer from '@/assets/ceaser-flickerman.png';
import { GameScene } from '../_components/GameScene';
import styles from '@/styles/story.module.css';

export default function Page() {
  return <GameScene scene="interview">{({ student, journey, heading, next, readOnly }) => {
    const interview = student.interview;
    if (!readOnly && interview) return <div className={styles['story-split'] + ' ' + styles['portrait-split']}>
      <div>
        <p>Question {interview.position} of 5</p>
        {heading(interview.question)}
        <p>Answer aloud before continuing.</p>
        {next(interview.position === 5 ? 'Finish interview' : 'Next',
          { interviewPosition: interview.position })}
      </div>
      <img src={interviewer.src} alt="Ceaser Flickerman" />
    </div>;
    return <div className={styles['story-split'] + ' ' + styles['portrait-split']}>
      <div>
        {heading('Interview')}
        {journey?.interviewQuestions && <ol>{journey.interviewQuestions.map((question) => <li key={question}>{question}</li>)}</ol>}
      </div>
      <img src={interviewer.src} alt="Ceaser Flickerman" />
    </div>;
  }}</GameScene>;
}

import assetTrainingRoom from '../../../assets/training-room.webp';
import assetInterviewBackground from '../../../assets/interview-background.png';
import { Choices } from '../../../components/shared/Choices';
import { DistrictStation } from '../DistrictStation';
import { StoryIntro } from '../StoryIntro';
import { DistrictOverview } from '../DistrictOverview';
import { TributeProfile } from '../TributeProfile';
import { MentorRoom } from '../MentorRoom';
import { TrainingRoom } from '../TrainingRoom';
import { AmpertInvitation } from '../AmpertInvitation';
import { AmpertResult } from '../AmpertResult';
import { TrainingPause } from '../TrainingPause';
import { Interview } from '../Interview';
import { isStation } from '../../../content/station-content';
import type { StudentSession, StoryAction } from '../../../api/contracts';
import { useStudentStory } from './useStudentStory';
import { styles } from './style';

const trainingRoom = assetTrainingRoom.src;

const interviewBackground = assetInterviewBackground.src;

export function StudentStory({ student, onAdvance }: { student: StudentSession; onAdvance: (destination?: StoryAction) => Promise<void> }) {
  const { name, scene, profile, title, busy, station, completed, advance } = useStudentStory(student, onAdvance);
  if (!profile) return <p role="alert">Your tribute profile is unavailable.</p>;

  const next = (label: string, destination?: StoryAction) =>
    <Choices disabled={busy} options={[{ label, onChoose: () => void advance(destination) }]} />;
  const [swimming, strength, , speed] = profile.attributes;
  const heading = (text: string) => <h1 ref={title} tabIndex={-1}>{text}</h1>;
  const showsAmpertReward = profile.district === 9 && student.ampertChoice === 'accept';
  const usesTrainingBackground = scene === 'training-room' || isStation(scene) || scene === 'ampert' || scene === 'ampert-pause';
  const isInterviewScene = scene === 'interview' || scene === 'interview-complete';
  return <section className={[styles.story, styles['story--' + scene], (usesTrainingBackground || isInterviewScene) && styles['story--training'], scene === 'ampert-pause' && showsAmpertReward && styles['story--ampert-reward']].filter(Boolean).join(' ')} aria-label="Class story" data-scene={scene}>
    {isInterviewScene && <img className={styles['training-background']} src={interviewBackground} alt="" />}
    {usesTrainingBackground && <img className={styles['training-background']} src={trainingRoom} alt="" />}
    {scene === 'intro' && <StoryIntro classroom={student.classroom} name={name} heading={heading} next={next} />}
    {scene === 'district' && <DistrictOverview name={name} profile={profile} heading={heading} next={next} />}
    {scene === 'profile' && <TributeProfile name={name} profile={profile} heading={heading} next={next} />}
    {scene === 'mentor' && <MentorRoom profile={profile} heading={heading} next={next} />}
    {isStation(scene) && <DistrictStation key={scene} station={scene} onBack={() => advance({ station: scene, action: 'leave' })} navigating={busy} />}
    {scene === 'training-room' && <TrainingRoom name={name} attributes={[swimming, strength, student.combat, speed, student.camouflage]} openStation={completed ? undefined : { station, action: 'open' }} heading={heading} next={next} />}
    {scene === 'ampert' && <AmpertInvitation busy={busy} advance={advance} heading={heading} />}
    {scene === 'ampert-pause' && <AmpertResult ampertChoice={student.ampertChoice} showsAmpertReward={showsAmpertReward} heading={heading} next={next} />}
    {scene === 'training-pause' && <TrainingPause heading={heading} next={next} />}
    {scene === 'interview' && student.interview && <Interview interview={student.interview} heading={heading} next={next} />}
    {scene === 'interview-complete' && heading('Interview complete')}
  </section>;
}

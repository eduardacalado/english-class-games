import { Choices } from '../../shared/Choices';
import { Dialogue } from '../../shared/Dialogue';
import { StationEncounter } from '../StationEncounter';
import { AttributeChart } from '../AttributeChart';
import { isStation } from '../../../content/station-content';
import type { StudentSession, StoryAction } from '../../../api/contracts';
import { useStudentStory } from './useStudentStory';
import { styles } from './style';

const banner = new URL('../../../assets/banner.webp', import.meta.url).href;
const trainingRoom = new URL('../../../assets/training-room.webp', import.meta.url).href;

const ampert = new URL('../../../assets/ampert.webp', import.meta.url).href;

export function StudentStory({ student, onAdvance }: { student: StudentSession; onAdvance: (destination?: StoryAction) => Promise<void> }) {
  const { name, scene, profile, title, busy, station, completed, advance } = useStudentStory(student, onAdvance);
  if (!profile) return <p role="alert">Your tribute profile is unavailable.</p>;

  const next = (label: string, destination?: StoryAction) =>
    <Choices disabled={busy} options={[{ label, onChoose: () => void advance(destination) }]} />;
  const [swimming, strength, , speed] = profile.attributes;
  const heading = (text: string) => <h1 ref={title} tabIndex={-1}>{text}</h1>;
  const usesTrainingBackground = scene === 'training-room' || isStation(scene);
  return <section className={[styles.story, styles['story--' + scene], usesTrainingBackground && styles['story--training']].filter(Boolean).join(' ')} aria-label="Class story">
    {usesTrainingBackground && <img className={styles['training-background']} src={trainingRoom} alt="" />}
    {scene === 'intro' && <div className={styles['story-split']}>
      <div>
        <p className={styles['story-kicker']}>{student.classroom}</p>
        {heading(`Welcome, ${name}`)}
        <p>Meet your district and mentor before you enter the training room.</p>
        {next('Meet your district')}
      </div>
      <img className={styles['story-banner']} src={banner} alt="" />
    </div>}
    {scene === 'district' && <div className={styles['story-split']}>
      <div>
        <p className={styles['story-kicker']}>{name}</p>
        {heading(`District ${profile.district}`)}
        <p className={styles['district-industry']}>{profile.industry}</p>
        <p>{profile.description}</p>
        {next('View your tribute profile')}
      </div>
      <img className={styles['district-crest']} src={profile.crest} alt="" />
    </div>}
    {scene === 'profile' && <div className={styles['story-split']}>
      <div>
        <p className={styles['story-kicker']}>District {profile.district} · Tribute profile</p>
        {heading(name)}
        <AttributeChart values={profile.attributes} />
        {next('Meet your mentor')}
      </div>
      <img className={styles['district-crest']} src={profile.crest} alt="" />
    </div>}
    {scene === 'mentor' && <div className={styles['story-split']}>
      <div>
        <p className={styles['story-kicker']}>Mentor · District {profile.mentor.district}</p>
        {heading(profile.mentor.name)}
        <Dialogue speaker={profile.mentor.name}>{profile.mentor.speech}</Dialogue>
        {next('Enter the training room')}
      </div>
      <img className={styles['mentor-portrait']} src={profile.mentor.portrait} alt="" />
    </div>}
    {isStation(scene) && <StationEncounter key={scene} station={scene} onBack={() => advance({ station: scene, action: 'leave' })} navigating={busy} />}
    {scene === 'training-room' && <div className={styles['room-content']}>
      <p className={styles['story-kicker']}>{name}</p>
      {heading('Training room')}
      <AttributeChart values={[swimming, strength, student.combat, speed, student.camouflage]} />
      {next('Next', completed ? undefined : { station, action: 'open' })}
    </div>}
    {scene === 'ampert' && <div className={styles['story-split']}>
      <div>
        <p className={styles['story-kicker']}>District 3</p>
        {heading('Ampert’s invitation')}
        <Dialogue speaker="Ampert">Will you team up with me against the Careers?</Dialogue>
        <Choices disabled={busy} options={[
          { label: 'Accept', onChoose: () => void advance({ ampertChoice: 'accept' }) },
          { label: 'Decline', onChoose: () => void advance({ ampertChoice: 'decline' }) },
        ]} />
      </div>
      <img className={styles['mentor-portrait']} src={ampert} alt="" />
    </div>}
    {scene === 'ampert-pause' && <>
      {heading('Ampert’s invitation')}
      <p>{student.ampertChoice === 'accept' ? 'You accepted Ampert’s invitation.' : 'You declined Ampert’s invitation.'}</p>
      <p>Your choice is saved. The story will continue here.</p>
    </>}
    {scene === 'training-pause' && <>
      {heading('A pause after training')}
      <p>You leave the training room and take a moment to rest.</p>
      <p>Your progress is saved. The story will continue here.</p>
    </>}
  </section>;
}

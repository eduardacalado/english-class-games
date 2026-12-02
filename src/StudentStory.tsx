import { useEffect, useRef, useState } from 'react';
import { attributeLabels, profiles, type ProfileId } from './profiles';
import { Choices, Dialogue } from './StoryControls';
import { SwordEncounter } from './SwordEncounter';
import './story.css';

export type Scene = 'intro' | 'district' | 'profile' | 'mentor' | 'training-room' | 'sword';
export type StudentSession = {
  role: 'student';
  name: string;
  classroom: string;
  profileId: ProfileId;
  scene: Scene;
  combat: number;
};

const banner = new URL('./art/banner.webp', import.meta.url).href;
const trainingRoom = new URL('./art/training-room.webp', import.meta.url).href;
const stations = ['Trident', 'Axe', 'Sword'];

function AttributeChart({ values }: { values: readonly number[] }) {
  const maximum = Math.max(3, ...values);
  return <ul className="attributes" aria-label="Training attributes">
    {attributeLabels.map((label, index) => <li key={label}>
      <span>{label}</span>
      <span className="attribute-track" aria-hidden="true">
        <span className="attribute-bar" style={{ width: `${values[index] / maximum * 100}%` }} />
      </span>
      <strong>{values[index]}</strong>
    </li>)}
  </ul>;
}

export function StudentStory({ student, onAdvance }: { student: StudentSession; onAdvance: (destination?: 'open' | 'leave') => Promise<void> }) {
  const { name, profileId, scene } = student;
  const profile = profiles[profileId];
  const title = useRef<HTMLHeadingElement>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  useEffect(() => { title.current?.focus(); }, [scene]);

  async function advance(destination?: 'open' | 'leave') {
    setBusy(true);
    try {
      await onAdvance(destination);
    } finally {
      setBusy(false);
    }
  }

  if (!profile) return <p role="alert">Your tribute profile is unavailable.</p>;

  const next = (label: string) => <Choices disabled={busy} options={[{ label, onChoose: () => void advance() }]} />;
  const heading = (text: string) => <h1 ref={title} tabIndex={-1}>{text}</h1>;
  return <section className={`story story--${scene}`} aria-label="Class story">
    {scene === 'intro' && <div className="story-split">
      <div>
        <p className="story-kicker">{student.classroom}</p>
        {heading(`Welcome, ${name}`)}
        <p>Meet your district and mentor before you enter the training room.</p>
        {next('Meet your district')}
      </div>
      <img className="story-banner" src={banner} alt="" />
    </div>}
    {scene === 'district' && <div className="story-split">
      <div>
        <p className="story-kicker">{name}</p>
        {heading(`District ${profile.district}`)}
        <p className="district-industry">{profile.industry}</p>
        <p>{profile.description}</p>
        {next('View your tribute profile')}
      </div>
      <img className="district-crest" src={profile.crest} alt="" />
    </div>}
    {scene === 'profile' && <>
      <p className="story-kicker">District {profile.district} · Tribute profile</p>
      {heading(name)}
      <AttributeChart values={profile.attributes} />
      {next('Meet your mentor')}
    </>}
    {scene === 'mentor' && <div className="story-split">
      <div>
        <p className="story-kicker">Mentor · District {profile.mentor.district}</p>
        {heading(profile.mentor.name)}
        <Dialogue speaker={profile.mentor.name}>{profile.mentor.speech}</Dialogue>
        {next('Enter the training room')}
      </div>
      <img className="mentor-portrait" src={profile.mentor.portrait} alt="" />
    </div>}
    {scene === 'sword' && <SwordEncounter onBack={() => advance('leave')} navigating={busy} />}
    {scene === 'training-room' && <>
      <img className="room-image" src={trainingRoom} alt="" />
      <div className="room-content">
        <p className="story-kicker">{name}</p>
        {heading('Training room')}
        <p>Combat: <strong>{student.combat}</strong></p>
        <p>Choose a training station.</p>
        <Choices disabled={busy} options={[...stations, 'Next'].map((label) => ({
          label,
          onChoose: () => label === 'Sword' ? void advance('open') : setNotice(`${label === 'Next' ? 'The exit' : label} is still in development.`),
        }))} />
        <p className="room-notice" role="status">{notice}</p>
      </div>
    </>}
  </section>;
}

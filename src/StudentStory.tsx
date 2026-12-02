import { useEffect, useRef, useState } from 'react';
import { attributeLabels, profiles, type ProfileId } from './profiles';
import { Choices, Dialogue } from './StoryControls';
import { StationEncounter } from './StationEncounter';
import { isStation, stationContent, stationIds, type StationId } from './station-content';
import './story.css';

export type Scene = 'intro' | 'district' | 'profile' | 'mentor' | 'training-room' | StationId
  | 'ampert' | 'ampert-pause' | 'training-pause';
export type AmpertChoice = 'accept' | 'decline';
export type StoryAction = { station: StationId; action: 'open' | 'leave' }
  | { confirmPending: true }
  | { ampertChoice: AmpertChoice };
export type StudentSession = {
  role: 'student';
  name: string;
  classroom: string;
  profileId: ProfileId;
  scene: Scene;
  combat: number;
  camouflage: number;
  completedStations: StationId[];
  ampertChoice?: AmpertChoice;
};

const banner = new URL('./art/banner.webp', import.meta.url).href;
const trainingRoom = new URL('./art/training-room.webp', import.meta.url).href;

const ampert = new URL('./art/ampert.webp', import.meta.url).href;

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

export function StudentStory({ student, onAdvance }: { student: StudentSession; onAdvance: (destination?: StoryAction) => Promise<void> }) {
  const { name, profileId, scene } = student;
  const profile = profiles[profileId];
  const title = useRef<HTMLHeadingElement>(null);
  const confirmationTitle = useRef<HTMLHeadingElement>(null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const pending = stationIds.filter((station) => !student.completedStations.includes(station));
  useEffect(() => {
    title.current?.focus();
    if (scene !== 'training-room') setConfirming(false);
  }, [scene]);

  useEffect(() => {
    if (confirming) confirmationTitle.current?.focus();
  }, [confirming]);

  async function advance(destination?: StoryAction) {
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
    {scene === 'profile' && <div className="story-split">
      <div>
        <p className="story-kicker">District {profile.district} · Tribute profile</p>
        {heading(name)}
        <AttributeChart values={profile.attributes} />
        {next('Meet your mentor')}
      </div>
      <img className="district-crest" src={profile.crest} alt="" />
    </div>}
    {scene === 'mentor' && <div className="story-split">
      <div>
        <p className="story-kicker">Mentor · District {profile.mentor.district}</p>
        {heading(profile.mentor.name)}
        <Dialogue speaker={profile.mentor.name}>{profile.mentor.speech}</Dialogue>
        {next('Enter the training room')}
      </div>
      <img className="mentor-portrait" src={profile.mentor.portrait} alt="" />
    </div>}
    {isStation(scene) && <StationEncounter key={scene} station={scene} onBack={() => advance({ station: scene, action: 'leave' })} navigating={busy} />}
    {scene === 'training-room' && <>
      <img className="room-image" src={trainingRoom} alt="" />
      <div className="room-content">
        <p className="story-kicker">{name}</p>
        {heading('Training room')}
        <p>Combat: <strong>{student.combat}</strong></p>
        <p>Camouflage: <strong>{student.camouflage}</strong></p>
        <p>Choose a training station.</p>
        {confirming ? <section aria-labelledby="pending-stations">
          <h2 id="pending-stations" ref={confirmationTitle} tabIndex={-1}>Leave with unfinished stations?</h2>
          <ul>{pending.map((station) => <li key={station}>{stationContent[station].label}</li>)}</ul>
          <Choices disabled={busy} options={[
            { label: 'Cancel', onChoose: () => {
              setConfirming(false);
              title.current?.focus();
            } },
            { label: 'Leave training', onChoose: () => void advance({ confirmPending: true }) },
          ]} />
        </section> : <Choices disabled={busy} options={[
          ...stationIds.map((station) => ({
            label: stationContent[station].label + (student.completedStations.includes(station) ? ' · Completed' : ''),
            onChoose: () => void advance({ station, action: 'open' }),
          })),
          { label: 'Next', onChoose: () => pending.length ? setConfirming(true) : void advance() },
        ]} />}
      </div>
    </>}
    {scene === 'ampert' && <div className="story-split">
      <div>
        <p className="story-kicker">District 3</p>
        {heading('Ampert’s invitation')}
        <Dialogue speaker="Ampert">Will you team up with me against the Careers?</Dialogue>
        <Choices disabled={busy} options={[
          { label: 'Accept', onChoose: () => void advance({ ampertChoice: 'accept' }) },
          { label: 'Decline', onChoose: () => void advance({ ampertChoice: 'decline' }) },
        ]} />
      </div>
      <img className="mentor-portrait" src={ampert} alt="" />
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

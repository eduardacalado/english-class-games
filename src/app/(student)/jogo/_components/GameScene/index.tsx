import sponsorshipBackground from '@/assets/sponsorship-background.png';
import sponsorshipQuizBackground from '@/assets/sponsorship-quiz-background.webp';
import arenaBackground from '@/assets/arena-background.png';
import nightBackground from '@/assets/first-night-background.webp';
import interviewBackground from '@/assets/interview-background.png';
import trainingRoom from '@/assets/training-room.webp';
import { Choices } from '@/components/shared/Choices';
import { Alert } from '@/components/ui';
import { profiles } from '@/content/profiles';
import { isStation } from '@/content/station-content';
import type { Scene, StoryAction, StudentJourney, StudentSession } from '@/http/contracts';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { gamePath } from '../gameRoutes';
import { useGame } from '../useGame';
import type { StoryHeading, StoryNext, TributeProfileDetails } from './sceneTypes';
import { styles } from './style';

type SceneView = {
  student: StudentSession;
  journey?: StudentJourney;
  profile: TributeProfileDetails;
  heading: StoryHeading;
  next: StoryNext;
  advance: (action?: StoryAction) => Promise<void>;
  busy: boolean;
  readOnly: boolean;
  readOnlyNotice?: ReactNode;
};

export function GameScene({ scene, children, inlineReadOnlyNotice = false }: {
  scene: Scene;
  inlineReadOnlyNotice?: boolean;
  children: (view: SceneView) => ReactNode;
}) {
  const router = useRouter();
  const { student, journey, journeyReady, journeyError, advanceGame } = useGame();
  const title = useRef<HTMLHeadingElement>(null);
  const [busy, setBusy] = useState(false);
  const current = student?.scene;
  const readOnly = current !== scene;
  const visited = journey?.scenes.includes(scene);
  const allowed = !readOnly || visited || (scene === 'arena-final-battle' && current?.startsWith('arena-'));
  const destination = current && readOnly && journeyReady && !visited ? gamePath(current) : undefined;

  useEffect(() => {
    if (destination) router.replace(destination);
  }, [destination, router]);

  useEffect(() => {
    if (allowed) title.current?.focus();
  }, [allowed, scene, student?.interview?.position]);

  if (!student || !allowed) {
    return journeyError ? <Alert>Could not load visited scenes. <Link href="/jogo">Continue game</Link></Alert>
      : <p role="status">Loading…</p>;
  }

  const profile = profiles[student.profileId];
  if (!profile) return <p role="alert">Your tribute profile is unavailable.</p>;

  async function advance(action?: StoryAction) {
    if (readOnly || busy) return;
    setBusy(true);
    try {
      await advanceGame(action);
    } finally {
      setBusy(false);
    }
  }

  const heading = (text: string) => <h1 ref={title} tabIndex={-1}>{text}</h1>;
  const next: StoryNext = (label, action) => readOnly ? null
    : <Choices disabled={busy} options={[{ label, onChoose: () => void advance(action) }]} />;
  const training = scene === 'training-room' || isStation(scene) || scene === 'ampert' || scene === 'ampert-pause';
  const interview = scene === 'interview' || scene === 'interview-complete';
  const reward = scene === 'ampert-pause' && profile.district === 9 && student.ampertChoice === 'accept';
  const sponsorship = scene === 'sponsorship-intro' || scene === 'sponsorship-quiz' || scene === 'sponsorship-result';
  const sponsorshipStage = sponsorship && scene !== 'sponsorship-quiz';
  const arena = scene.startsWith('arena-');
  const night = scene === 'arena-night' || scene === 'arena-complete';
  const nextDay = scene === 'arena-next-day';
  const finalBattle = scene === 'arena-final-battle';
  const featuredQuiz = scene === 'sponsorship-quiz' || scene === 'arena-night' || nextDay || finalBattle;
  const arenaBackgroundSource = nextDay || finalBattle ? '/next-day/dawn.webp'
    : night ? nightBackground.src
    : scene === 'arena-room' ? '/arena/cornucopia-sunset.webp'
    : arenaBackground.src;
  const className = [styles.story, featuredQuiz && 'game-quiz-scene', sponsorshipStage && 'sponsorship-stage', styles['story--' + scene], (training || interview || sponsorship || arena) && styles['story--training'],
    reward && styles['story--ampert-reward'], night && styles['story--night']].filter(Boolean).join(' ');
  const readOnlyNotice = readOnly && (inlineReadOnlyNotice
    ? <p className="game-quiz-backpack relative isolate m-0 max-w-full! inline-flex flex-wrap items-center justify-center gap-x-4 gap-y-1 px-4 py-3 text-sm text-foreground sm:gap-x-5 sm:px-9 sm:py-4 sm:text-xl">
      <span className="inline-flex items-center gap-2">
        <svg aria-hidden="true" className="size-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z" /><circle cx="12" cy="12" r="2.5" />
        </svg>
        Read-only scene.
      </span>
      <Link href={gamePath(student.scene)} className="inline-flex items-center gap-2 sm:border-s sm:border-solid sm:border-primary/40 sm:ps-5">
        <svg aria-hidden="true" className="size-5 shrink-0 sm:size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m8 4-5 5 5 5M3 9h12a5 5 0 0 1 0 10H6" />
        </svg>
        Return to current scene
      </Link>
    </p>
    : <p className={styles['reading-mode']}>Read-only scene. <Link href={gamePath(student.scene)}>Return to current scene</Link></p>);
  
  return <>
    {!inlineReadOnlyNotice && readOnlyNotice}
    <section className={className} aria-label="Class story" data-scene={scene}>
      {interview && <img className={styles['training-background']} src={interviewBackground.src} alt="" />}
      {sponsorship && <img className={styles['training-background']} src={scene === 'sponsorship-quiz' ? sponsorshipQuizBackground.src : sponsorshipBackground.src} alt="" />}
      {arena && <img className={styles['training-background']} src={arenaBackgroundSource} alt="" />}
      {training && <img className={styles['training-background']} src={trainingRoom.src} alt="" />}
      {children({ student, journey, profile, heading, next, advance, busy, readOnly,
        readOnlyNotice: inlineReadOnlyNotice && readOnlyNotice })}
    </section>
  </>;
}

'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, type ReactNode } from 'react';
import { Alert, Button } from '@/components/ui';
import type { StudentSession } from '@/http/contracts';
import { answerMuttQuestion, completeNextDay, getNextDay, revealMutt, startMuttRound } from '@/http/operations';
import { GameScene } from '../../_components/GameScene';
import { LifeChange } from '../../_components/GameHud';
import { QuizAnswers, quizCardClass } from '../../_components/GameQuiz';
import { gamePath } from '../../_components/gameRoutes';
import { useGame } from '../../_components/useGame';
import { BattleOpponent, BattleStatus } from './_components/BattleField';
import { useNextDay } from './useNextDay';
import './next-day.css';

const muttNames = { squirrels: 'Squirrels', 'pink-birds': 'Pink Birds', porcupine: 'Porcupine' };
const answerLabels = { pending: 'Pending', correct: 'Correct', incorrect: 'Incorrect', timeout: 'Time expired' };
const answerMarks = { pending: '○', correct: '✓', incorrect: '×', timeout: '×' };
const attackMessages = { tribute: 'Successful attack! The MUTT loses 1 health point.', mutt: 'The MUTT attacks you! You lose 1 health point.' };
const victoryText = 'The MUTT falls to the ground. You take a deep breath and look around. For now, you are safe. But somewhere in the arena, the other tributes are still fighting for their lives. You have survived another challenge.';
const defeatText = 'You hear a cannon in the distance. Your journey in the arena has come to an end. You have been eliminated.';

function Fighter({ name, subtitle, image, life, hit }: {
  name: string;
  subtitle: string;
  image: string;
  life: number;
  hit?: boolean;
}) {
  const animation = hit ? 'motion-safe:animate-[next-day-hit_.4s_ease-out]' : 'motion-safe:animate-[next-day-reveal_.6s_ease-out]';

  return <article className="grid min-w-0 gap-1.5 rounded-lg border border-solid border-[#a4763d] bg-[#0d1617ed] p-2 sm:gap-2 sm:p-5">
    <div className={`relative h-19 overflow-hidden rounded-sm bg-linear-to-b from-[#222f2d] to-[#111818] sm:h-43 ${animation}`}>
      <Image src={image} alt="" fill unoptimized sizes="(max-width: 640px) 45vw, 250px"
        className="object-contain drop-shadow-md" />
    </div>
    <div>
      <p className="m-0! text-[.65rem] leading-tight! tracking-wide text-[#e0b985] uppercase sm:text-xs">{subtitle}</p>
      <h2 className="m-0 text-lg leading-tight text-[#f4e7d1] [overflow-wrap:anywhere] sm:text-2xl">{name}</h2>
    </div>
    <div className="grid gap-1.5">
      <div className="flex items-center justify-between gap-1 text-sm font-semibold">
        <span>Health</span><span>{life}/7 HP</span>
      </div>
      <progress aria-label={`${name} health`} value={life} max={7}
        className="h-2 w-full overflow-hidden rounded-full bg-[#303638] accent-[#e2ad56] [&::-moz-progress-bar]:bg-[#e2ad56] [&::-webkit-progress-bar]:bg-[#303638] [&::-webkit-progress-value]:bg-[#e2ad56] [&::-webkit-progress-value]:transition-[width] motion-reduce:[&::-webkit-progress-value]:transition-none" />
    </div>
  </article>;
}

function ArenaPageContent({ student, district, districtCrest, readOnly, heading }: {
  student: StudentSession;
  district: number;
  districtCrest: string;
  readOnly: boolean;
  heading: (title: string) => ReactNode;
}) {
  const { updateArenaProgress } = useGame();
  const router = useRouter();
  const { battle, damageSide, seconds, busy, error, submit } = useNextDay(readOnly);
  const questionHeading = useRef<HTMLHeadingElement>(null);
  const position = battle?.phase === 'question' ? battle.position : undefined;
  const roundNumber = battle && 'round' in battle ? battle.round : undefined;
  const savedLife = battle?.life;
  const combat = battle && 'progress' in battle ? battle : undefined;
  const questionCount = battle && 'progress' in battle ? battle.progress.length : 0;
  const isRoundOutcome = battle?.phase === 'round-result' || battle?.phase === 'finished';

  useEffect(() => {
    if (savedLife !== undefined && savedLife !== student.life) updateArenaProgress({ life: savedLife });
  }, [savedLife, student.life, updateArenaProgress]);

  useEffect(() => {
    if (student.scene === 'arena-final-battle') router.replace(gamePath('arena-final-battle'));
  }, [router, student.scene]);

  useEffect(() => {
    if (position !== undefined) questionHeading.current?.focus({ preventScroll: true });
  }, [position, roundNumber]);

  const disabled = readOnly || busy || Boolean(error);
  const layoutClass = combat ? 'grid w-full items-start gap-3 lg:grid-cols-2 lg:gap-x-8 lg:gap-y-6'
    : 'mx-auto grid w-full max-w-7xl items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]';
  const cardClass = combat ? `${quizCardClass} lg:max-w-none` : quizCardClass;
  const damaged = readOnly ? undefined : damageSide;

  return <div className={layoutClass} data-next-day-combat={combat ? true : undefined}>
    {combat ? <BattleStatus studentName={student.name} district={district}
      life={combat.life} muttName={muttNames[combat.mutt]} muttLife={combat.muttLife} damaged={damaged} /> :
    <aside aria-label="Combatants" className="grid grid-cols-2 gap-2 sm:gap-3 lg:sticky lg:top-20 lg:grid-cols-1">
      <Fighter key={`tribute-${roundNumber}-${isRoundOutcome}`} name={student.name} subtitle={`District ${district}`}
        image={districtCrest} life={savedLife ?? student.life ?? 0}
        hit={isRoundOutcome && battle.attack === 'mutt'} />
      {battle && 'mutt' in battle && <Fighter key={`mutt-${roundNumber}-${isRoundOutcome}`} name={muttNames[battle.mutt]}
        subtitle="Capitol-engineered MUTT" image={`/next-day/${battle.mutt}.png`} life={battle.muttLife}
        hit={isRoundOutcome && battle.attack === 'tribute'} />}
    </aside>}
    <div className={cardClass}>
      <div className="mb-4 [&>h1]:m-0! [&>h1]:text-[clamp(2rem,6vw,4rem)]! [&>h1]:text-[#f4e7d1]">
        {heading('The Next Day')}
      </div>
      {error && <div className="mb-4 grid gap-2">
        <Alert>{error}</Alert>
        <Button type="button" disabled={busy} onClick={() => void submit(getNextDay)}>Retry</Button>
      </div>}
      {!battle && !error && <p role="status">Loading…</p>}
      {battle?.phase === 'intro' && <>
        <div className="space-y-3 text-[clamp(1rem,2.1vw,1.3rem)] text-[#f2e6d0]">
          <p>The sun rises over the arena. You have survived your first night, but the Games are far from over.</p>
          <p>The forest is unusually quiet. Suddenly, you hear something moving between the trees.</p>
          <p>The Gamemakers have released a new threat into the arena. These are not ordinary animals. They are MUTTS, genetically engineered creatures created by the Capitol.</p>
          <p>They have found you. Prepare to defend yourself.</p>
        </div>
        <Button disabled={disabled} onClick={() => void submit(() => revealMutt(battle.roundId))}>Continue</Button>
      </>}
      {battle?.phase === 'reveal' && <div className="my-6 flex items-center gap-3 text-xl text-[#f5ca81]" role="status">
        <span aria-hidden="true" className="size-4 rounded-full bg-[#e4ad56] motion-safe:animate-pulse" />
        A MUTT is approaching...
      </div>}
      {battle?.phase === 'ready' && <div className="motion-safe:animate-[next-day-reveal_.6s_ease-out]">
        <p className="text-xl text-[#f5ca81]">You are facing: {muttNames[battle.mutt]}</p>
        <Button disabled={disabled} onClick={() => void submit(() => startMuttRound(battle.roundId, 1))}>Start combat</Button>
      </div>}
      {combat && <>
        <div className="flex flex-wrap items-center justify-between gap-2 text-[#ffcd66]">
          <p className="m-0! font-serif text-lg font-bold leading-tight! sm:text-2xl">Round {combat.round}</p>
          {combat.phase === 'question' && <p role="timer" data-urgent={seconds <= 3}
            className="m-0! inline-flex items-center gap-1.5 rounded-full border border-solid border-[#d6a641] bg-[#0a0d09] px-2.5 py-1 font-serif text-sm font-bold tabular-nums data-[urgent=true]:border-[#e6776d] data-[urgent=true]:text-[#ffd0c8] motion-safe:data-[urgent=true]:animate-[next-day-urgent_1s_ease-in-out_infinite] sm:px-4 sm:text-lg">
            <svg className="size-4 shrink-0 sm:size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <circle cx="12" cy="12" r="9" /><path d="M12 6v6l4 2" />
            </svg>
            {seconds} seconds<span className="sr-only"> remaining</span>
          </p>}
        </div>
        <ol aria-label="Round progress" className="my-2 grid list-none grid-cols-3 border-0 border-b border-solid border-[#c99849] px-0 pt-1 pb-2 text-[#f6c96c] sm:my-3 sm:pb-4">
          {combat.progress.map((status, index) => <li key={index} data-answer-status={status} aria-current={position === index + 1 ? 'step' : undefined}
            className="flex min-w-0 flex-wrap items-center justify-center gap-x-1 gap-y-0.5 border-0 border-solid border-[#b48644] px-1 font-serif text-[.7rem] font-bold leading-tight not-first:border-s sm:gap-x-2 sm:text-base lg:text-lg">
            <span key={status} aria-hidden="true"
              className="text-lg leading-none data-[mark=correct]:text-[#55e883] data-[mark=incorrect]:text-[#ff635d] data-[mark=timeout]:text-[#ff8a71] motion-safe:animate-[next-day-question_.24s_ease-out] sm:text-2xl"
              data-mark={status}>{answerMarks[status]}</span>
            <span>Q{index + 1} {answerLabels[status]}</span>
          </li>)}
        </ol>
      </>}
      {battle?.phase === 'question' && <div key={`${battle.round}-${battle.position}`} className="motion-safe:animate-[next-day-question_.24s_ease-out]">
        <p className="sr-only">Question {battle.position} of {questionCount}</p>
        <h2 className="my-3 text-xl leading-snug text-balance sm:text-[clamp(1.2rem,3.1vh,1.85rem)]" tabIndex={-1} ref={questionHeading}>
          {battle.question}
        </h2>
        <QuizAnswers options={battle.options} disabled={disabled || seconds === 0} compact
          onAnswer={(option) => void submit(() => answerMuttQuestion(battle.roundId, battle.round, battle.position, option))} />
      </div>}
      {isRoundOutcome && <p key={`attack-${battle.round}`} role="status"
        className="max-w-none! rounded-sm border border-solid border-[#ac793b] bg-[#2f261b] p-3 font-semibold text-[#ffe0a3] motion-safe:animate-[next-day-question_.35s_ease-out]">
        {attackMessages[battle.attack]}
        {battle.attack === 'mutt' && <> <LifeChange change={-1} /></>}
      </p>}
      {battle?.phase === 'round-result' && <Button disabled={disabled}
        onClick={() => void submit(() => startMuttRound(battle.roundId, battle.round + 1))}>Next round</Button>}
      {battle?.phase === 'finished' && <div className="motion-safe:animate-[next-day-reveal_.7s_ease-out]">
        <h2 className="mb-2 text-3xl text-[#f4d49b]">{battle.outcome === 'victory' ? 'You did it!' : 'The MUTT was too strong.'}</h2>
        <p>{battle.outcome === 'victory' ? victoryText : defeatText}</p>
        {battle.outcome === 'victory' && !readOnly && <Button disabled={disabled} onClick={() => void submit(async () => {
          const { scene } = await completeNextDay(battle.roundId);
          window.location.assign(gamePath(scene));
        })}>Continue</Button>}
        {(battle.outcome === 'defeat' || readOnly) && <Button onClick={() => router.push(gamePath('arena-final-battle'))}>Watch the final battle</Button>}
      </div>}
    </div>
    {combat && <BattleOpponent mutt={combat.mutt} damaged={damaged} />}
  </div>;
}

export default function Page() {
  return <GameScene scene="arena-next-day">{({ profile, student, readOnly, heading }) =>
    <ArenaPageContent student={student} district={profile.district} districtCrest={profile.crest} readOnly={readOnly} heading={heading} />
  }</GameScene>;
}

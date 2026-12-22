'use client';

import Image from 'next/image';
import { useEffect, useRef, type ReactNode } from 'react';
import { Alert, Button } from '@/components/ui';
import { profiles } from '@/content/profiles';
import { LifeChange, LifeHearts } from '../../_components/GameHud';
import { QuizAnswers, QuizProgress, quizCardClass } from '../../_components/GameQuiz';
import { GameScene } from '../../_components/GameScene';
import { useGame } from '../../_components/useGame';
import type { FinalBattleParticipant, FinalBattleState } from '@/http/contracts';
import { useFinalBattle } from './useFinalBattle';
import './final-battle.css';

function SunflowerBomb() {
  return <svg aria-hidden="true" viewBox="0 0 32 32" shapeRendering="crispEdges" className="size-8 shrink-0">
    <path fill="#f6c94e" d="M14 2h4v5h-4zM14 25h4v5h-4zM2 14h5v4H2zM25 14h5v4h-5zM6 6h4v4H6zM22 6h4v4h-4zM6 22h4v4H6zM22 22h4v4h-4zM10 3h3v4h-3zM19 3h3v4h-3zM3 10h4v3H3zM25 10h4v3h-4zM3 19h4v3H3zM25 19h4v3h-4zM10 25h3v4h-3zM19 25h3v4h-3z" />
    <path fill="#72451c" d="M12 12h8v8h-8z" />
    <path fill="#d6a36a" d="M14 14h2v2h-2zM18 14h2v2h-2zM14 18h2v2h-2zM18 18h2v2h-2z" />
    <path fill="#71904b" d="M15 22h2v8h-2zM15 25h-5v-2h5zM17 27h5v-2h-5z" />
  </svg>;
}

function HeartLine({ participant, lostLife }: { participant: FinalBattleParticipant; lostLife: boolean }) {
  return <div className="grid min-w-0 gap-1.5">
    <div className="flex items-center justify-between gap-2">
      <span className="min-w-0 truncate text-sm font-semibold text-[#f4e7d1]">{participant.life}/7 HP</span>
      <LifeHearts life={participant.life} featuredQuiz />
    </div>
    {lostLife && <span className="final-battle-life-loss"><LifeChange change={-1} /></span>}
  </div>;
}

function FighterPanel({ participant, active, target, lostLife }: {
  participant: FinalBattleParticipant;
  active: boolean;
  target: boolean;
  lostLife: boolean;
}) {
  const highlight = active ? 'final-battle-active' : target ? 'final-battle-target' : '';
  return <article className={`grid min-w-0 grid-cols-[4.25rem_minmax(0,1fr)] items-center gap-x-3 gap-y-1 rounded-sm border border-solid border-[#b78b47] bg-[#070a0ced] p-2 sm:grid-cols-[5.5rem_minmax(0,1fr)] sm:gap-x-4 sm:p-3 ${highlight}`}
    data-alive={participant.alive} data-testid={`fighter-${participant.id}`}>
    <div className={`relative row-span-2 aspect-square overflow-hidden rounded-full border-2 border-solid border-[#e7b64b] bg-[#080b09] ${participant.alive ? '' : 'grayscale opacity-50'}`}>
      <Image src={profiles[participant.profileId].crest} alt="" fill unoptimized sizes="88px" className="object-contain p-1" />
      <span className="absolute inset-x-0 bottom-0 bg-[#080b09d9] text-center font-serif text-sm font-bold text-[#ffd36d]">D{participant.district}</span>
    </div>
    <div className="min-w-0 self-end">
      <p className="m-0! truncate font-serif text-lg leading-tight! font-bold text-[#f5ebdb] sm:text-2xl">{participant.name}</p>
      <p className="m-0! truncate text-xs font-semibold tracking-wide text-[#f6c451] uppercase">
        {active ? 'Attacking' : target ? 'Target' : participant.alive ? `District ${participant.district}` : 'Eliminated'}
      </p>
    </div>
    <div className="col-start-2 min-w-0">
      {participant.alive ? <HeartLine participant={participant} lostLife={lostLife} /> : <p className="m-0! text-sm font-bold tracking-widest text-[#d88978]">ELIMINATED</p>}
    </div>
  </article>;
}

function ParticipantRail({ participants, activeId }: { participants: FinalBattleParticipant[]; activeId?: number }) {
  return <section aria-label="Tributes remaining" className="final-battle-rail">
    <div className="mb-2 flex items-center justify-between gap-3">
      <h2 className="m-0 font-serif text-lg text-[#f1d7a7]">Tributes</h2>
      <p className="m-0! text-sm font-bold text-[#f5c868]">{participants.filter(({ alive }) => alive).length} remaining</p>
    </div>
    <ul className="m-0 grid list-none grid-cols-2 gap-2 p-0 sm:grid-cols-3">
      {participants.map((participant) => <li key={participant.id} className={`flex min-w-0 items-center gap-2 border-b border-solid border-[#755b39] px-1 py-2 ${participant.alive ? '' : 'grayscale opacity-55'} ${participant.id === activeId ? 'text-[#ffd36d]' : 'text-[#f5eee2]'}`}>
        <span className="relative size-9 shrink-0 overflow-hidden rounded-full border border-solid border-[#bd914a]">
          <Image src={profiles[participant.profileId].crest} alt="" fill unoptimized sizes="36px" className="object-contain p-0.5" />
        </span>
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold">{participant.name}</span>
          <span className="block truncate text-xs">District {participant.district} · {participant.alive ? `${participant.life} HP` : 'Eliminated'}</span>
        </span>
      </li>)}
    </ul>
  </section>;
}

function eventMessage(event: NonNullable<FinalBattleState['event']>) {
  if (event.type === 'bomb') return `${event.username} used a bomb!`;
  if (event.type === 'elimination') return `${event.target} from District ${event.district} has been eliminated.`;
  if (event.type === 'hit') return `Successful attack! ${event.target} lost 1 life.`;
  return `Attack failed! ${event.target} escaped unharmed.`;
}

function BombNotice({ event, attackerName }: { event?: FinalBattleState['event']; attackerName?: string }) {
  if (!event || event.type !== 'bomb') return null;
  return <div key={event.id} role="status" className="final-battle-bomb-impact">
    <p className="m-0 font-bold text-[#ffd36d]">{eventMessage(event)}</p>
    {event.target === attackerName && <p className="m-0 mt-1">You&apos;ve been hit by a bomb! Answer 3 additional questions to complete your attack.</p>}
  </div>;
}

function BattleEventNotice({ event }: { event?: FinalBattleState['event'] }) {
  if (!event || event.type === 'bomb') return null;
  return <p key={event.id} role="status" className="final-battle-status" aria-live="polite">{eventMessage(event)}</p>;
}

function WinnerScreen({ battle, viewerId }: { battle: Extract<FinalBattleState, { phase: 'victory' | 'finished' }>; viewerId: number }) {
  const winner = battle.winner;
  return <section className="final-battle-winner" aria-live="polite">
    {winner ? <>
      <p className="m-0 font-serif text-sm font-bold tracking-[.24em] text-[#f5c95c]">THE VICTOR</p>
      <h2 className="m-0 font-serif text-4xl font-bold text-[#fff0d0] sm:text-6xl">WE HAVE A VICTOR!</h2>
      <div className="relative mx-auto my-4 size-36 overflow-hidden rounded-full border-4 border-solid border-[#f1c44e] shadow-[0_0_2.5rem_#f1bc4d80] sm:size-48">
        <Image src={profiles[winner.profileId].crest} alt="" fill unoptimized sizes="192px" className="object-contain p-2" />
      </div>
      <p className="m-0 font-serif text-3xl font-bold text-[#f7d98e]">{winner.name}</p>
      <p className="m-0! text-lg text-[#f3e5d0]">District {winner.district} · {winner.life} lives remaining</p>
      <p role="status" className="mx-auto mt-3 max-w-2xl text-xl text-[#ffe9c0]">{winner.name} from District {winner.district} is the victor!</p>
      <p className="mx-auto max-w-2xl text-lg">{viewerId === winner.id
        ? `Congratulations, ${winner.name}! You survived the arena and became the victor!`
        : 'The battle is over. A new victor has risen.'}</p>
    </> : <>
      <h2 className="font-serif text-4xl text-[#fff0d0]">The battle is over.</h2>
      <p>No tributes survived the final battle.</p>
    </>}
    <ol aria-label="Final ranking" className="mx-auto mt-6 grid max-w-2xl list-none gap-2 p-0 text-left">
      {battle.ranking.map(({ rank, participant }) => <li key={participant.id} className="flex items-center justify-between gap-4 border-b border-solid border-[#8d6938] py-2">
        <span>{rank}. {participant.name} · District {participant.district}</span>
        <span>{participant.correctAnswers} correct · {participant.successfulAttacks} attacks · {participant.life} lives</span>
      </li>)}
    </ol>
  </section>;
}

function FinalBattleContent({ readOnly, heading }: {
  readOnly: boolean;
  heading: (title: string) => ReactNode;
}) {
  const { student, updateArenaProgress } = useGame();
  const { battle, seconds, busy, error, answer, useBomb, poll } = useFinalBattle(readOnly);
  const questionRef = useRef<HTMLHeadingElement>(null);
  const viewer = battle?.participants.find(({ id }) => id === battle.viewerId);
  const combat = battle && (battle.phase === 'battle' || battle.phase === 'turn-result') ? battle : undefined;
  const attackerId = combat?.attacker.id;
  const targetId = combat?.target.id;

  useEffect(() => {
    if (viewer && student?.life !== viewer.life) updateArenaProgress({ life: viewer.life });
  }, [student?.life, updateArenaProgress, viewer]);

  useEffect(() => {
    if (battle?.phase === 'battle') questionRef.current?.focus({ preventScroll: true });
  }, [battle?.phase, battle?.phase === 'battle' ? battle.position : undefined, battle?.phase === 'battle' ? battle.turn : undefined]);

  if (!battle) return <div className="final-battle-shell">
    {heading('The Final Battle')}
    <p role="status" className="final-battle-status">Preparing the final battle...</p>
  </div>;

  if (battle.phase === 'waiting') return <div className="final-battle-shell">
    {heading('The Final Battle')}
    <section className="final-battle-intro" aria-live="polite">
      <p className="m-0 font-serif text-sm font-bold tracking-[.24em] text-[#f5c95c]">THE ARENA</p>
      <h2 className="m-0 font-serif text-4xl text-[#fff0d0]">The remaining tributes are gathering.</h2>
      <p className="mx-auto max-w-2xl text-lg">The Final Battle will begin when every surviving tribute finishes The Next Day.</p>
      {battle.waitingFor.length > 0 && <p role="status">Waiting for: {battle.waitingFor.join(', ')}</p>}
      <ParticipantRail participants={battle.participants} />
    </section>
  </div>;

  if (battle.phase === 'victory' || battle.phase === 'finished') return <div className="final-battle-shell">
    {heading('The Final Battle')}
    <WinnerScreen battle={battle} viewerId={battle.viewerId} />
  </div>;

  const currentAttackerName = 'attacker' in battle ? battle.attacker.name : undefined;
  const myTurn = combat?.attacker.id === battle.viewerId;
  const progress = combat?.progress ?? [];
  const canAnswer = battle.phase === 'battle' && battle.canAnswer && !readOnly && !busy;
  const timeUrgent = seconds <= 3;

  return <div className="final-battle-shell" data-final-battle-phase={battle.phase}>
    <div className="final-battle-heading">
      <div>{heading('The Final Battle')}</div>
      {combat ? <div className="final-battle-turn" aria-live="polite">
        <strong>{myTurn ? 'YOUR TURN' : `${currentAttackerName}'s Turn`}</strong>
        <span>Target: {combat.target.name}</span>
        <span>{battle.aliveCount} tributes remaining</span>
      </div> : <p className="final-battle-turn">{battle.aliveCount} tributes remaining</p>}
    </div>

    {battle.phase === 'intro' && <section className="final-battle-intro" aria-live="polite">
      <p className="m-0 font-serif text-sm font-bold tracking-[.24em] text-[#f5c95c]">THE ARENA</p>
      <h2 className="m-0 font-serif text-4xl text-[#fff0d0] sm:text-6xl">THE FINAL BATTLE</h2>
      <p className="mx-auto max-w-2xl text-lg">The remaining tributes have reached the final battle. Only one will survive. Trust your knowledge. Choose your moment. May the odds be ever in your favor.</p>
      <ParticipantRail participants={battle.participants} activeId={attackerId} />
      <p role="timer" className="font-serif text-[#ffd36d]">The first turn begins in {seconds} seconds.</p>
    </section>}

    {combat && <>
      <div className="final-battle-matchup" aria-label="Current matchup">
        <FighterPanel participant={combat.attacker} active target={false}
          lostLife={Boolean(battle.event && battle.event.targetId === combat.attacker.id && battle.event.type !== 'bomb')} />
        <span className="final-battle-versus" aria-hidden="true">VS</span>
        <FighterPanel participant={combat.target} active={false} target
          lostLife={Boolean(battle.event && battle.event.targetId === combat.target.id && battle.event.type !== 'bomb')} />
      </div>
      <div className="final-battle-content">
        <section className={`${quizCardClass} final-battle-question`} aria-label="Battle question">
          {battle.phase === 'battle' ? <>
            <QuizProgress position={battle.position} questionCount={battle.questionCount} seconds={seconds} />
            <div className="my-3 h-2 overflow-hidden rounded-full bg-[#2d2926]" role="progressbar" aria-label="Time remaining" aria-valuemin={0} aria-valuemax={10} aria-valuenow={seconds}>
              <div className={`h-full origin-left transition-[width] duration-100 ${timeUrgent ? 'bg-[#e3443c]' : 'bg-linear-to-r from-[#e8b84d] to-[#f4d485]'}`} style={{ width: `${seconds * 10}%` }} />
            </div>
            <h2 className="my-4 text-xl leading-snug text-balance sm:text-2xl" tabIndex={-1} ref={questionRef}>{battle.question}</h2>
            <QuizAnswers options={battle.options} disabled={!canAnswer || seconds === 0}
              onAnswer={(option) => answer(battle.turn, battle.position, option)} />
            {battle.phase === 'battle' && myTurn && <ol aria-label="Question answers" className="mt-4 flex list-none gap-2 p-0">
              {progress.map((status, index) => <li key={index} data-answer-status={status} className={`h-2 flex-1 rounded-full ${status === 'correct' ? 'bg-[#53d979]' : status === 'incorrect' || status === 'timeout' ? 'bg-[#e45148]' : 'bg-[#615748]'}`} />)}
            </ol>}
            {readOnly && <p role="status">You are watching this turn. Only the active tribute can answer.</p>}
          </> : battle.phase === 'turn-result' ? <p role="status" className="text-xl font-semibold text-[#f5d895]">
            {battle.attackSucceeded ? `Successful attack! ${battle.target.name} lost 1 life.` : `Attack failed! ${battle.target.name} escaped unharmed.`}
            {battle.attackSucceeded && <span className="ms-2"><LifeChange change={-1} /></span>}
          </p> : null}
          <BombNotice event={battle.event} attackerName={currentAttackerName} />
          <BattleEventNotice event={battle.event} />
          {error && <div className="mt-3"><Alert>{error}</Alert><Button onClick={() => void poll()}>Reconnect</Button></div>}
        </section>
        <aside className="grid content-start gap-4">
          <ParticipantRail participants={battle.participants} activeId={attackerId} />
          {viewer?.district === 9 && <section className="final-battle-bomb-panel" aria-label="District 9 ability">
            <Button type="button" className="final-battle-bomb" disabled={!('canUseBomb' in battle) || !battle.canUseBomb || readOnly || busy}
              onClick={useBomb}>
              <SunflowerBomb />
              <span className="border-s border-solid border-[#e1a748] ps-4">{viewer.bombUsed ? 'BOMB USED' : 'USE BOMB'}</span>
            </Button>
            {!viewer.bombUsed && <p className="m-0 text-center text-sm text-[#f5e8cc]">
              {myTurn ? 'Use the bomb during another tribute’s turn.' : 'Add 3 questions to the active tribute’s turn.'}
            </p>}
          </section>}
        </aside>
      </div>
    </>}
  </div>;
}

export default function Page() {
  return <GameScene scene="arena-final-battle">{({ readOnly, heading }) =>
    <FinalBattleContent readOnly={readOnly} heading={heading} />
  }</GameScene>;
}

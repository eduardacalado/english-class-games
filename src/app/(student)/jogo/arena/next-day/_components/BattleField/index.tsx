import Image from 'next/image';
import type { NextDayState } from '@/http/contracts';

type Mutt = Extract<NextDayState, { mutt: string }>['mutt'];

function DistrictBadge({ district }: { district: number }) {
  return <span aria-hidden="true" className="relative grid size-10 shrink-0 place-items-center rounded-full border-2 border-solid border-[#e8b74e] bg-[#080b09] font-serif text-xl font-bold text-[#ffcd60] sm:size-16 sm:text-4xl">
    <svg viewBox="0 0 64 64" className="pointer-events-none absolute inset-0 size-full fill-current" aria-hidden="true">
      {[false, true].map((mirrored) => <g key={String(mirrored)} transform={mirrored ? 'translate(64 0) scale(-1 1)' : undefined}>
        <path fill="none" stroke="currentColor" d="M30 56C9 49 7 27 19 12" />
        <path d="M24 53C14 54 10 50 9 47c7 0 11 2 15 6Zm-7-7C8 44 6 41 5 37c6 1 10 5 12 9Zm-4-8C5 34 5 29 6 25c5 3 7 7 7 13Zm-1-10C7 22 9 18 11 15c4 4 4 9 1 13Zm3-9c0-6 4-10 9-12-1 6-4 10-9 12Z" />
      </g>)}
    </svg>
    {district}
  </span>;
}

function HealthBar({ side, name, life, damaged }: { side: 'tribute' | 'mutt'; name: string; life: number; damaged: boolean }) {
  return <div className="col-span-full flex min-w-0 items-center gap-2 sm:col-span-1 sm:gap-3">
    <div className="relative flex min-w-0 flex-1">
      <progress className="next-day-health h-2.5 w-full sm:h-3.5" aria-label={`${name} health`} data-side={side} max={7} value={life} />
      {damaged && <span className="next-day-health-trail" aria-hidden="true" style={{ insetInlineStart: `${life / 7 * 100}%` }} />}
    </div>
    <span className="relative shrink-0 font-serif text-xs whitespace-nowrap text-[#ffcf69] sm:text-base lg:text-lg">
      <strong>{life}/7 HP</strong>
      {damaged && <span className="next-day-damage-number" aria-hidden="true">−1 HP</span>}
    </span>
  </div>;
}

const statusClass = 'game-quiz-backpack relative isolate grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2 gap-y-1 px-2.5 py-2 sm:grid-cols-[auto_minmax(0,1fr)_minmax(4rem,1.3fr)] sm:gap-x-3 sm:px-4 lg:gap-x-4';

export function BattleStatus({ studentName, district, life, muttName, muttLife, damaged }: {
  studentName: string;
  district: number;
  life: number;
  muttName: string;
  muttLife: number;
  damaged?: 'tribute' | 'mutt';
}) {
  return <aside aria-label="Combatants" className="col-span-full grid grid-cols-2 gap-2 sm:gap-4 lg:gap-[clamp(1.5rem,5vw,6rem)]">
    <div className={statusClass} data-battle-impact={damaged === 'tribute' ? 'tribute' : undefined}>
      <DistrictBadge district={district} />
      <div className="min-w-0">
        <h2 className="m-0 font-serif text-base leading-tight text-[#f6ecdc] [overflow-wrap:anywhere] sm:text-xl lg:text-3xl">{studentName}</h2>
        <p className="m-0! font-serif text-xs leading-tight! font-bold text-[#f8c65c] sm:text-base">District {district}</p>
      </div>
      <HealthBar side="tribute" name={studentName} life={life} damaged={damaged === 'tribute'} />
    </div>
    <div className={statusClass} data-battle-impact={damaged === 'mutt' ? 'mutt' : undefined}>
      <svg className="h-8 w-6 shrink-0 text-[#ec5447] sm:h-12 sm:w-9" viewBox="0 0 36 48" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" aria-hidden="true">
        <path d="M28 2c0 13-20 16-20 27 0 7 7 13 16 17M10 2c0 13 20 16 20 27 0 7-7 13-16 17M13 8h12M12 38h14M11 30h16M13 19h12" />
      </svg>
      <div className="min-w-0">
        <p className="m-0! font-serif text-[.58rem] leading-tight! font-bold tracking-wider text-[#f8c65c] uppercase sm:text-xs lg:text-sm">Capitol MUTT</p>
        <h2 className="m-0 font-serif text-base leading-tight text-[#f6ecdc] [overflow-wrap:anywhere] sm:text-xl lg:text-3xl">{muttName}</h2>
      </div>
      <HealthBar side="mutt" name={muttName} life={muttLife} damaged={damaged === 'mutt'} />
    </div>
  </aside>;
}

const flyingBirds = [
  'top-0 left-[13%] w-[46%] -rotate-6',
  'top-[8%] right-0 w-[42%] rotate-6',
];
const standingBirds = [
  'bottom-[10%] left-[2%] w-[35%] -rotate-4',
  'bottom-[4%] left-[30%] w-[36%]',
  'right-0 bottom-0 w-[35%] rotate-4',
];

export function BattleOpponent({ mutt, damaged }: { mutt: Mutt; damaged?: 'tribute' | 'mutt' }) {
  return <div aria-hidden="true" data-opponent-motion={damaged} className="next-day-opponent pointer-events-none relative mx-auto h-40 w-full max-w-96 select-none lg:mx-0 lg:h-full lg:min-h-[min(36rem,62vh)] lg:max-w-none">
    {mutt === 'pink-birds' ? <>
      {flyingBirds.map((placement) => <Image key={placement} src="/next-day/pink-bird-flight.webp" alt="" width={760} height={507}
        unoptimized className={`absolute h-auto object-contain drop-shadow-lg ${placement}`} />)}
      {standingBirds.map((placement) => <Image key={placement} src="/next-day/pink-birds.png" alt="" width={368} height={550}
        unoptimized className={`absolute max-h-[76%] object-contain drop-shadow-xl ${placement}`} />)}
    </> : <Image src={`/next-day/${mutt}.png`} alt="" fill unoptimized sizes="(min-width: 1024px) 48vw, 90vw"
      className="object-contain object-bottom drop-shadow-2xl" />}
  </div>;
}

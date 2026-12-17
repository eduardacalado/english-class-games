import { useId } from 'react';
import { Button } from '@/components/ui';
import type { Backpack } from '@/http/contracts';
import { styles } from './style';
import { useBackpackPanel, useHeartAnimation } from './useGameHud';

export function LifeChange({ change }: { change: number }) {
  const sign = change > 0 ? '+' : '−';
  const amount = Math.abs(change);
  const unit = amount === 1 ? 'Life' : 'Lives';
  const color = change > 0 ? 'text-[#c5edd2]' : 'text-[#ffc6c6]';

  return <strong className={`inline-block rounded-sm border border-solid border-current px-2 py-0.5 tabular-nums ${color}`}>
    {sign}{amount} {unit}
  </strong>;
}

function Heart({ filled, featuredQuiz }: { filled: boolean; featuredQuiz: boolean }) {
  const heart = useHeartAnimation(filled);
  if (featuredQuiz) return <svg ref={heart} viewBox="0 0 26 25" aria-hidden="true">
    <path d="M13 23 3 13C-3 6 5-2 13 5c8-7 16 1 10 8Z" fill={filled ? '#a02548' : '#080b0b'} stroke="#e0a74e" strokeWidth="1.25" />
    {filled && <>
      <path fill="#d84462" d="M5 5 10 5 13 9 9 17 3 10Z" />
      <path fill="#721530" d="M13 9 20 4 23 10 13 22 9 17Z" />
      <path d="m5 7 2-2 3 1" stroke="#ffe5b3" fill="none" strokeLinecap="round" />
    </>}
  </svg>;
  return <svg ref={heart} viewBox="0 0 12 11" aria-hidden="true" shapeRendering="crispEdges">
    <path fill={filled ? '#ffc6a8' : '#e1b3bd'} d="M2 0h3v1h2V0h3v1h1v1h1v4h-1v1h-1v1H9v1H8v1H7v1H5v-1H4V9H3V8H2V7H1V6H0V2h1V1h1Z" />
    <path fill={filled ? '#d93454' : '#421726'} d="M2 1h3v1h2V1h3v1h1v4h-1v1H9v1H8v1H7v1H5V9H4V8H3V7H2V6H1V2h1Z" />
    {filled && <path fill="#ff9a9a" d="M2 2h2v1H3v2H2Z" />}
  </svg>;
}

export function LifeHearts({ life, featuredQuiz }: { life: number; featuredQuiz: boolean }) {
  const heartGroup = featuredQuiz
    ? 'flex min-w-0 justify-self-end items-center gap-0.5 sm:gap-[clamp(.25rem,.6vw,.65rem)] [&>svg]:h-auto [&>svg]:w-[clamp(.875rem,3.4vw,1.9rem)]'
    : styles.hearts;

  return <div className={heartGroup} role="img" aria-label={`${life} of 7 lives`}>
    {Array.from({ length: 7 }, (_, index) => <Heart key={index} filled={index < life} featuredQuiz={featuredQuiz} />)}
  </div>;
}

export function BackpackPanel({ backpack, featuredQuiz, inFlowOnMobile = false, compactGoldHud = false }: {
  backpack?: Backpack;
  featuredQuiz: boolean;
  inFlowOnMobile?: boolean;
  compactGoldHud?: boolean;
}) {
  const titleId = useId();
  const { dialog, trigger, showBackpack, closeBackpack, restoreFocus } = useBackpackPanel();
  const dockPosition = inFlowOnMobile ? 'relative bg-[#081114] sm:fixed sm:bg-transparent' : 'fixed';
  const dockPadding = compactGoldHud
    ? 'px-[max(1.15rem,env(safe-area-inset-left))] pb-[max(1.1rem,env(safe-area-inset-bottom))]'
    : 'px-[clamp(.8rem,2.35vw,2.5rem)] pb-[max(.75rem,env(safe-area-inset-bottom))] sm:pb-[clamp(1.2rem,3.6vh,2.2rem)]';
  const dockClass = featuredQuiz
    ? `pointer-events-none inset-x-0 bottom-0 z-2 ${dockPadding} ${dockPosition}`
    : styles.dock;
  const goldTriggerTypography = compactGoldHud
    ? 'min-h-[3.25rem]! px-5! text-lg! font-medium! text-foreground!'
    : 'px-4! font-serif! text-lg! text-[#f7c36c]! sm:text-xl!';
  const triggerClass = featuredQuiz
    ? `game-quiz-backpack pointer-events-auto relative isolate gap-2.5 rounded-none! border-0! bg-transparent! ${goldTriggerTypography}`
    : styles.toggle;

  return <>
    <div className={dockClass} data-next-day-backpack={inFlowOnMobile || undefined}>
      <Button type="button" className={triggerClass} ref={trigger} aria-haspopup="dialog" onClick={showBackpack}>
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M8 6h8a4 4 0 0 1 4 4v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-9a4 4 0 0 1 4-4Z" />
          <rect x="7" y="13" width="10" height="5" rx="1" />
          <path d="M4 12H2v6h2m16-6h2v6h-2" />
        </svg>
        Backpack
      </Button>
    </div>
    <dialog ref={dialog} className={styles.sheet} aria-labelledby={titleId} onClose={restoreFocus}
      onClick={(event) => { if (event.target === event.currentTarget) closeBackpack(); }}>
      <div className={styles.inventory}>
        <header>
          <h2 id={titleId}>{backpack ? `Backpack ${backpack.id} · ${backpack.name}` : 'No backpack yet'}</h2>
          <Button type="button" className={styles.toggle} onClick={closeBackpack}>Close backpack</Button>
        </header>
        {backpack && <ul>{backpack.items.map((item) => <li key={item}>{item}</li>)}</ul>}
      </div>
    </dialog>
  </>;
}

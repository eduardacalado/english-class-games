import { useId } from 'react';
import { Button } from '@/components/ui';
import type { Backpack } from '@/http/contracts';
import { styles } from './style';
import { useBackpackPanel, useHeartAnimation } from './useGameHud';

function Heart({ filled }: { filled: boolean }) {
  const heart = useHeartAnimation(filled);
  return <svg ref={heart} viewBox="0 0 12 11" aria-hidden="true" shapeRendering="crispEdges">
    <path fill={filled ? '#ffc6a8' : '#e1b3bd'} d="M2 0h3v1h2V0h3v1h1v1h1v4h-1v1h-1v1H9v1H8v1H7v1H5v-1H4V9H3V8H2V7H1V6H0V2h1V1h1Z" />
    <path fill={filled ? '#d93454' : '#421726'} d="M2 1h3v1h2V1h3v1h1v4h-1v1H9v1H8v1H7v1H5V9H4V8H3V7H2V6H1V2h1Z" />
    {filled && <path fill="#ff9a9a" d="M2 2h2v1H3v2H2Z" />}
  </svg>;
}

export function LifeHearts({ life }: { life: number }) {
  return <div className={styles.hearts} role="img" aria-label={`${life} of 7 lives`}>
    {Array.from({ length: 7 }, (_, index) => <Heart key={index} filled={index < life} />)}
  </div>;
}

export function BackpackPanel({ backpack }: { backpack?: Backpack }) {
  const titleId = useId();
  const { dialog, trigger, showBackpack, closeBackpack, restoreFocus } = useBackpackPanel();
  return <>
    <div className={styles.dock}>
      <Button type="button" className={styles.toggle} ref={trigger} aria-haspopup="dialog" onClick={showBackpack}>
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

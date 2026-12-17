'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useRef, type ReactNode } from 'react';
import { Alert, Button } from '@/components/ui';
import styles from '@/styles/story.module.css';
import { GameContext, useGameSession } from './_components/useGame';
import { gamePath, gameRoutes } from './_components/gameRoutes';
import { profiles } from '@/content/profiles';
import { AttributeChart } from './_components/AttributeChart';
import { BackpackPanel, LifeHearts } from './_components/GameHud';
import './game-quiz.css';

export default function Layout({ children }: { children: ReactNode }) {
  const game = useGameSession();
  const pathname = usePathname();
  const nextDay = pathname === gamePath('arena-next-day');
  const finalBattle = pathname === gamePath('arena-final-battle');
  const arenaRoom = pathname === gamePath('arena-room');
  const compactGoldHud = arenaRoom || pathname === gamePath('sponsorship-intro') || pathname === gamePath('sponsorship-result');
  const goldHud = pathname === gamePath('sponsorship-quiz') || pathname === gamePath('arena-night') || nextDay || finalBattle || compactGoldHud;
  const headerClass = goldHud
    ? 'game-quiz-hud sticky top-0 z-3 isolate mx-1.5 my-1 grid min-h-14 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-1 px-2 text-[#f5c670] sm:gap-4 sm:px-5 lg:min-h-16 lg:px-8'
    : styles['game-header'];
  const menu = useRef<HTMLDetailsElement>(null);
  const { loading, student, busy, logout, error, journey, studentOffline } = game;
  if (loading || !student) return <main><p role="status">Loading…</p></main>;
  const inArena = student.scene.startsWith('arena-');
  const attributes = [...profiles[student.profileId].attributes];
  attributes[2] = student.combat;
  attributes[4] = student.camouflage;

  return <GameContext.Provider value={game}>
    <main className={styles['story-screen']} data-arena-room={arenaRoom || undefined}>
      <header className={headerClass} data-compact-gold-hud={compactGoldHud || undefined}>
        <details ref={menu} className={styles['student-menu']}>
          <summary className={goldHud ? 'flex list-none items-center gap-2 font-serif text-base font-bold sm:text-xl' : undefined}>
            {goldHud && <svg aria-hidden="true" className="size-5 shrink-0 sm:size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M2 5h20M2 12h20M2 19h20" />
            </svg>}
            Menu
          </summary>
          <aside aria-label="Student menu" className={styles['student-menu-panel']}>
            <header className="flex items-center justify-between gap-3">
              <h2 className="m-0 font-serif text-2xl">Tribute stats</h2>
              <button type="button" aria-label="Close menu" className="grid size-9 place-items-center border-0 bg-transparent text-3xl leading-none text-primary"
                onClick={() => { if (menu.current) menu.current.open = false; }}>×</button>
            </header>
            <div className="mt-2">
              <AttributeChart values={attributes} life={student.life} sponsorship={student.sponsorship} />
            </div>
            {journey && <nav aria-label="Journey" className="student-menu-journey mt-3 pt-2">
              <h2 className="m-0 font-serif text-2xl">Journey</h2>
              <ol className="student-menu-timeline relative m-0 mt-1 grid list-none gap-0 p-0">
                {journey.scenes.map((scene) => <li key={scene} className="relative min-w-0">
                  <Link href={gamePath(scene)} aria-current={scene === student.scene ? 'page' : undefined}
                    onClick={() => { if (menu.current) menu.current.open = false; }}
                    className="student-menu-scene flex min-h-8 items-center gap-3 rounded-sm px-2 py-1 text-sm text-foreground hover:bg-primary/10 aria-[current=page]:border aria-[current=page]:border-solid aria-[current=page]:border-primary aria-[current=page]:bg-[#35111e] aria-[current=page]:text-primary">
                    <span aria-hidden="true" className="relative z-1 grid size-4 shrink-0 place-items-center rounded-full bg-card text-primary">
                      <span className="size-2.5 rotate-45 border-2 border-solid border-primary bg-card" />
                    </span>
                    <span className="min-w-0 truncate">{gameRoutes[scene].label}</span>
                  </Link>
                </li>)}
              </ol>
            </nav>}
            <div className="student-menu-footer mt-3 pt-2">
              <Button type="button" variant="secondary" className="student-menu-signout" disabled={busy} onClick={() => void logout()}>
                <svg aria-hidden="true" className="me-2 size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M10 17l5-5-5-5m5 5H3m9-9h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7" />
                </svg>
                Sign out
              </Button>
            </div>
          </aside>
        </details>
        {goldHud && <>
          {!compactGoldHud && <span aria-hidden="true" className="pointer-events-none absolute inset-x-[13%] top-1/2 -z-1 hidden h-px bg-linear-to-r from-transparent via-[#946734] to-transparent lg:block" />}
          <Image src="/student-access/crest.webp" alt="" width={72} height={72} unoptimized
            className={compactGoldHud ? 'h-auto w-10 shrink-0 sm:w-14' : 'h-auto w-10 shrink-0 sm:w-14 lg:w-16'} />
        </>}
        <LifeHearts life={student.life ?? 7} featuredQuiz={goldHud} />
      </header>
      {children}
      {studentOffline && <p role="status">Connection interrupted. Showing your last saved progress.</p>}
      {error && <Alert>{error}</Alert>}
      <BackpackPanel backpack={student.backpack} featuredQuiz={goldHud} inFlowOnMobile={nextDay || finalBattle} compactGoldHud={compactGoldHud} />
    </main>
  </GameContext.Provider>;
}

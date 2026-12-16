'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useRef, type ReactNode } from 'react';
import { Alert, Button } from '@/components/ui';
import styles from '@/styles/story.module.css';
import { GameContext, useGameSession } from './_components/useGame';
import { gamePath, gameRoutes } from './_components/gameRoutes';
import { attributeLabels, profiles } from '@/content/profiles';
import { BackpackPanel, LifeHearts } from './_components/GameHud';
import './game-quiz.css';

export default function Layout({ children }: { children: ReactNode }) {
  const game = useGameSession();
  const pathname = usePathname();
  const nextDay = pathname === gamePath('arena-next-day');
  const featuredQuiz = pathname === gamePath('sponsorship-quiz') || pathname === gamePath('arena-night') || nextDay;
  const headerClass = featuredQuiz
    ? 'game-quiz-hud sticky top-0 z-3 isolate mx-1.5 my-1 grid min-h-14 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-1 px-2 text-[#f5c670] sm:gap-4 sm:px-5 lg:min-h-16 lg:px-8'
    : styles['game-header'];
  const menu = useRef<HTMLDetailsElement>(null);
  const { loading, student, busy, logout, error, journey, studentOffline } = game;
  if (loading || !student) return <main><p role="status">Loading…</p></main>;
  const attributes = [...profiles[student.profileId].attributes];
  attributes[2] = student.combat;
  attributes[4] = student.camouflage;

  return <GameContext.Provider value={game}>
    <main className={styles['story-screen']}>
      <header className={headerClass}>
        <details ref={menu} className={styles['student-menu']}>
          <summary className={featuredQuiz ? 'flex list-none items-center gap-2 font-serif text-base font-bold sm:text-xl' : undefined}>
            {featuredQuiz && <svg aria-hidden="true" className="size-5 shrink-0 sm:size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M2 5h20M2 12h20M2 19h20" />
            </svg>}
            Menu
          </summary>
          <aside aria-label="Student menu" className={styles['student-menu-panel']}>
            <Button type="button" disabled={busy} onClick={() => void logout()}>Sign out</Button>
            {student.life !== undefined && <ul aria-label="Attributes">
              <li>Life <strong>{student.life}</strong></li>
              {attributeLabels.map((label, index) => <li key={label}>{label} <strong>{attributes[index]}</strong></li>)}
              {student.sponsorship !== undefined && <li>Sponsorship <strong>{student.sponsorship}</strong></li>}
            </ul>}
            {journey && journey.scenes.some((scene) => scene !== student.scene) && <nav aria-label="Visited scenes">
              <ul>
                {journey.scenes.filter((scene) => scene !== student.scene).map((scene) => <li key={scene}>
                  <Link href={gamePath(scene)} onClick={() => { if (menu.current) menu.current.open = false; }}>{gameRoutes[scene].label}</Link>
                </li>)}
              </ul>
            </nav>}
          </aside>
        </details>
        {featuredQuiz && <>
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-[13%] top-1/2 -z-1 hidden h-px bg-linear-to-r from-transparent via-[#946734] to-transparent lg:block" />
          <Image src="/student-access/crest.webp" alt="" width={72} height={72} unoptimized
            className="h-auto w-10 shrink-0 sm:w-14 lg:w-16" />
        </>}
        <LifeHearts life={student.life ?? 7} featuredQuiz={featuredQuiz} />
      </header>
      {children}
      {studentOffline && <p role="status">Connection interrupted. Showing your last saved progress.</p>}
      {error && <Alert>{error}</Alert>}
      <BackpackPanel backpack={student.backpack} featuredQuiz={featuredQuiz} inFlowOnMobile={nextDay} />
    </main>
  </GameContext.Provider>;
}

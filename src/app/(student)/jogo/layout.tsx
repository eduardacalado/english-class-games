'use client';

import Link from 'next/link';
import { useRef, type ReactNode } from 'react';
import { Alert, Button } from '@/components/ui';
import styles from '@/styles/story.module.css';
import { GameContext, useGameSession } from './_components/useGame';
import { gamePath, gameRoutes } from './_components/gameRoutes';
import { attributeLabels, profiles } from '@/content/profiles';
import { BackpackPanel, LifeHearts } from './_components/GameHud';

export default function Layout({ children }: { children: ReactNode }) {
  const game = useGameSession();
  const menu = useRef<HTMLDetailsElement>(null);
  const { loading, student, busy, logout, error, journey, studentOffline } = game;
  if (loading || !student) return <main><p role="status">Loading…</p></main>;
  const attributes = [...profiles[student.profileId].attributes];
  attributes[2] = student.combat;
  attributes[4] = student.camouflage;

  return <GameContext.Provider value={game}>
    <main className={styles['story-screen']}>
      <header className={styles['game-header']}>
        <details ref={menu} className={styles['student-menu']}>
          <summary>Menu</summary>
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
        <LifeHearts life={student.life ?? 7} />
      </header>
      {children}
      {studentOffline && <p role="status">Connection interrupted. Showing your last saved progress.</p>}
      {error && <Alert>{error}</Alert>}
      <BackpackPanel backpack={student.backpack} />
    </main>
  </GameContext.Provider>;
}

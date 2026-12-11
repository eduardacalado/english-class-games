'use client';

import Link from 'next/link';
import { useRef, type ReactNode } from 'react';
import { Alert, Button } from '@/components/ui';
import styles from '@/styles/story.module.css';
import { GameContext, useGameSession } from './_components/useGame';
import { gamePath, gameRoutes } from './_components/gameRoutes';

export default function Layout({ children }: { children: ReactNode }) {
  const game = useGameSession();
  const menu = useRef<HTMLDetailsElement>(null);
  const { loading, student, busy, logout, error, journey, studentOffline } = game;
  if (loading || !student) return <main><p role="status">Loading…</p></main>;

  return <GameContext.Provider value={game}>
    <main className={styles['story-screen']}>
      <details ref={menu} className={styles['student-menu']}>
        <summary>Menu</summary>
        <aside aria-label="Student menu" className={styles['student-menu-panel']}>
          <Button type="button" disabled={busy} onClick={() => void logout()}>Sign out</Button>
          {journey && journey.scenes.some((scene) => scene !== student.scene) && <nav aria-label="Visited scenes">
            <ul>
              {journey.scenes.filter((scene) => scene !== student.scene).map((scene) => <li key={scene}>
                <Link href={gamePath(scene)} onClick={() => { if (menu.current) menu.current.open = false; }}>{gameRoutes[scene].label}</Link>
              </li>)}
            </ul>
          </nav>}
        </aside>
      </details>
      {children}
      {studentOffline && <p role="status">Connection interrupted. Showing your last saved progress.</p>}
      {error && <Alert>{error}</Alert>}
    </main>
  </GameContext.Provider>;
}

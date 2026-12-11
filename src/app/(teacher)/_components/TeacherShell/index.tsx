'use client';

import type { ReactNode } from 'react';
import { styles } from './style';
import { Button, Alert } from '@/components/ui';
import { useSession } from '@/hooks/useSession';
import { TeacherLogin } from '../TeacherLogin';

export function TeacherShell({ children }: { children: ReactNode }) {
  const { session, loading, busy, error, login, logout } = useSession('teacher');
  if (loading) return <main><p role="status">Carregando…</p></main>;
  const signedIn = session?.role === 'teacher';
  return <main className={signedIn ? styles.teacher : styles.entry}>
    {signedIn ? <>
      <header className={styles.header}>
        <a href="/">Entrada do aluno</a>
        <Button variant="secondary" type="button" disabled={busy} onClick={() => void logout()}>Sair</Button>
      </header>
      {children}
      {error && <Alert>{error}</Alert>}
    </> : <TeacherLogin busy={busy} error={error} login={login} />}
  </main>;
}

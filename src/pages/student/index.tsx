import { Button, Alert, Card } from '../../components/ui';
import { useSession } from '../../app/useSession';
import { StudentStory } from './StudentStory';
import { StudentAccess } from './StudentAccess';
import { StudentRegistration } from './StudentRegistration';
import { layout, styles } from './style';

export function StudentPage() {
  const { session, loading, busy, error, student, studentOffline, registering, login, register, switchEntry, advance, logout } = useSession('student');
  if (loading) return <main><p role="status">Loading…</p></main>;
  return <main className={student ? styles['story-screen'] : layout.entry}>
    {session?.role === 'student' ? <>
      <details className={styles['student-menu']}>
        <summary>Menu</summary>
        <aside aria-label="Student menu" className={styles['student-menu-panel']}>
          <Button type="button" disabled={busy} onClick={() => void logout()}>Sign out</Button>
        </aside>
      </details>
      <StudentStory student={session} onAdvance={(destination) => advance(session, destination)} />
      {studentOffline && <p role="status">Connection interrupted. Showing your last saved progress.</p>}
    </> : <Card className={layout.entryCard}>
      {registering
        ? <StudentRegistration busy={busy} register={register} switchEntry={switchEntry} />
        : <StudentAccess busy={busy} login={login} switchEntry={switchEntry} />}
      {error && !student && <Alert>{error}</Alert>}
    </Card>}
    {error && student && <Alert>{error}</Alert>}
  </main>;
}

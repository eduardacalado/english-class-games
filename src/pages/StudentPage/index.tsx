import layout from '../../app/entry.module.css';
import { Button, Input, Label, Alert, Card } from '../../components/ui';
import { useSession } from '../../app/useSession';
import { profiles } from '../../content/profiles';
import { StudentStory } from '../../components/student/StudentStory';
import { styles } from './style';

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
      {registering ? <>
      <h1>Register for your class</h1>
      <form className={styles['enrollment-form']} onSubmit={register}>
        <Label>Class registration code <Input name="joinCode" required autoCapitalize="characters" autoComplete="off" /></Label>
        <Label>Your name <Input name="name" required maxLength={100} autoComplete="name" /></Label>
        <Label>District <select name="district" defaultValue="" required>
          <option value="" disabled>Choose a district</option>
          {Object.values(profiles).map(({ district, industry }) =>
            <option key={district} value={district}>District {district} · {industry}</option>
          )}
        </select></Label>
        <div className={styles['story-actions']}>
          <Button disabled={busy}>Save and join</Button>
          <Button type="button" disabled={busy} variant="secondary" onClick={switchEntry}>Back to sign in</Button>
        </div>
      </form>
    </> : <>
      <h1>Join your class</h1>
      <form onSubmit={login}>
        <Label>Access code <Input
          name="code"
          type="text"
          autoComplete="off"
          autoCapitalize="characters"
          required
        /></Label>
        <Button disabled={busy}>Join</Button>
      </form>
      <div className={styles['story-actions']}>
        <Button type="button" disabled={busy} variant="secondary" onClick={switchEntry}>Register for the first time</Button>
        <a className={styles['teacher-access']} href="/professora">Teacher access</a>
      </div>
    </>}
    {error && !student && <Alert>{error}</Alert>}
    </Card>}
    {error && student && <Alert>{error}</Alert>}
  </main>;
}

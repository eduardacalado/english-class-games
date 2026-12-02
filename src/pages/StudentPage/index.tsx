import { useSession } from '../../app/useSession';
import { profiles } from '../../content/profiles';
import { StudentStory } from '../../components/student/StudentStory';
import { styles } from './style';

export function StudentPage() {
  const { session, loading, busy, error, student, studentOffline, registering, login, register, switchEntry, advance, logout } = useSession('student');
  if (loading) return <main><p role="status">Loading…</p></main>;
  return <main className={student ? styles['story-screen'] : undefined}>
    {session?.role === 'student' ? <>
      <details className={styles['student-menu']}>
        <summary>Menu</summary>
        <aside aria-label="Student menu" className={styles['student-menu-panel']}>
          <button type="button" disabled={busy} onClick={() => void logout()}>Sign out</button>
        </aside>
      </details>
      <StudentStory student={session} onAdvance={(destination) => advance(session, destination)} />
      {studentOffline && <p role="status">Connection interrupted. Showing your last saved progress.</p>}
    </> : registering ? <>
      <h1>Register for your class</h1>
      <form className={styles['enrollment-form']} onSubmit={register}>
        <label>Class registration code <input name="joinCode" required autoCapitalize="characters" autoComplete="off" /></label>
        <label>Your name <input name="name" required maxLength={100} autoComplete="name" /></label>
        <label>District <select name="district" defaultValue="" required>
          <option value="" disabled>Choose a district</option>
          {Object.values(profiles).map(({ district, industry }) =>
            <option key={district} value={district}>District {district} · {industry}</option>
          )}
        </select></label>
        <div className={styles['story-actions']}>
          <button disabled={busy}>Save and join</button>
          <button type="button" disabled={busy} onClick={switchEntry}>Back to sign in</button>
        </div>
      </form>
    </> : <>
      <h1>Join your class</h1>
      <form onSubmit={login}>
        <label>Access code <input
          name="code"
          type="text"
          autoComplete="off"
          autoCapitalize="characters"
          required
        /></label>
        <button disabled={busy}>Join</button>
      </form>
      <div className={styles['story-actions']}>
        <button type="button" disabled={busy} onClick={switchEntry}>Register for the first time</button>
        <a className={styles['teacher-access']} href="/professora">Teacher access</a>
      </div>
    </>}
    {error && <p role="alert">{error}</p>}
  </main>;
}

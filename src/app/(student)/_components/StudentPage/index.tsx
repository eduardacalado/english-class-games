import { Button, Alert, Card } from '@/components/ui';
import { useStudentPage, type StudentPageProps } from './useStudentPage';
import { StudentStory } from '../../jogo/_components/StudentStory';
import { StudentAccess } from '../StudentAccess';
import { StudentRegistration } from '../../cadastro/_components/StudentRegistration';
import { layout, styles } from './style';

export function StudentPage(props: StudentPageProps) {
  const { student, loading, busy, error, studentOffline, showRegistration, login, register, toggleRegistration, advance, logout } = useStudentPage(props);
  if (loading) return <main><p role="status">Loading…</p></main>;
  return <main className={student ? styles['story-screen'] : layout.entry}>
    {student ? <>
      <details className={styles['student-menu']}>
        <summary>Menu</summary>
        <aside aria-label="Student menu" className={styles['student-menu-panel']}>
          <Button type="button" disabled={busy} onClick={() => void logout()}>Sign out</Button>
        </aside>
      </details>
      <StudentStory student={student} onAdvance={(destination) => advance(student, destination)} />
      {studentOffline && <p role="status">Connection interrupted. Showing your last saved progress.</p>}
    </> : <Card className={layout.entryCard}>
      {showRegistration
        ? <StudentRegistration busy={busy} register={register} switchEntry={toggleRegistration} />
        : <StudentAccess busy={busy} login={login} switchEntry={toggleRegistration} />}
      {error && !student && <Alert>{error}</Alert>}
    </Card>}
    {error && student && <Alert>{error}</Alert>}
  </main>;
}

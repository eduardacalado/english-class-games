import { styles } from './style';
import { Button, Alert } from '../../components/ui';
import { useSession } from '../../app/useSession';
import { ClassList } from './ClassList';
import { TeacherLogin } from './TeacherLogin';

interface TeacherPageProps {
  classId?: string;
  navigate: (path: string) => void;
}

export function TeacherPage({ classId, navigate }: TeacherPageProps) {
  const { session, loading, busy, error, login, logout } = useSession('teacher');
  if (loading) return <main><p role="status">Carregando…</p></main>;
  const signedIn = session?.role === 'teacher';
  return <main className={signedIn ? styles.teacher : styles.entry}>
    {signedIn ? <>
      <header className={styles.header}>
        <a href="/">Entrada do aluno</a>
        <Button variant="secondary" type="button" disabled={busy} onClick={() => void logout()}>Sair</Button>
      </header>
      <ClassList key={classId} classId={classId} navigate={navigate} />
      {error && <Alert>{error}</Alert>}
    </> : <TeacherLogin busy={busy} error={error} login={login} />}
  </main>;
}

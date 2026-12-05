import layout from '../../app/entry.module.css';
import { Button, Input, Label, Alert, Card } from '../../components/ui';
import { useSession } from '../../app/useSession';
import { TeacherClasses } from '../../components/teacher/TeacherClasses';

export function TeacherPage() {
  const { session, loading, busy, error, login, logout } = useSession('teacher');
  if (loading) return <main><p role="status">Carregando…</p></main>;
  const signedIn = session?.role === 'teacher';
  return <main className={signedIn ? layout.teacher : layout.entry}>
    {signedIn ? <>
      <header className={layout.header}>
        <a href="/">Entrada do aluno</a>
        <Button variant="secondary" type="button" disabled={busy} onClick={() => void logout()}>Sair</Button>
      </header>
      <TeacherClasses />
      {error && <Alert>{error}</Alert>}
    </> : <Card className={layout.entryCard}>
      <h1>Acesso da professora</h1>
      <form onSubmit={login}>
        <Label>Senha <Input name="password" type="password" autoComplete="current-password" autoCapitalize="none" required /></Label>
        <Button disabled={busy}>Entrar</Button>
      </form>
      {error && <Alert>{error}</Alert>}
      <nav><a href="/">Entrada do aluno</a></nav>
    </Card>}
  </main>;
}

import { useSession } from '../../app/useSession';
import { TeacherClasses } from '../../components/teacher/TeacherClasses';

export function TeacherPage() {
  const { session, loading, busy, error, login, logout } = useSession('teacher');
  if (loading) return <main><p role="status">Carregando…</p></main>;
  return <main>
    {session?.role === 'teacher' ? <>
      <TeacherClasses />
      <button type="button" onClick={() => void logout()}>Sair</button>
    </> : <>
      <h1>Acesso da professora</h1>
      <form onSubmit={login}>
        <label>Senha <input name="password" type="password" autoComplete="current-password" autoCapitalize="none" required /></label>
        <button disabled={busy}>Entrar</button>
      </form>
    </>}
    {error && <p role="alert">{error}</p>}
    <nav><a href="/">Entrada do aluno</a></nav>
  </main>;
}

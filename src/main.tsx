import { type FormEvent, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { api } from './api';
import { StationReview } from './StationReview';
import { stationIds } from './station-content';
import { StudentStory, type AmpertChoice, type Scene, type StoryAction, type StudentSession } from './StudentStory';

type Session =
  | { role: 'teacher' }
  | StudentSession;
type Classroom = { id: number; name: string };
type ClassDetails = Classroom & { participants: { id: number; name: string; code: string; ampertChoice: AmpertChoice | null }[] };

const teacherPage = window.location.pathname === '/professora';
document.documentElement.lang = teacherPage ? 'pt-BR' : 'en';

function TeacherClasses() {
  const [classes, setClasses] = useState<Classroom[]>([]);
  const [current, setCurrent] = useState<ClassDetails>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const report = (error: unknown) => setError(error instanceof Error ? error.message : 'Falha na conexão.');

  useEffect(() => {
    api<Classroom[]>('/admin/classes').then(setClasses).catch(report);
  }, []);

  const classId = current?.id;
  useEffect(() => {
    if (classId === undefined) return;
    let active = true;
    const timer = window.setInterval(async () => {
      try {
        const classroom = await api<ClassDetails>('/admin/classes/' + classId);
        if (active) setCurrent((selected) => selected?.id === classId ? classroom : selected);
      } catch {
        // Keep the last classroom data visible until the next update.
      }
    }, 3000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [classId]);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setError('');
    setBusy(true);
    try {
      const classroom = await api<ClassDetails>('/admin/classes', { name: new FormData(form).get('name') });
      setClasses((previous) => [{ id: classroom.id, name: classroom.name }, ...previous]);
      setCurrent(classroom);
      form.reset();
    } catch (error) {
      report(error);
    } finally {
      setBusy(false);
    }
  }

  async function resume(id: number) {
    setError('');
    setBusy(true);
    try {
      setCurrent(await api<ClassDetails>('/admin/classes/' + id));
    } catch (error) {
      report(error);
    } finally {
      setBusy(false);
    }
  }

  return <>
    <h1>Turmas</h1>
    <form onSubmit={create}>
      <label>Nome da turma <input name="name" required maxLength={100} /></label>
      <button disabled={busy}>Criar turma</button>
    </form>
    {classes.length > 0 && <ul>
      {classes.map((item) => <li key={item.id}>
        <button disabled={busy} onClick={() => void resume(item.id)}>Retomar {item.name}</button>
      </li>)}
    </ul>}
    {error && <p role="alert">{error}</p>}
    {current && <section aria-labelledby="class-name">
      <h2 id="class-name">{current.name}</h2>
      <table>
        <thead><tr><th>Participante</th><th>Código individual</th><th>Convite de Ampert</th></tr></thead>
        <tbody>{current.participants.map((student) => <tr key={student.id}>
          <td>{student.name}</td><td><code>{student.code}</code></td>
          <td>{student.ampertChoice ? { accept: 'Aceitou', decline: 'Recusou' }[student.ampertChoice] : '—'}</td>
        </tr>)}</tbody>
      </table>
      {stationIds.map((station) => <StationReview key={current.id + '-' + station} classId={current.id} station={station} />)}
    </section>}
  </>;
}

function App() {
  const [session, setSession] = useState<Session>();
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const role = teacherPage ? 'teacher' : 'student';
  const field = teacherPage ? 'password' : 'code';

  useEffect(() => {
    api<Session>('/session').then(setSession).catch(() => {}).finally(() => setLoading(false));
  }, []);

  function report(error: unknown) {
    setError(error instanceof Error ? error.message : (teacherPage ? 'Falha na conexão.' : 'Connection failed.'));
  }

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get(field);
    setBusy(true);
    setError('');
    try {
      await api('/login/' + role, { [field]: value });
      setSession(await api<Session>('/session'));
    } catch (error) {
      report(error);
    } finally {
      setBusy(false);
    }
  }

  async function advance(student: StudentSession, destination?: StoryAction) {
    setError('');
    try {
      if (destination && 'ampertChoice' in destination) {
        const updated = await api<StudentSession>('/student/ampert/choice', { choice: destination.ampertChoice });
        setSession((current) => current === student ? updated : current);
      } else if (destination && 'station' in destination) {
        const updated = await api<StudentSession>(`/student/${destination.station}/${destination.action}`, {});
        setSession((current) => current === student ? updated : current);
      } else {
        const { scene } = await api<{ scene: Scene }>('/student/advance', { scene: student.scene, ...destination });
        setSession((current) => current === student ? { ...student, scene } : current);
      }
    } catch (error) {
      report(error);
    }
  }

  async function logout() {
    setError('');
    try {
      await api('/logout', {});
      setSession(undefined);
    } catch (error) {
      report(error);
    }
  }

  if (loading) return <p role="status">{teacherPage ? 'Carregando…' : 'Loading…'}</p>;
  return <main>
    {session?.role === role ? <>
      {session.role === 'teacher' ? <TeacherClasses />
        : <StudentStory student={session} onAdvance={(destination) => advance(session, destination)} />}
      <button type="button" onClick={() => void logout()}>{teacherPage ? 'Sair' : 'Sign out'}</button>
    </> : <>
      <h1>{teacherPage ? 'Acesso da professora' : 'Join your class'}</h1>
      <form onSubmit={login}>
        <label>{teacherPage ? 'Senha' : 'Access code'} <input
          name={field}
          type={teacherPage ? 'password' : 'text'}
          autoComplete={teacherPage ? 'current-password' : 'off'}
          autoCapitalize={teacherPage ? 'none' : 'characters'}
          required
        /></label>
        <button disabled={busy}>{teacherPage ? 'Entrar' : 'Join'}</button>
      </form>
    </>}
    {error && <p role="alert">{error}</p>}
    <nav><a href={teacherPage ? '/' : '/professora'}>{teacherPage ? 'Entrada do aluno' : 'Acesso da professora'}</a></nav>
  </main>;
}

createRoot(document.getElementById('root')!).render(<App />);

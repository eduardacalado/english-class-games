import { type FormEvent, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { api } from './api';
import { ClassDashboard } from './ClassDashboard';
import { StudentStory, type Scene, type StoryAction, type StudentSession } from './StudentStory';

type Session =
  | { role: 'teacher' }
  | StudentSession;
type Classroom = { id: number; name: string };

const teacherPage = window.location.pathname === '/professora';
document.documentElement.lang = teacherPage ? 'pt-BR' : 'en';

function TeacherClasses() {
  const [classes, setClasses] = useState<Classroom[]>([]);
  const [current, setCurrent] = useState<Classroom>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const report = (error: unknown) => setError(error instanceof Error ? error.message : 'Falha na conexão.');

  useEffect(() => {
    api<Classroom[]>('/admin/classes').then(setClasses).catch(report);
  }, []);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setError('');
    setBusy(true);
    try {
      const classroom = await api<Classroom>('/admin/classes', { name: new FormData(form).get('name') });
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
      setCurrent(await api<Classroom>('/admin/classes/' + id));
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
    {current && <ClassDashboard key={current.id} classId={current.id} name={current.name} />}
  </>;
}

function App() {
  const [session, setSession] = useState<Session>();
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const role = teacherPage ? 'teacher' : 'student';
  const field = teacherPage ? 'password' : 'code';
  const studentRequest = useRef(0);
  const studentBusy = useRef(false);
  const student = session?.role === 'student' ? session : undefined;
  const [studentOffline, setStudentOffline] = useState(false);
  const scene = student?.scene;

  useEffect(() => {
    if (!scene || !['training-room', 'ampert', 'ampert-pause', 'training-pause'].includes(scene)) return;
    let active = true;
    let timer: number;
    async function refresh() {
      const request = studentRequest.current;
      if (!studentBusy.current) {
        try {
          const updated = await api<StudentSession>('/session');
          if (active && request === studentRequest.current && updated.role === 'student') {
            setStudentOffline(false);
            setSession((current) => current?.role === 'student' && JSON.stringify(current) !== JSON.stringify(updated)
              ? updated : current);
          }
        } catch {
          if (active && request === studentRequest.current) setStudentOffline(true);
        }
      }
      if (active) timer = window.setTimeout(refresh, 1500);
    }
    timer = window.setTimeout(refresh, 1500);
    return () => { active = false; window.clearTimeout(timer); };
  }, [scene]);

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
    studentBusy.current = true;
    studentRequest.current++;
    setError('');
    setStudentOffline(false);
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
    } finally {
      studentBusy.current = false;
    }
  }

  async function logout() {
    studentRequest.current++;
    setStudentOffline(false);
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
      {studentOffline && <p role="status">Connection interrupted. Showing your last saved progress.</p>}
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

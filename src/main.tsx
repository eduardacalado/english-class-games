import { type FormEvent, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { api } from './api';
import { ClassDashboard } from './ClassDashboard';
import { profiles } from './profiles';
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
  const [confirmDelete, setConfirmDelete] = useState<number>();
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const report = (error: unknown) => setError(error instanceof Error ? error.message : 'Falha na conexão.');

  useEffect(() => {
    api<Classroom[]>('/admin/classes').then(setClasses).catch(report);
  }, []);

  async function remove(classroom: Classroom) {
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await api('/admin/classes/' + classroom.id, undefined, 'DELETE');
      setClasses((previous) => previous.filter(({ id }) => id !== classroom.id));
      setCurrent(undefined);
      setConfirmDelete(undefined);
      setNotice(`Turma “${classroom.name}” excluída.`);
    } catch (error) {
      report(error);
    } finally {
      setBusy(false);
    }
  }

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setConfirmDelete(undefined);
    setNotice('');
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
    setConfirmDelete(undefined);
    setNotice('');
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
    {notice && <p role="status">{notice}</p>}
    {current && <>
      {confirmDelete === current.id ? <section aria-labelledby="delete-class-heading">
        <h2 id="delete-class-heading">Excluir a turma “{current.name}”?</h2>
        <p>Essa ação apaga permanentemente os cadastros, códigos, respostas e progresso da turma.</p>
        <div className="story-actions">
          <button disabled={busy} onClick={() => setConfirmDelete(undefined)}>Cancelar</button>
          <button disabled={busy} onClick={() => void remove(current)}>Excluir definitivamente</button>
        </div>
      </section> : <button disabled={busy} onClick={() => setConfirmDelete(current.id)}>Excluir turma</button>}
      <ClassDashboard key={current.id} classId={current.id} name={current.name} />
    </>}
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
  const [registering, setRegistering] = useState(false);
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

  async function register(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    try {
      setSession(await api<StudentSession>('/register/student', {
        joinCode: fields.get('joinCode'),
        name: fields.get('name'),
        district: Number(fields.get('district')),
      }));
      setRegistering(false);
    } catch (error) {
      report(error);
    } finally {
      setBusy(false);
    }
  }

  function switchEntry() {
    setError('');
    setRegistering(!registering);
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
    </> : registering && !teacherPage ? <>
      <h1>Register for your class</h1>
      <form className="enrollment-form" onSubmit={register}>
        <label>Class registration code <input name="joinCode" required autoCapitalize="characters" autoComplete="off" /></label>
        <label>Your name <input name="name" required maxLength={100} autoComplete="name" /></label>
        <label>District <select name="district" defaultValue="" required>
          <option value="" disabled>Choose a district</option>
          {Object.values(profiles).map(({ district, industry }) =>
            <option key={district} value={district}>District {district} · {industry}</option>
          )}
        </select></label>
        <div className="story-actions">
          <button disabled={busy}>Save and join</button>
          <button type="button" disabled={busy} onClick={switchEntry}>Back to sign in</button>
        </div>
      </form>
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
      {!teacherPage && <div className="story-actions">
        <button type="button" disabled={busy} onClick={switchEntry}>Register for the first time</button>
      </div>}
    </>}
    {error && <p role="alert">{error}</p>}
    <nav><a href={teacherPage ? '/' : '/professora'}>{teacherPage ? 'Entrada do aluno' : 'Teacher access'}</a></nav>
  </main>;
}

createRoot(document.getElementById('root')!).render(<App />);

import { type FormEvent, useEffect, useRef, useState } from 'react';
import { ApiError } from '@/http/client';
import type { Backpack, StudentSession, StoryAction, Session } from '@/http/contracts';
import { getSession, loginSession, registerStudent, progressInterview, chooseAmpert, navigateStation, advanceScene, logoutSession } from '@/http/operations';

export function useSession(role: Session['role']) {
  const teacherPage = role === 'teacher';
  const [session, setSession] = useState<Session>();
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const field = teacherPage ? 'password' : 'code';
  const studentRequest = useRef(0);
  const studentBusy = useRef(false);
  const student = session?.role === 'student' ? session : undefined;
  const [studentOffline, setStudentOffline] = useState(false);
  const hasActiveSession = session?.role === role;

  useEffect(() => {
    if (!hasActiveSession) return;
    let active = true;
    let timer: number;
    async function refresh() {
      const request = studentRequest.current;
      if (!studentBusy.current) {
        try {
          const updated = await getSession();
          if (active && request === studentRequest.current) {
            if (updated.role !== role) setSession(undefined);
            else if (updated.role === 'student') {
              setStudentOffline(false);
              setSession((current) => current?.role === 'student' && JSON.stringify(current) !== JSON.stringify(updated)
                ? updated : current);
            }
          }
        } catch (error) {
          if (active && request === studentRequest.current) {
            if (error instanceof ApiError && error.status === 401) setSession(undefined);
            else if (role === 'student') setStudentOffline(true);
          }
        }
      }
      if (active) timer = window.setTimeout(refresh, 1500);
    }
    timer = window.setTimeout(refresh, 1500);
    return () => { active = false; window.clearTimeout(timer); };
  }, [hasActiveSession, role]);

  useEffect(() => {
    let active = true;
    getSession().then((current) => {
      if (active) setSession(current);
    }).catch(() => {}).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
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
      await loginSession(role, { [field]: value });
      setSession(await getSession());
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
      setSession(await registerStudent({
        joinCode: fields.get('joinCode'),
        name: fields.get('name'),
        district: Number(fields.get('district')),
      }));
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
      if (destination && 'interviewPosition' in destination) {
        const updated = await progressInterview(destination.interviewPosition);
        setSession((current) => current === student ? updated : current);
        return updated.scene;
      } else if (destination && 'ampertChoice' in destination) {
        const updated = await chooseAmpert(destination.ampertChoice);
        setSession((current) => current === student ? updated : current);
        return updated.scene;
      } else if (destination && 'station' in destination) {
        const updated = await navigateStation(destination.station, destination.action);
        setSession((current) => current === student ? updated : current);
        return updated.scene;
      } else {
        const { scene } = await advanceScene(student.scene);
        setSession((current) => current === student ? { ...student, scene } : current);
        return scene;
      }
    } catch (error) {
      report(error);
    } finally {
      studentBusy.current = false;
    }
  }

  async function logout() {
    setBusy(true);
    studentRequest.current++;
    setStudentOffline(false);
    setError('');
    try {
      await logoutSession();
      setSession(undefined);
    } catch (error) {
      report(error);
    } finally {
      setBusy(false);
    }
  }

  function updateArenaProgress(progress: { life: number; backpack?: Backpack }) {
    studentRequest.current++;
    setSession((current) => current?.role === 'student' ? { ...current, ...progress } : current);
  }

  return { session, loading, busy, error, student, studentOffline, login, register, advance, logout, updateArenaProgress };
}

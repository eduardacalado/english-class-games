import { useEffect, useState } from 'react';
import { clearStudentProgress, getDashboard, reopenLatestStudentPhase, reviewAttempt, startArenaRound } from '@/http/operations';
import type { Dashboard, ReviewAction, StationId } from '@/http/contracts';

export function useClassDashboard(classId: number) {
  const [summary, setSummary] = useState<Dashboard>();
  const [busy, setBusy] = useState(false);
  const [offline, setOffline] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (busy) return;
    let active = true;
    let timer: number;
    async function refresh() {
      try {
        const dashboard = await getDashboard(classId);
        if (active) {
          setSummary(dashboard);
          setOffline(false);
        }
      } catch {
        if (active) setOffline(true);
      }
      if (active) timer = window.setTimeout(refresh, 1500);
    }
    void refresh();
    return () => { active = false; window.clearTimeout(timer); };
  }, [classId, busy]);

  async function review(station: StationId, id: number, action: ReviewAction) {
    setBusy(true);
    setError('');
    try {
      await reviewAttempt(classId, station, id, action);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Falha na conexão.');
    } finally {
      setBusy(false);
    }
  }

  async function clearProgress(studentId: number) {
    setBusy(true);
    setError('');
    try {
      await clearStudentProgress(classId, studentId);
      return true;
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Falha na conexão.');
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function reopenLatestPhase(studentId: number) {
    setBusy(true);
    setError('');
    try {
      await reopenLatestStudentPhase(classId, studentId);
      return true;
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Falha na conexão.');
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function startArena() {
    setBusy(true);
    setError('');
    try {
      await startArenaRound(classId);
      setSummary(await getDashboard(classId));
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Falha na conexão.');
    } finally {
      setBusy(false);
    }
  }

  return { summary, busy, offline, error, review, clearProgress, reopenLatestPhase, startArena };
}

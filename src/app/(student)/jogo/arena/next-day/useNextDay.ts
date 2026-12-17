import { useCallback, useEffect, useRef, useState } from 'react';
import type { NextDayState } from '@/http/contracts';
import { getNextDay } from '@/http/operations';
import { roundImpact } from './roundImpact.mjs';

export function useNextDay(readOnly: boolean) {
  const [battle, setBattle] = useState<NextDayState>();
  const [damageSide, setDamageSide] = useState<'tribute' | 'mutt'>();
  const [seconds, setSeconds] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const mounted = useRef(false);
  const pending = useRef(false);
  const deadline = useRef(0);
  const lastBattle = useRef<NextDayState>(undefined);

  const submit = useCallback(async (request: () => Promise<NextDayState | void>) => {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError('');
    try {
      const saved = await request();
      if (mounted.current && saved) {
        const impact = roundImpact(lastBattle.current, saved);
        lastBattle.current = saved;
        const remainingMs = 'remainingMs' in saved ? saved.remainingMs : 0;
        deadline.current = performance.now() + remainingMs;
        setSeconds(Math.ceil(remainingMs / 1_000));
        setDamageSide(impact);
        setBattle(saved);
      }
    } catch (error) {
      if (mounted.current) setError(error instanceof Error ? error.message : 'Connection failed.');
    } finally {
      pending.current = false;
      if (mounted.current) setBusy(false);
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    void submit(getNextDay);
    return () => { mounted.current = false; };
  }, [submit]);

  useEffect(() => {
    if (readOnly || error || (battle?.phase !== 'question' && battle?.phase !== 'reveal')) return;
    const timer = window.setInterval(() => {
      const remainingMs = Math.max(0, deadline.current - performance.now());
      setSeconds(Math.ceil(remainingMs / 1_000));
      if (remainingMs === 0 && !pending.current) void submit(getNextDay);
    }, 100);
    return () => window.clearInterval(timer);
  }, [battle, error, readOnly, submit]);

  return { battle, damageSide, seconds, busy, error, submit };
}

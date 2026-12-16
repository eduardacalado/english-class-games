import { useEffect, useRef, useState } from 'react';
import type { NightState } from '@/http/contracts';
import { getFirstNight } from '@/http/operations';
import { useGame } from '../../_components/useGame';

function errorMessage(error: unknown) {
  if (error instanceof Error) return error.message;
  return 'Connection failed.';
}

export function useFirstNight() {
  const { updateArenaProgress } = useGame();
  const [night, setNight] = useState<NightState>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  const pending = useRef(false);

  useEffect(() => {
    let active = true;
    setBusy(true);
    getFirstNight().then((saved) => {
      if (active) {
        setNight(saved);
        setError('');
      }
    }).catch((error) => {
      if (active) setError(errorMessage(error));
    }).finally(() => {
      if (active) setBusy(false);
    });
    return () => { active = false; };
  }, [reload]);

  async function submit(action: () => Promise<NightState | void>) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError('');
    try {
      const saved = await action();
      if (saved) {
        if (saved.phase === 'result') updateArenaProgress({ life: saved.life });
        setNight(saved);
      }
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return { night, busy, error, submit, refresh: () => setReload((attempts) => attempts + 1) };
}

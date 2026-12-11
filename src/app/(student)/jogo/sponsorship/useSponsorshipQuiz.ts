import { useEffect, useRef, useState } from 'react';
import { answerSponsorship, getSponsorship } from '@/http/operations';
import type { SponsorshipState } from '@/http/contracts';
import { gamePath } from '../_components/gameRoutes';

export function useSponsorshipQuiz(readOnly: boolean) {
  const [state, setState] = useState<SponsorshipState>();
  const [seconds, setSeconds] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef(false);
  const deadline = useRef(0);

  async function request(load: () => Promise<SponsorshipState>) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    try {
      const next = await load();
      if ('result' in next && !readOnly) {
        window.location.replace(gamePath('sponsorship-result'));
        return;
      }
      setError('');
      setState(next);
      if ('remainingMs' in next) {
        deadline.current = performance.now() + next.remainingMs;
        setSeconds(Math.ceil(next.remainingMs / 1000));
      }
    } catch {
      setError('Could not connect. The quiz timer keeps running.');
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  useEffect(() => {
    void request(getSponsorship);
    const timer = window.setInterval(() => {
      if (!deadline.current) return;
      const remaining = Math.max(0, deadline.current - performance.now());
      setSeconds(Math.ceil(remaining / 1000));
      if (remaining === 0) {
        deadline.current = 0;
        void request(getSponsorship);
      }
    }, 100);
    return () => window.clearInterval(timer);
  }, [readOnly]);

  const answer = (option: string) => {
    if (!readOnly && state && 'position' in state && seconds > 0) {
      void request(() => answerSponsorship(state.position, option));
    }
  };
  return { state, seconds, busy, error, answer, refresh: () => request(getSponsorship) };
}

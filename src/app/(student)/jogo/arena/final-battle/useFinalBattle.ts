import { useCallback, useEffect, useRef, useState } from 'react';
import type { FinalBattleState } from '@/http/contracts';
import { answerFinalBattle, getFinalBattle, useFinalBattleBomb } from '@/http/operations';

export function useFinalBattle(readOnly: boolean) {
  const [battle, setBattle] = useState<FinalBattleState>();
  const [seconds, setSeconds] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const mounted = useRef(false);
  const pending = useRef(false);
  const deadline = useRef(0);

  const receive = useCallback((state: FinalBattleState) => {
    if (!mounted.current) return;
    const remainingMs = 'remainingMs' in state ? state.remainingMs : 0;
    deadline.current = performance.now() + remainingMs;
    setSeconds(Math.ceil(remainingMs / 1_000));
    setBattle(state);
    setError('');
  }, []);

  const poll = useCallback(async () => {
    if (pending.current) return;
    try {
      receive(await getFinalBattle());
    } catch (requestError) {
      if (mounted.current) setError(requestError instanceof Error ? requestError.message : 'Connection failed.');
    }
  }, [receive]);

  const act = useCallback(async (request: () => Promise<FinalBattleState>) => {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    try {
      receive(await request());
    } catch (requestError) {
      if (mounted.current) setError(requestError instanceof Error ? requestError.message : 'Connection failed.');
    } finally {
      pending.current = false;
      if (mounted.current) setBusy(false);
    }
  }, [receive]);

  useEffect(() => {
    mounted.current = true;
    void poll();
    const pollTimer = window.setInterval(() => void poll(), 750);
    return () => {
      mounted.current = false;
      window.clearInterval(pollTimer);
    };
  }, [poll]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const remainingMs = Math.max(0, deadline.current - performance.now());
      setSeconds(Math.ceil(remainingMs / 1_000));
    }, 100);
    return () => window.clearInterval(timer);
  }, []);

  const answer = useCallback((turn: number, position: number, option: string) => {
    if (!battle) return;
    void act(() => answerFinalBattle(battle.roundId, turn, position, option));
  }, [act, battle]);

  const useBomb = useCallback(() => {
    if (!battle) return;
    void act(() => useFinalBattleBomb(battle.roundId));
  }, [act, battle]);

  return { battle, seconds, busy, error, readOnly, poll, answer, useBomb };
}

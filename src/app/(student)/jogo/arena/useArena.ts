import { useEffect, useRef, useState } from 'react';
import type { ArenaState } from '@/http/contracts';
import { getArena, markArenaPresence } from '@/http/operations';

function errorMessage(error: unknown) {
  if (error instanceof Error) return error.message;
  return 'Connection failed.';
}

export function useArena({ sharedRoom = false } = {}) {
  const [arena, setArena] = useState<ArenaState>();
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [reload, setReload] = useState(0);
  const actionInProgress = useRef(false);
  const revision = useRef(0);

  useEffect(() => {
    let active = true;
    let timer: number;
    let lastPresence = -Infinity;
    let waitingForStart = sharedRoom;
    async function refreshArena() {
      const requestRevision = revision.current;
      if (!actionInProgress.current) {
        try {
          const time = performance.now();
          const sendPresence = waitingForStart && time - lastPresence >= 3000;
          const next = await (sendPresence ? markArenaPresence() : getArena());
          if (sendPresence) lastPresence = time;
          waitingForStart = sharedRoom && next.phase === 'room' && next.roundId === null;
          if (active && requestRevision === revision.current) {
            setArena(next);
            setLoadError('');
          }
        } catch (error) {
          if (active && requestRevision === revision.current) setLoadError(errorMessage(error));
        }
      }
      if (active && sharedRoom) timer = window.setTimeout(refreshArena, 400);
    }
    void refreshArena();
    return () => { active = false; window.clearTimeout(timer); };
  }, [sharedRoom, reload]);

  async function submitArenaAction(action: () => Promise<ArenaState>) {
    if (actionInProgress.current) return;
    actionInProgress.current = true;
    revision.current += 1;
    setBusy(true);
    setActionError('');
    try {
      setArena(await action());
      setLoadError('');
    } catch (error) {
      setActionError(errorMessage(error));
      setReload((attempt) => attempt + 1);
    } finally {
      actionInProgress.current = false;
      setBusy(false);
    }
  }

  function refresh() {
    setActionError('');
    setReload((attempt) => attempt + 1);
  }

  return { arena, busy, loadError, actionError, refresh, submitArenaAction };
}

export function useArenaCountdown(opensAt: number | null, serverNow: number | undefined) {
  const [countdown, setCountdown] = useState<{ opensAt: number; seconds: number }>();
  const clock = useRef<{ opensAt: number; deadline: number } | undefined>(undefined);
  useEffect(() => {
    if (opensAt === null || serverNow === undefined) return;
    if (clock.current?.opensAt !== opensAt) {
      clock.current = { opensAt, deadline: performance.now() + opensAt - serverNow };
    }
    const { deadline, opensAt: openingTime } = clock.current;
    function tick() {
      const seconds = Math.max(0, Math.ceil((deadline - performance.now()) / 1000));
      setCountdown((last) => last?.opensAt === openingTime && last.seconds === seconds
        ? last : { opensAt: openingTime, seconds });
      if (seconds === 0) window.clearInterval(timer);
    }
    const timer = window.setInterval(tick, 40);
    tick();
    return () => window.clearInterval(timer);
  }, [opensAt, serverNow]);
  if (countdown?.opensAt === opensAt) return countdown.seconds;
  return undefined;
}

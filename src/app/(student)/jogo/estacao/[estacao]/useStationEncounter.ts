import { type FormEvent, useEffect, useRef, useState } from 'react';
import { getStation, updateStation } from '@/http/operations';
import { stationContent } from '@/content/station-content';
import type { StationState, Submission, StationId } from '@/http/contracts';

export function useStationEncounter(station: StationId, navigating: boolean) {
  const { items, portraits, ...content } = stationContent[station];
  const [state, setState] = useState<StationState>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [offline, setOffline] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const stepHeading = useRef<HTMLHeadingElement>(null);
  const status = state?.status ?? 'encounter';

  useEffect(() => {
    if (stepHeading.current) stepHeading.current.focus();
    else if (status === 'encounter') title.current?.focus();
  }, [status]);

  useEffect(() => {
    if (busy || navigating) return;
    let active = true;
    let timer: number;
    async function refresh() {
      try {
        const current = await getStation(station);
        if (!active) return;
        setOffline(false);
        setState(current);
      } catch {
        if (active) setOffline(true);
      }
      if (active) timer = window.setTimeout(refresh, 1500);
    }
    void refresh();
    return () => { active = false; window.clearTimeout(timer); };
  }, [station, busy, navigating]);

  async function update(path: string, body: object) {
    setBusy(true);
    setError('');
    try {
      setState(await updateStation(station, path, body));
      return true;
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Connection failed.');
      return false;
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>, attemptId: number) {
    event.preventDefault();
    const answers = items.map((_, index) =>
      (event.currentTarget.elements.namedItem('answer-' + index) as HTMLInputElement).value);
    return update('/submit', { attemptId, submission: 'written' satisfies Submission, answers });
  }

  return { items, portraits, content, state, error, busy, offline, title, stepHeading, update, submit };
}

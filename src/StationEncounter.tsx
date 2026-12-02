import { type FormEvent, useEffect, useState } from 'react';
import { api } from './api';
import { Choices, Dialogue } from './StoryControls';
import { stationContent, type StationId } from './station-content';

type Submission = 'written' | 'oral';
type StationState = { combat: number; camouflage: number; materialPending?: boolean } & (
  { status: 'encounter' } |
  { id: number; answers: string[]; status: 'editing' | 'waiting' | 'returned' | 'escaped' | 'approved' }
);
export function StationEncounter({ station, onBack, navigating }: {
  station: StationId;
  onBack: () => Promise<void>;
  navigating: boolean;
}) {
  const { items, portraits, ...content } = stationContent[station];
  const endpoint = '/student/' + station;
  const [state, setState] = useState<StationState>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);
  const status = state?.status;

  useEffect(() => {
    if (status !== undefined && status !== 'waiting') return;
    let active = true;
    let timer: number;
    async function refresh() {
      try {
        const current = await api<StationState>(endpoint);
        if (!active) return;
        setError('');
        setState(current);
      } catch (error) {
        if (active) setError(error instanceof Error ? error.message : 'Connection failed.');
      }
      if (active && status === 'waiting') timer = window.setTimeout(refresh, 1500);
    }
    void refresh();
    return () => { active = false; window.clearTimeout(timer); };
  }, [endpoint, status, reload]);

  async function update(path: string, body: object) {
    setBusy(true);
    setError('');
    try {
      setState(await api<StationState>(endpoint + path, body));
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Connection failed.');
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>, attemptId: number) {
    event.preventDefault();
    const answers = items.map((_, index) =>
      (event.currentTarget.elements.namedItem('answer-' + index) as HTMLInputElement).value);
    void update('/submit', { attemptId, submission: 'written' satisfies Submission, answers });
  }

  return <>
    <h1>{content.label}</h1>
    {state && <p>{content.reward === 'combat' ? 'Combat' : 'Camouflage'}: <strong>{state[content.reward]}</strong></p>}
    {!state && !error && <p role="status">Loading…</p>}
    {state?.status === 'encounter' && <div className="story-split">
      <div>
        <p>{content.introduction}</p>
        <Dialogue speaker={content.speaker}>{content.speech}</Dialogue>
        <Choices disabled={busy} options={[
          { label: content.decline, onChoose: () => void update('/choice', { choice: 'escape' }) },
          { label: content.accept, onChoose: () => void update('/choice', { choice: 'fight' }) },
        ]} />
      </div>
      <img src={portraits.encounter} alt="" />
    </div>}
    {(state?.status === 'editing' || state?.status === 'returned') && <>
      <h2>{content.title}</h2>
      {state.status === 'returned' && <p role="status">Your teacher returned your work. Review and send it again.</p>}
      <p>{state.materialPending ? 'Some exercise material is pending. Ask your teacher for oral review.' : content.instructions}</p>
      <form key={state.id} className="station-form" onSubmit={(event) => submit(event, state.id)}>
        {!state.materialPending && <ol type="a">
          {items.map((item, index) => <li key={item}>
            <label>{item}<input name={'answer-' + index} defaultValue={state.answers[index] ?? ''}
              required maxLength={120} disabled={busy} /></label>
          </li>)}
        </ol>}
        <div className="story-actions">
          {!state.materialPending && <button disabled={busy}>Submit answers</button>}
          <button type="button" disabled={busy} onClick={() => void update('/submit', {
            attemptId: state.id, submission: 'oral' satisfies Submission, answers: [],
          })}>Ask for oral review</button>
        </div>
      </form>
    </>}
    {state?.status === 'waiting' && <p role="status">Waiting for your teacher to review your work.</p>}
    {(state?.status === 'approved' || state?.status === 'escaped') && <div className="story-split">
      <div>
        <h2>{state.status === 'approved' ? content.success : content.refusal}</h2>
        <p>{state.status === 'approved' ? '+1 in ' + content.reward : 'Your points stay the same.'}</p>
        <Choices disabled={navigating} options={[{ label: 'Back to training room', onChoose: () => void onBack() }]} />
      </div>
      <img src={portraits[state.status]} alt="" />
    </div>}
    {error && <>
      <p role="alert">{error}</p>
      {!state && <button type="button" onClick={() => { setError(''); setReload((value) => value + 1); }}>Try again</button>}
    </>}
  </>;
}

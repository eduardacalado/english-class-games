import { type FormEvent, useEffect, useState } from 'react';
import { api } from './api';
import { Choices, Dialogue } from './StoryControls';
import { ordinalItems } from './sword-content';

type Submission = 'written' | 'oral';
type SwordState = { combat: number } & (
  { status: 'encounter' } |
  { id: number; answers: string[]; status: 'editing' | 'waiting' | 'returned' | 'escaped' | 'approved' }
);
const portraits = {
  encounter: new URL('./art/panache-encounter.webp', import.meta.url).href,
  approved: new URL('./art/panache-approved.webp', import.meta.url).href,
  escaped: new URL('./art/panache-escaped.webp', import.meta.url).href,
};
const endpoint = '/student/sword';

export function SwordEncounter({ onBack, navigating }: { onBack: () => Promise<void>; navigating: boolean }) {
  const [state, setState] = useState<SwordState>();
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
        const current = await api<SwordState>(endpoint);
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
  }, [status, reload]);

  async function update(path: string, body: object) {
    setBusy(true);
    setError('');
    try {
      setState(await api<SwordState>(endpoint + path, body));
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Connection failed.');
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>, attemptId: number) {
    event.preventDefault();
    const answers = ordinalItems.map((_, index) =>
      (event.currentTarget.elements.namedItem('answer-' + index) as HTMLInputElement).value);
    void update('/submit', { attemptId, submission: 'written' satisfies Submission, answers });
  }

  return <>
    <h1>Sword</h1>
    {state && <p>Combat: <strong>{state.combat}</strong></p>}
    {!state && !error && <p role="status">Loading…</p>}
    {state?.status === 'encounter' && <div className="story-split">
      <div>
        <p>You find Panache from District 1 on your way to the swords.</p>
        <Dialogue speaker="Panache">Do you think you're stronger than me? Try.</Dialogue>
        <Choices disabled={busy} options={[
          { label: 'Run away', onChoose: () => void update('/choice', { choice: 'escape' }) },
          { label: 'Fight him back', onChoose: () => void update('/choice', { choice: 'fight' }) },
        ]} />
      </div>
      <img src={portraits.encounter} alt="" />
    </div>}
    {(state?.status === 'editing' || state?.status === 'returned') && <>
      <h2>Ordinal numbers</h2>
      {state.status === 'returned' && <p role="status">Your teacher returned your work. Review and send it again.</p>}
      <p>Complete the sentences with the correct ordinal numbers. Write them in words.</p>
      <form key={state.id} className="ordinal-form" onSubmit={(event) => submit(event, state.id)}>
        <ol type="a">
          {ordinalItems.map((item, index) => <li key={item}>
            <label>{item}<input name={'answer-' + index} defaultValue={state.answers[index] ?? ''}
              required maxLength={120} disabled={busy} /></label>
          </li>)}
        </ol>
        <div className="story-actions">
          <button disabled={busy}>Submit answers</button>
          <button type="button" disabled={busy} onClick={() => void update('/submit', {
            attemptId: state.id, submission: 'oral' satisfies Submission, answers: [],
          })}>Ask for oral review</button>
        </div>
      </form>
    </>}
    {state?.status === 'waiting' && <p role="status">Waiting for your teacher to review your work.</p>}
    {(state?.status === 'approved' || state?.status === 'escaped') && <div className="story-split">
      <div>
        <h2>{state.status === 'approved' ? 'You won.' : 'He intimidated you.'}</h2>
        <p>{state.status === 'approved' ? '+1 in combat' : 'Your points stay the same.'}</p>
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

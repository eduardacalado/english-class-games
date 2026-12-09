import { Button, Input, Label, Alert } from '../../../components/ui';
import { Choices } from '../../../components/shared/Choices';
import { Dialogue } from '../../../components/shared/Dialogue';
import type { StationId } from '../../../content/station-content';
import type { Submission } from '../../../api/contracts';
import { useStationEncounter } from './useStationEncounter';
import { styles } from './style';

export function DistrictStation({ station, onBack, navigating }: {
  station: StationId;
  onBack: () => Promise<void>;
  navigating: boolean;
}) {
  const { items, portraits, content, state, error, busy, offline, title, stepHeading, update, submit } = useStationEncounter(station, navigating);
  return <>
    <h1 ref={title} tabIndex={-1}>{content.label}</h1>
    {state && <p>{content.reward === 'combat' ? 'Combat' : 'Camouflage'}: <strong>{state[content.reward]}</strong></p>}
    {!state && !offline && <p role="status">Loading…</p>}
    {state?.status === 'encounter' && <div className={styles['story-split'] + ' ' + styles['portrait-split']}>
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
      <h2 ref={stepHeading} tabIndex={-1}>{content.title}</h2>
      {state.status === 'returned' && <p role="status">Your teacher returned your work. Review and send it again.</p>}
      <p>{state.materialPending ? 'Some exercise material is pending. Ask your teacher for oral review.' : content.instructions}</p>
      <form key={state.id} className={styles['station-form']} onSubmit={(event) => submit(event, state.id)}>
        {!state.materialPending && <ol type="a">
          {items.map((item, index) => <li key={item}>
            <Label>{item}<Input name={'answer-' + index} defaultValue={state.answers[index] ?? ''}
              required maxLength={120} disabled={busy} /></Label>
          </li>)}
        </ol>}
        <div className={styles['story-actions']}>
          {!state.materialPending && <Button disabled={busy}>Submit answers</Button>}
          <Button type="button" disabled={busy} onClick={() => void update('/submit', {
            attemptId: state.id, submission: 'oral' satisfies Submission, answers: [],
          })}>Ask for oral review</Button>
        </div>
      </form>
    </>}
    {busy && <p role="status">Saving your progress…</p>}
    {state?.status === 'waiting' && <p role="status">Waiting for your teacher to review your work.</p>}
    {(state?.status === 'approved' || state?.status === 'escaped') && <div className={styles['story-split'] + ' ' + styles['portrait-split']}>
      <div>
        <h2 ref={stepHeading} tabIndex={-1}>{state.status === 'approved' ? content.success : content.refusal}</h2>
        <p>{state.status === 'approved' ? '+1 in ' + content.reward : 'Your points stay the same.'}</p>
        <Choices disabled={navigating} options={[{ label: 'Back to training room', onChoose: () => void onBack() }]} />
      </div>
      <img src={portraits[state.status]} alt="" />
    </div>}
    {offline && <p role="status">{state ? 'Connection interrupted. Showing your last saved progress.' : 'Connection interrupted. Trying to load the station.'}</p>}
    {error && <Alert>{error}</Alert>}
  </>;
}

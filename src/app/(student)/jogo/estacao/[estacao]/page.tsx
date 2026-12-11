'use client';

import { use } from 'react';
import { Alert, Button, Input, Label } from '@/components/ui';
import { Choices } from '@/components/shared/Choices';
import { Dialogue } from '@/components/shared/Dialogue';
import { stationContent } from '@/content/station-content';
import type { StoryHeading } from '../../_components/GameScene/sceneTypes';
import { useGame } from '../../_components/useGame';
import { useStationEncounter } from './useStationEncounter';
import { styles } from './style';
import { notFound } from 'next/navigation';
import { GameScene } from '../../_components/GameScene';
import { gameRoutes } from '../../_components/gameRoutes';
import { stationIds, type StationId, type Submission, type StudentJourney } from '@/http/contracts';

export default function Page({ params }: { params: Promise<{ estacao: string }> }) {
  const { estacao } = use(params);
  const station = stationIds.find((id) => gameRoutes[id].path === 'estacao/' + estacao);
  if (!station) notFound();

  return <GameScene scene={station}>{({ journey, heading, advance, busy, readOnly }) => readOnly
    ? <ReadOnlyEncounter station={station} result={journey?.stationResult} heading={heading} />
    : <ActiveEncounter key={station} station={station} onBack={() => advance({ station, action: 'leave' })} navigating={busy} />}
  </GameScene>;
}

function ActiveEncounter({ station, onBack, navigating }: {
  station: StationId;
  onBack: () => Promise<void>;
  navigating: boolean;
}) {
  const { stationDrafts } = useGame();
  const { items, portraits, content, state, error, busy, offline, title, stepHeading, update, submit } = useStationEncounter(station, navigating);
  const editable = state?.status === 'editing' || state?.status === 'returned';

  function saveDraft(attemptId: number, index: number, value: string) {
    stationDrafts.set(attemptId, { ...stationDrafts.get(attemptId), [index]: value });
  }

  async function sendDraft(attemptId: number) {
    const saved = await update('/submit', { attemptId, submission: 'oral' satisfies Submission, answers: [] });
    if (saved) stationDrafts.delete(attemptId);
  }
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
    {editable && <>
      <h2 ref={stepHeading} tabIndex={-1}>{content.title}</h2>
      {state.status === 'returned' && <p role="status">Your teacher returned your work. Review and send it again.</p>}
      <p>{state.materialPending ? 'Some exercise material is pending. Ask your teacher for oral review.' : content.instructions}</p>
      <form key={state.id} className={styles['station-form']} onSubmit={(event) => {
        void submit(event, state.id).then((saved) => { if (saved) stationDrafts.delete(state.id); });
      }}>
        {!state.materialPending && <ol type="a">
          {items.map((item, index) => <li key={item}>
            <Label>{item}<Input name={'answer-' + index} defaultValue={stationDrafts.get(state.id)?.[index] ?? state.answers[index] ?? ''}
              onChange={(event) => saveDraft(state.id, index, event.currentTarget.value)}
              required maxLength={120} disabled={busy} /></Label>
          </li>)}
        </ol>}
        <div className={styles['story-actions']}>
          {!state.materialPending && <Button disabled={busy}>Submit answers</Button>}
          <Button type="button" disabled={busy} onClick={() => void sendDraft(state.id)}>Ask for oral review</Button>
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

function ReadOnlyEncounter({ station, result, heading }: {
  station: StationId;
  result: StudentJourney['stationResult'];
  heading: StoryHeading;
}) {
  const content = stationContent[station];
  const outcome = result?.status === 'approved' ? 'approved'
    : result?.status === 'escaped' ? 'escaped' : 'encounter';

  return <>
    {heading(content.label)}
    <div className={styles['story-split'] + ' ' + styles['portrait-split']}>
      <div>
        <p>{content.introduction}</p>
        <Dialogue speaker={content.speaker}>{content.speech}</Dialogue>
        {outcome !== 'encounter' && <p>{outcome === 'approved' ? content.success : content.refusal}</p>}
        {result?.answers.length ? <ol type="a">{result.answers.map((answer, index) => <li key={content.items[index]}>
          <span>{content.items[index]} </span><strong>{answer}</strong>
        </li>)}</ol> : null}
      </div>
      <img src={content.portraits[outcome]} alt="" />
    </div>
  </>;
}

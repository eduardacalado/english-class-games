import { stationContent, type StationId } from './station-content';

export const stationLabels = { axe: 'Machado', sword: 'Espada', trident: 'Tridente' };
export type Review = {
  id: number;
  name: string;
  station: StationId;
  answers: string[];
  submission: 'written' | 'oral';
  answerKey?: string[];
  materialPending?: boolean;
};
export type ReviewAction = 'written' | 'oral' | 'return' | 'reopen';

export function StationReview({ item, busy, onReview }: {
  item: Review;
  busy: boolean;
  onReview: (action: ReviewAction) => void;
}) {
  const { items } = stationContent[item.station];
  return <article className="story">
    <h4>{item.name} · {stationLabels[item.station]}</h4>
    {item.materialPending && <p>Material pendente. Revisão oral.</p>}
    {item.submission === 'oral' && <p>Solicitou revisão oral.</p>}
    {item.answers.length > 0 && <ol type="a">{item.answers.map((answer, index) =>
      <li key={items[index]}>{items[index]} <strong>{answer}</strong>{item.answerKey && <small> · Gabarito: {item.answerKey[index]}</small>}</li>
    )}</ol>}
    <div className="story-actions">
      {item.submission === 'written' && <button disabled={busy} onClick={() => onReview('written')}>Aprovar por escrito</button>}
      <button disabled={busy} onClick={() => onReview('oral')}>Aprovar oralmente</button>
      <button disabled={busy} onClick={() => onReview('return')}>Devolver para correção</button>
    </div>
  </article>;
}

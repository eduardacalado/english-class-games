import { Button } from '@/components/ui';
import { stationContent } from '@/content/station-content';
import { stationLabels } from '@/content/teacher-labels';
import type { Review, ReviewAction } from '@/http/contracts';

export function StationReview({ item, busy, onReview }: {
  item: Review;
  busy: boolean;
  onReview: (action: ReviewAction) => void;
}) {
  const { items } = stationContent[item.station];
  return <article className="my-3 rounded-sm border border-solid border-border bg-[#1a1410] p-3 [overflow-wrap:anywhere]">
    <h3 className="mt-0 mb-2">{item.name} · {stationLabels[item.station]}</h3>
    {item.materialPending && <p>Material pendente. Revisão oral.</p>}
    {item.submission === 'oral' && <p>Solicitou revisão oral.</p>}
    {item.answers.length > 0 && <ol type="a">{item.answers.map((answer, index) =>
      <li key={items[index]}>{items[index]} <strong>{answer}</strong>{item.answerKey && <small> · Gabarito: {item.answerKey[index]}</small>}</li>
    )}</ol>}
    <div className="flex flex-wrap gap-2">
      {item.submission === 'written' && <Button disabled={busy} onClick={() => onReview('written')}>Aprovar por escrito</Button>}
      <Button disabled={busy} onClick={() => onReview('oral')}>Aprovar oralmente</Button>
      <Button disabled={busy} onClick={() => onReview('return')}>Devolver para correção</Button>
    </div>
  </article>;
}

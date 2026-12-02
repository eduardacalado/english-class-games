import { useEffect, useState } from 'react';
import { api } from './api';
import { stationContent, type StationId } from './station-content';

type Review = {
  id: number;
  name: string;
  answers: string[];
  submission: 'written' | 'oral';
  answerKey?: string[];
  materialPending?: boolean;
};
type Action = 'written' | 'oral' | 'return';

export function StationReview({ classId, station }: { classId: number; station: StationId }) {
  const endpoint = '/admin/classes/' + classId + '/' + station;
  const { items } = stationContent[station];
  const labels = { axe: 'Machado', sword: 'Espada', trident: 'Tridente' };
  const [pending, setPending] = useState<Review[]>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    if (busy) return;
    let active = true;
    let timer: number;
    async function refresh() {
      try {
        const reviews = await api<Review[]>(endpoint);
        if (active) {
          setPending(reviews);
          setLoadError('');
        }
      } catch (error) {
        if (active) setLoadError(error instanceof Error ? error.message : 'Falha na conexão.');
      }
      if (active) timer = window.setTimeout(refresh, 1500);
    }
    void refresh();
    return () => { active = false; window.clearTimeout(timer); };
  }, [endpoint, busy]);

  async function review(id: number, action: Action) {
    setBusy(true);
    setError('');
    try {
      await api(endpoint + '/' + id, { action });
      setPending((current) => current?.filter((item) => item.id !== id));
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Falha na conexão.');
    } finally {
      setBusy(false);
    }
  }

  return <section aria-labelledby={station + '-review-heading'}>
    <h3 id={station + '-review-heading'}>Revisão · {labels[station]}</h3>
    {!pending && !loadError && <p role="status">Carregando envios…</p>}
    {pending?.length === 0 && <p>Nenhum envio aguardando revisão.</p>}
    {pending?.map((item) => <article key={item.id} className="story">
      <h4>{item.name}</h4>
      {item.materialPending && <p>Material pendente. Revisão oral.</p>}
      {item.submission === 'oral' && <p>Solicitou revisão oral.</p>}
      {item.answers.length > 0 && <ol type="a">{item.answers.map((answer, index) =>
        <li key={items[index]}>{items[index]} <strong>{answer}</strong>{item.answerKey && <small> · Gabarito: {item.answerKey[index]}</small>}</li>
      )}</ol>}
      <div className="story-actions">
        {item.submission === 'written' && <button disabled={busy} onClick={() => void review(item.id, 'written')}>Aprovar por escrito</button>}
        <button disabled={busy} onClick={() => void review(item.id, 'oral')}>Aprovar oralmente</button>
        <button disabled={busy} onClick={() => void review(item.id, 'return')}>Devolver para correção</button>
      </div>
    </article>)}
    {loadError && <p role="alert">{loadError}</p>}
    {error && <p role="alert">{error}</p>}
  </section>;
}

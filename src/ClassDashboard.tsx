import { useEffect, useState } from 'react';
import { api } from './api';
import { isStation, type StationId } from './station-content';
import { stationLabels, StationReview, type Review, type ReviewAction } from './StationReview';
import type { AmpertChoice, Scene } from './StudentStory';

const sceneLabels = {
  intro: 'Abertura', district: 'Distrito', profile: 'Ficha', mentor: 'Mentor',
  'training-room': 'Sala de treino', ampert: 'Convite de Ampert',
  'ampert-pause': 'Pausa após o convite', 'training-pause': 'Pausa após o treino',
};
const statusLabels = {
  encounter: 'Atividade pendente', editing: 'Em edição', waiting: 'Aguardando revisão',
  returned: 'Devolvida para correção', escaped: 'Concluída sem bônus', approved: 'Aprovada',
};
const attributeLabels = ['Natação', 'Força física', 'Combate', 'Velocidade', 'Camuflagem'];
type Status = keyof typeof statusLabels;
type Attempt = {
  id: number;
  status: Exclude<Status, 'encounter'>;
  answers: string[];
  submission: 'written' | 'oral' | null;
  approval: 'written' | 'oral' | '' | null;
  reopenedAt: number | null;
};
type Encounter = { station: StationId; available: boolean; status: Status; id?: number; history: Attempt[] };
type Dashboard = {
  joinCode: string;
  pending: Review[];
  participants: {
    id: number;
    name: string;
    code: string;
    district: number;
    scene: Scene;
    ampertChoice: AmpertChoice | null;
    attributes: number[];
    encounters: Encounter[];
  }[];
};

function decision(station: StationId, status: Status) {
  if (status === 'encounter') return '';
  if (station === 'trident') return status === 'escaped' ? 'Treinou sozinho' : 'Aceitou treinar com Maritte';
  if (station === 'sword') return status === 'escaped' ? 'Fugiu de Panache' : 'Enfrentou Panache';
  return status === 'escaped' ? 'Recuou de Silka' : 'Enfrentou Silka';
}

export function ClassDashboard({ classId, name }: { classId: number; name: string }) {
  const [summary, setSummary] = useState<Dashboard>();
  const [busy, setBusy] = useState(false);
  const [offline, setOffline] = useState(false);
  const [error, setError] = useState('');
  const endpoint = '/admin/classes/' + classId;

  useEffect(() => {
    if (busy) return;
    let active = true;
    let timer: number;
    async function refresh() {
      try {
        const dashboard = await api<Dashboard>(endpoint + '/dashboard');
        if (active) {
          setSummary(dashboard);
          setOffline(false);
        }
      } catch {
        if (active) setOffline(true);
      }
      if (active) timer = window.setTimeout(refresh, 1500);
    }
    void refresh();
    return () => { active = false; window.clearTimeout(timer); };
  }, [endpoint, busy]);

  async function review(station: StationId, id: number, action: ReviewAction) {
    setBusy(true);
    setError('');
    try {
      await api(endpoint + '/' + station + '/' + id, { action });
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Falha na conexão.');
    } finally {
      setBusy(false);
    }
  }

  return <section aria-labelledby="class-name">
    <h2 id="class-name">{name}</h2>
    {offline && <p role="status">{summary ? 'Conexão interrompida. Exibindo a última atualização da turma.' : 'Conexão interrompida. Tentando carregar a turma.'}</p>}
    {error && <p role="alert">{error}</p>}
    {!summary && !offline && <p role="status">Carregando turma…</p>}
    {summary && <>
      <p>Código de inscrição da turma <code>{summary.joinCode}</code></p>
      <p>Compartilhe este código para o primeiro acesso. Depois, entregue a cada aluno seu código individual.</p>
      <div className="class-dashboard">
        <section aria-labelledby="pending-reviews">
          <h3 id="pending-reviews">Aguardando revisão</h3>
          {summary.pending.length === 0 && <p>Nenhum envio aguardando revisão.</p>}
          {summary.pending.map((item) => <StationReview key={item.id} item={item} busy={busy || offline}
            onReview={(action) => void review(item.station, item.id, action)} />)}
        </section>
        <section aria-labelledby="student-progress">
          <h3 id="student-progress">Progresso dos alunos</h3>
          {summary.participants.length === 0 && <p>Nenhum aluno inscrito.</p>}
          {summary.participants.map((student) => <article key={student.id} className="story">
            <h4>{student.name} · Distrito {student.district}</h4>
            <p>Código individual <code>{student.code}</code></p>
            <p>Cena atual · {isStation(student.scene) ? stationLabels[student.scene] : sceneLabels[student.scene]}</p>
            <p>Convite de Ampert · {student.ampertChoice === 'accept' ? 'Aceitou' : student.ampertChoice === 'decline' ? 'Recusou' : 'Sem escolha registrada'}</p>
            <ul aria-label="Atributos">
              {student.attributes.map((value, index) => <li key={attributeLabels[index]}>{attributeLabels[index]} <strong>{value}</strong></li>)}
            </ul>
            {student.encounters.map(({ station, available, status, history, id }) => <section key={station}>
              <h5>{stationLabels[station]}</h5>
              <p>{available ? statusLabels[status] : 'Histórico anterior à divisão por distrito'}{status !== 'encounter' && ' · ' + decision(station, status)}</p>
              {available && id !== undefined && (status === 'approved' || status === 'escaped') &&
                <button disabled={busy || offline} onClick={() => void review(station, id, 'reopen')}>Reabrir {stationLabels[station]}</button>}
              {history.length > 0 && <details>
                <summary>Histórico · {history.length} {history.length === 1 ? 'tentativa' : 'tentativas'}</summary>
                <ol>
                  {history.map((attempt) => <li key={attempt.id}>
                    <strong>{statusLabels[attempt.status]}</strong> · {decision(station, attempt.status)}
                    {attempt.approval && (attempt.approval === 'oral' ? ' · Aprovação oral' : ' · Aprovação escrita')}
                    {attempt.reopenedAt !== null && ' · Reaberta'}
                    {attempt.answers.length > 0 && <ol type="a">{attempt.answers.map((answer, index) => <li key={index}>{answer}</li>)}</ol>}
                  </li>)}
                </ol>
              </details>}
            </section>)}
          </article>)}
        </section>
      </div>
    </>}
  </section>;
}

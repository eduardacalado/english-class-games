import { useState } from 'react';
import {
  Button, Alert, Badge, AlertDialog, AlertDialogTrigger, AlertDialogContent,
  AlertDialogTitle, AlertDialogDescription, AlertDialogCancel,
} from '@/components/ui';
import { isStation } from '@/content/station-content';
import { stationLabels } from '@/content/teacher-labels';
import type { Status, StationId } from '@/http/contracts';
import { ReopenLatestPhaseDialog } from '../ReopenLatestPhaseDialog';
import { StationReview } from '../StationReview';
import { useClassDashboard } from './useClassDashboard';
import { styles } from './style';

const sceneLabels = {
  intro: 'Abertura', district: 'Distrito', profile: 'Ficha', mentor: 'Mentor',
  'training-room': 'Sala de treino', ampert: 'Convite de Ampert',
  interview: 'Entrevista em andamento', 'interview-complete': 'Entrevista concluída',
  'sponsorship-intro': 'Introdução ao patrocínio',
  'sponsorship-quiz': 'Quiz de patrocínio', 'sponsorship-result': 'Resultado de patrocínio',
  'arena-room': 'Sala da Arena', 'arena-backpack': 'Mochila da Arena',
  'arena-quiz': 'Quiz da Cornucópia', 'arena-result': 'Resultado da Cornucópia',
  'ampert-pause': 'Pausa após o convite', 'training-pause': 'Pausa após o treino',
};
const statusLabels = {
  encounter: 'Atividade pendente', editing: 'Em edição', waiting: 'Aguardando revisão',
  returned: 'Devolvida para correção', escaped: 'Concluída sem bônus', approved: 'Aprovada',
};
const attributeLabels = ['Natação', 'Força física', 'Combate', 'Velocidade', 'Camuflagem', 'Patrocínio'];
const phaseLabels = { training: 'Treinamento', interview: 'Entrevista', sponsorship: 'Patrocínio' };
function decision(station: StationId, status: Status) {
  if (status === 'encounter') return '';
  if (station === 'trident') return status === 'escaped' ? 'Treinou sozinho' : 'Aceitou treinar com Maritte';
  if (station === 'sword') return status === 'escaped' ? 'Fugiu de Panache' : 'Enfrentou Panache';
  return status === 'escaped' ? 'Recuou de Silka' : 'Enfrentou Silka';
}

export function ClassDashboard({ classId, name }: { classId: number; name: string }) {
  const { summary, busy, offline, error, review, clearProgress, reopenLatestPhase, startArena } = useClassDashboard(classId);
  const [resetStudentId, setResetStudentId] = useState<number>();
  const [reopeningStudentId, setReopeningStudentId] = useState<number>();
  return <section aria-labelledby="class-name">
    <h2 id="class-name">{name}</h2>
    {offline && <p role="status">{summary ? 'Conexão interrompida. Exibindo a última atualização da turma.' : 'Conexão interrompida. Tentando carregar a turma.'}</p>}
    {error && <Alert>{error}</Alert>}
    {!summary && !offline && <p role="status">Carregando turma…</p>}
    {summary && <>
      <p>Código de inscrição da turma <code>{summary.joinCode}</code></p>
      <p>Compartilhe este código para o primeiro acesso. Depois, entregue a cada aluno seu código individual.</p>
      <section aria-labelledby="arena-control">
        <h3 id="arena-control">Arena</h3>
        {summary.arena.inProgress ? <p role="status">Rodada em andamento.</p>
          : <p role="status">Alunos prontos na Arena: {summary.arena.ready} de {summary.arena.enrolled}</p>}
        <Button disabled={busy || offline || !summary.arena.canStart} onClick={() => void startArena()}>Iniciar Arena</Button>
      </section>
      <div className={styles['class-dashboard']}>
        <section aria-labelledby="pending-reviews">
          <h3 id="pending-reviews">Aguardando revisão</h3>
          {summary.pending.length === 0 && <p>Nenhum envio aguardando revisão.</p>}
          {summary.pending.map((item) => <StationReview key={item.id} item={item} busy={busy || offline}
            onReview={(action) => void review(item.station, item.id, action)} />)}
        </section>
        <section aria-labelledby="student-progress">
          <h3 id="student-progress">Progresso dos alunos</h3>
          {summary.participants.length === 0 && <p>Nenhum aluno inscrito.</p>}
          {summary.participants.map((student) => <article key={student.id} className={styles['story']}>
            <h4>{student.name} · Distrito {student.district}</h4>
            <p>Código individual <code>{student.code}</code></p>
            {student.reopenablePhase && <>
              <p>Última fase reabrível · <Badge>{phaseLabels[student.reopenablePhase]}</Badge></p>
              <ReopenLatestPhaseDialog studentName={student.name} phaseLabel={phaseLabels[student.reopenablePhase]}
                open={reopeningStudentId === student.id} busy={busy || offline} error={error}
                onOpenChange={(open) => setReopeningStudentId(open ? student.id : undefined)}
                onReopen={() => reopenLatestPhase(student.id)} />
            </>}
            <AlertDialog open={resetStudentId === student.id} onOpenChange={(open) => setResetStudentId(open ? student.id : undefined)}>
              <AlertDialogTrigger asChild>
                <Button variant="secondary" disabled={busy || offline || (summary.arena.inProgress && student.scene === 'arena-room')}>Limpar fases</Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogTitle>Limpar as fases de {student.name}?</AlertDialogTitle>
                <AlertDialogDescription>
                  O progresso, as escolhas e as respostas deste aluno serão apagados. Ele voltará à Abertura e poderá jogar novamente. O cadastro e o distrito serão mantidos.
                </AlertDialogDescription>
                <div className={styles['story-actions']}>
                  <AlertDialogCancel asChild><Button variant="secondary" disabled={busy}>Cancelar</Button></AlertDialogCancel>
                  <Button variant="destructive" disabled={busy} onClick={() => void clearProgress(student.id).then((cleared) => {
                    if (cleared) setResetStudentId(undefined);
                  })}>Limpar fases</Button>
                </div>
              </AlertDialogContent>
            </AlertDialog>
            <p>Cena atual · <Badge>{isStation(student.scene) ? stationLabels[student.scene] : sceneLabels[student.scene]}</Badge></p>
            <p>Convite de Ampert · {student.ampertChoice === 'accept' ? 'Aceitou' : student.ampertChoice === 'decline' ? 'Recusou' : 'Sem escolha registrada'}</p>
            <ul aria-label="Atributos">
              {student.attributes.map((value, index) => <li key={attributeLabels[index]}>{attributeLabels[index]} <strong>{value}</strong></li>)}
            </ul>
            {student.encounters.map(({ station, available, status, history }) => <section key={station}>
              <h5>{stationLabels[station]}</h5>
              <p>{available ? statusLabels[status] : 'Histórico anterior à divisão por distrito'}{status !== 'encounter' && ' · ' + decision(station, status)}</p>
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

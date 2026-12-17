import { useState } from 'react';
import {
  Alert, Button, AlertDialog, AlertDialogTrigger, AlertDialogContent,
  AlertDialogTitle, AlertDialogDescription, AlertDialogCancel,
} from '@/components/ui';
import { isStation } from '@/content/station-content';
import { stationLabels } from '@/content/teacher-labels';
import type { Dashboard, Scene, Status, StationId } from '@/http/contracts';
import { AccessCode } from '../../../../../_components/AccessCode';
import { ReopenLatestPhaseDialog } from '../ReopenLatestPhaseDialog';

const sceneLabels = {
  intro: 'Abertura', district: 'Distrito', profile: 'Ficha', mentor: 'Mentor',
  'training-room': 'Sala de treino', ampert: 'Convite de Ampert',
  interview: 'Entrevista em andamento', 'interview-complete': 'Entrevista concluída',
  'sponsorship-intro': 'Introdução ao patrocínio',
  'sponsorship-quiz': 'Quiz de patrocínio', 'sponsorship-result': 'Resultado de patrocínio',
  'arena-room': 'Sala da Arena', 'arena-backpack': 'Mochila da Arena',
  'arena-quiz': 'Quiz da Cornucópia', 'arena-result': 'Resultado da Cornucópia',
  'arena-night': 'Primeira noite', 'arena-next-day': 'Dia seguinte', 'arena-final-battle': 'Batalha final', 'arena-complete': 'Fim do jogo',
  'ampert-pause': 'Pausa após o convite', 'training-pause': 'Pausa após o treino',
};
const statusLabels = {
  encounter: 'Atividade pendente', editing: 'Em edição', waiting: 'Aguardando revisão',
  returned: 'Devolvida para correção', escaped: 'Concluída sem bônus', approved: 'Aprovada',
};
const attributeMeters = [
  { label: 'Natação', maximum: 3 },
  { label: 'Força física', maximum: 3 },
  { label: 'Combate', maximum: 5 },
  { label: 'Velocidade', maximum: 2 },
  { label: 'Camuflagem', maximum: 4 },
  { label: 'Patrocínio', maximum: 3 },
];
const phaseLabels = { training: 'Treinamento', interview: 'Entrevista', sponsorship: 'Patrocínio', arena: 'Arena' };
function decision(station: StationId, status: Status) {
  if (status === 'encounter') return '';
  if (station === 'trident') return status === 'escaped' ? 'Treinou sozinho' : 'Aceitou treinar com Maritte';
  if (station === 'sword') return status === 'escaped' ? 'Fugiu de Panache' : 'Enfrentou Panache';
  return status === 'escaped' ? 'Recuou de Silka' : 'Enfrentou Silka';
}

function getPhaseLabel(scene: Scene) {
  if (isStation(scene) || ['training-room', 'ampert', 'ampert-pause', 'training-pause'].includes(scene)) return 'Treinamento';
  if (scene.startsWith('interview')) return 'Entrevista';
  if (scene.startsWith('sponsorship')) return 'Patrocínio';
  if (scene === 'arena-complete') return 'Encerramento';
  if (scene.startsWith('arena')) return 'Arena';
  return 'Preparação';
}

type StudentProgressCardProps = {
  student: Dashboard['participants'][number];
  unavailable: boolean;
  busy: boolean;
  arenaInProgress: boolean;
  error: string;
  onClear: () => Promise<boolean>;
  onReopen: () => Promise<boolean>;
};

export function StudentProgressCard({ student, unavailable, busy, arenaInProgress, error, onClear, onReopen }: StudentProgressCardProps) {
  const [resetOpen, setResetOpen] = useState(false);
  const [reopenOpen, setReopenOpen] = useState(false);
  const phase = getPhaseLabel(student.scene);
  const scene = isStation(student.scene) ? stationLabels[student.scene] : sceneLabels[student.scene];
  const ampert = student.ampertChoice === 'accept' ? 'Aceitou'
    : student.ampertChoice === 'decline' ? 'Recusou' : 'Sem escolha registrada';
  const attributes = student.attributes.map((value, index) => ({ ...attributeMeters[index], value }));
  if (student.life !== undefined) attributes.push({ label: 'Life', maximum: 7, value: student.life });

  return <article className="teacher-frame flex min-w-0 flex-col p-4 sm:p-5" aria-labelledby={`student-${student.id}`}>
    <header className="flex min-w-0 items-start gap-3">
      <div className="relative grid size-15 shrink-0 place-items-center text-primary sm:size-18" aria-hidden="true">
        <svg viewBox="0 0 64 64" className="absolute inset-0 size-full fill-current">
          {[false, true].map((mirrored) => <g key={String(mirrored)} transform={mirrored ? 'translate(64 0) scale(-1 1)' : undefined}>
            <path fill="none" stroke="currentColor" d="M30 59C7 51 4 29 17 10" />
            <path d="M24 55C12 55 9 52 8 48c8 0 13 2 16 7Zm-7-7C6 46 5 42 4 38c7 2 11 6 13 10Zm-4-8C4 36 3 31 4 27c6 3 8 7 9 13Zm-2-9C5 26 6 21 7 17c5 5 5 10 4 14Zm2-10C10 16 12 11 16 8c2 6 0 10-3 13Zm3-6c1-7 6-11 11-12-2 6-6 10-11 12Z" />
          </g>)}
        </svg>
        <span className="font-serif text-3xl font-bold">{student.district}</span>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
          <h3 id={`student-${student.id}`} className="m-0 text-xl leading-snug [overflow-wrap:anywhere]">{student.name} · Distrito {student.district}</h3>
          <span className="rounded-sm bg-[#d6ac68] px-2 py-1 text-xs font-bold text-[#1d1308]"><span className="sr-only">Fase atual: </span>{phase}</span>
        </div>
        <div className="text-sm"><AccessCode code={student.code} label="Código individual" /></div>
      </div>
    </header>
    <dl className="my-2 grid gap-1 text-sm">
      <div className="flex flex-wrap items-center gap-2"><dt>Cena atual</dt><dd className="m-0 rounded-sm bg-[#4a1d1d] px-2 py-0.5">{scene}</dd></div>
      <div className="flex flex-wrap items-center gap-2"><dt>Convite de Ampert</dt><dd className="m-0 rounded-sm bg-[#4a1d1d] px-2 py-0.5">{ampert}</dd></div>
      {student.reopenablePhase && <div className="flex flex-wrap items-center gap-2"><dt>Última fase reabrível</dt>
        <dd className="m-0 text-[var(--capital-muted)]">{phaseLabels[student.reopenablePhase]}</dd>
      </div>}
    </dl>

    <span aria-hidden="true" className="teacher-rule my-1 flex">◇</span>
    <ul aria-label="Atributos" className="my-2 grid list-none gap-2 p-0 text-sm">
      {attributes.map(({ label, maximum, value }) => {
        return <li key={label} className="grid grid-cols-[minmax(5.25rem,.9fr)_minmax(0,1.5fr)_2ch] items-center gap-2">
          <span>{label}</span>
          <span className="flex gap-1" aria-hidden="true">{Array.from({ length: Math.max(value, maximum) }, (_, segment) =>
            <span key={segment} className={`h-2.5 min-w-0 flex-1 rounded-[2px] border border-solid ${segment < value
              ? 'border-[#b68b4d] bg-linear-to-r from-[#d9b579] to-[#b58945]'
              : 'border-[#5b4e3a] bg-[#24211b]'}`} />)}</span>
          <strong className="text-right tabular-nums">{value}</strong>
        </li>;
      })}
    </ul>

    <span aria-hidden="true" className="teacher-rule my-1 flex">◇</span>
    {student.encounters.map(({ station, available, status, history }) => <section key={station} className="border-0 border-b border-solid border-[#4d3b26] py-2 text-sm">
      <h4 className="m-0 font-serif text-base">{stationLabels[station]}</h4>
      <p className="my-1 text-[var(--capital-muted)]">
        {available ? statusLabels[status] : 'Histórico anterior à divisão por distrito'}{status !== 'encounter' && ' · ' + decision(station, status)}
      </p>
      {history.length > 0 && <details>
        <summary className="cursor-pointer py-1 text-foreground">Histórico · {history.length} {history.length === 1 ? 'tentativa' : 'tentativas'}</summary>
        <ol className="my-2 pl-6">
          {history.map((attempt) => <li key={attempt.id} className="my-1 [overflow-wrap:anywhere]">
            <strong>{statusLabels[attempt.status]}</strong> · {decision(station, attempt.status)}
            {attempt.approval && (attempt.approval === 'oral' ? ' · Aprovação oral' : ' · Aprovação escrita')}
            {attempt.reopenedAt !== null && ' · Reaberta'}
            {attempt.answers.length > 0 && <ol type="a" className="pl-5">{attempt.answers.map((answer, index) => <li key={index}>{answer}</li>)}</ol>}
          </li>)}
        </ol>
      </details>}
    </section>)}

    <div className="mt-auto flex flex-wrap gap-2 pt-3">
      {student.reopenablePhase && <ReopenLatestPhaseDialog studentName={student.name} phaseLabel={phaseLabels[student.reopenablePhase]}
        isArena={student.reopenablePhase === 'arena'}
        open={reopenOpen} busy={unavailable} error={error} onOpenChange={setReopenOpen} onReopen={onReopen} />}
      <AlertDialog open={resetOpen} onOpenChange={setResetOpen}>
        <AlertDialogTrigger asChild>
          <button type="button" disabled={unavailable || (arenaInProgress && student.scene === 'arena-room')}
            className="min-h-11 cursor-pointer rounded-sm border-0 bg-transparent px-3 font-semibold text-[#ffa5a4] hover:bg-[#421a1b]">Limpar fases</button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogTitle>Limpar as fases de {student.name}?</AlertDialogTitle>
          <AlertDialogDescription>
            O progresso, as escolhas e as respostas deste aluno serão apagados. Ele voltará à Abertura e poderá jogar novamente. O cadastro e o distrito serão mantidos.
          </AlertDialogDescription>
          <div className="flex flex-wrap gap-2">
            <AlertDialogCancel asChild><Button variant="secondary" disabled={busy}>Cancelar</Button></AlertDialogCancel>
            <Button variant="destructive" disabled={unavailable} onClick={() => void onClear().then((cleared) => {
              if (cleared) setResetOpen(false);
            })}>Limpar fases</Button>
          </div>
          {error && <Alert>{error}</Alert>}
        </AlertDialogContent>
      </AlertDialog>
    </div>
  </article>;
}

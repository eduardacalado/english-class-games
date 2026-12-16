import { Alert, Button } from '@/components/ui';
import { AccessCode } from '../../../../../_components/AccessCode';
import { TeacherIcon } from '../../../../../_components/TeacherIcon';
import { StationReview } from '../StationReview';
import { StudentProgressCard } from '../StudentProgressCard';
import { useClassDashboard } from './useClassDashboard';

export function ClassDashboard({ classId, name }: { classId: number; name: string }) {
  const { summary, busy, offline, error, review, clearProgress, reopenLatestPhase, startArena } = useClassDashboard(classId);
  const arena = summary?.arena;
  const unavailable = busy || offline;
  let arenaHint = '';
  if (arena?.inProgress) arenaHint = 'Rodada em andamento.';
  else if (arena && arena.enrolled < 2) arenaHint = 'São necessários pelo menos dois alunos inscritos.';
  else if (arena && !arena.canStart) arenaHint = 'Aguarde todos os alunos entrarem na Arena.';

  let gridClass = 'grid gap-4';
  if (summary?.participants.length === 1) gridClass += ' max-w-2xl';
  if (summary?.participants.length === 2) gridClass += ' md:grid-cols-2';
  if (summary && summary.participants.length >= 3) gridClass += ' md:grid-cols-2 min-[1440px]:grid-cols-3';

  return <section aria-labelledby="class-name">
    <header className="teacher-hero -mx-3 -mt-3 min-h-49 border-0 border-b border-solid border-border px-6 py-3 sm:px-10 lg:mx-0 lg:-mt-3">
      <p className="mt-2 mb-2 text-xs font-bold tracking-[.26em] text-primary uppercase sm:text-sm">Painel da professora</p>
      <h1 id="class-name" className="my-1 text-4xl leading-tight text-foreground [overflow-wrap:anywhere] sm:text-[3.4rem]">{name}</h1>
      {summary && <>
        <AccessCode label="Código de inscrição da turma" code={summary.joinCode} />
        <details className="text-xs text-[var(--capital-muted)]">
          <summary className="w-fit cursor-pointer py-1">Como compartilhar os códigos</summary>
          <p className="m-0 max-w-md">Compartilhe este código para o primeiro acesso. Depois, entregue a cada aluno seu código individual.</p>
        </details>
      </>}
    </header>
    {offline && <p role="status" className="px-2 text-[var(--capital-muted)]">{summary
      ? 'Conexão interrompida. Exibindo a última atualização da turma.'
      : 'Conexão interrompida. Tentando carregar a turma.'}</p>}
    {error && <Alert>{error}</Alert>}
    {!summary && !offline && <p role="status" className="px-2">Carregando turma…</p>}
    {summary && arena && <>
      <div className="mt-3 grid items-start gap-3 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <section aria-labelledby="arena-control" className="teacher-frame min-h-31 px-5 py-3 sm:px-7">
          <h2 id="arena-control" className="m-0 flex items-center gap-3 text-2xl">
            <TeacherIcon name="arena" className="size-7 shrink-0 text-primary" /> Arena
          </h2>
          <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-2">
            <div className="min-w-40 flex-1">
              <p className="my-1 text-sm" role="status">{arena.ready} de {arena.enrolled} alunos prontos</p>
              <progress className="block h-3 w-full accent-primary" aria-label="Alunos prontos para a Arena"
                value={arena.ready} max={Math.max(1, arena.enrolled)} />
            </div>
            <Button className="teacher-arena-start" disabled={unavailable || !arena.canStart} onClick={() => void startArena()}>Iniciar Arena</Button>
          </div>
          {arenaHint && <p className="mt-1 mb-0 text-xs text-[var(--capital-muted)]">{arenaHint}</p>}
        </section>
        <section aria-labelledby="pending-reviews" className="teacher-frame min-h-23 px-5 py-3 sm:px-7 xl:min-h-31">
          <h2 id="pending-reviews" className="m-0 flex flex-wrap items-center gap-2 text-2xl">
            <TeacherIcon name="check" className="size-7 shrink-0 text-primary" /> Aguardando revisão
          </h2>
          {summary.pending.length === 0 ? <p className="mt-3 mb-0">Nenhum envio aguardando revisão.</p>
            : <p className="mt-2 mb-0 text-sm text-primary">{summary.pending.length} {summary.pending.length === 1 ? 'envio pendente' : 'envios pendentes'}</p>}
          {summary.pending.map((item) => <StationReview key={item.id} item={item} busy={unavailable}
            onReview={(action) => void review(item.station, item.id, action)} />)}
        </section>
      </div>
      <section aria-labelledby="student-progress">
        <h2 id="student-progress" className="teacher-rule my-4 flex text-center text-xl sm:text-[1.7rem]">
          <span className="shrink-0 text-sm" aria-hidden="true">◇</span>
          <span className="text-foreground">Progresso dos alunos</span>
          <span className="shrink-0 text-sm" aria-hidden="true">◇</span>
        </h2>
        {summary.participants.length === 0 && <p className="teacher-frame p-5">Nenhum aluno inscrito.</p>}
        <div className={gridClass}>
          {summary.participants.map((student) => <StudentProgressCard key={student.id} student={student}
            unavailable={unavailable} busy={busy} arenaInProgress={arena.inProgress} error={error}
            onClear={() => clearProgress(student.id)} onReopen={() => reopenLatestPhase(student.id)} />)}
        </div>
      </section>
    </>}
  </section>;
}

import {
  Alert, AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogTitle, AlertDialogTrigger, Button,
} from '@/components/ui';

interface ReopenLatestPhaseDialogProps {
  studentName: string;
  phaseLabel: string;
  isArena: boolean;
  open: boolean;
  busy: boolean;
  error: string;
  onOpenChange: (open: boolean) => void;
  onReopen: () => Promise<boolean>;
}

export function ReopenLatestPhaseDialog({
  studentName, phaseLabel, isArena, open, busy, error, onOpenChange, onReopen,
}: ReopenLatestPhaseDialogProps) {
  const actionLabel = isArena ? 'Reiniciar Arena' : 'Reabrir fase';

  return <AlertDialog open={open} onOpenChange={onOpenChange}>
    <AlertDialogTrigger asChild>
      <Button variant="secondary" disabled={busy}>{isArena ? actionLabel : 'Reabrir última fase'}</Button>
    </AlertDialogTrigger>
    <AlertDialogContent>
      <AlertDialogTitle>{isArena ? 'Reiniciar a Arena da turma?' : `Reabrir ${phaseLabel} de ${studentName}?`}</AlertDialogTitle>
      <AlertDialogDescription>
        {isArena
          ? 'Todos os alunos que já entraram na Arena voltarão à sala de espera com 7 pontos de Life. As mochilas, as respostas e os resultados da Arena serão apagados. O progresso das fases anteriores será mantido.'
          : 'O aluno voltará ao início desta fase. As respostas de Entrevista ou Patrocínio serão apagadas; tentativas de treinamento permanecem no histórico. As fases anteriores, o cadastro e o distrito serão mantidos.'}
      </AlertDialogDescription>
      <div className="flex flex-wrap gap-2">
        <AlertDialogCancel asChild><Button variant="secondary" disabled={busy}>Cancelar</Button></AlertDialogCancel>
        <Button variant="destructive" disabled={busy} onClick={() => void onReopen().then((reopened) => {
          if (reopened) onOpenChange(false);
        })}>{actionLabel}</Button>
      </div>
      {error && <Alert>{error}</Alert>}
    </AlertDialogContent>
  </AlertDialog>;
}

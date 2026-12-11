import {
  Alert, AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogTitle, AlertDialogTrigger, Button,
} from '@/components/ui';
import { styles } from './style';

interface ReopenLatestPhaseDialogProps {
  studentName: string;
  phaseLabel: string;
  open: boolean;
  busy: boolean;
  error: string;
  onOpenChange: (open: boolean) => void;
  onReopen: () => Promise<boolean>;
}

export function ReopenLatestPhaseDialog({
  studentName, phaseLabel, open, busy, error, onOpenChange, onReopen,
}: ReopenLatestPhaseDialogProps) {
  return <AlertDialog open={open} onOpenChange={onOpenChange}>
    <AlertDialogTrigger asChild>
      <Button variant="secondary" disabled={busy}>Reabrir última fase</Button>
    </AlertDialogTrigger>
    <AlertDialogContent>
      <AlertDialogTitle>Reabrir {phaseLabel} de {studentName}?</AlertDialogTitle>
      <AlertDialogDescription>
        O aluno voltará ao início desta fase. As respostas de Entrevista ou Patrocínio serão apagadas; tentativas de treinamento permanecem no histórico. As fases anteriores, o cadastro e o distrito serão mantidos.
      </AlertDialogDescription>
      <div className={styles['story-actions']}>
        <AlertDialogCancel asChild><Button variant="secondary" disabled={busy}>Cancelar</Button></AlertDialogCancel>
        <Button variant="destructive" disabled={busy} onClick={() => void onReopen().then((reopened) => {
          if (reopened) onOpenChange(false);
        })}>Reabrir fase</Button>
      </div>
      {error && <Alert>{error}</Alert>}
    </AlertDialogContent>
  </AlertDialog>;
}

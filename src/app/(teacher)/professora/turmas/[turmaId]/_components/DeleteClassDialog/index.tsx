import { Button, Alert, AlertDialog, AlertDialogTrigger, AlertDialogCancel, AlertDialogContent, AlertDialogTitle, AlertDialogDescription } from '@/components/ui';
import type { Classroom } from '@/http/contracts';
import { styles } from './style';

interface DeleteClassDialogProps {
  classroom: Classroom;
  open: boolean;
  busy: boolean;
  error: string;
  onOpenChange: (open: boolean) => void;
  onRemove: () => Promise<void>;
}

export function DeleteClassDialog({ classroom, open, busy, error, onOpenChange, onRemove }: DeleteClassDialogProps) {
  return <AlertDialog open={open} onOpenChange={onOpenChange}>
    <AlertDialogTrigger asChild><Button variant="destructive" disabled={busy}>Excluir turma</Button></AlertDialogTrigger>
    <AlertDialogContent>
      <AlertDialogTitle>Excluir a turma “{classroom.name}”?</AlertDialogTitle>
      <AlertDialogDescription>Essa ação apaga permanentemente os cadastros, códigos, respostas e progresso da turma.</AlertDialogDescription>
      <div className={styles['story-actions']}>
        <AlertDialogCancel asChild><Button variant="secondary" disabled={busy}>Cancelar</Button></AlertDialogCancel>
        <Button variant="destructive" disabled={busy} onClick={() => void onRemove()}>Excluir definitivamente</Button>
      </div>
      {error && <Alert>{error}</Alert>}
    </AlertDialogContent>
  </AlertDialog>;
}

import { TeacherIcon } from '../../../../../_components/TeacherIcon';
import { Button, Alert, AlertDialog, AlertDialogTrigger, AlertDialogCancel, AlertDialogContent, AlertDialogTitle, AlertDialogDescription } from '@/components/ui';
import type { Classroom } from '@/http/contracts';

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
    <AlertDialogTrigger asChild><Button variant="destructive" className="w-full gap-2" disabled={busy}><TeacherIcon name="trash" className="size-4" />Excluir turma</Button></AlertDialogTrigger>
    <AlertDialogContent>
      <AlertDialogTitle>Excluir a turma “{classroom.name}”?</AlertDialogTitle>
      <AlertDialogDescription>Essa ação apaga permanentemente os cadastros, códigos, respostas e progresso da turma.</AlertDialogDescription>
      <div className="flex flex-wrap gap-2">
        <AlertDialogCancel asChild><Button variant="secondary" disabled={busy}>Cancelar</Button></AlertDialogCancel>
        <Button variant="destructive" disabled={busy} onClick={() => void onRemove()}>Excluir definitivamente</Button>
      </div>
      {error && <Alert>{error}</Alert>}
    </AlertDialogContent>
  </AlertDialog>;
}

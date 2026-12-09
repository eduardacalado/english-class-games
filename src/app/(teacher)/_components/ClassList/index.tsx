import layout from '@/styles/entry.module.css';
import { Button, ButtonLink, Input, Label, Alert, Card, AlertDialog, AlertDialogTrigger, AlertDialogCancel, AlertDialogContent, AlertDialogTitle, AlertDialogDescription } from '@/components/ui';
import { ClassDashboard } from '../../professora/turmas/[turmaId]/_components/ClassDashboard';
import { useClassList } from './useClassList';
import { styles } from './style';

interface ClassListProps {
  classId?: string;
  navigate: (path: string) => void;
}

export function ClassList({ classId, navigate }: ClassListProps) {
  const { classes, current, confirmDelete, setConfirmDelete, notice, error, busy, remove, create } = useClassList(classId, navigate);
  return <div className={layout.classes}>
    {classId !== undefined && <a href="/professora">Voltar para turmas</a>}
    <h1>Turmas</h1>
    <Card>
    <h2>Nova turma</h2>
    <form onSubmit={create}>
      <Label>Nome da turma <Input name="name" required maxLength={100} /></Label>
      <Button disabled={busy}>Criar turma</Button>
    </form>
    </Card>
    {classes.length > 0 && <ul className={layout.classList}>
      {classes.map((item) => <li key={item.id}>
        <strong>{item.name}</strong>
        <ButtonLink aria-label={`Retomar ${item.name}`} href={`/professora/turmas/${item.id}`}>Retomar</ButtonLink>
      </li>)}
    </ul>}
    {error && <Alert>{error}</Alert>}
    {notice && <p role="status">{notice}</p>}
    {current && <>
      <AlertDialog open={confirmDelete === current.id} onOpenChange={(open) => setConfirmDelete(open ? current.id : undefined)}>
        <AlertDialogTrigger asChild><Button variant="destructive" disabled={busy}>Excluir turma</Button></AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogTitle>Excluir a turma “{current.name}”?</AlertDialogTitle>
          <AlertDialogDescription>Essa ação apaga permanentemente os cadastros, códigos, respostas e progresso da turma.</AlertDialogDescription>
          <div className={styles['story-actions']}>
            <AlertDialogCancel asChild><Button variant="secondary" disabled={busy}>Cancelar</Button></AlertDialogCancel>
            <Button variant="destructive" disabled={busy} onClick={() => void remove(current)}>Excluir definitivamente</Button>
          </div>
          {error && <Alert>{error}</Alert>}
        </AlertDialogContent>
      </AlertDialog>
      <ClassDashboard key={current.id} classId={current.id} name={current.name} />
    </>}
  </div>;
}

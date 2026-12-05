import layout from '../../../app/entry.module.css';
import { Button, Input, Label, Alert, Card, AlertDialog, AlertDialogTrigger, AlertDialogCancel, AlertDialogContent, AlertDialogTitle, AlertDialogDescription } from '../../ui';
import { ClassDashboard } from '../ClassDashboard';
import { useTeacherClasses } from './useTeacherClasses';
import { styles } from './style';

export function TeacherClasses() {
  const { classes, current, confirmDelete, setConfirmDelete, notice, error, busy, remove, create, resume } = useTeacherClasses();
  return <div className={layout.classes}>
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
        <Button variant="secondary" aria-label={`Retomar ${item.name}`} disabled={busy} onClick={() => void resume(item.id)}>Retomar</Button>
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

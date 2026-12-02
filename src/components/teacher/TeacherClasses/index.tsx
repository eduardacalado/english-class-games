import { ClassDashboard } from '../ClassDashboard';
import { useTeacherClasses } from './useTeacherClasses';
import { styles } from './style';

export function TeacherClasses() {
  const { classes, current, confirmDelete, setConfirmDelete, notice, error, busy, remove, create, resume } = useTeacherClasses();
  return <>
    <h1>Turmas</h1>
    <form onSubmit={create}>
      <label>Nome da turma <input name="name" required maxLength={100} /></label>
      <button disabled={busy}>Criar turma</button>
    </form>
    {classes.length > 0 && <ul>
      {classes.map((item) => <li key={item.id}>
        <button disabled={busy} onClick={() => void resume(item.id)}>Retomar {item.name}</button>
      </li>)}
    </ul>}
    {error && <p role="alert">{error}</p>}
    {notice && <p role="status">{notice}</p>}
    {current && <>
      {confirmDelete === current.id ? <section aria-labelledby="delete-class-heading">
        <h2 id="delete-class-heading">Excluir a turma “{current.name}”?</h2>
        <p>Essa ação apaga permanentemente os cadastros, códigos, respostas e progresso da turma.</p>
        <div className={styles['story-actions']}>
          <button disabled={busy} onClick={() => setConfirmDelete(undefined)}>Cancelar</button>
          <button disabled={busy} onClick={() => void remove(current)}>Excluir definitivamente</button>
        </div>
      </section> : <button disabled={busy} onClick={() => setConfirmDelete(current.id)}>Excluir turma</button>}
      <ClassDashboard key={current.id} classId={current.id} name={current.name} />
    </>}
  </>;
}

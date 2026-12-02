import { type FormEvent, useEffect, useState } from 'react';
import { listClasses, deleteClass, createClass, getClass } from '../../../api/operations';
import type { Classroom } from '../../../api/contracts';

export function useTeacherClasses() {
  const [classes, setClasses] = useState<Classroom[]>([]);
  const [current, setCurrent] = useState<Classroom>();
  const [confirmDelete, setConfirmDelete] = useState<number>();
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const report = (error: unknown) => setError(error instanceof Error ? error.message : 'Falha na conexão.');

  useEffect(() => {
    listClasses().then(setClasses).catch(report);
  }, []);

  async function remove(classroom: Classroom) {
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await deleteClass(classroom.id);
      setClasses((previous) => previous.filter(({ id }) => id !== classroom.id));
      setCurrent(undefined);
      setConfirmDelete(undefined);
      setNotice(`Turma “${classroom.name}” excluída.`);
    } catch (error) {
      report(error);
    } finally {
      setBusy(false);
    }
  }

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setConfirmDelete(undefined);
    setNotice('');
    setError('');
    setBusy(true);
    try {
      const classroom = await createClass(new FormData(form).get('name'));
      setClasses((previous) => [{ id: classroom.id, name: classroom.name }, ...previous]);
      setCurrent(classroom);
      form.reset();
    } catch (error) {
      report(error);
    } finally {
      setBusy(false);
    }
  }

  async function resume(id: number) {
    setConfirmDelete(undefined);
    setNotice('');
    setError('');
    setBusy(true);
    try {
      setCurrent(await getClass(id));
    } catch (error) {
      report(error);
    } finally {
      setBusy(false);
    }
  }

  return { classes, current, confirmDelete, setConfirmDelete, notice, error, busy, remove, create, resume };
}

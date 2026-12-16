import { useRouter } from 'next/navigation';
import { type FormEvent, useEffect, useState } from 'react';
import { listClasses, deleteClass, createClass, getClass } from '@/http/operations';
import type { Classroom } from '@/http/contracts';

export function useClassList(classId?: string) {
  const router = useRouter();
  const [classes, setClasses] = useState<Classroom[]>([]);
  const [isLoadingClasses, setIsLoadingClasses] = useState(true);
  const [current, setCurrent] = useState<Classroom>();
  const [confirmDelete, setConfirmDelete] = useState<number>();
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const report = (error: unknown) => setError(error instanceof Error ? error.message : 'Falha na conexão.');

  useEffect(() => {
    let active = true;
    listClasses().then((classrooms) => {
      if (active) setClasses(classrooms);
    }).catch((error) => {
      if (active) report(error);
    }).finally(() => {
      if (active) setIsLoadingClasses(false);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (classId === undefined) return;
    if (!/^[1-9][0-9]*$/.test(classId) || !Number.isSafeInteger(Number(classId))) {
      setError('Turma não encontrada.');
      return;
    }
    let active = true;
    getClass(Number(classId)).then((classroom) => {
      if (active) setCurrent(classroom);
    }).catch((error) => {
      if (active) report(error);
    });
    return () => { active = false; };
  }, [classId]);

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
      router.push(`/professora/turmas/${classroom.id}`);
      form.reset();
    } catch (error) {
      report(error);
    } finally {
      setBusy(false);
    }
  }

  return { classes, isLoadingClasses, current, confirmDelete, setConfirmDelete, notice, error, busy, remove, create };
}

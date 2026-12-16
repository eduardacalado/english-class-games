'use client';

import Link from 'next/link';
import { use } from 'react';
import { Alert } from '@/components/ui';
import { ClassList } from '../../../_components/ClassList';
import { useClassList } from '../../../_components/ClassList/useClassList';
import { TeacherShell } from '../../../_components/TeacherShell';
import { ClassDashboard } from './_components/ClassDashboard';
import { DeleteClassDialog } from './_components/DeleteClassDialog';

function Classroom({ classId }: { classId: string }) {
  const { classes, isLoadingClasses, current, confirmDelete, setConfirmDelete, notice, error, busy, remove, create } = useClassList(classId);
  const deleteAction = current && <DeleteClassDialog classroom={current} open={confirmDelete === current.id} busy={busy} error={error}
    onOpenChange={(open) => setConfirmDelete(open ? current.id : undefined)} onRemove={() => remove(current)} />;

  return <div className="grid min-w-0 gap-3 p-3 lg:grid-cols-[minmax(15rem,20%)_minmax(0,1fr)]">
    <ClassList classes={classes} isLoadingClasses={isLoadingClasses} busy={busy} onCreate={create} selectedId={current?.id} actions={deleteAction} />
    <div className="min-w-0">
      {error && <Alert>{error}</Alert>}
      {notice && <p role="status">{notice}</p>}
      {current ? <ClassDashboard key={current.id} classId={current.id} name={current.name} />
        : !error && !notice && <p role="status" className="px-3">Carregando turma…</p>}
      <Link href="/professora" className="my-3 inline-flex min-h-11 items-center px-1 text-sm text-[var(--capital-muted)] hover:text-primary">
        Voltar para turmas
      </Link>
    </div>
  </div>;
}

export default function Page({ params }: { params: Promise<{ turmaId: string }> }) {
  const { turmaId } = use(params);
  return <TeacherShell><Classroom key={turmaId} classId={turmaId} /></TeacherShell>;
}

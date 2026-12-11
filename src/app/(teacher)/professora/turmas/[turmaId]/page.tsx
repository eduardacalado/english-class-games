'use client';

import { use } from 'react';
import { Alert } from '@/components/ui';
import layout from '@/styles/entry.module.css';
import { ClassList } from '../../../_components/ClassList';
import { useClassList } from '../../../_components/ClassList/useClassList';
import { TeacherShell } from '../../../_components/TeacherShell';
import { ClassDashboard } from './_components/ClassDashboard';
import { DeleteClassDialog } from './_components/DeleteClassDialog';

function Classroom({ classId }: { classId: string }) {
  const { classes, current, confirmDelete, setConfirmDelete, notice, error, busy, remove, create } = useClassList(classId);
  return <div className={layout.classes}>
    <a href="/professora">Voltar para turmas</a>
    <ClassList classes={classes} busy={busy} onCreate={create} />
    {error && <Alert>{error}</Alert>}
    {notice && <p role="status">{notice}</p>}
    {current && <>
      <DeleteClassDialog classroom={current} open={confirmDelete === current.id} busy={busy} error={error}
        onOpenChange={(open) => setConfirmDelete(open ? current.id : undefined)}
        onRemove={() => remove(current)} />
      <ClassDashboard key={current.id} classId={current.id} name={current.name} />
    </>}
  </div>;
}

export default function Page({ params }: { params: Promise<{ turmaId: string }> }) {
  const { turmaId } = use(params);
  return <TeacherShell><Classroom key={turmaId} classId={turmaId} /></TeacherShell>;
}

'use client';

import { Alert } from '@/components/ui';
import { ClassList } from '../_components/ClassList';
import { useClassList } from '../_components/ClassList/useClassList';
import { TeacherShell } from '../_components/TeacherShell';

function Classes() {
  const { classes, isLoadingClasses, error, busy, create } = useClassList();

  return <div className="grid min-w-0 gap-3 p-3 lg:grid-cols-[minmax(15rem,20%)_minmax(0,1fr)]">
    <ClassList classes={classes} isLoadingClasses={isLoadingClasses} busy={busy} onCreate={create} initiallyOpen />
    <section className="teacher-hero min-h-52 border-0 border-b border-solid border-border p-6 sm:p-10">
      <h1 className="mt-1 mb-3 text-3xl text-foreground sm:text-5xl">Painel da professora</h1>
      <p className="max-w-md text-foreground">Crie uma turma ou retome uma turma cadastrada para acompanhar o progresso dos alunos.</p>
      {error && <Alert>{error}</Alert>}
    </section>
  </div>;
}

export default function Page() {
  return <TeacherShell><Classes /></TeacherShell>;
}

'use client';

import { Alert } from '@/components/ui';
import layout from '@/styles/entry.module.css';
import { ClassList } from '../_components/ClassList';
import { useClassList } from '../_components/ClassList/useClassList';
import { TeacherShell } from '../_components/TeacherShell';

function Classes() {
  const { classes, error, busy, create } = useClassList();
  return <div className={layout.classes}>
    <ClassList classes={classes} busy={busy} onCreate={create} />
    {error && <Alert>{error}</Alert>}
  </div>;
}

export default function Page() {
  return <TeacherShell><Classes /></TeacherShell>;
}

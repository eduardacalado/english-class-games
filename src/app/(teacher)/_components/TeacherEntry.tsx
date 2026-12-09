'use client';

import { useRouter } from 'next/navigation';
import { TeacherPage } from './TeacherPage';

export function TeacherEntry({ classId }: { classId?: string }) {
  const router = useRouter();
  return <TeacherPage classId={classId} navigate={router.push} />;
}

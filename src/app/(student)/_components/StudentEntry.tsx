'use client';

import { useRouter } from 'next/navigation';
import { useCallback } from 'react';
import { StudentPage } from './StudentPage';

import type { StudentRoute } from './StudentPage/useStudentPage';

export function StudentEntry({ route }: { route: StudentRoute }) {
  const router = useRouter();
  const navigate = useCallback((path: StudentRoute, replace?: boolean) => {
    if (replace) router.replace(path);
    else router.push(path);
  }, [router]);
  return <StudentPage route={route} navigate={navigate} />;
}

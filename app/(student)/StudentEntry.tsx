'use client';

import { useRouter } from 'next/navigation';
import { useCallback } from 'react';
import { StudentPage } from '../../src/screens/student';

import type { StudentRoute } from '../../src/screens/student/useStudentPage';

export function StudentEntry({ route }: { route: StudentRoute }) {
  const router = useRouter();
  const navigate = useCallback((path: StudentRoute, replace?: boolean) => {
    if (replace) router.replace(path);
    else router.push(path);
  }, [router]);
  return <StudentPage route={route} navigate={navigate} />;
}

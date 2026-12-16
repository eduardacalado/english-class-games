'use client';

import { useRouter } from 'next/navigation';
import { StudentAccess } from './_components/StudentAccess';
import { StudentEntryFrame } from './_components/StudentEntryFrame';
import { useStudentRoute } from './_components/useStudentRoute';

export default function Page() {
  const router = useRouter();
  const { loading, busy, error, login } = useStudentRoute('/');

  return <StudentEntryFrame title="Join your class" loading={loading} error={error}>
    <StudentAccess busy={busy} login={login} switchEntry={() => router.push('/cadastro')} />
  </StudentEntryFrame>;
}

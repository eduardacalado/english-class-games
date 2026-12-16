'use client';

import { useRouter } from 'next/navigation';
import { StudentEntryFrame } from '../_components/StudentEntryFrame';
import { useStudentRoute } from '../_components/useStudentRoute';
import { StudentRegistration } from './_components/StudentRegistration';

export default function Page() {
  const router = useRouter();
  const { loading, busy, error, register } = useStudentRoute('/cadastro');

  return <StudentEntryFrame title="Register for your class" loading={loading} error={error} registration>
    <StudentRegistration busy={busy} register={register} switchEntry={() => router.push('/')} />
  </StudentEntryFrame>;
}

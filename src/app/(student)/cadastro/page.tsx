'use client';

import { useRouter } from 'next/navigation';
import { Alert, Card } from '@/components/ui';
import layout from '@/styles/entry.module.css';
import { useStudentRoute } from '../_components/useStudentRoute';
import { StudentRegistration } from './_components/StudentRegistration';

export default function Page() {
  const router = useRouter();
  const { loading, busy, error, register } = useStudentRoute('/cadastro');
  if (loading) return <main><p role="status">Loading…</p></main>;

  return <main className={layout.entry}>
    <Card className={layout.entryCard}>
      <StudentRegistration busy={busy} register={register} switchEntry={() => router.push('/')} />
      {error && <Alert>{error}</Alert>}
    </Card>
  </main>;
}

'use client';

import { useRouter } from 'next/navigation';
import { Alert, Card } from '@/components/ui';
import layout from '@/styles/entry.module.css';
import { StudentAccess } from './_components/StudentAccess';
import { useStudentRoute } from './_components/useStudentRoute';

export default function Page() {
  const router = useRouter();
  const { loading, busy, error, login } = useStudentRoute('/');
  if (loading) return <main><p role="status">Loading…</p></main>;

  return <main className={layout.entry}>
    <Card className={layout.entryCard}>
      <StudentAccess busy={busy} login={login} switchEntry={() => router.push('/cadastro')} />
      {error && <Alert>{error}</Alert>}
    </Card>
  </main>;
}

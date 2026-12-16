'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Alert } from '@/components/ui';
import { StudentAccess } from './_components/StudentAccess';
import './_components/StudentAccess/student-access.css';
import { useStudentRoute } from './_components/useStudentRoute';

const entryClass = 'student-access grid grid-cols-1 place-items-center text-(--access-ink)';

export default function Page() {
  const router = useRouter();
  const { loading, busy, error, login } = useStudentRoute('/');
  if (loading) return <main className={entryClass}><p role="status">Loading…</p></main>;

  return <main className={entryClass}>
    <section className="student-access-frame relative isolate w-full max-w-[39rem] px-[clamp(1.25rem,4vw,3.15rem)] pt-[clamp(1.35rem,3vw,2.4rem)] pb-[clamp(1.25rem,4vw,2.85rem)]" aria-labelledby="student-access-title">
      <header className="text-center">
        <div className="student-access-rule mx-auto flex items-center justify-center gap-[clamp(.65rem,2vw,2rem)]">
          <Image src="/student-access/crest.webp" alt="" width={144} height={144} unoptimized className="h-auto w-[clamp(4.5rem,9vw,8rem)]" />
        </div>
        <p className="mt-1 mb-[.6rem] text-[clamp(.73rem,2vw,1.35rem)] leading-[normal] font-bold tracking-[.22em] text-(--access-gold) uppercase [font-family:Georgia,serif]">Hunger Games Class</p>
        <h1 id="student-access-title" className="m-0 text-[clamp(2rem,4.1vw,3.7rem)] leading-[1.08] text-balance">Join your class</h1>
      </header>
      <StudentAccess busy={busy} login={login} switchEntry={() => router.push('/cadastro')} />
      {error && <Alert className="mt-[.65rem] mb-0 bg-[#32131a]!">{error}</Alert>}
    </section>
  </main>;
}

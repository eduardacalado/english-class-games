'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { Alert } from '@/components/ui';
import { useSession } from '@/hooks/useSession';
import { TeacherIcon } from '../TeacherIcon';
import { TeacherLogin } from '../TeacherLogin';

export function TeacherShell({ children }: { children: ReactNode }) {
  const { session, loading, busy, error, login, logout } = useSession('teacher');
  const signedIn = session?.role === 'teacher';

  return <>
    <header className="flex min-h-14 flex-wrap items-center justify-between gap-x-5 gap-y-1 border-b border-[var(--capital-line)] bg-[#100e0c] px-4 py-1 sm:px-7">
      <Link href="/professora" className="flex items-center gap-2 font-serif text-sm font-bold tracking-[.16em] text-primary no-underline sm:text-lg">
        <TeacherIcon name="bird" className="size-8 shrink-0 rounded-full border border-current p-1" />
        <span>HUNGER GAMES CLASS</span>
      </Link>
      <span aria-hidden="true" className="teacher-rule hidden flex-1 lg:flex">◇</span>
      <div className="flex flex-wrap items-center gap-3 text-sm sm:gap-5 sm:text-base">
        <a href="/" className="inline-flex min-h-11 items-center gap-2 text-foreground no-underline hover:text-primary">
          <TeacherIcon name="people" className="size-5 text-primary" /> Entrada do aluno
        </a>
        {signedIn && <button type="button" disabled={busy} onClick={() => void logout()}
          className="inline-flex min-h-11 cursor-pointer items-center gap-2 border-0 border-l border-solid border-[var(--capital-line)] bg-transparent pl-3 text-foreground hover:text-primary sm:pl-5">
          <TeacherIcon name="power" className="size-5 text-primary" /> Sair
        </button>}
      </div>
    </header>
    <main className="min-h-[calc(100dvh-3.5rem)]! p-0!">
      {loading && <p role="status" className="m-0 p-6">Carregando…</p>}
      {!loading && (signedIn ? children : <TeacherLogin busy={busy} error={error} login={login} />)}
      {signedIn && error && <Alert>{error}</Alert>}
    </main>
  </>;
}

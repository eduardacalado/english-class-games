'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { gamePath } from './_components/gameRoutes';
import { useGame } from './_components/useGame';

export default function Page() {
  const router = useRouter();
  const { student } = useGame();
  const destination = student && gamePath(student.scene);
  useEffect(() => {
    if (destination) router.replace(destination);
  }, [destination, router]);

  return <p role="status">Loading…</p>;
}

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useSession } from '@/hooks/useSession';

type StudentRoute = '/' | '/cadastro' | '/jogo';

export function useStudentRoute(route: StudentRoute) {
  const router = useRouter();
  const { loading, student, ...session } = useSession('student');
  const destination = loading ? undefined
    : student && route !== '/jogo' ? '/jogo'
    : !student && route === '/jogo' ? '/' : undefined;

  useEffect(() => {
    if (destination) router.replace(destination);
  }, [destination, router]);

  return { ...session, student, loading: loading || !!destination };
}

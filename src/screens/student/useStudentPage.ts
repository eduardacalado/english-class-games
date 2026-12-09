import { useEffect } from 'react';
import { useSession } from '../../app/useSession';

export type StudentRoute = '/' | '/cadastro' | '/jogo';

export interface StudentPageProps {
  route: StudentRoute;
  navigate: (path: StudentRoute, replace?: boolean) => void;
}

export function useStudentPage({ route, navigate }: StudentPageProps) {
  const { loading, student, ...session } = useSession('student');
  const destination = loading ? undefined
    : student && route !== '/jogo' ? '/jogo'
    : !student && route === '/jogo' ? '/' : undefined;
  const showRegistration = route === '/cadastro';

  useEffect(() => {
    if (destination) navigate(destination, true);
  }, [destination, navigate]);

  const toggleRegistration = () => navigate(showRegistration ? '/' : '/cadastro');

  return { ...session, student, loading: loading || !!destination, showRegistration, toggleRegistration };
}

import { useEffect } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from './useAuth';

/**
 * Redirige vers la connexion si personne n'est connecté.
 * Attend que Firebase ait restauré la session, pour qu'un rechargement
 * de la page ne déconnecte pas l'admin.
 */
export const useRequireAdmin = (): boolean => {
  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading && !user) router.push('/auth/login');
  }, [loading, user, router]);

  return !loading && !!user;
};

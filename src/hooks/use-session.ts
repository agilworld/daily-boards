import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '../lib/query-keys';
import * as auth from '../lib/auth/auth.service';

export function useSession() {
  const {
    data: session,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: queryKeys.session,
    queryFn: auth.getSession,
    staleTime: Infinity,
    retry: false,
  });

  const isAuthenticated = session !== null;

  return {
    session,
    isAuthenticated,
    isLoading,
    error,
    refetch,
  };
}

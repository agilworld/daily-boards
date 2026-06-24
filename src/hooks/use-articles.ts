import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { dataSource } from '../lib/data-source';
import { queryKeys } from '../lib/query-keys';

export function useArticles(category?: string) {
  const session = localStorage.getItem('daily-boards-session');
  const userId = session ? JSON.parse(session).userId : '';

  const {
    data: articles = [],
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: queryKeys.articles(userId, category),
    queryFn: () => dataSource.listArticles(userId, category),
    enabled: !!userId,
    staleTime: 5 * 60 * 1000,
  });

  return {
    articles,
    isLoading,
    error,
    refetch,
  };
}

export function useToggleRead() {
  const session = localStorage.getItem('daily-boards-session');
  const userId = session ? JSON.parse(session).userId : '';
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (articleId: string) => dataSource.markAsRead(userId, articleId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.articles(userId) });
    },
  });

  return {
    toggleRead: mutation.mutate,
    isPending: mutation.isPending,
  };
}

export function useToggleFavorite() {
  const session = localStorage.getItem('daily-boards-session');
  const userId = session ? JSON.parse(session).userId : '';
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (articleId: string) => dataSource.toggleFavorite(userId, articleId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.articles(userId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.favorites(userId) });
    },
  });

  return {
    toggleFavorite: mutation.mutate,
    isPending: mutation.isPending,
  };
}

export function useFavorites() {
  const session = localStorage.getItem('daily-boards-session');
  const userId = session ? JSON.parse(session).userId : '';

  const {
    data: articles = [],
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: queryKeys.favorites(userId),
    queryFn: () => dataSource.listFavorites(userId),
    enabled: !!userId,
    staleTime: 5 * 60 * 1000,
  });

  return {
    articles,
    isLoading,
    error,
    refetch,
  };
}

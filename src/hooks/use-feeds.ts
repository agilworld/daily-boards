import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { dataSource } from '../lib/data-source';
import { queryKeys } from '../lib/query-keys';

export function useFeeds() {
  const session = localStorage.getItem('daily-boards-session');
  const userId = session ? JSON.parse(session).userId : '';

  const {
    data: feeds = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: queryKeys.feeds(userId),
    queryFn: () => dataSource.listFeeds(userId),
    enabled: !!userId,
    staleTime: 5 * 60 * 1000,
  });

  const queryClient = useQueryClient();

  const addFeedMutation = useMutation({
    mutationFn: (feed: Omit<import('../types/domain').Feed, 'id' | 'createdAt' | 'userId'>) =>
      dataSource.addFeed(userId, feed),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.feeds(userId) });
    },
  });

  const deleteFeedMutation = useMutation({
    mutationFn: (feedId: string) => dataSource.deleteFeed(userId, feedId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.feeds(userId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.articles(userId) });
    },
  });

  const refreshFeedMutation = useMutation({
    mutationFn: (feedId: string) => dataSource.refreshFeed(userId, feedId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.articles(userId) });
    },
  });

  const refreshAllFeedsMutation = useMutation({
    mutationFn: () => dataSource.refreshAllFeeds(userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.articles(userId) });
    },
  });

  return {
    feeds,
    isLoading,
    error,
    addFeed: addFeedMutation.mutateAsync,
    addFeedIsPending: addFeedMutation.isPending,
    deleteFeed: deleteFeedMutation.mutateAsync,
    refreshFeed: refreshFeedMutation.mutateAsync,
    refreshAllFeeds: refreshAllFeedsMutation.mutateAsync,
    refreshAllFeedsIsPending: refreshAllFeedsMutation.isPending,
  };
}

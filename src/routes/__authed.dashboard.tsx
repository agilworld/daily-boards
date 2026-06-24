import { createFileRoute } from '@tanstack/react-router';
import { useArticles, useToggleRead, useToggleFavorite } from '../hooks/use-articles';
import { useFeeds } from '../hooks/use-feeds';
import { useEffect, useState, useCallback } from 'react';
import { DashboardGrid } from '../components/dashboard/DashboardGrid';
import { EmptyState } from '../components/dashboard/EmptyState';
import { Button } from '../components/ui/button';
import { RefreshCw } from 'lucide-react';

export const Route = createFileRoute('/__authed/dashboard')({
  component: Dashboard,
});

function Dashboard() {
  const { articles, isLoading, refetch } = useArticles();
  const { feeds, refreshAllFeeds, refreshAllFeedsIsPending } = useFeeds();
  const { toggleRead } = useToggleRead();
  const { toggleFavorite } = useToggleFavorite();
  const [hasMounted, setHasMounted] = useState(false);

  // Refresh feeds on mount (once)
  useEffect(() => {
    if (!hasMounted && feeds.length > 0) {
      setHasMounted(true);
      refreshAllFeeds().then(() => {
        refetch();
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [feeds.length, hasMounted]);

  const handleRefresh = useCallback(async () => {
    await refreshAllFeeds();
    refetch();
  }, [refreshAllFeeds, refetch]);

  const handleToggleRead = useCallback(
    (articleId: string) => {
      toggleRead(articleId);
    },
    [toggleRead]
  );

  const handleToggleFavorite = useCallback(
    (articleId: string) => {
      toggleFavorite(articleId);
    },
    [toggleFavorite]
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="border-accent-500 h-12 w-12 animate-spin rounded-full border-b-2" />
      </div>
    );
  }

  if (articles.length === 0) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-neutral-900">Dashboard</h2>
            <p className="mt-1 text-neutral-600">Your personalized news feed</p>
          </div>
          {feeds.length > 0 && (
            <Button variant="outline" onClick={handleRefresh} disabled={refreshAllFeedsIsPending}>
              <RefreshCw size={16} className="mr-2" />
              {refreshAllFeedsIsPending ? 'Refreshing...' : 'Refresh'}
            </Button>
          )}
        </div>
        {feeds.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="py-20 text-center text-neutral-600">
            <p>No articles yet. Click refresh to fetch from your feeds.</p>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-neutral-900">Dashboard</h2>
          <p className="mt-1 text-neutral-600">
            {articles.length} article{articles.length !== 1 ? 's' : ''} from {feeds.length} feed
            {feeds.length !== 1 ? 's' : ''}
          </p>
        </div>
        <Button variant="outline" onClick={handleRefresh} disabled={refreshAllFeedsIsPending}>
          <RefreshCw size={16} className="mr-2" />
          {refreshAllFeedsIsPending ? 'Refreshing...' : 'Refresh'}
        </Button>
      </div>

      <DashboardGrid
        articles={articles}
        feeds={feeds}
        onToggleRead={handleToggleRead}
        onToggleFavorite={handleToggleFavorite}
      />
    </div>
  );
}

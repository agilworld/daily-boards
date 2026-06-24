import { useFeeds } from '../../hooks/use-feeds';
import { EmptyState } from '../dashboard/EmptyState';
import { Rss, Trash2, RefreshCw } from 'lucide-react';
import type { Feed } from '../../types/domain';

interface FeedListProps {
  onAddFeed: () => void;
}

export function FeedList({ onAddFeed }: FeedListProps) {
  const { feeds, isLoading, deleteFeed, refreshFeed, refreshAllFeeds } = useFeeds();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="border-accent-500 h-12 w-12 animate-spin rounded-full border-b-2" />
      </div>
    );
  }

  if (feeds.length === 0) {
    return (
      <EmptyState
        title="No feeds yet"
        description="Add your first RSS feed to get started"
        actionLabel="Add Feed"
        onAction={onAddFeed}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="mb-4 flex items-center justify-between">
        <p className="text-neutral-600">
          {feeds.length} feed{feeds.length !== 1 ? 's' : ''}
        </p>
        <button
          onClick={() => refreshAllFeeds()}
          className="flex items-center gap-2 rounded-md bg-neutral-100 px-3 py-1.5 text-sm text-neutral-700 transition-colors hover:bg-neutral-200"
        >
          <RefreshCw size={16} />
          Refresh All
        </button>
      </div>

      <div className="space-y-3">
        {feeds.map((feed) => (
          <FeedItem
            key={feed.id}
            feed={feed}
            onDelete={() => deleteFeed(feed.id)}
            onRefresh={() => refreshFeed(feed.id)}
          />
        ))}
      </div>
    </div>
  );
}

interface FeedItemProps {
  feed: Feed;
  onDelete: () => void;
  onRefresh: () => void;
}

function FeedItem({ feed, onDelete, onRefresh }: FeedItemProps) {
  const handleDelete = () => {
    if (confirm(`Are you sure you want to delete "${feed.title}"?`)) {
      onDelete();
    }
  };

  return (
    <div className="rounded-lg border-2 border-neutral-200 bg-white p-4 transition-colors hover:border-neutral-300">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex items-center gap-2">
            <Rss size={16} className="text-accent-600 flex-shrink-0" />
            <h3 className="truncate font-semibold text-neutral-900">{feed.title}</h3>
          </div>
          <p className="mb-1 text-sm text-neutral-600">{feed.url}</p>
          <div className="flex items-center gap-2 text-xs text-neutral-500">
            <span className="rounded-full bg-neutral-100 px-2 py-0.5">{feed.category}</span>
            <span>{feed.kind}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onRefresh}
            className="hover:text-accent-600 hover:bg-accent-50 rounded-md p-2 text-neutral-600 transition-colors"
            title="Refresh feed"
          >
            <RefreshCw size={16} />
          </button>
          <button
            onClick={handleDelete}
            className="rounded-md p-2 text-neutral-600 transition-colors hover:bg-red-50 hover:text-red-600"
            title="Delete feed"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}

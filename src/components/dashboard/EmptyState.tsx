import { Rss, Plus } from 'lucide-react';
import { Button } from '../ui/button';

interface EmptyStateProps {
  title?: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  title = 'No feeds yet',
  description = 'Start by adding your first RSS feed or news source',
  actionLabel = 'Add Feed',
  onAction,
}: EmptyStateProps) {
  const handleAddFeed = () => {
    if (onAction) {
      onAction();
    } else {
      // Dispatch event to open dialog
      window.dispatchEvent(new CustomEvent('open-add-feed'));
    }
  };

  return (
    <div className="flex flex-col items-center justify-center px-4 py-20 text-center">
      <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-neutral-100">
        <Rss size={40} className="text-neutral-400" />
      </div>
      <h3 className="mb-2 text-xl font-semibold text-neutral-900">{title}</h3>
      <p className="mb-6 max-w-md text-neutral-600">{description}</p>
      <Button onClick={handleAddFeed}>
        <Plus size={18} className="mr-2" />
        {actionLabel}
      </Button>
    </div>
  );
}

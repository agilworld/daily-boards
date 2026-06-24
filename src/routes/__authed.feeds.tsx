import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { FeedList } from '../components/feeds/FeedList';
import { AddFeedDialog } from '../components/feeds/AddFeedDialog';

export const Route = createFileRoute('/__authed/feeds')({
  component: Feeds,
});

function Feeds() {
  const [addFeedOpen, setAddFeedOpen] = useState(false);

  const handleOpenAddFeed = () => {
    setAddFeedOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-neutral-900">Feeds</h2>
          <p className="mt-1 text-neutral-600">Manage your news sources</p>
        </div>
      </div>
      <FeedList onAddFeed={handleOpenAddFeed} />
      <AddFeedDialog open={addFeedOpen} onClose={() => setAddFeedOpen(false)} />
    </div>
  );
}

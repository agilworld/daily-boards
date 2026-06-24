import { useState } from 'react';
import { useFeeds } from '../../hooks/use-feeds';
import { Dialog } from '../ui/dialog';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import { type SourceKind } from '../../types/domain';

interface AddFeedDialogProps {
  open: boolean;
  onClose: () => void;
}

export function AddFeedDialog({ open, onClose }: AddFeedDialogProps) {
  const [formData, setFormData] = useState({
    url: '',
    category: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { addFeed } = useFeeds();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const kind = detectFeedKind(formData.url);
      const title = extractTitle(formData.url);

      await addFeed({
        title,
        url: formData.url,
        kind,
        category: formData.category || 'Uncategorized',
      });

      onClose();
      setFormData({ url: '', category: '' });
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message || 'Failed to add feed');
      } else {
        setError('Failed to add feed');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  return (
    <Dialog open={open} onClose={onClose} title="Add Feed">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="url" className="mb-1 block text-sm font-medium text-neutral-700">
            Feed URL
          </label>
          <Input
            id="url"
            name="url"
            type="url"
            value={formData.url}
            onChange={handleChange}
            placeholder="https://example.com/feed"
            required
          />
          <p className="mt-1 text-xs text-neutral-500">
            Enter RSS feed URL or website URL (we'll try to find the feed)
          </p>
        </div>

        <div>
          <label htmlFor="category" className="mb-1 block text-sm font-medium text-neutral-700">
            Category
          </label>
          <Input
            id="category"
            name="category"
            type="text"
            value={formData.category}
            onChange={handleChange}
            placeholder="e.g., News, Tech, Sports"
            list="category-suggestions"
          />
          <datalist id="category-suggestions">
            <option value="News" />
            <option value="Technology" />
            <option value="Business" />
            <option value="Sports" />
            <option value="Entertainment" />
            <option value="Science" />
            <option value="Health" />
          </datalist>
        </div>

        {error && (
          <div className="rounded-md border-2 border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="flex gap-3 pt-2">
          <Button type="button" variant="outline" className="flex-1" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" className="flex-1" disabled={loading}>
            {loading ? 'Adding...' : 'Add Feed'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

function detectFeedKind(url: string): SourceKind {
  const rssPatterns = ['/rss', '/feed', '/rss.xml', '/feed.xml', '/atom.xml', '/rss/', '/feed/'];

  for (const pattern of rssPatterns) {
    if (url.toLowerCase().includes(pattern)) {
      return 'rss';
    }
  }

  // Default to URL type - will try to find RSS
  return 'url';
}

function extractTitle(url: string): string {
  try {
    const urlObj = new URL(url);
    const hostname = urlObj.hostname.replace('www.', '');
    return hostname.charAt(0).toUpperCase() + hostname.slice(1);
  } catch {
    return 'Untitled Feed';
  }
}

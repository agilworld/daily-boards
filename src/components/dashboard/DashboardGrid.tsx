import type { Article } from '../../types/domain';
import { CategoryColumn } from './CategoryColumn';
import type { Feed } from '../../types/domain';

interface DashboardGridProps {
  articles: Article[];
  onToggleRead: (articleId: string) => void;
  onToggleFavorite: (articleId: string) => void;
  feeds?: Feed[];
}

export function DashboardGrid({
  articles,
  onToggleRead,
  onToggleFavorite,
  feeds = [],
}: DashboardGridProps) {
  // Group articles by category
  const articlesByCategory = articles.reduce<Record<string, Article[]>>((acc, article) => {
    // Find the feed to get the category
    const feed = feeds.find((f) => f.id === article.feedId);
    const category = feed?.category || 'Uncategorized';

    if (!acc[category]) {
      acc[category] = [];
    }
    acc[category].push(article);
    return acc;
  }, {});

  const categories = Object.keys(articlesByCategory).sort();

  if (categories.length === 0) {
    return null; // EmptyState should be used instead
  }

  return (
    <div className="space-y-8">
      {categories.map((category) => {
        const categoryArticles = articlesByCategory[category];
        if (!categoryArticles) return null;
        return (
          <CategoryColumn
            key={category}
            category={category}
            articles={categoryArticles}
            onToggleRead={onToggleRead}
            onToggleFavorite={onToggleFavorite}
          />
        );
      })}
    </div>
  );
}

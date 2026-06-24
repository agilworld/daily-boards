import type { Article } from '../../types/domain';
import { ArticleCard } from './ArticleCard';

interface CategoryColumnProps {
  category: string;
  articles: Article[];
  onToggleRead: (articleId: string) => void;
  onToggleFavorite: (articleId: string) => void;
}

export function CategoryColumn({
  category,
  articles,
  onToggleRead,
  onToggleFavorite,
}: CategoryColumnProps) {
  return (
    <div>
      <h3 className="mb-4 text-lg font-semibold text-neutral-900 capitalize">{category}</h3>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {articles.map((article) => (
          <ArticleCard
            key={article.id}
            article={article}
            onToggleRead={onToggleRead}
            onToggleFavorite={onToggleFavorite}
          />
        ))}
      </div>
    </div>
  );
}

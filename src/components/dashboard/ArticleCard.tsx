import { useState } from 'react';
import { ExternalLink, Star, Clock, BookmarkCheck } from 'lucide-react';
import type { Article } from '../../types/domain';
import { formatDate } from '../../utils';
import { Card, CardContent } from '../ui/card';

interface ArticleCardProps {
  article: Article;
  onToggleRead: (articleId: string) => void;
  onToggleFavorite: (articleId: string) => void;
}

export function ArticleCard({ article, onToggleRead, onToggleFavorite }: ArticleCardProps) {
  const [imageError, setImageError] = useState(false);

  const handleToggleRead = () => {
    onToggleRead(article.id);
  };

  const handleToggleFavorite = (e: React.MouseEvent) => {
    e.stopPropagation();
    onToggleFavorite(article.id);
  };

  const handleOpenLink = () => {
    window.open(article.link, '_blank', 'noopener,noreferrer');
    if (!article.read) {
      onToggleRead(article.id);
    }
  };

  return (
    <Card
      onClick={handleToggleRead}
      className={`cursor-pointer transition-all ${article.read ? 'opacity-60' : 'opacity-100'}`}
    >
      {article.image && !imageError && (
        <div className="h-40 overflow-hidden bg-neutral-100">
          <img
            src={article.image}
            alt=""
            className="h-full w-full object-cover"
            onError={() => setImageError(true)}
          />
        </div>
      )}

      <CardContent className="p-4">
        <div className="mb-2 flex items-start justify-between gap-2">
          <h4 className="line-clamp-2 text-sm font-semibold text-neutral-900">{article.title}</h4>
          <button
            onClick={handleToggleFavorite}
            className={`flex-shrink-0 ${
              article.favorite ? 'text-accent-600' : 'text-neutral-400'
            } hover:text-accent-600 transition-colors`}
          >
            <Star size={16} fill={article.favorite ? 'currentColor' : 'none'} />
          </button>
        </div>

        {article.summary && (
          <p className="mb-3 line-clamp-2 text-xs text-neutral-600">{article.summary}</p>
        )}

        <div className="flex items-center justify-between text-xs text-neutral-500">
          <div className="flex items-center gap-1">
            <Clock size={12} />
            <span>{formatDate(article.publishedAt)}</span>
          </div>

          {article.read && (
            <div className="flex items-center gap-1">
              <BookmarkCheck size={12} />
              <span>Read</span>
            </div>
          )}
        </div>

        <button
          onClick={(e) => {
            e.stopPropagation();
            handleOpenLink();
          }}
          className="text-accent-600 hover:text-accent-700 hover:bg-accent-50 mt-3 flex w-full items-center justify-center gap-2 rounded-md py-2 text-sm transition-colors"
        >
          <ExternalLink size={14} />
          Read more
        </button>
      </CardContent>
    </Card>
  );
}

export const queryKeys = {
  session: ['session'] as const,
  feeds: (userId: string) => ['feeds', userId] as const,
  feed: (userId: string, feedId: string) => ['feeds', userId, feedId] as const,
  articles: (userId: string, category?: string) =>
    category ? ['articles', userId, category] : (['articles', userId] as const),
  favorites: (userId: string) => ['articles', userId, 'favorites'] as const,
};

export type SourceKind = 'rss' | 'url';

export interface User {
  id: string;
  username: string;
  email: string;
  passwordHash: string;
  createdAt: number;
}

export interface Feed {
  id: string;
  userId: string;
  title: string;
  url: string;
  kind: SourceKind;
  category: string;
  siteUrl?: string;
  createdAt: number;
  lastFetchedAt?: number;
}

export interface Article {
  id: string;
  feedId: string;
  userId: string;
  title: string;
  link: string;
  summary?: string;
  content?: string;
  image?: string;
  publishedAt: number;
  fetchedAt: number;
  read: boolean;
  favorite: boolean;
}

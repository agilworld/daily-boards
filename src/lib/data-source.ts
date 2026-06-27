/**
 * Data source interface - the swap seam for API integration.
 *
 * This abstraction allows the UI to work with either:
 * - MVPDataSource (Dexie + local fetcher)
 * - ApiDataSource (real backend API)
 *
 * The UI components only depend on this interface.
 */

import type { Feed, Article } from '../types/domain';
import { db } from '../db';
import * as feedFetcher from './feeds/feed.fetcher';
import * as feedParser from './feeds/feed.parser';
import { generateId } from '../utils';

export interface DataSource {
  // Feed operations
  listFeeds(userId: string): Promise<Feed[]>;
  getFeed(userId: string, feedId: string): Promise<Feed | undefined>;
  addFeed(userId: string, feed: Omit<Feed, 'id' | 'createdAt' | 'userId'>): Promise<string>;
  updateFeed(userId: string, feedId: string, updates: Partial<Feed>): Promise<void>;
  deleteFeed(userId: string, feedId: string): Promise<void>;
  refreshFeed(userId: string, feedId: string): Promise<Article[]>;
  refreshAllFeeds(userId: string): Promise<Article[]>;

  // Article operations
  listArticles(userId: string, category?: string): Promise<Article[]>;
  getArticle(userId: string, articleId: string): Promise<Article | undefined>;
  markAsRead(userId: string, articleId: string): Promise<void>;
  markAllAsRead(userId: string): Promise<void>;
  toggleFavorite(userId: string, articleId: string): Promise<void>;
  listFavorites(userId: string): Promise<Article[]>;
}

/**
 * MVP DataSource - uses Dexie (IndexedDB) for persistence
 */
class MVPDataSource implements DataSource {
  async listFeeds(userId: string): Promise<Feed[]> {
    return db.feeds.where('userId').equals(userId).toArray();
  }

  async getFeed(userId: string, feedId: string): Promise<Feed | undefined> {
    return db.feeds.where('[userId+id]').equals([userId, feedId]).first();
  }

  async addFeed(userId: string, feed: Omit<Feed, 'id' | 'createdAt' | 'userId'>): Promise<string> {
    const id = generateId();
    const newFeed: Feed = {
      ...feed,
      id,
      userId,
      createdAt: Date.now(),
    };
    await db.feeds.add(newFeed);
    return id;
  }

  async updateFeed(userId: string, feedId: string, updates: Partial<Feed>): Promise<void> {
    await db.feeds.where('[userId+id]').equals([userId, feedId]).modify(updates);
  }

  async deleteFeed(userId: string, feedId: string): Promise<void> {
    await db.transaction('rw', db.feeds, db.articles, async () => {
      await db.articles.where('feedId').equals(feedId).delete();
      await db.feeds.where('[userId+id]').equals([userId, feedId]).delete();
    });
  }

  async refreshFeed(userId: string, feedId: string): Promise<Article[]> {
    const feed = await this.getFeed(userId, feedId);
    if (!feed) return [];

    try {
      // Fetch feed content
      const xmlContent = await feedFetcher.fetchFeed(feed.url);

      // Parse RSS feed
      const parsedArticles = await feedParser.parseRSSFeed(xmlContent);

      // Store articles in Dexie
      const newArticles: Article[] = [];
      for (const parsed of parsedArticles) {
        const articleId = await feedParser.generateArticleId(feedId, parsed.link);

        // Check if article already exists (dedupe by link)
        const existing = await db.articles
          .where('[feedId+link]')
          .equals([feedId, parsed.link])
          .first();

        if (!existing) {
          const article: Article = {
            id: articleId,
            feedId,
            userId,
            title: parsed.title,
            link: parsed.link,
            summary: parsed.summary,
            content: parsed.content,
            image: parsed.image,
            publishedAt: parsed.publishedAt || Date.now(),
            fetchedAt: Date.now(),
            read: false,
            favorite: false,
          };
          await db.articles.add(article);
          newArticles.push(article);
        }
      }

      // Update feed lastFetchedAt
      await db.feeds.where('[userId+id]').equals([userId, feedId]).modify({
        lastFetchedAt: Date.now(),
      });

      return newArticles;
    } catch (error) {
      console.error(`Failed to refresh feed ${feedId}:`, error);
      throw error;
    }
  }

  async refreshAllFeeds(userId: string): Promise<Article[]> {
    const feeds = await this.listFeeds(userId);
    const allNewArticles: Article[] = [];

    for (const feed of feeds) {
      try {
        const newArticles = await this.refreshFeed(userId, feed.id);
        allNewArticles.push(...newArticles);
      } catch (error) {
        console.error(`Failed to refresh feed ${feed.id}:`, error);
      }
    }

    return allNewArticles;
  }

  async listArticles(userId: string, category?: string): Promise<Article[]> {
    let articles: Article[] = [];

    if (category) {
      // Get feeds with this category, then get articles from those feeds
      const feeds = await db.feeds.where('[userId+category]').equals([userId, category]).toArray();
      const feedIds = feeds.map((f) => f.id);
      if (feedIds.length > 0) {
        articles = await db.articles.where('feedId').anyOf(feedIds).toArray();
      }
    } else {
      articles = await db.articles.where('userId').equals(userId).toArray();
    }

    // Sort by publishedAt descending (newest first)
    return articles.sort((a, b) => b.publishedAt - a.publishedAt);
  }

  async getArticle(userId: string, articleId: string): Promise<Article | undefined> {
    return db.articles.where('[userId+id]').equals([userId, articleId]).first();
  }

  async markAsRead(userId: string, articleId: string): Promise<void> {
    await db.articles.where('[userId+id]').equals([userId, articleId]).modify({ read: true });
  }

  async markAllAsRead(userId: string): Promise<void> {
    await db.articles.where('userId').equals(userId).modify({ read: true });
  }

  async toggleFavorite(userId: string, articleId: string): Promise<void> {
    const article = await this.getArticle(userId, articleId);
    if (article) {
      await db.articles.where('[userId+id]').equals([userId, articleId]).modify({
        favorite: !article.favorite,
      });
    }
  }

  async listFavorites(userId: string): Promise<Article[]> {
    return db.articles.where('[userId+favorite]').equals([userId, 1]).toArray();
  }
}

// Export singleton instance
export const dataSource = new MVPDataSource();

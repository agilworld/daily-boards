import Dexie, { Table } from 'dexie';
import type { User, Feed, Article } from '../types/domain';

export class DailyBoardsDB extends Dexie {
  users!: Table<User>;
  feeds!: Table<Feed>;
  articles!: Table<Article>;

  constructor() {
    super('DailyBoardsDB');

    this.version(1).stores({
      users: '++id, &email, &username',
      feeds: '++id, userId, category, [userId+category]',
      articles: '++id, feedId, userId, publishedAt, [userId+publishedAt], &[feedId+link]',
    });
  }
}

export const db = new DailyBoardsDB();

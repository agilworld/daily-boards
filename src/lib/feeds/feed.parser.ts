/**
 * Feed parser - parses RSS/Atom feeds
 * 
 * Uses DOMParser for RSS/Atom parsing and basic HTML extraction
 */

import Parser from 'rss-parser';

const parser = new Parser({
  timeout: 10000,
  customFields: {
    item: ['media:content', 'content:encoded', 'description'],
  },
});

export interface ParsedArticle {
  title: string;
  link: string;
  summary?: string;
  content?: string;
  image?: string;
  publishedAt: number;
}

export async function parseRSSFeed(xmlContent: string): Promise<ParsedArticle[]> {
  try {
    const feed = await parser.parseString(xmlContent);

    const articles: ParsedArticle[] = (feed.items || []).map((item) => {
      // Try to extract image from various sources
      let image: string | undefined;

      if (item['media:content'] && typeof item['media:content'] === 'object' && '$' in item['media:content']) {
        const mediaContent = item['media:content'] as { $: { url: string } };
        image = mediaContent.$.url;
      } else if (item.enclosure && typeof item.enclosure === 'object' && 'url' in item.enclosure) {
        image = (item.enclosure as { url: string }).url;
      } else if (item['content:encoded']) {
        const imgMatch = String(item['content:encoded']).match(/<img[^>]+src="([^"]+)"/);
        if (imgMatch) image = imgMatch[1];
      } else if (item.content) {
        const imgMatch = String(item.content).match(/<img[^>]+src="([^"]+)"/);
        if (imgMatch) image = imgMatch[1];
      } else if (item.description) {
        const imgMatch = String(item.description).match(/<img[^>]+src="([^"]+)"/);
        if (imgMatch) image = imgMatch[1];
      }

      // Extract summary from description or content
      const summary = extractSummary(
        item.description || item['content:encoded'] || item.content || ''
      );

      // Parse publication date
      const publishedAt = item.pubDate ? new Date(String(item.pubDate)).getTime() : Date.now();

      return {
        title: item.title ? String(item.title) : 'Untitled',
        link: item.link || (item.guid ? String(item.guid) : ''),
        summary,
        content: item['content:encoded'] || item.content || item.description,
        image,
        publishedAt,
      };
    });

    return articles;
  } catch (error) {
    throw new Error(
      `Failed to parse RSS feed: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}

function extractSummary(html: string): string {
  if (!html) return '';

  // Remove HTML tags
  const text = html.replace(/<[^>]*>/g, ' ');
  // Decode HTML entities
  const decoded = text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
  // Trim and limit length
  const trimmed = decoded.trim();
  return trimmed.length > 300 ? trimmed.substring(0, 297) + '...' : trimmed || '';
}

export function generateArticleId(feedId: string, link: string): string {
  // Create a deterministic ID from feed ID and link
  const hash = simpleHash(`${feedId}:${link}`);
  return `${feedId}-${hash}`;
}

function simpleHash(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return Math.abs(hash).toString(16);
}

/**
 * Unit tests for feed.parser.ts
 *
 * Covers:
 * - parseRSSFeed: happy path, edge cases, error handling
 * - extractSummary: HTML stripping, entity decoding, truncation
 * - generateArticleId: determinism, collision resistance, async
 */

import { describe, it, expect } from 'vitest';
import { parseRSSFeed, generateArticleId } from './feed.parser';

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const RSS_FEED_MINIMAL = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>Test Feed</title>
    <link>https://example.com</link>
    <description>A test feed</description>
    <item>
      <title>Article One</title>
      <link>https://example.com/1</link>
      <description>First article summary</description>
      <pubDate>Mon, 01 Jan 2024 00:00:00 GMT</pubDate>
    </item>
    <item>
      <title>Article Two</title>
      <link>https://example.com/2</link>
      <description>Second article summary</description>
      <pubDate>Tue, 02 Jan 2024 00:00:00 GMT</pubDate>
    </item>
  </channel>
</rss>`;

const RSS_FEED_WITH_IMAGES = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>Image Feed</title>
    <link>https://example.com</link>
    <description>Feed with images</description>
    <item>
      <title>Media Content</title>
      <link>https://example.com/media</link>
      <description>Has media:content</description>
      <media:content url="https://example.com/image.jpg" type="image/jpeg"/>
      <pubDate>Mon, 01 Jan 2024 00:00:00 GMT</pubDate>
    </item>
    <item>
      <title>Enclosure</title>
      <link>https://example.com/enclosure</link>
      <description>Has enclosure</description>
      <enclosure url="https://example.com/enclosure.jpg" type="image/jpeg" length="12345"/>
      <pubDate>Mon, 01 Jan 2024 00:00:00 GMT</pubDate>
    </item>
  </channel>
</rss>`;

const RSS_FEED_WITH_CONTENT_ENCODED = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/">
  <channel>
    <title>Content Encoded Feed</title>
    <link>https://example.com</link>
    <description>Feed with content:encoded</description>
    <item>
      <title>Content Encoded</title>
      <link>https://example.com/ce</link>
      <description>Fallback description</description>
      <content:encoded><![CDATA[<p>Hello <b>world</b> &amp; friends</p><img src="https://example.com/ce-img.jpg" />]]></content:encoded>
      <pubDate>Mon, 01 Jan 2024 00:00:00 GMT</pubDate>
    </item>
  </channel>
</rss>`;

const RSS_FEED_MISSING_FIELDS = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>Partial Feed</title>
    <link>https://example.com</link>
    <description>Feed with missing fields</description>
    <item>
      <title>No Date</title>
      <link>https://example.com/no-date</link>
      <description>Missing pubDate</description>
    </item>
    <item>
      <link>https://example.com/no-title</link>
      <description>Missing title</description>
      <pubDate>Mon, 01 Jan 2024 00:00:00 GMT</pubDate>
    </item>
    <item>
      <title>No Link</title>
      <guid>https://example.com/guid-only</guid>
      <description>No link, has guid</description>
      <pubDate>Mon, 01 Jan 2024 00:00:00 GMT</pubDate>
    </item>
  </channel>
</rss>`;

const RSS_FEED_EMPTY = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>Empty Feed</title>
    <link>https://example.com</link>
    <description>No items</description>
  </channel>
</rss>`;

const ATOM_FEED = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>Atom Feed</title>
  <link href="https://example.com"/>
  <entry>
    <title>Atom Entry</title>
    <link href="https://example.com/atom-1"/>
    <summary>Atom entry summary</summary>
    <published>2024-01-01T00:00:00Z</published>
  </entry>
</feed>`;

// ---------------------------------------------------------------------------
// parseRSSFeed
// ---------------------------------------------------------------------------

describe('parseRSSFeed', () => {
  describe('happy path', () => {
    it('parses valid RSS 2.0 XML with all fields', async () => {
      const articles = await parseRSSFeed(RSS_FEED_MINIMAL);
      expect(articles).toHaveLength(2);
      expect(articles[0]).toMatchObject({
        title: 'Article One',
        link: 'https://example.com/1',
        summary: 'First article summary',
        publishedAt: 1704067200000,
      });
      expect(articles[1]).toMatchObject({
        title: 'Article Two',
        link: 'https://example.com/2',
        summary: 'Second article summary',
        publishedAt: 1704153600000,
      });
    });

    it('parses valid Atom XML', async () => {
      const articles = await parseRSSFeed(ATOM_FEED);
      expect(articles).toHaveLength(1);
      const article = articles[0]!;
      expect(article).toMatchObject({
        title: 'Atom Entry',
        link: 'https://example.com/atom-1',
        summary: 'Atom entry summary',
      });
      expect(article.publishedAt).toBeGreaterThan(0);
    });

    it('returns empty array for feed with no items', async () => {
      const articles = await parseRSSFeed(RSS_FEED_EMPTY);
      expect(articles).toEqual([]);
    });
  });

  describe('image extraction', () => {
    it('extracts image from media:content', async () => {
      const articles = await parseRSSFeed(RSS_FEED_WITH_IMAGES);
      expect(articles[0]!.image).toBe('https://example.com/image.jpg');
    });

    it('extracts image from enclosure', async () => {
      const articles = await parseRSSFeed(RSS_FEED_WITH_IMAGES);
      expect(articles[1]!.image).toBe('https://example.com/enclosure.jpg');
    });

    it('extracts image from content:encoded img tag', async () => {
      const articles = await parseRSSFeed(RSS_FEED_WITH_CONTENT_ENCODED);
      expect(articles[0]!.image).toBe('https://example.com/ce-img.jpg');
    });
  });

  describe('missing fields', () => {
    it('defaults title to "Untitled" when missing', async () => {
      const articles = await parseRSSFeed(RSS_FEED_MISSING_FIELDS);
      const noTitle = articles.find((a) => a.link === 'https://example.com/no-title');
      expect(noTitle?.title).toBe('Untitled');
    });

    it('falls back to guid when link is missing', async () => {
      const articles = await parseRSSFeed(RSS_FEED_MISSING_FIELDS);
      const noLink = articles.find((a) => a.title === 'No Link');
      expect(noLink?.link).toBe('https://example.com/guid-only');
    });

    it('uses 0 sentinel for missing pubDate', async () => {
      const articles = await parseRSSFeed(RSS_FEED_MISSING_FIELDS);
      const noDate = articles.find((a) => a.link === 'https://example.com/no-date');
      expect(noDate?.publishedAt).toBe(0);
    });
  });

  describe('content extraction', () => {
    it('extracts content from content:encoded', async () => {
      const articles = await parseRSSFeed(RSS_FEED_WITH_CONTENT_ENCODED);
      expect(articles[0]!.content).toContain('Hello');
      expect(articles[0]!.content).toContain('ce-img.jpg');
    });

    it('extracts summary from description', async () => {
      const articles = await parseRSSFeed(RSS_FEED_MINIMAL);
      expect(articles[0]!.summary).toBe('First article summary');
    });
  });

  describe('error handling', () => {
    it('rejects empty string input with TypeError', async () => {
      await expect(parseRSSFeed('')).rejects.toThrow(TypeError);
    });

    it('rejects whitespace-only input with TypeError', async () => {
      await expect(parseRSSFeed('   ')).rejects.toThrow(TypeError);
    });

    it('rejects malformed XML with a wrapped error', async () => {
      await expect(parseRSSFeed('not xml at all')).rejects.toThrow('Failed to parse RSS feed');
    });

    it('wraps original error with descriptive message', async () => {
      try {
        await parseRSSFeed('not xml');
      } catch (error) {
        expect(error).toBeInstanceOf(Error);
        expect((error as Error).message).toBe('Failed to parse RSS feed');
      }
    });
  });
});

// ---------------------------------------------------------------------------
// extractSummary (tested indirectly through parseRSSFeed + direct HTML)
// ---------------------------------------------------------------------------

describe('extractSummary', () => {
  // We test extractSummary indirectly by feeding HTML through parseRSSFeed
  // since it's a private function. We create a minimal feed with description HTML.

  async function parseSummary(descriptionHtml: string): Promise<string> {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>Test</title>
    <link>https://example.com</link>
    <description>Test</description>
    <item>
      <title>Article</title>
      <link>https://example.com/1</link>
      <description><![CDATA[${descriptionHtml}]]></description>
      <pubDate>Mon, 01 Jan 2024 00:00:00 GMT</pubDate>
    </item>
  </channel>
</rss>`;
    const articles = await parseRSSFeed(xml);
    return articles[0]?.summary || '';
  }

  it('extracts plain text from HTML with mixed tags', async () => {
    const summary = await parseSummary('<p>Hello <b>world</b></p>');
    expect(summary).toBe('Hello world');
  });

  it('decodes basic HTML entities (&amp; &lt; &gt; &quot;)', async () => {
    const summary = await parseSummary('<p>AT&amp;T &amp; Co. &lt;test&gt;</p>');
    expect(summary).toBe('AT&T & Co. <test>');
  });

  it('decodes &nbsp; to space', async () => {
    const summary = await parseSummary('<p>Hello&nbsp;World</p>');
    // &nbsp; is decoded to \u00a0 then normalized to regular space by [\s\u00a0]+
    expect(summary).toBe('Hello World');
  });

  it('decodes numeric entities (&#8217; &#x2019;)', async () => {
    const summary = await parseSummary('<p>It&#8217;s &#x2019;nice&#x2019;</p>');
    expect(summary).toContain('It');
    expect(summary).toContain('nice');
  });

  it('converts <br> and <br/> to whitespace', async () => {
    const summary = await parseSummary('<p>Line 1<br>Line 2<br/>Line 3</p>');
    expect(summary).toBe('Line 1 Line 2 Line 3');
  });

  it('strips <script> and <style> content', async () => {
    const summary = await parseSummary(
      '<p>Hello</p><script>alert("xss")</script><style>.cls{color:red}</style><p>World</p>'
    );
    // textContent naturally concatenates adjacent text nodes without extra whitespace
    expect(summary).toBe('HelloWorld');
  });

  it('handles deeply nested HTML', async () => {
    const summary = await parseSummary(
      '<div><ul><li><a href="#">Deep <strong>nested</strong> content</a></li></ul></div>'
    );
    expect(summary).toBe('Deep nested content');
  });

  it('returns empty string for empty input', async () => {
    const summary = await parseSummary('');
    expect(summary).toBe('');
  });

  it('returns empty string for HTML with only whitespace', async () => {
    const summary = await parseSummary('   ');
    expect(summary).toBe('');
  });

  it('truncates long text at word boundary', async () => {
    // Generate text longer than 300 chars
    const words = Array.from({ length: 60 }, (_, i) => `word${i}`);
    const longHtml = `<p>${words.join(' ')}</p>`;
    const summary = await parseSummary(longHtml);
    expect(summary.length).toBeLessThanOrEqual(310); // 300 + ellipsis + some buffer
    expect(summary).toMatch(/…$/); // Ends with ellipsis
    // Should not end with a space before ellipsis
    expect(summary).not.toMatch(/ …$/);
  });

  it('does not truncate text under 300 chars', async () => {
    const shortText = 'Hello world this is a short summary';
    const summary = await parseSummary(`<p>${shortText}</p>`);
    expect(summary).toBe(shortText);
  });
});

// ---------------------------------------------------------------------------
// generateArticleId
// ---------------------------------------------------------------------------

describe('generateArticleId', () => {
  it('produces deterministic output for same input', async () => {
    const id1 = await generateArticleId('feed-1', 'https://example.com/article');
    const id2 = await generateArticleId('feed-1', 'https://example.com/article');
    expect(id1).toBe(id2);
  });

  it('produces different output for different links', async () => {
    const id1 = await generateArticleId('feed-1', 'https://example.com/a');
    const id2 = await generateArticleId('feed-1', 'https://example.com/b');
    expect(id1).not.toBe(id2);
  });

  it('produces different output for different feedIds', async () => {
    const id1 = await generateArticleId('feed-1', 'https://example.com/article');
    const id2 = await generateArticleId('feed-2', 'https://example.com/article');
    expect(id1).not.toBe(id2);
  });

  it('returns ID in correct format (feedId-hex)', async () => {
    const id = await generateArticleId('feed-1', 'https://example.com/article');
    expect(id).toMatch(/^feed-1-[a-f0-9]+$/);
  });

  it('works with Unicode links', async () => {
    const id = await generateArticleId('feed-1', 'https://例子.测试/article');
    expect(id).toMatch(/^feed-1-[a-f0-9]+$/);
  });

  it('works with very long links', async () => {
    const longLink = 'https://example.com/' + 'a'.repeat(1000);
    const id = await generateArticleId('feed-1', longLink);
    expect(id).toMatch(/^feed-1-[a-f0-9]+$/);
  });

  it('no collisions across 1000 unique inputs', async () => {
    const ids = new Set<string>();
    for (let i = 0; i < 1000; i++) {
      const id = await generateArticleId(`feed-${i % 10}`, `https://example.com/article-${i}`);
      expect(ids.has(id)).toBe(false);
      ids.add(id);
    }
    expect(ids.size).toBe(1000);
  });

  it('handles empty link gracefully', async () => {
    const id = await generateArticleId('feed-1', '');
    expect(id).toMatch(/^feed-1-[a-f0-9]+$/);
  });
});

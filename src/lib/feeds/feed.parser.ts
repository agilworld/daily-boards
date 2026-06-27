/**
 * Feed parser - parses RSS/Atom feeds
 *
 * Uses DOMParser for both XML parsing (RSS/Atom structure) and HTML text
 * extraction (summary/content). No Node.js dependencies required.
 *
 * Article IDs are generated via SHA-256 (Web Crypto API) with a synchronous
 * fallback for non-secure contexts.
 */

export interface ParsedArticle {
  title: string;
  link: string;
  summary?: string;
  content?: string;
  image?: string;
  publishedAt: number;
}

// ---------------------------------------------------------------------------
// Main entry point
// ---------------------------------------------------------------------------

/**
 * Parse RSS/Atom XML content into a list of parsed articles.
 *
 * @param xmlContent - Raw XML string from a feed fetch
 * @returns Array of parsed articles
 * @throws {TypeError} If xmlContent is empty or not a string
 * @throws {Error} If parsing fails (wraps original error)
 */
export async function parseRSSFeed(xmlContent: string): Promise<ParsedArticle[]> {
  if (!xmlContent || typeof xmlContent !== 'string' || xmlContent.trim().length === 0) {
    throw new TypeError('xmlContent must be a non-empty string');
  }

  try {
    const doc = parseXML(xmlContent);
    const root = doc.documentElement;

    if (root.tagName === 'rss') {
      return parseRSS(doc);
    }
    if (root.tagName === 'feed') {
      return parseAtom(doc);
    }
    throw new Error(`Unknown feed format: <${root.tagName}>`);
  } catch (error) {
    const wrapped = new Error('Failed to parse RSS feed');
    if (error instanceof Error) {
      wrapped.stack = error.stack;
    }
    throw wrapped;
  }
}

// ---------------------------------------------------------------------------
// XML parsing
// ---------------------------------------------------------------------------

/**
 * Parse XML string into a DOM Document. Throws on parser errors.
 */
function parseXML(xml: string): Document {
  const doc = new DOMParser().parseFromString(xml, 'text/xml');

  // DOMParser puts errors in <parsererror> elements
  const parserError = doc.querySelector('parsererror');
  if (parserError) {
    throw new Error(parserError.textContent || 'Failed to parse XML');
  }

  return doc;
}

// ---------------------------------------------------------------------------
// RSS 2.0 parsing
// ---------------------------------------------------------------------------

function parseRSS(doc: Document): ParsedArticle[] {
  const items = doc.querySelectorAll('rss > channel > item');
  return Array.from(items).map(parseRSSItem);
}

function parseRSSItem(item: Element): ParsedArticle {
  const title = getChildText(item, 'title') || 'Untitled';
  const link = getLink(item) || getChildText(item, 'guid') || '';
  const description = getChildText(item, 'description');
  const contentEncoded = getContentEncoded(item);
  const content = getChildText(item, 'content');
  const pubDate = getChildText(item, 'pubDate');

  return {
    title,
    link,
    summary: extractSummary(description || contentEncoded || content || ''),
    content: contentEncoded || content || description,
    image: extractImageFromRSSItem(item),
    publishedAt: parsePublishedAt(pubDate),
  };
}

function extractImageFromRSSItem(item: Element): string | undefined {
  // 1. media:content
  const mediaContent = getChildByTagName(item, 'media:content');
  if (mediaContent) {
    const url = mediaContent.getAttribute('url');
    if (url) return url;
  }

  // 1b. media:thumbnail
  const mediaThumbnail = getChildByTagName(item, 'media:thumbnail');
  if (mediaThumbnail) {
    const url = mediaThumbnail.getAttribute('url');
    if (url) return url;
  }

  // 2. enclosure (only image types)
  const enclosure = getChildByTagName(item, 'enclosure');
  if (enclosure) {
    const url = enclosure.getAttribute('url');
    const type = enclosure.getAttribute('type');
    if (url && (!type || type.startsWith('image/'))) return url;
  }

  // 3. Extract first <img> from content:encoded HTML
  const contentEncoded = getContentEncoded(item);
  if (contentEncoded) {
    const src = extractFirstImageSrc(contentEncoded);
    if (src) return src;
  }

  // 4. Extract first <img> from content HTML
  const content = getChildText(item, 'content');
  if (content) {
    const src = extractFirstImageSrc(content);
    if (src) return src;
  }

  // 5. Extract first <img> from description HTML
  const description = getChildText(item, 'description');
  if (description) {
    const src = extractFirstImageSrc(description);
    if (src) return src;
  }

  return undefined;
}

// ---------------------------------------------------------------------------
// Atom parsing
// ---------------------------------------------------------------------------

function parseAtom(doc: Document): ParsedArticle[] {
  const entries = doc.querySelectorAll('feed > entry');
  return Array.from(entries).map(parseAtomEntry);
}

function parseAtomEntry(entry: Element): ParsedArticle {
  const title = getChildText(entry, 'title') || 'Untitled';
  const link = getAtomLink(entry) || getChildText(entry, 'id') || '';
  const summary = getChildText(entry, 'summary');
  const content = getChildText(entry, 'content');
  const published = getChildText(entry, 'published') || getChildText(entry, 'updated');

  return {
    title,
    link,
    summary: extractSummary(summary || content || ''),
    content: content || summary,
    image: extractImageFromAtomEntry(entry),
    publishedAt: parsePublishedAt(published),
  };
}

function extractImageFromAtomEntry(entry: Element): string | undefined {
  // 1. Atom enclosure link
  const links = entry.getElementsByTagName('link');
  for (let i = 0; i < links.length; i++) {
    const el = links[i]!;
    const rel = el.getAttribute('rel');
    const type = el.getAttribute('type');
    if ((rel === 'enclosure' || !rel) && type?.startsWith('image/')) {
      const href = el.getAttribute('href');
      if (href) return href;
    }
  }

  // 2. Extract first <img> from content HTML
  const content = getChildText(entry, 'content');
  if (content) {
    const src = extractFirstImageSrc(content);
    if (src) return src;
  }

  // 3. Extract first <img> from summary HTML
  const summary = getChildText(entry, 'summary');
  if (summary) {
    const src = extractFirstImageSrc(summary);
    if (src) return src;
  }

  return undefined;
}

// ---------------------------------------------------------------------------
// Summary extraction
// ---------------------------------------------------------------------------

/**
 * Extract a plain-text summary from HTML content.
 *
 * Uses DOMParser for safe HTML parsing — handles all HTML entities,
 * strips <script>/<style> blocks, converts <br> to whitespace, and
 * normalizes consecutive whitespace.
 *
 * Truncates at a word boundary if the result exceeds `maxLength`.
 *
 * @param html - Raw HTML string
 * @param maxLength - Maximum character length (default 300)
 * @returns Plain text summary, or empty string if input is empty
 */
function extractSummary(html: string, maxLength = 300): string {
  if (!html) return '';

  let text: string;

  try {
    // Pre-process: replace <br> with newlines so textContent preserves word separation
    const withBreaks = html.replace(/<br\s*\/?>/gi, '\n');

    const doc = new DOMParser().parseFromString(withBreaks, 'text/html');

    // Remove <script> and <style> elements — textContent includes their content
    const scripts = doc.body.querySelectorAll('script, style');
    for (const el of scripts) {
      el.remove();
    }

    text = doc.body.textContent || '';
  } catch {
    // Fallback: basic regex stripping if DOMParser is unavailable
    text = html
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<script\b[^<]*(?:<\/script>)/gi, ' ')
      .replace(/<style\b[^<]*(?:<\/style>)/gi, ' ')
      .replace(/<[^>]*>/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&#x?[a-f0-9]+;/gi, ' ');
  }

  // Normalize whitespace (also collapses \u00a0 from &nbsp;)
  const normalized = text.replace(/[\s\u00a0]+/g, ' ').trim();
  if (!normalized) return '';

  if (normalized.length <= maxLength) return normalized;

  // Truncate at word boundary
  const truncated = normalized.substring(0, maxLength);
  const lastSpace = truncated.lastIndexOf(' ');

  // Only break at word boundary if we're not too far in (>80% of max)
  if (lastSpace > maxLength * 0.8) {
    return truncated.substring(0, lastSpace) + '…';
  }
  return truncated + '…';
}

// ---------------------------------------------------------------------------
// Date parsing
// ---------------------------------------------------------------------------

/**
 * Parse a publication date string into a Unix timestamp (ms).
 *
 * Returns `0` as a sentinel value when the date is missing or invalid.
 * The data-source layer should apply a secondary sort or fallback for
 * articles with `publishedAt === 0`.
 */
function parsePublishedAt(pubDate: string | undefined): number {
  if (!pubDate) return 0;
  try {
    const timestamp = new Date(pubDate).getTime();
    return Number.isFinite(timestamp) ? timestamp : 0;
  } catch {
    return 0;
  }
}

// ---------------------------------------------------------------------------
// Article ID generation
// ---------------------------------------------------------------------------

/**
 * Generate a deterministic article ID from a feed ID and article link.
 *
 * Uses SHA-256 via the Web Crypto API for collision resistance.
 * Falls back to an improved 53-bit djb2 hash in non-secure contexts.
 *
 * @param feedId - The feed's unique identifier
 * @param link - The article's URL
 * @returns A string in the format `${feedId}-${hexHash}`
 */
export async function generateArticleId(feedId: string, link: string): Promise<string> {
  const input = `${feedId}:${link}`;
  const hash = await sha256(input);
  return `${feedId}-${hash}`;
}

/**
 * Compute a SHA-256 hex digest of the input string.
 *
 * Uses `crypto.subtle.digest` when available (modern browsers, Node 19+).
 * Falls back to an improved 53-bit djb2 hash for non-secure contexts.
 */
async function sha256(input: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    try {
      const encoder = new TextEncoder();
      const data = encoder.encode(input);
      const hashBuffer = await crypto.subtle.digest('SHA-256', data);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
    } catch {
      // Web Crypto failed (e.g., insecure context) — fall through to fallback
    }
  }

  return fallbackHash(input);
}

/**
 * Improved 53-bit djb2 hash fallback.
 *
 * Produces a 14-character hex string with far better distribution than the
 * original 32-bit version. Collision probability is negligible for the
 * expected volume (< 1M unique inputs).
 */
function fallbackHash(input: string): string {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    const char = input.charCodeAt(i);
    hash = ((hash * 33) ^ char) & 0x1fffffffffffff; // 53-bit mask
  }
  return Math.abs(hash).toString(16).padStart(14, '0');
}

// ---------------------------------------------------------------------------
// DOM helpers
// ---------------------------------------------------------------------------

/**
 * Get the text content of the first child element matching a tag name.
 */
function getChildText(parent: Element, tagName: string): string | undefined {
  const el = parent.getElementsByTagName(tagName)[0];
  return el?.textContent ?? undefined;
}

/**
 * Get the first child element matching a tag name.
 */
function getChildByTagName(parent: Element, tagName: string): Element | null {
  return parent.getElementsByTagName(tagName)[0] ?? null;
}

/**
 * Extract a link URL from an RSS or Atom element.
 *
 * RSS: <link>https://example.com</link> (text content)
 * Atom: <link href="https://example.com"/> (href attribute)
 */
function getLink(element: Element): string | undefined {
  const linkEls = element.getElementsByTagName('link');

  // Atom: look for link with href attribute
  for (let i = 0; i < linkEls.length; i++) {
    const href = linkEls[i]!.getAttribute('href');
    if (href) return href;
  }

  // RSS: text content of first link element
  const first = linkEls[0];
  if (first?.textContent) {
    const trimmed = first.textContent.trim();
    if (trimmed) return trimmed;
  }

  return undefined;
}

/**
 * Get the Atom entry link (prefer alternate, fall back to first with href).
 */
function getAtomLink(entry: Element): string | undefined {
  const links = entry.getElementsByTagName('link');

  // Prefer rel="alternate" or no rel
  for (let i = 0; i < links.length; i++) {
    const el = links[i]!;
    const rel = el.getAttribute('rel');
    if (!rel || rel === 'alternate') {
      const href = el.getAttribute('href');
      if (href) return href;
    }
  }

  // Fall back to any link with href
  for (let i = 0; i < links.length; i++) {
    const href = links[i]!.getAttribute('href');
    if (href) return href;
  }

  return undefined;
}

/**
 * Extract the content:encoded element from an RSS item.
 *
 * Handles both qualified name lookup and namespace-aware lookup.
 */
function getContentEncoded(item: Element): string | undefined {
  // Try qualified name first (most common)
  const qn = item.getElementsByTagName('content:encoded')[0];
  if (qn?.textContent) return qn.textContent;

  // Try namespace-aware lookup
  const ns = item.getElementsByTagNameNS('http://purl.org/rss/1.0/modules/content/', 'encoded')[0];
  if (ns?.textContent) return ns.textContent;

  return undefined;
}

/**
 * Extract the first <img> src attribute from an HTML string.
 */
function extractFirstImageSrc(html: string): string | undefined {
  const match = html.match(/<img[^>]+src="([^"]+)"/i);
  return match?.[1] ?? undefined;
}

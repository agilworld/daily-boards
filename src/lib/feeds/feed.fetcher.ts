/**
 * Feed fetcher - handles network requests to fetch RSS feeds
 *
 * Uses a CORS proxy for MVP demo. This should be replaced with
 * backend-side fetching in production.
 */

const CORS_PROXY = 'https://api.allorigins.win/raw?url=';

export async function fetchFeed(url: string): Promise<string> {
  const proxyUrl = `${CORS_PROXY}${encodeURIComponent(url)}`;

  const response = await fetch(proxyUrl, {
    method: 'GET',
    headers: {
      Accept:
        'application/rss+xml, application/xml, text/xml, application/atom+xml, application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch feed: ${response.statusText}`);
  }

  const text = await response.text();
  return text;
}

export async function fetchImage(url: string): Promise<Blob | null> {
  try {
    const proxyUrl = `${CORS_PROXY}${encodeURIComponent(url)}`;
    const response = await fetch(proxyUrl);
    if (!response.ok) return null;
    return response.blob();
  } catch {
    return null;
  }
}

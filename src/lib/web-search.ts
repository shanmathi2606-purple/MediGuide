import type { Citation, RankedChunk } from '@/types';

export interface WebSearchResult {
  title: string;
  url: string;
  snippet: string;
}

/**
 * Search the web using DuckDuckGo's HTML endpoint (no API key needed).
 * Falls back gracefully if the search fails.
 */
export async function searchWeb(query: string, maxResults = 5): Promise<WebSearchResult[]> {
  try {
    const url = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`;
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; GastroGuideAI/1.0)',
      },
    });

    if (!res.ok) return [];

    const html = await res.text();
    return parseSearchResults(html, maxResults);
  } catch {
    return [];
  }
}

function parseSearchResults(html: string, max: number): WebSearchResult[] {
  const results: WebSearchResult[] = [];

  // DDG wraps each result in a block with class containing "web-result"
  // Split on each result block boundary
  const resultBlocks = html.split(/class="result\s[^"]*web-result[^"]*"/);

  for (let i = 1; i < resultBlocks.length && results.length < max; i++) {
    const block = resultBlocks[i];

    // Extract title + URL from result__a
    const linkMatch = block.match(/class="result__a"[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/);
    // Extract snippet from result__snippet
    const snippetMatch = block.match(/class="result__snippet"[^>]*>([\s\S]*?)<\/(?:td|div|span|a)/);

    if (linkMatch) {
      const rawUrl = linkMatch[1];
      const title = stripHtml(linkMatch[2]).trim();
      const snippet = snippetMatch ? stripHtml(snippetMatch[1]).trim() : '';

      // DDG wraps URLs through a redirect — extract the actual URL
      const actualUrl = extractDdgUrl(rawUrl);

      if (title && actualUrl) {
        results.push({ title, url: actualUrl, snippet });
      }
    }
  }

  return results;
}

function extractDdgUrl(raw: string): string {
  // DDG redirect format: //duckduckgo.com/l/?uddg=ENCODED_URL&...
  const match = raw.match(/uddg=([^&]+)/);
  if (match) {
    try {
      return decodeURIComponent(match[1]);
    } catch {
      return raw;
    }
  }
  // Sometimes the URL is direct
  if (raw.startsWith('http')) return raw;
  if (raw.startsWith('//')) return 'https:' + raw;
  return raw;
}

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Convert web search results into the same RankedChunk/Citation format
 * that the RAG pipeline uses, so the LLM can cite them uniformly.
 */
export function webResultsToChunks(results: WebSearchResult[]): RankedChunk[] {
  return results.map((r, i) => ({
    id: `web-${i}`,
    content: `${r.title}\n\n${r.snippet}`,
    metadata: {
      source: r.title,
      organization: new URL(r.url).hostname.replace('www.', ''),
      page: 0,
      section: r.url,
      publicationDate: undefined,
      evidenceGrade: undefined,
    },
    score: 8,
  }));
}

export function webResultsToCitations(results: WebSearchResult[], startId = 1): Citation[] {
  return results.map((r, i) => ({
    id: startId + i,
    source: r.title,
    page: 0,
    section: r.url,
    excerpt: r.snippet.slice(0, 200),
  }));
}

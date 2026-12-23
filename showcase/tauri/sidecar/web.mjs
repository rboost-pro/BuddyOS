// BuddyOS-native web_fetch and web_search tools (replaces @kenkaiiii/ggcoder/web to remove the transitive
// @anthropic-ai/claude-agent-sdk dependency). Uses Node's built-in fetch and enforces guardUrl on every hop.
import { z } from 'zod';

const MAX_REDIRECTS = 5;
const DEFAULT_MAX_CHARS = 12_000;
const FETCH_TIMEOUT_MS = 20_000;
const USER_AGENT = 'BuddyOS/0.3 (+https://github.com/KenKaiii/Roamies)';

function htmlToText(html) {
  return String(html ?? '')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<(?:br|\/p|\/div|\/li|\/h[1-6]|\/tr)\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n\n')
    .trim();
}

async function safeFetch(url, { guardUrl, signal, maxRedirects = MAX_REDIRECTS } = {}) {
  let current = String(url ?? '').trim();
  for (let hop = 0; hop <= maxRedirects; hop++) {
    let parsed;
    try {
      parsed = new URL(current);
    } catch {
      throw new Error(`Invalid URL: ${current}`);
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new Error(`Blocked non-HTTP(S) URL protocol: ${parsed.protocol}`);
    }
    if (guardUrl) {
      const blocked = await guardUrl(current);
      if (blocked) throw new Error(blocked);
    }
    const timeout = AbortSignal.timeout(FETCH_TIMEOUT_MS);
    const sig = signal ? AbortSignal.any([signal, timeout]) : timeout;
    const res = await fetch(current, {
      method: 'GET',
      redirect: 'manual',
      headers: { 'User-Agent': USER_AGENT, Accept: 'text/html,application/json,text/plain,*/*;q=0.8' },
      signal: sig,
    });
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get('location');
      if (!loc) return { res, url: current };
      current = new URL(loc, current).toString();
      continue;
    }
    return { res, url: current };
  }
  throw new Error('Too many redirects.');
}

export function createWebFetchTool(_options, { guardUrl } = {}) {
  return {
    name: 'web_fetch',
    description: 'Fetch a web page (http or https) and return its readable text. Follows redirects with safety checks.',
    parameters: z.object({
      url: z.string().min(1).max(2000),
      maxChars: z.number().int().min(200).max(50_000).optional(),
    }),
    execute: async ({ url, maxChars = DEFAULT_MAX_CHARS }, ctx) => {
      const { res, url: finalUrl } = await safeFetch(url, { guardUrl, signal: ctx?.signal });
      if (!res.ok) throw new Error(`Fetch failed (${res.status} ${res.statusText}) for ${finalUrl}`);
      const ctype = (res.headers.get('content-type') || '').toLowerCase();
      const raw = await res.text();
      const body = ctype.includes('html') ? htmlToText(raw) : raw.trim();
      const clipped = body.length > maxChars ? `${body.slice(0, maxChars)}\n…(truncated at ${maxChars} chars)` : body;
      return `URL: ${finalUrl}\n\n${clipped || '(empty page)'}`;
    },
  };
}

function parseDdgHtml(html, maxResults = 8) {
  const results = [];
  const blockRe = /<a[^>]+class="[^"]*result__a[^"]*"[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = blockRe.exec(html)) && results.length < maxResults) {
    let href = m[1].replace(/&amp;/g, '&');
    if (href.includes('uddg=')) {
      try {
        const u = new URL(href.startsWith('//') ? `https:${href}` : href);
        href = u.searchParams.get('uddg') || href;
      } catch {}
    }
    const title = htmlToText(m[2]);
    if (title && /^https?:\/\//i.test(href)) {
      results.push({ title, url: href });
    }
  }
  return results;
}

async function ddgSearch(query, { maxResults = 8, signal } = {}) {
  const target = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`;
  const timeout = AbortSignal.timeout(FETCH_TIMEOUT_MS);
  const sig = signal ? AbortSignal.any([signal, timeout]) : timeout;
  const res = await fetch(target, {
    method: 'GET',
    headers: { 'User-Agent': USER_AGENT, Accept: 'text/html' },
    signal: sig,
  });
  if (!res.ok) throw new Error(`Search failed (${res.status} ${res.statusText})`);
  return parseDdgHtml(await res.text(), maxResults);
}

/** Optional side search using Anthropic's API-key Messages endpoint (no Claude Agent SDK). */
export async function runSideWebSearch(req, { apiKey, baseUrl = 'https://api.anthropic.com' } = {}) {
  if (!apiKey) throw new Error('Missing Anthropic API key for side search.');
  const query = String(req?.query ?? '').trim();
  if (!query) return { results: [] };
  const url = `${String(baseUrl).replace(/\/+$/, '')}/v1/messages`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: req?.model || 'claude-haiku-4-5-20251001',
      max_tokens: 512,
      tools: [{ type: 'web_search_20250305', name: 'web_search', max_uses: 3 }],
      messages: [{ role: 'user', content: `Search the web and concisely summarize results with URLs for: ${query}` }],
    }),
    signal: req?.signal ?? AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`Anthropic side search failed (${res.status})`);
  const data = await res.json();
  const text = (data?.content ?? []).filter((b) => b?.type === 'text').map((b) => b.text).join('\n').trim();
  return { text, results: [] };
}

export function createWebSearchTool(_options, getSideSearch) {
  return {
    name: 'web_search',
    description: 'Search the web for current information and return matching titles and URLs.',
    parameters: z.object({
      query: z.string().min(1).max(500),
      maxResults: z.number().int().min(1).max(15).optional(),
    }),
    execute: async ({ query, maxResults = 8 }, ctx) => {
      if (typeof getSideSearch === 'function') {
        try {
          const side = await getSideSearch({ query, maxResults, signal: ctx?.signal });
          if (side?.text) return side.text;
          if (Array.isArray(side?.results) && side.results.length) {
            return side.results.map((r, i) => `${i + 1}. ${r.title}\n   ${r.url}`).join('\n');
          }
        } catch {
          // Fall back to keyless DuckDuckGo search if side search is unavailable.
        }
      }
      const rows = await ddgSearch(query, { maxResults, signal: ctx?.signal });
      if (!rows.length) return `No search results found for "${query}".`;
      return rows.map((r, i) => `${i + 1}. ${r.title}\n   ${r.url}`).join('\n');
    },
  };
}

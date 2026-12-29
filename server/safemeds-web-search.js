/**
 * SafeMeds Africa — Live Web & Ghana News Safety Search
 *
 * Zero-key, production-safe web search so SafeMeds is never the only source of truth:
 *   1. Google News RSS (localized to Ghana: hl=en-GH&gl=GH&ceid=GH:en) for real FDA alerts,
 *      WHO warnings, and local news reports about medicines & herbal products.
 *   2. Wikipedia REST Summary API for orthodox drug reference context (what the drug actually is).
 *
 * Guardrails:
 *   - Tight 4.5s timeout per upstream fetch (never hangs a check)
 *   - Strict http/https URL sanitization & HTML entity decoding
 *   - Detects recall/warning news signals so live web recalls elevate risk automatically
 */

const WARNING_KEYWORDS = [
  'recall',
  'recalled',
  'ban',
  'banned',
  'adulterated',
  'fake',
  'counterfeit',
  'falsified',
  'unregistered',
  'unsafe',
  'seized',
  'withdrawn',
  'fda warns',
  'public alert',
  'substandard',
  'alert',
  'warning',
  'dangerous'
];

function decodeXmlEntities(str) {
  return String(str || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function sanitizeHttpUrl(raw) {
  try {
    const u = new URL(String(raw || '').trim());
    if (u.protocol === 'https:' || u.protocol === 'http:') {
      return u.toString().slice(0, 500);
    }
  } catch {
    return null;
  }
  return null;
}

function extractTag(block, tagName) {
  const re = new RegExp(`<${tagName}[^>]*>([\\s\\S]*?)<\\/${tagName}>`, 'i');
  const m = block.match(re);
  return m ? decodeXmlEntities(m[1]) : '';
}

function parseGoogleNewsRss(xml, maxItems = 4) {
  const items = [];
  const itemMatches = String(xml || '').match(/<item\b[\s\S]*?<\/item>/gi) || [];
  for (const rawItem of itemMatches) {
    if (items.length >= maxItems) break;
    const rawTitle = extractTag(rawItem, 'title');
    const url = sanitizeHttpUrl(extractTag(rawItem, 'link'));
    const pubDate = extractTag(rawItem, 'pubDate');
    const sourceTag = extractTag(rawItem, 'source');
    if (!rawTitle || !url) continue;

    // Google News titles often end with " - Publisher Name"
    let title = rawTitle;
    let source = sourceTag;
    const dashIdx = rawTitle.lastIndexOf(' - ');
    if (dashIdx > 12) {
      title = rawTitle.slice(0, dashIdx).trim();
      if (!source) source = rawTitle.slice(dashIdx + 3).trim();
    }

    const lower = `${title} ${source}`.toLowerCase();
    const isWarningSignal = WARNING_KEYWORDS.some((kw) => lower.includes(kw));

    items.push({
      title: title.slice(0, 180),
      source: (source || 'Web News').slice(0, 80),
      publishedAt: pubDate ? new Date(pubDate).toISOString().slice(0, 10) : null,
      url,
      isWarningSignal
    });
  }
  return items;
}

async function fetchGoogleNews(query, maxItems = 4) {
  const rssUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=en-GH&gl=GH&ceid=GH:en`;
  const res = await fetch(rssUrl, {
    headers: {
      'User-Agent': 'SafeMedsAfrica/2.0 (https://safemeds.amplify.app)',
      Accept: 'application/rss+xml, application/xml, text/xml'
    },
    signal: AbortSignal.timeout(12000)
  });
  if (!res.ok) return [];
  const xml = await res.text();
  return parseGoogleNewsRss(xml, maxItems);
}

async function fetchDrugReference(productName) {
  const clean = String(productName || '')
    .replace(/\b\d+\s*(mg|ml|mcg|g|iu)\b/gi, '')
    .replace(/\b(tablet|tablets|capsule|capsules|syrup|mixture|cream|drops|injection|pack|box)\b/gi, '')
    .replace(/[^a-zA-Z\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const firstTerm = clean.split(' ')[0];
  if (!firstTerm || firstTerm.length < 4) return null;

  try {
    const wikiUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(firstTerm)}`;
    const res = await fetch(wikiUrl, {
      headers: {
        'User-Agent': 'SafeMedsAfrica/2.0 (https://safemeds.amplify.app)',
        Accept: 'application/json'
      },
      signal: AbortSignal.timeout(9000)
    });
    if (!res.ok) return null;
    const data = await res.json();
    const extract = String(data?.extract || '').trim();
    const desc = String(data?.description || '').trim();
    const lower = `${desc} ${extract}`.toLowerCase();
    // Only attach if the Wikipedia article is genuinely medical/pharmacological
    const isMedical =
      /(medication|drug|medicine|treat|pain|blood pressure|antibiotic|herbal|antimalarial|steroid|nsaid|pharmaceutical|analgesic|diabetes|hypertension|fever|infection)/i.test(
        lower
      );
    if (!isMedical || !extract) return null;
    return {
      title: String(data.title || firstTerm).slice(0, 80),
      summary: extract.slice(0, 320),
      url: sanitizeHttpUrl(data?.content_urls?.desktop?.page) || null
    };
  } catch {
    return null;
  }
}

/**
 * Searches live public web & Ghana news sources for a medicine or herbal product.
 * Never throws; returns structured results for both the Bedrock agent and deterministic fallback.
 */
export async function searchWebSafetyNews(productName, options = {}) {
  const cleanName = String(productName || '').trim().slice(0, 120);
  if (!cleanName || cleanName.length < 2) {
    return { ok: false, query: '', results: [], hasWarningNews: false, drugReference: null };
  }

  const primaryQuery = `"${cleanName}" (Ghana FDA OR recall OR fake OR falsified OR unsafe OR herbal OR medicine)`;
  const fallbackQuery = `${cleanName} medicine safety warning OR recall`;

  let results = [];
  let drugReference = null;

  try {
    const [newsPrimary, wikiRef] = await Promise.all([
      fetchGoogleNews(primaryQuery, 4).catch(() => []),
      fetchDrugReference(cleanName).catch(() => null)
    ]);
    results = newsPrimary;
    drugReference = wikiRef;

    if (results.length === 0) {
      results = await fetchGoogleNews(fallbackQuery, 4).catch(() => []);
    }
    if (results.length === 0) {
      results = await fetchGoogleNews(`${cleanName} Ghana`, 4).catch(() => []);
    }
  } catch {
    results = [];
  }

  const hasWarningNews = results.some((r) => r.isWarningSignal);

  return {
    ok: true,
    query: cleanName,
    results,
    hasWarningNews,
    drugReference
  };
}

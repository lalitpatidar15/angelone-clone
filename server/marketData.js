import 'dotenv/config';
import { randomUUID } from 'node:crypto';

/**
 * Market data helpers.
 *
 * Instruments / symbols are NOT hardcoded in the seed any more:
 *  - the NSE symbol universe comes from the official NSE NIFTY 50 list (CSV),
 *  - live prices / names / candles come from Yahoo Finance.
 * The Angel One SmartAPI client (angelOne.js) remains the primary provider when
 * credentials are configured; these helpers are the public fallback so the app
 * works without broker credentials.
 */

const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36';

const YAHOO_HEADERS = { 'User-Agent': BROWSER_UA, Accept: 'application/json' };
const NSE_HEADERS = { 'User-Agent': BROWSER_UA, Accept: 'text/csv,*/*' };

const NSE_NIFTY50_URLS = [
  'https://nsearchives.nseindia.com/content/indices/ind_nifty200list.csv',
  'https://nsearchives.nseindia.com/content/indices/ind_nifty100list.csv',
  'https://nsearchives.nseindia.com/content/indices/ind_nifty50list.csv',
  'https://archives.nseindia.com/content/indices/ind_nifty50list.csv',
];
const NSE_ETF_LIST_URLS = [
  'https://nsearchives.nseindia.com/content/equities/eq_etfseclist.csv',
  'https://archives.nseindia.com/content/equities/eq_etfseclist.csv',
];

/** Yahoo index symbols for the indices shown in the app. */
const INDEX_DEFS = [
  { key: 'NIFTY', name: 'NIFTY 50', yahoo: '^NSEI' },
  { key: 'SENSEX', name: 'SENSEX', yahoo: '^BSESN' },
  { key: 'BANKNIFTY', name: 'NIFTY BANK', yahoo: '^NSEBANK' },
  { key: 'FINNIFTY', name: 'NIFTY FIN SERVICE', yahoo: 'NIFTY_FIN_SERVICE.NS' },
];

/** Map display symbols (NSE names) to the Yahoo Finance ticker. */
export function mapSymbol(symbol) {
  const s = String(symbol || '').toUpperCase().trim();
  if (!s) return '';
  if (s.startsWith('^')) return s;
  // Yahoo futures / FX tickers (CL=F, GC=F, USDINR=X) are already complete.
  if (s.includes('=')) return s;
  if (s === 'NIFTY' || s === 'NIFTY50' || s === 'NIFTY 50') return '^NSEI';
  if (s === 'SENSEX') return '^BSESN';
  if (s === 'BANKNIFTY' || s === 'NIFTY BANK') return '^NSEBANK';
  if (s === 'FINNIFTY' || s === 'NIFTY FIN SERVICE') return 'NIFTY_FIN_SERVICE.NS';
  if (s.includes('.')) return s;
  return `${s}.NS`;
}

/** Strip exchange suffix so RELIANCE.NS -> RELIANCE. */
export function plainSymbol(symbol) {
  return String(symbol || '')
    .toUpperCase()
    .trim()
    .replace(/\.(NS|BO)$/i, '')
    .replace(/-(EQ|BE)$/i, '');
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 9000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchJson(url, timeoutMs = 9000) {
  const res = await fetchWithTimeout(url, { headers: YAHOO_HEADERS }, timeoutMs);
  if (!res.ok) throw new Error(`Yahoo Finance request failed (${res.status})`);
  return res.json();
}

async function fetchText(url, timeoutMs = 9000) {
  const res = await fetchWithTimeout(url, { headers: NSE_HEADERS }, timeoutMs);
  if (!res.ok) throw new Error(`NSE request failed (${res.status})`);
  return res.text();
}

/** Run an async mapper over items with bounded concurrency. */
async function mapLimit(items, limit, mapper) {
  const results = new Array(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.max(1, Math.min(limit, items.length)) }, async () => {
    while (true) {
      const i = next++;
      if (i >= items.length) return;
      results[i] = await mapper(items[i], i);
    }
  });
  await Promise.all(workers);
  return results;
}

/** Parse a single CSV row (supports quoted fields). */
function parseCsvRow(line) {
  const out = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (quoted && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        quoted = !quoted;
      }
    } else if (ch === ',' && !quoted) {
      out.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out.map((c) => c.trim());
}

/**
 * Fetch the official NSE NIFTY 50 constituent list (symbol + company name).
 * Falls back between NSE archive hosts.
 */
export async function fetchNseUniverse() {
  let csv = '';
  let lastErr = null;
  for (const url of NSE_NIFTY50_URLS) {
    try {
      csv = await fetchText(url);
      if (csv && csv.includes(',')) break;
    } catch (e) {
      lastErr = e;
    }
  }
  if (!csv) throw lastErr || new Error('Unable to download NSE symbol list');

  const lines = csv.split(/\r?\n/).filter((l) => l.trim());
  const header = parseCsvRow(lines[0] || '').map((h) => h.toLowerCase());
  const symIdx = header.findIndex((h) => h === 'symbol');
  const nameIdx = header.findIndex((h) => h.includes('company name'));
  const industryIdx = header.findIndex((h) => h === 'industry');

  const rows = lines.slice(1).map((line) => {
    const cols = parseCsvRow(line);
    return {
      symbol: (cols[symIdx >= 0 ? symIdx : 2] || '').toUpperCase(),
      name: cols[nameIdx >= 0 ? nameIdx : 0] || '',
      industry: cols[industryIdx >= 0 ? industryIdx : 1] || '',
    };
  });
  const universe = rows.filter((r) => r.symbol);
  if (!universe.length) throw new Error('NSE symbol list was empty');
  return universe;
}

/**
 * Fetch NSE's official ETF list (symbol + underlying asset) so ETF sections are
 * also driven by live API data instead of a hardcoded list.
 */
export async function fetchNseEtfUniverse(limit = 10) {
  let csv = '';
  for (const url of NSE_ETF_LIST_URLS) {
    try {
      csv = await fetchText(url);
      if (csv && csv.includes(',')) break;
    } catch {
      // try the next host
    }
  }
  if (!csv) return [];
  const lines = csv.split(/\r?\n/).filter((l) => l.trim());
  const header = parseCsvRow(lines[0] || '').map((h) => h.toLowerCase());
  const symIdx = header.findIndex((h) => h === 'symbol');
  const underlyingIdx = header.findIndex((h) => h.includes('underlying asset'));
  const nameIdx = header.findIndex((h) => h === 'securityname');

  const rows = lines.slice(1).map((line) => {
    const cols = parseCsvRow(line);
    const symbol = (cols[symIdx >= 0 ? symIdx : 0] || '').toUpperCase();
    const underlying = cols[underlyingIdx >= 0 ? underlyingIdx : 1] || '';
    const securityName = cols[nameIdx >= 0 ? nameIdx : 2] || '';
    return { symbol, name: underlying ? `${underlying} ETF` : securityName || symbol };
  });
  return rows.filter((r) => r.symbol).slice(0, limit);
}

/** Yahoo Finance daily quote for one symbol. */
export async function fetchYahooQuote(symbol) {
  const yahooSymbol = mapSymbol(symbol);
  if (!yahooSymbol) throw new Error('Symbol is required');
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
    yahooSymbol,
  )}?interval=1m&range=1d`;
  const data = await fetchJson(url);
  const result = data?.chart?.result?.[0];
  const meta = result?.meta;
  if (!meta) throw new Error('No quote data from Yahoo Finance');

  const closes = result?.indicators?.quote?.[0]?.close;
  const lastClose = Array.isArray(closes)
    ? [...closes].reverse().find((v) => typeof v === 'number' && Number.isFinite(v))
    : undefined;
  const price = Number(meta.regularMarketPrice ?? lastClose);
  if (!Number.isFinite(price) || price <= 0) throw new Error('Invalid quote price from Yahoo Finance');

  const prevClose = Number(meta.chartPreviousClose ?? meta.previousClose ?? price);
  const change = price - prevClose;
  const changePct = prevClose ? (change / prevClose) * 100 : 0;

  return {
    source: 'yahoo_finance',
    symbol: plainSymbol(yahooSymbol),
    yahooSymbol,
    name: meta.longName || meta.shortName || plainSymbol(yahooSymbol),
    ltp: price,
    open: Number(meta.regularMarketOpen ?? prevClose ?? price),
    high: Number(meta.regularMarketDayHigh ?? price),
    low: Number(meta.regularMarketDayLow ?? price),
    close: prevClose,
    change: Number(change),
    change_pct: Number(changePct),
    volume: Number(meta.regularMarketVolume ?? 0),
    high52: meta.fiftyTwoWeekHigh ?? null,
    low52: meta.fiftyTwoWeekLow ?? null,
    currency: meta.currency || 'INR',
    exchangeName: meta.exchangeName || '',
    market_state: meta.marketState || null,
    timestamp: meta.regularMarketTime
      ? new Date(meta.regularMarketTime * 1000).toISOString()
      : new Date().toISOString(),
  };
}

function instrumentFromQuote(item, quote, now) {
  return {
    symbol: item.symbol,
    name: item.name || quote.name || item.symbol,
    exchange: 'NSE',
    segment: item.segment || 'EQ',
    ltp: quote.ltp,
    open: quote.open,
    high: quote.high,
    low: quote.low,
    close: quote.close,
    change_pct: Number(quote.change_pct.toFixed(2)),
    volume: quote.volume,
    lot_size: 1,
    source: 'yahoo_finance',
    yahoo_symbol: quote.yahooSymbol,
    market_state: quote.market_state || null,
    updated_at: now,
  };
}

/**
 * Build the instrument list from the NSE NIFTY 50 + NSE ETF universe with live
 * Yahoo Finance quotes. No symbol or price is hardcoded.
 */
export async function fetchYahooInstruments({ limit = 200, etfLimit = 12 } = {}) {
  const [stocks, etfs] = await Promise.all([
    fetchNseUniverse(),
    fetchNseEtfUniverse(etfLimit).catch(() => []),
  ]);
  const seen = new Set();
  const selected = [];
  for (const row of [...stocks.slice(0, limit).map((r) => ({ ...r, segment: 'EQ' })), ...etfs.map((r) => ({ ...r, segment: 'ETF' }))]) {
    if (!row.symbol || seen.has(row.symbol)) continue;
    seen.add(row.symbol);
    selected.push(row);
  }
  const now = new Date().toISOString();

  // Batch quotes through the Yahoo spark endpoint (20 symbols per call, with
  // chart fallback) so the full NIFTY 200 + ETF universe loads in a few seconds.
  const quoteMap = await fetchYahooQuoteBatch(selected.map((r) => r.symbol));
  const results = selected.map((item) => {
    const quote = quoteMap[String(item.symbol || '').trim().toUpperCase()];
    if (!quote) {
      console.warn(`[yahoo] quote failed for ${item.symbol}`);
      return null;
    }
    return instrumentFromQuote(item, quote, now);
  });

  const instruments = results.filter(Boolean);
  if (!instruments.length) throw new Error('Yahoo Finance returned no instrument quotes');
  return instruments;
}

/**
 * Refresh the `instruments` collection from Yahoo Finance.
 * Updates existing rows in place (keeping their ids so watchlists / holdings /
 * orders keep working) and inserts new symbols.
 */
export async function syncInstrumentsFromYahoo(db, options = {}) {
  const incoming = await fetchYahooInstruments(options);
  const col = db.collection('instruments');

  let inserted = 0;
  let updated = 0;
  for (const inst of incoming) {
    const { symbol, ...fields } = inst;
    // Atomic upsert by symbol keeps the existing `id` (so watchlists /
    // holdings / orders stay valid) and avoids duplicate rows on concurrent syncs.
    const res = await col.updateOne(
      { symbol },
      {
        $set: fields,
        $setOnInsert: { id: randomUUID(), symbol, created_at: fields.updated_at },
      },
      { upsert: true },
    );
    if (res.upsertedCount) inserted++;
    else updated++;
  }
  return { total: incoming.length, inserted, updated, source: 'yahoo_finance', symbols: incoming.map((i) => i.symbol) };
}

function quoteFromYahooMeta(meta, requestedSymbol) {
  const price = Number(meta?.regularMarketPrice);
  if (!Number.isFinite(price) || price <= 0) return null;
  const yahooSymbol = String(meta.symbol || mapSymbol(requestedSymbol));
  const prevClose = Number(meta.chartPreviousClose ?? meta.previousClose ?? price);
  const change = price - prevClose;
  const changePct = prevClose ? (change / prevClose) * 100 : 0;
  return {
    source: 'yahoo_finance',
    symbol: plainSymbol(yahooSymbol),
    yahooSymbol,
    name: meta.longName || meta.shortName || plainSymbol(yahooSymbol),
    ltp: price,
    open: Number(meta.regularMarketOpen ?? meta.regularMarketPrice ?? prevClose ?? price),
    high: Number(meta.regularMarketDayHigh ?? price),
    low: Number(meta.regularMarketDayLow ?? price),
    close: prevClose,
    change: Number(change),
    change_pct: Number(changePct),
    volume: Number(meta.regularMarketVolume ?? 0),
    high52: meta.fiftyTwoWeekHigh ?? null,
    low52: meta.fiftyTwoWeekLow ?? null,
    currency: meta.currency || 'INR',
    exchangeName: meta.exchangeName || '',
    market_state: meta.marketState || null,
    timestamp: meta.regularMarketTime
      ? new Date(meta.regularMarketTime * 1000).toISOString()
      : new Date().toISOString(),
  };
}

/**
 * Batch quote fetch keyed by the requested display symbol.
 * Uses Yahoo's spark endpoint (up to 20 symbols per call) and falls back to
 * individual chart calls for anything spark did not return. No symbol cap.
 */
export async function fetchYahooQuoteBatch(symbols) {
  const unique = [
    ...new Set(
      (symbols || [])
        .map((s) => String(s || '').trim().toUpperCase())
        .filter(Boolean),
    ),
  ];
  const out = {};
  if (!unique.length) return out;

  await mapLimit(chunkArray(unique, 20), 4, async (chunk) => {
    const tickers = chunk.map((sym) => mapSymbol(sym)).filter(Boolean);
    let metaByTicker = new Map();
    try {
      const url = `https://query1.finance.yahoo.com/v7/finance/spark?symbols=${tickers
        .map((t) => encodeURIComponent(t))
        .join(',')}&interval=1d&range=1d`;
      const data = await fetchJson(url, 9000);
      const results = Array.isArray(data?.spark?.result) ? data.spark.result : [];
      for (const item of results) {
        const meta = item?.response?.[0]?.meta;
        if (meta?.symbol) metaByTicker.set(String(meta.symbol).toUpperCase(), meta);
      }
    } catch {
      metaByTicker = new Map();
    }

    const missing = [];
    for (const sym of chunk) {
      const ticker = mapSymbol(sym).toUpperCase();
      const meta = metaByTicker.get(ticker);
      const quote = meta ? quoteFromYahooMeta(meta, sym) : null;
      if (quote) out[sym] = quote;
      else missing.push(sym);
    }

    if (missing.length) {
      const fallback = await mapLimit(missing, 4, async (sym) => {
        try {
          return { sym, quote: await fetchYahooQuote(sym) };
        } catch {
          return { sym, quote: null };
        }
      });
      for (const { sym, quote } of fallback) {
        if (quote) out[sym] = quote;
      }
    }
  });
  return out;
}

/** Batch Yahoo quotes shaped like the live-market API response. */
export async function fetchYahooQuotes(symbols) {
  const unique = [...new Set((symbols || []).map((s) => String(s || '').trim().toUpperCase()).filter(Boolean))];
  const map = await fetchYahooQuoteBatch(unique);

  const quotes = {};
  const unfetched = [];
  for (const sym of unique) {
    const quote = map[sym];
    if (!quote) {
      unfetched.push(sym);
      continue;
    }
    const key = plainSymbol(sym);
    quotes[key] = {
      symbol: key,
      exchange: 'NSE',
      tradingSymbol: quote.yahooSymbol,
      ltp: quote.ltp,
      open: quote.open,
      high: quote.high,
      low: quote.low,
      close: quote.close,
      change: quote.change,
      change_pct: quote.change_pct,
      volume: quote.volume,
      high52: quote.high52,
      low52: quote.low52,
      source: 'yahoo_finance',
      market_state: quote.market_state || null,
      ts: quote.timestamp,
    };
  }
  return { quotes, unfetched };
}

/** Yahoo Finance fallback for NIFTY / SENSEX / BANKNIFTY / FINNIFTY. */
export async function fetchYahooIndices() {
  const settled = await Promise.allSettled(
    INDEX_DEFS.map(async (def) => {
      const q = await fetchYahooQuote(def.yahoo);
      return {
        name: def.name,
        key: def.key,
        value: q.ltp,
        change: q.change,
        change_pct: q.change_pct,
        market_state: q.market_state || null,
        source: 'yahoo_finance',
      };
    }),
  );
  const indices = settled.filter((r) => r.status === 'fulfilled').map((r) => r.value);
  if (!indices.length) throw new Error('Yahoo Finance indices unavailable');
  return indices;
}

/** Yahoo Finance search fallback for scrip search. */
export async function searchYahooScrips(query, exchange = 'NSE') {
  const q = String(query || '').trim();
  if (!q) return [];
  const url = `https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(
    q,
  )}&quotesCount=15&newsCount=0&enableFuzzyQuery=true`;
  const data = await fetchJson(url);
  const preferred = exchange === 'BSE' ? '.BO' : '.NS';
  const rows = Array.isArray(data?.quotes) ? data.quotes : [];
  const filtered = rows.filter((r) => {
    const s = String(r.symbol || '');
    if (!s) return false;
    // Yahoo returns US tickers without a suffix; NSE/BSE scrips carry .NS / .BO.
    return s.endsWith(preferred);
  });
  return filtered.slice(0, 12).map((r) => ({
    symbol: plainSymbol(r.symbol),
    tradingSymbol: r.symbol,
    token: r.symbol,
    exchange,
    name: r.longname || r.shortname || r.symbol,
    instrumentType: r.quoteType || 'EQUITY',
    lotSize: 1,
  }));
}

const YAHOO_RANGE_MAP = {
  '1D': { range: '1d', interval: '5m' },
  '1W': { range: '5d', interval: '30m' },
  '1M': { range: '1mo', interval: '1d' },
  '3M': { range: '3mo', interval: '1d' },
  '1Y': { range: '1y', interval: '1d' },
  '3Y': { range: '5y', interval: '1wk' },
  '5Y': { range: '5y', interval: '1wk' },
  ALL: { range: 'max', interval: '1mo' },
};

/** Yahoo Finance fallback candles for the chart screen. */
export async function fetchYahooCandles(symbol, rangeInput = '1D') {
  const rangeKey = String(rangeInput || '1D').toUpperCase();
  const cfg = YAHOO_RANGE_MAP[rangeKey] || YAHOO_RANGE_MAP['1D'];
  const yahooSymbol = mapSymbol(symbol);
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
    yahooSymbol,
  )}?interval=${cfg.interval}&range=${cfg.range}`;
  const data = await fetchJson(url);
  const result = data?.chart?.result?.[0];
  if (!result) throw new Error('No candle data from Yahoo Finance');
  const timestamps = result.timestamp || [];
  const q = result.indicators?.quote?.[0] || {};
  const candles = [];
  for (let i = 0; i < timestamps.length; i++) {
    const o = Number(q.open?.[i]);
    const h = Number(q.high?.[i]);
    const l = Number(q.low?.[i]);
    const c = Number(q.close?.[i]);
    if (![o, h, l, c].every((n) => Number.isFinite(n) && n > 0)) continue;
    candles.push({ t: Number(timestamps[i]) * 1000, o, h, l, c, v: Number(q.volume?.[i] ?? 0) });
  }
  if (!candles.length) throw new Error('No candle data from Yahoo Finance');
  return {
    symbol: plainSymbol(symbol),
    exchange: 'NSE',
    range: rangeKey,
    interval: cfg.interval,
    candles,
    source: 'yahoo_finance',
    ts: new Date().toISOString(),
  };
}

/* -------------------------------------------------------------------------- */
/*                        LIVE PRICE REFRESH (database)                       */
/* -------------------------------------------------------------------------- */

/** How long a stored DB quote is considered fresh before Yahoo is queried again. */
export const LIVE_PRICE_TTL_MS = 30000;

// Per-process lock so concurrent requests share one Yahoo refresh / sync.
const liveRefresh = (globalThis.__angeloneLiveRefresh ??= { promise: null, ensure: null });

function chunkArray(arr, size) {
  const out = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

/**
 * Refresh the stored quote fields (ltp/open/high/low/close/change_pct/volume)
 * of every instrument in MongoDB from live Yahoo Finance data.
 *
 * - Does nothing when the newest stored quote is younger than `maxAgeMs`
 *   (so polling clients never hammer Yahoo).
 * - Concurrent callers share the same in-flight promise.
 * - Returns `{ updated, failed, total, skipped, at }`.
 */
export async function refreshInstrumentsLive(db, { maxAgeMs = LIVE_PRICE_TTL_MS, force = false } = {}) {
  if (liveRefresh.promise) return liveRefresh.promise;

  const col = db.collection('instruments');
  if (!force) {
    const latest = await col
      .find({ updated_at: { $exists: true } }, { projection: { _id: 0, updated_at: 1 } })
      .sort({ updated_at: -1 })
      .limit(1)
      .toArray();
    const latestMs = latest[0]?.updated_at ? Date.parse(latest[0].updated_at) : 0;
    if (latestMs && Date.now() - latestMs < maxAgeMs) {
      return { updated: 0, failed: 0, skipped: true, at: latest[0].updated_at };
    }
  }

  liveRefresh.promise = (async () => {
    const rows = await col
      .find({ source: { $ne: 'unlisted' } }, { projection: { _id: 0, id: 1, symbol: 1 } })
      .toArray();
    if (!rows.length) return { updated: 0, failed: 0, total: 0, skipped: true };

    const symbols = rows.map((r) => String(r.symbol || '').trim().toUpperCase()).filter(Boolean);
    // Batch (and internally parallelise) the whole universe in one pass.
    const { quotes } = await fetchYahooQuotes([...new Set(symbols)]);

    const now = new Date().toISOString();
    const ops = [];
    let failed = 0;
    for (const row of rows) {
      const q = quotes[String(row.symbol || '').trim().toUpperCase()];
      if (!q || !(Number(q.ltp) > 0)) {
        failed++;
        continue;
      }
      ops.push({
        updateOne: {
          filter: { id: row.id },
          update: {
            $set: {
              ltp: Number(q.ltp),
              open: Number(q.open),
              high: Number(q.high),
              low: Number(q.low),
              close: Number(q.close),
              change_pct: Number(Number(q.change_pct || 0).toFixed(2)),
              volume: Number(q.volume || 0),
              source: 'yahoo_finance',
              market_state: q.market_state || null,
              updated_at: now,
            },
          },
        },
      });
    }
    if (ops.length) await col.bulkWrite(ops, { ordered: false });
    return { updated: ops.length, failed, total: rows.length, at: now };
  })().finally(() => {
    liveRefresh.promise = null;
  });

  return liveRefresh.promise;
}

/**
 * Guarantee that the instruments collection contains REAL, fresh market data:
 *
 * 1. Empty database or legacy rows (old hardcoded seed rows without a Yahoo
 *    `source` / `updated_at`) -> full sync from NSE NIFTY 50 + NSE ETF lists
 *    and Yahoo Finance quotes. This replaces any fake seeded prices in place
 *    (keeping instrument ids so watchlists / holdings / orders stay valid) and
 *    removes leftover unreferenced fake rows.
 * 2. Otherwise -> refresh stale stored quotes from Yahoo Finance
 *    (see `refreshInstrumentsLive`).
 */
export async function ensureLiveInstruments(db, { maxAgeMs = LIVE_PRICE_TTL_MS } = {}) {
  if (liveRefresh.ensure) return liveRefresh.ensure;
  if (liveRefresh.promise) {
    await liveRefresh.promise.catch(() => {});
    return refreshInstrumentsLive(db, { maxAgeMs });
  }

  liveRefresh.ensure = (async () => {
    const col = db.collection('instruments');
    // Rows from the old hardcoded seed have no updated_at / source at all.
    // Admin-created instruments (source 'admin' / 'angel_one') are NOT legacy
    // and must never trigger a full Yahoo re-sync on every request.
    const legacyQuery = {
      $or: [
        { updated_at: { $exists: false } },
        { source: { $exists: false } },
      ],
    };
    const [total, legacy] = await Promise.all([
      col.countDocuments(),
      col.countDocuments(legacyQuery),
    ]);

    if (total === 0 || legacy > 0) {
      try {
        const sync = await syncInstrumentsFromYahoo(db);
        // Deal with any legacy rows that were not part of the fetched universe.
        const leftovers = await col
          .find(legacyQuery, { projection: { _id: 0, id: 1, symbol: 1 } })
          .toArray();
        for (const row of leftovers) {
          try {
            const q = await fetchYahooQuote(row.symbol);
            await col.updateOne(
              { id: row.id },
              {
                $set: {
                  name: q.name || row.symbol,
                  exchange: 'NSE',
                  ltp: q.ltp,
                  open: q.open,
                  high: q.high,
                  low: q.low,
                  close: q.close,
                  change_pct: Number(q.change_pct.toFixed(2)),
                  volume: q.volume,
                  source: 'yahoo_finance',
                  yahoo_symbol: q.yahooSymbol,
                  market_state: q.market_state || null,
                  updated_at: new Date().toISOString(),
                },
              },
            );
          } catch {
            // Not available on Yahoo Finance -> remove fake row if nothing references it.
            const [w, h, p, o, t] = await Promise.all([
              db.collection('watchlist').countDocuments({ instrument_id: row.id }),
              db.collection('holdings').countDocuments({ instrument_id: row.id }),
              db.collection('positions').countDocuments({ instrument_id: row.id }),
              db.collection('orders').countDocuments({ instrument_id: row.id }),
              db.collection('trades').countDocuments({ instrument_id: row.id }),
            ]);
            if (w + h + p + o + t === 0) await col.deleteOne({ id: row.id });
            else await col.updateOne({ id: row.id }, { $set: { source: 'unlisted', updated_at: new Date().toISOString() } });
          }
        }
        return { ...sync, synced: true, migrated: legacy };
      } catch (e) {
        console.warn('[live] full instrument sync failed, falling back to quote refresh:', e.message || e);
      }
    }
    return refreshInstrumentsLive(db, { maxAgeMs });
  })().finally(() => {
    liveRefresh.ensure = null;
  });

  return liveRefresh.ensure;
}

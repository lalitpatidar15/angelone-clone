import { API_BASE_URL, MARKET_REQUEST_TIMEOUT_MS } from './config';

/* -------------------------------------------------------------------------- */
/*                             LIVE MARKET TYPES                              */
/* -------------------------------------------------------------------------- */
/* Read-only display data from the server's Angel One SmartAPI proxy.         */
/* There are deliberately NO order / trade / holdings / statement calls here. */

export interface QuoteDepthLevel {
  price: number;
  qty: number;
  orders?: number;
}

export interface QuoteDepth {
  buy: QuoteDepthLevel[];
  sell: QuoteDepthLevel[];
}

export interface LiveQuote {
  symbol: string;
  exchange: string;
  token?: string;
  tradingSymbol?: string;
  ltp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  change: number;
  change_pct: number;
  volume: number;
  oi?: number;
  high52?: number | null;
  low52?: number | null;
  upperCircuit?: number | null;
  lowerCircuit?: number | null;
  vwap?: number | null;
  depth?: QuoteDepth | null;
  source: string;
  ts: string;
  exchTradeTime?: string | null;
}

export interface LiveIndex {
  name: string;
  key: string;
  value: number;
  change: number;
  change_pct: number;
  source: string;
}

export interface LiveStatus {
  source: string;
  readOnly?: boolean;
  configured: boolean;
  connected: boolean;
  scripMasterLoaded?: boolean;
  scripMasterError?: string | null;
  message?: string;
  sessionAt?: string | null;
}

export interface LiveCandle {
  t: number;
  o: number;
  h: number;
  l: number;
  c: number;
  v: number;
}

export interface LiveCandlesResult {
  symbol: string;
  exchange: string;
  token?: string;
  range: string;
  interval: string;
  candles: LiveCandle[];
  source: string;
  ts: string;
}

export interface LiveOptionLeg {
  token: string;
  tradingSymbol: string;
  ltp: number;
  change: number;
  changePct: number;
  oi: number;
  volume: number;
  iv: number | null;
  delta: number | null;
  gamma: number | null;
  theta: number | null;
  vega: number | null;
}

export interface LiveOptionChainRow {
  strike: number;
  ce: LiveOptionLeg;
  pe: LiveOptionLeg;
}

export interface LiveOptionChain {
  source: string;
  symbol: string;
  exchange: string;
  expiry: string;
  expiries: string[];
  lot: number;
  atmStrike: number;
  spot: number;
  spotChange: number;
  spotChangePct: number;
  rows: LiveOptionChainRow[];
  greeksAvailable: boolean;
  ts: string;
}

export interface LiveSearchResult {
  symbol: string;
  tradingSymbol: string;
  token: string;
  exchange: string;
  name: string;
  instrumentType: string;
  lotSize: number;
}

/** Instrument row returned by the server (symbols come from NSE / Yahoo Finance). */
export interface MarketInstrument {
  id?: string;
  symbol: string;
  name: string;
  exchange: string;
  segment?: string;
  ltp: number;
  open?: number;
  high?: number;
  low?: number;
  close?: number;
  change_pct?: number;
  volume?: number;
  lot_size?: number;
  source?: string;
  updated_at?: string;
}

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: string };

/* -------------------------------------------------------------------------- */
/*                                 HELPERS                                    */
/* -------------------------------------------------------------------------- */

const INDEX_ALIASES: Record<string, string> = {
  NIFTY: 'NIFTY',
  NIFTY50: 'NIFTY',
  'NIFTY 50': 'NIFTY',
  NIFTYBANK: 'BANKNIFTY',
  'NIFTY BANK': 'BANKNIFTY',
  BANKNIFTY: 'BANKNIFTY',
  'BANK NIFTY': 'BANKNIFTY',
  FINNIFTY: 'FINNIFTY',
  'NIFTY FIN SERVICE': 'FINNIFTY',
  'NIFTY FINANCIAL SERVICES': 'FINNIFTY',
  SENSEX: 'SENSEX',
  'BSE SENSEX': 'SENSEX',
  MIDCPNIFTY: 'MIDCPNIFTY',
  'NIFTY MID SELECT': 'MIDCPNIFTY',
  'NIFTY MIDCAP SELECT': 'MIDCPNIFTY',
  BANKEX: 'BANKEX',
  INDIAVIX: 'INDIAVIX',
  'INDIA VIX': 'INDIAVIX',
};

/**
 * Normalise any display symbol to the key used by the live quote map:
 * 'Nifty 50' -> 'NIFTY', 'RELIANCE-EQ' -> 'RELIANCE', 'tcs.NS' -> 'TCS'.
 */
export function canonicalSymbol(input: any): string {
  let s = String(input || '').trim().toUpperCase().replace(/\s+/g, ' ');
  if (!s) return '';
  if (INDEX_ALIASES[s]) return INDEX_ALIASES[s];
  const compact = s.replace(/\s+/g, '');
  if (INDEX_ALIASES[compact]) return INDEX_ALIASES[compact];
  s = compact.replace(/\.(NS|BO)$/, '').replace(/-(EQ|BE)$/, '');
  return INDEX_ALIASES[s] || s;
}

/** Format with Indian digit grouping (e.g. 26041.1 -> "26,041.10"). */
export function formatNumber(n: number, decimals = 2): string {
  if (!Number.isFinite(n)) return '--';
  const fixed = Math.abs(n).toFixed(decimals);
  const parts = fixed.split('.');
  const ip = parts[0];
  const dp = parts[1];
  const last3 = ip.slice(-3);
  let rest = ip.slice(0, -3);
  if (rest) rest = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',';
  return `${n < 0 ? '-' : ''}${rest}${last3}${dp ? `.${dp}` : ''}`;
}

/** "+119.90" / "-52.40" (with Indian grouping). */
export function formatSigned(n: number, decimals = 2): string {
  if (!Number.isFinite(n)) return '--';
  return `${n >= 0 ? '+' : '-'}${formatNumber(Math.abs(n), decimals)}`;
}

/** "+0.46%" / "-0.24%". */
export function formatSignedPct(n: number, decimals = 2): string {
  if (!Number.isFinite(n)) return '--';
  return `${n >= 0 ? '+' : '-'}${Math.abs(n).toFixed(decimals)}%`;
}

function buildQuery(params: Record<string, string | number | undefined | null>): string {
  const parts: string[] = [];
  for (const key of Object.keys(params)) {
    const val = params[key];
    if (val === undefined || val === null || val === '') continue;
    parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(val))}`);
  }
  return parts.length ? `?${parts.join('&')}` : '';
}

/**
 * GET a JSON endpoint with a timeout. Never throws - callers get
 * `{ ok: false, error }` so the UI can silently fall back to demo data.
 */
export async function getJson<T>(
  path: string,
  params?: Record<string, string | number | undefined | null>,
  timeoutMs = MARKET_REQUEST_TIMEOUT_MS,
): Promise<ApiResult<T>> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${API_BASE_URL}${path}${buildQuery(params || {})}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    let json: any = null;
    try {
      json = await res.json();
    } catch {
      json = null;
    }
    if (!res.ok) {
      return { ok: false, error: (json && json.error) || `HTTP ${res.status}` };
    }
    if (!json || typeof json !== 'object') {
      return { ok: false, error: 'Invalid server response' };
    }
    return { ok: true, data: json as T };
  } catch (e: any) {
    const msg = e && e.name === 'AbortError' ? 'Request timed out' : e?.message || 'Network request failed';
    return { ok: false, error: msg };
  } finally {
    clearTimeout(timer);
  }
}

/* -------------------------------------------------------------------------- */
/*                        READ-ONLY MARKET API CALLS                          */
/* -------------------------------------------------------------------------- */

/** Server + market data status (never throws). */
export function fetchLiveStatus(): Promise<ApiResult<LiveStatus>> {
  return getJson<LiveStatus>('/market/live/status', undefined, 20000);
}

/**
 * Instrument universe from the server (GET /api/market/instruments).
 * Symbols / names / prices are never hardcoded in the mobile app.
 */
export async function fetchMarketInstruments(q?: string): Promise<MarketInstrument[] | null> {
  const res = await getJson<{ instruments?: MarketInstrument[] }>(
    '/market/instruments',
    { q, limit: 500 },
    25000,
  );
  if (!res.ok || !Array.isArray(res.data.instruments)) return null;
  return res.data.instruments.filter((i) => i && i.symbol);
}

/** Live quotes for a list of symbols. Returns a map keyed by canonical symbol. */
export async function fetchLiveQuotes(
  symbols: string[],
): Promise<{ quotes: Record<string, LiveQuote>; unfetched: string[]; ts?: string } | null> {
  const list = [...new Set(symbols.map(canonicalSymbol).filter(Boolean))];
  if (!list.length) return { quotes: {}, unfetched: [] };
  const res = await getJson<{ quotes?: Record<string, LiveQuote>; unfetched?: string[]; ts?: string }>(
    '/market/live/quotes',
    { symbols: list.join(',') },
    25000,
  );
  if (!res.ok) return null;
  const quotes = res.data.quotes || {};
  const normalized: Record<string, LiveQuote> = {};
  for (const key of Object.keys(quotes)) {
    const q = quotes[key];
    if (q && Number.isFinite(Number(q.ltp)) && Number(q.ltp) > 0) {
      const canon = canonicalSymbol(q.symbol || key);
      normalized[canon] = { ...q, symbol: canon, ltp: Number(q.ltp) };
    }
  }
  return { quotes: normalized, unfetched: res.data.unfetched || [], ts: res.data.ts };
}

/** Single live quote (includes market depth when the feed provides it). */
export async function fetchLiveQuote(symbol: string): Promise<LiveQuote | null> {
  const canon = canonicalSymbol(symbol);
  if (!canon) return null;
  const res = await getJson<{ quote?: LiveQuote }>(
    '/market/live/quote',
    { symbol: canon },
    25000,
  );
  if (!res.ok || !res.data.quote) return null;
  const q = res.data.quote;
  if (!Number.isFinite(Number(q.ltp)) || Number(q.ltp) <= 0) return null;
  return { ...q, symbol: canonicalSymbol(q.symbol || canon), ltp: Number(q.ltp) };
}

/** Live quotes for NIFTY / SENSEX / BANKNIFTY / FINNIFTY. */
export async function fetchLiveIndices(): Promise<LiveIndex[] | null> {
  const res = await getJson<{ indices?: LiveIndex[] }>('/market/live/indices', undefined, 20000);
  if (!res.ok || !Array.isArray(res.data.indices)) return null;
  return res.data.indices.filter((i) => i && i.key && Number.isFinite(Number(i.value)));
}

/** Live / historical candles for the chart screen. */
export async function fetchLiveCandles(
  symbol: string,
  range: string,
): Promise<LiveCandlesResult | null> {
  const res = await getJson<LiveCandlesResult>(
    '/market/live/candles',
    {
      symbol: canonicalSymbol(symbol),
      range,
    },
    45000,
  );
  if (!res.ok || !Array.isArray((res.data as any).candles)) return null;
  const candles = ((res.data as any).candles as LiveCandle[]).filter(
    (c) => c && Number(c.c) > 0 && Number(c.o) > 0,
  );
  if (!candles.length) return null;
  return { ...(res.data as LiveCandlesResult), candles };
}

/** Live option chain (quotes + optional Greeks) for an index. */
export async function fetchLiveOptionChain(
  symbol: string,
  expiry?: string,
): Promise<LiveOptionChain | null> {
  const res = await getJson<LiveOptionChain>(
    '/market/live/option-chain',
    {
      symbol: canonicalSymbol(symbol),
      expiry,
    },
    45000,
  );
  if (!res.ok) return null;
  const data = res.data as any;
  if (!data || !Array.isArray(data.rows) || !data.rows.length) return null;
  return data as LiveOptionChain;
}

/** Scrip search (NSE by default). */
export async function searchLiveScrips(
  query: string,
  exchange = 'NSE',
): Promise<LiveSearchResult[] | null> {
  const res = await getJson<{ results?: LiveSearchResult[] }>(
    '/market/live/search',
    {
      q: query,
      exchange,
    },
    15000,
  );
  if (!res.ok) return null;
  return res.data.results || [];
}

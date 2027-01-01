import { getJson } from './market';

/**
 * Real public content fetched from the server (AMFI/mfapi.in, Groww NSE/BSE
 * pages, Yahoo Finance, NSE). Nothing here is hardcoded market data.
 * Every helper returns `null` when the server cannot provide data so the UI
 * can show an honest unavailable/loading state.
 */

export interface ContentFund {
  code: number;
  name: string;
  fundHouse?: string;
  category: string;
  plan?: string;
  planCategory?: string;
  schemeType?: string;
  isin?: string | null;
  nav: number;
  navText: string;
  navDate: string;
  returns: string;
  return1y: number | null;
  return3y: number | null;
  return5y: number | null;
  returnsText: { y1: string; y3: string; y5: string };
  minSip: string;
  investors: string;
  source: string;
}

export interface ContentIpo {
  id: string;
  symbol: string;
  name: string;
  shortName: string;
  tag: string;
  status: string;
  priceBand: string;
  lot: string;
  ipoQty: string;
  issueSize: string;
  dates: string;
  subscription: string;
  sub: string;
  closing: string;
  logo: string;
  logoUrl?: string | null;
  bg: string;
  fg: string;
  about: string;
  revenue: string;
  pat: string;
  isin?: string | null;
  searchId?: string | null;
  listingPrice?: number | null;
  openingDate?: string | null;
  closingDate?: string | null;
  allotmentDate?: string | null;
  source: string;
}

export interface ContentResearch {
  id: string;
  symbol: string;
  name: string;
  underlying: string;
  contract: string;
  sub: string;
  price: string;
  ltp: number;
  change: string;
  changePct: number;
  up: boolean;
  type: string;
  optionType?: string;
  strike?: number;
  expiry?: string;
  oi?: number | null;
  oiText: string;
  volume?: number;
  iv?: number | null;
  delta?: number | null;
  metaLabel: string;
  metaValue: string;
  target: string;
  analyst: string;
  rationale: string;
  logo: string;
  bg: string;
  fg?: string;
  source: string;
}

export interface ContentCommodity {
  key: string;
  symbol: string;
  name: string;
  exchange: string;
  ltp: number;
  currency: string;
  price: string;
  change: string;
  changePct: number;
  up: boolean;
  icon: string;
  footer: string;
  source: string;
}

export interface ContentBond {
  id: string;
  name: string;
  issuer: string;
  rating: string;
  ratingTone: string;
  ytm: number;
  min: number;
  face: number;
  maturity: string;
  tenure: string;
  years: number;
  payout: string;
  freq: number;
  tags: string[];
  secured: boolean;
  type: string;
  bondScore?: number | null;
  logoUrl?: string | null;
  isin?: string | null;
  source: string;
}

export interface ContentCurrency {
  pair: string;
  name: string;
  ltp: number;
  change: string;
  changeValue: number;
  changePct: number;
  up: boolean;
  expiry: string;
  lot: string;
  margin: string;
  flag: string;
  source: string;
}

export interface ContentUsSector {
  symbol: string;
  name: string;
  price: number;
  priceText: string;
  change: string;
  changePct: number;
  up: boolean;
  currency: string;
  mcap: string;
  sector: string;
  industry: string;
  pe: string;
  low52: string;
  high52: string;
  divYield: string;
  about: string;
  logo: string;
  bg: string;
  fg: string;
  source: string;
}

export interface ContentGlobalMarket {
  symbol: string;
  name: string;
  value: string;
  raw: number;
  change: string;
  changePct: number;
  up: boolean;
  kind: string;
  source: string;
}

export interface ContentSector {
  key: string;
  name: string;
  symbol: string;
  value: number;
  valueText: string;
  change: string;
  changePct: number;
  up: boolean;
  source: string;
}

export interface ContentNews {
  id: string;
  title: string;
  headline: string;
  publisher: string;
  source: string;
  link: string;
  publishedAt: string | null;
  publishedMs: number | null;
  category: string;
  symbol: string;
  price: string;
  change: string;
  up: boolean;
  thumbnail?: string | null;
  sourceName: string;
}

export interface ContentFiiDiiRow {
  date: string;
  fiiBuy?: string;
  fiiSell?: string;
  fiiNet?: string;
  diiBuy?: string;
  diiSell?: string;
  diiNet?: string;
}

export interface ContentMarketSummary {
  breadth: { advances: number; declines: number; unchanged: number; total: number; source: string };
  pcr: number | null;
  pcrText: string;
  maxPain: number | null;
  maxPainText: string;
  expiry: string | null;
  vix: number | null;
  vixText: string | null;
  vixChangePct: number | null;
  vixChange: string;
  giftNifty: null;
  topGainers: any[];
  topLosers: any[];
  optionChainSource: string | null;
}

export interface EtfDetailPeer {
  symbol: string;
  name: string;
  logoUrl?: string | null;
  exchange?: string;
  ltp: number | null;
  change: number | null;
  changePct: number | null;
  return1Y: number | null;
  isin?: string | null;
  searchId?: string | null;
}

export interface EtfDetailData {
  source: string;
  symbol: string;
  exchange: string;
  header: {
    symbol: string;
    name: string;
    logoUrl?: string | null;
    isin?: string | null;
    exchange?: string;
    industry?: string | null;
  };
  live: {
    ltp: number | null;
    open: number | null;
    high: number | null;
    low: number | null;
    prevClose: number | null;
    change: number | null;
    changePct: number | null;
    volume: number | null;
    vwap: number | null;
    upperCircuit: number | null;
    lowerCircuit: number | null;
    week52High: number | null;
    week52Low: number | null;
    totalBuyQty?: number | null;
    totalSellQty?: number | null;
    marketCapCr?: number | null;
    allTimeHigh?: number | null;
    allTimeLow?: number | null;
    asOf?: string | null;
  };
  returns: {
    sinceLaunchPct: number | null;
    launchLabel: string | null;
    cagr: { y1: number | null; y3: number | null; y5: number | null; all: number | null };
    absolute: { y1: number | null; y3: number | null; y5: number | null; all: number | null };
    suggestedReturn: number | null;
  };
  about: {
    name: string;
    amc: string | null;
    aumCrores: number | null;
    totalStocks: number | null;
    foundedIn: number | null;
    foundationDate: string | null;
    risk: string | null;
    manager: string | null;
    category: string | null;
    benchmark: string | null;
    description: string | null;
    isin: string | null;
    logoUrl: string | null;
  };
  keyMetrics: {
    expenseRatio: number | null;
    inav: number | null;
    peRatio: number | null;
    pbRatio: number | null;
    trackingError: number | null;
  };
  benchmarking: {
    columns: string[];
    rows: {
      key: string;
      label: string;
      kind: string;
      y1: number | null;
      y3: number | null;
      y5: number | null;
      all: number | null;
    }[];
  };
  peers: EtfDetailPeer[];
  ts: string;
}

export interface ContentHome {
  research: ContentResearch[];
  researchOptions: ContentResearch[];
  researchStocks: ContentResearch[];
  ipos: ContentIpo[];
  commodities: ContentCommodity[];
  mutualFunds: ContentFund[];
  source: string;
}

async function unwrap<T>(p: Promise<{ ok: true; data: T } | { ok: false; error: string }>): Promise<T | null> {
  const res = await p;
  return res.ok ? res.data : null;
}

export function fetchHomeContent(): Promise<ContentHome | null> {
  return unwrap(getJson<ContentHome>('/content/home', undefined, 15000));
}

export function fetchMutualFunds(q = '', limit = 8, sort = ''): Promise<ContentFund[] | null> {
  return unwrap(getJson<{ funds: ContentFund[] }>('/content/mutual-funds', { q, limit, sort }, 20000)).then(
    (d) => (d && Array.isArray(d.funds) ? d.funds : null),
  );
}

export function fetchMutualFundDetail(code: number | string): Promise<ContentFund | null> {
  return unwrap(getJson<{ fund: ContentFund }>(`/content/mutual-funds/${encodeURIComponent(String(code))}`, undefined, 20000)).then(
    (d) => (d && d.fund ? d.fund : null),
  );
}

export function fetchEtfDetail(symbol: string): Promise<EtfDetailData | null> {
  if (!symbol) return Promise.resolve(null);
  return unwrap(
    getJson<EtfDetailData>(`/content/etf/${encodeURIComponent(symbol)}`, undefined, 30000),
  ).then((d) => (d && d.symbol ? d : null));
}

export function fetchIpos(): Promise<{ ipos: ContentIpo[]; counts?: any } | null> {
  return unwrap(getJson<{ ipos: ContentIpo[]; counts?: any }>('/content/ipos', undefined, 15000));
}

export function fetchBonds(): Promise<ContentBond[] | null> {
  return unwrap(getJson<{ bonds: ContentBond[] }>('/content/bonds', undefined, 15000)).then(
    (d) => (d && Array.isArray(d.bonds) ? d.bonds : null),
  );
}

export function fetchCurrencies(): Promise<ContentCurrency[] | null> {
  return unwrap(getJson<{ pairs: ContentCurrency[] }>('/content/currencies', undefined, 12000)).then(
    (d) => (d && Array.isArray(d.pairs) ? d.pairs : null),
  );
}

export function fetchCommodities(): Promise<ContentCommodity[] | null> {
  return unwrap(getJson<{ commodities: ContentCommodity[] }>('/content/commodities', undefined, 12000)).then(
    (d) => (d && Array.isArray(d.commodities) ? d.commodities : null),
  );
}

export function fetchGlobalMarkets(): Promise<ContentGlobalMarket[] | null> {
  return unwrap(getJson<{ markets: ContentGlobalMarket[] }>('/content/global-markets', undefined, 15000)).then(
    (d) => (d && Array.isArray(d.markets) ? d.markets : null),
  );
}

export function fetchSectors(): Promise<ContentSector[] | null> {
  return unwrap(getJson<{ sectors: ContentSector[] }>('/content/sectors', undefined, 15000)).then(
    (d) => (d && Array.isArray(d.sectors) ? d.sectors : null),
  );
}

export function fetchNews(limit = 16, category = ''): Promise<ContentNews[] | null> {
  return unwrap(getJson<{ news: ContentNews[] }>('/content/news', { limit, category }, 15000)).then(
    (d) => (d && Array.isArray(d.news) ? d.news : null),
  );
}

export function fetchMarketSummary(): Promise<ContentMarketSummary | null> {
  return unwrap(getJson<ContentMarketSummary>('/content/market-summary', undefined, 25000));
}

export function fetchResearch(): Promise<{ options: ContentResearch[]; stocks: ContentResearch[] } | null> {
  return unwrap(getJson<{ options: ContentResearch[]; stocks: ContentResearch[] }>('/content/research', undefined, 25000));
}

export function fetchFiiDii(): Promise<ContentFiiDiiRow[] | null> {
  return unwrap(getJson<{ activity: ContentFiiDiiRow[] }>('/content/fii-dii', undefined, 15000)).then(
    (d) => (d && Array.isArray(d.activity) ? d.activity : null),
  );
}

export function fetchUsStocks(): Promise<{ stocks: ContentUsSector[]; sectors: string[] } | null> {
  return unwrap(getJson<{ stocks: ContentUsSector[]; sectors: string[] }>('/content/us-stocks', undefined, 25000));
}

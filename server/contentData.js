/**
 * Real market / product content for the mobile app.
 *
 * Sources (in order):
 *  - Option chain: Angel One SmartAPI when configured (handled in index.js),
 *    otherwise Groww's public NSE/BSE option-chain pages.
 *  - Mutual funds: AMFI data via api.mfapi.in (search, latest NAV, history).
 *  - IPOs / corporate bonds: Groww public product pages.
 *  - News: Yahoo Finance news search.
 *  - Commodities, global markets, sector indices, currencies, US stocks,
 *    India VIX: Yahoo Finance public chart / quoteSummary endpoints.
 *  - FII / DII cash activity: NSE public API (cookie handshake).
 *
 * Everything is cached in-process (see `cached`) so serverless invocations
 * stay fast and do not hammer upstream sources. No numbers are generated or
 * hardcoded here.
 */
import { fetchYahooInstruments } from './marketData.js';

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36';

const cacheStore = (globalThis.__angeloneContentCache ??= { values: new Map(), inflight: new Map() });

function cacheGet(key) {
  return cacheStore.values.get(key) || null;
}

async function cached(key, ttlMs, loader) {
  const hit = cacheGet(key);
  if (hit && Date.now() - hit.at < ttlMs) return hit.value;
  if (cacheStore.inflight.has(key)) return cacheStore.inflight.get(key);
  const p = (async () => {
    try {
      const value = await loader();
      cacheStore.values.set(key, { at: Date.now(), value });
      return value;
    } catch (e) {
      // Serve stale data if we have any; otherwise propagate the error.
      if (hit) return hit.value;
      throw e;
    }
  })().finally(() => cacheStore.inflight.delete(key));
  cacheStore.inflight.set(key, p);
  return p;
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 12000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchJson(url, options = {}, timeoutMs = 12000) {
  const res = await fetchWithTimeout(
    url,
    {
      ...options,
      headers: { 'User-Agent': UA, Accept: 'application/json,text/plain,*/*', ...(options.headers || {}) },
    },
    timeoutMs,
  );
  if (!res.ok) throw new Error(`Upstream ${res.status} for ${url}`);
  return res.json();
}

async function fetchText(url, options = {}, timeoutMs = 15000) {
  const res = await fetchWithTimeout(
    url,
    {
      ...options,
      headers: { 'User-Agent': UA, Accept: 'text/html,application/json,*/*', ...(options.headers || {}) },
    },
    timeoutMs,
  );
  if (!res.ok) throw new Error(`Upstream ${res.status} for ${url}`);
  return res.text();
}

const round2 = (n) => Math.round(Number(n) * 100) / 100;
const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};
const numOrNull = (v) => {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

/* ------------------------------- formatting ------------------------------- */

/** Format with Indian digit grouping. */
function inr(n, decimals = 2) {
  if (!Number.isFinite(Number(n))) return '--';
  const v = Number(n);
  const fixed = Math.abs(v).toFixed(decimals);
  const [ip, dp] = fixed.split('.');
  const last3 = ip.slice(-3);
  let rest = ip.slice(0, -3);
  if (rest) rest = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',';
  return `${v < 0 ? '-' : ''}${rest}${last3}${dp ? `.${dp}` : ''}`;
}

function signed(n, decimals = 2) {
  const v = Number(n);
  if (!Number.isFinite(v)) return '--';
  return `${v >= 0 ? '+' : '-'}${inr(Math.abs(v), decimals)}`;
}

function signedPct(n, decimals = 2) {
  const v = Number(n);
  if (!Number.isFinite(v)) return '--';
  return `${v >= 0 ? '+' : '-'}${Math.abs(v).toFixed(decimals)}%`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function fmtDateIST(ms) {
  const d = new Date(Number(ms) + 330 * 60000);
  if (!Number.isFinite(d.getTime())) return '—';
  return `${String(d.getUTCDate()).padStart(2, '0')} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

function fmtShortDateIST(ms) {
  const d = new Date(Number(ms) + 330 * 60000);
  if (!Number.isFinite(d.getTime())) return '—';
  return `${String(d.getUTCDate()).padStart(2, '0')} ${MONTHS[d.getUTCMonth()]}`;
}

function timeAgo(ms) {
  if (!ms) return '';
  const diff = Math.max(0, Date.now() - Number(ms));
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function initials(name) {
  const parts = String(name || '')
    .replace(/[^A-Za-z0-9 ]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return '?';
  return (parts[0][0] + (parts[1]?.[0] || parts[0][1] || '')).toUpperCase();
}

const PALETTE = ['#1565c0', '#6a3fd6', '#159a5b', '#c62828', '#e65100', '#00838f', '#283593', '#ad1457'];
function colorFor(seed) {
  let h = 7;
  for (let i = 0; i < String(seed).length; i++) h = (h * 31 + String(seed).charCodeAt(i)) % 9973;
  return PALETTE[h % PALETTE.length];
}

/* ------------------------------- Yahoo chart ------------------------------ */

const YAHOO_SYMBOL_MAP = {
  NIFTY: '^NSEI',
  NIFTY50: '^NSEI',
  'NIFTY 50': '^NSEI',
  BANKNIFTY: '^NSEBANK',
  'NIFTY BANK': '^NSEBANK',
  SENSEX: '^BSESN',
  FINNIFTY: 'NIFTY_FIN_SERVICE.NS',
  MIDCPNIFTY: 'NIFTY_MID_SELECT.NS',
  INDIAVIX: '^INDIAVIX',
};

function yahooSymbolFor(symbol) {
  const s = String(symbol || '').trim().toUpperCase();
  if (!s) return '';
  if (YAHOO_SYMBOL_MAP[s]) return YAHOO_SYMBOL_MAP[s];
  if (s.startsWith('^') || s.includes('.') || s.includes('=') || s.includes('-')) return s;
  return `${s}.NS`;
}

/** Raw Yahoo Finance chart quote for any Yahoo ticker (indices, futures, FX, US). */
export async function yahooChartQuote(yahooSymbol, { range = '1d', interval = '1d' } = {}) {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
    yahooSymbol,
  )}?interval=${interval}&range=${range}`;
  const data = await fetchJson(url);
  const result = data?.chart?.result?.[0];
  const m = result?.meta;
  if (!m) throw new Error(`No Yahoo chart data for ${yahooSymbol}`);
  const price = num(m.regularMarketPrice ?? m.chartPreviousClose);
  if (!(price > 0)) throw new Error(`Invalid Yahoo price for ${yahooSymbol}`);
  const prev = num(m.chartPreviousClose ?? m.previousClose ?? price);
  const change = price - prev;
  return {
    source: 'yahoo_finance',
    symbol: m.symbol || yahooSymbol,
    name: m.longName || m.shortName || yahooSymbol,
    shortName: m.shortName || m.longName || yahooSymbol,
    ltp: price,
    close: prev,
    change,
    change_pct: prev ? (change / prev) * 100 : 0,
    open: num(m.regularMarketOpen ?? prev),
    high: num(m.regularMarketDayHigh ?? price),
    low: num(m.regularMarketDayLow ?? price),
    volume: num(m.regularMarketVolume),
    high52: m.fiftyTwoWeekHigh ?? null,
    low52: m.fiftyTwoWeekLow ?? null,
    currency: m.currency || '',
    exchange: m.fullExchangeName || m.exchangeName || '',
    instrumentType: m.instrumentType || '',
    timestamp: m.regularMarketTime ? new Date(m.regularMarketTime * 1000).toISOString() : new Date().toISOString(),
  };
}

async function mapLimit(list, limit, fn) {
  const out = new Array(list.length);
  let idx = 0;
  const workers = Array.from({ length: Math.min(limit, list.length) }, async () => {
    while (idx < list.length) {
      const i = idx++;
      out[i] = await fn(list[i], i);
    }
  });
  await Promise.all(workers);
  return out;
}

async function yahooQuotes(symbols) {
  const settled = await mapLimit(symbols, 6, async (sym) => {
    try {
      return { sym, q: await yahooChartQuote(sym) };
    } catch {
      return null;
    }
  });
  return settled.filter(Boolean);
}

/* ------------------------- Groww public SSR pages ------------------------- */

async function growwNextData(url) {
  const html = await fetchText(url, {}, 20000);
  const m = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if (!m) throw new Error(`Groww page has no embedded data: ${url}`);
  const parsed = JSON.parse(m[1]);
  return parsed?.props?.pageProps || {};
}

/* ------------------------------ option chain ------------------------------ */

const OPTION_SLUGS = {
  NIFTY: 'nifty',
  BANKNIFTY: 'nifty-bank',
  SENSEX: 'sp-bse-sensex',
  MIDCPNIFTY: 'nifty-midcap-select',
  FINNIFTY: 'finnifty',
};

const OPTION_INDEX_META = {
  NIFTY: { name: 'NIFTY 50', exchange: 'NSE', step: 50 },
  BANKNIFTY: { name: 'NIFTY BANK', exchange: 'NSE', step: 100 },
  SENSEX: { name: 'SENSEX', exchange: 'BSE', step: 100 },
  MIDCPNIFTY: { name: 'NIFTY MID SELECT', exchange: 'NSE', step: 25 },
  FINNIFTY: { name: 'NIFTY FIN SERVICE', exchange: 'NSE', step: 50 },
};

export async function getPublicOptionChain(symbolInput, expiryInput) {
  const symbol = String(symbolInput || 'NIFTY').trim().toUpperCase();
  const slug = OPTION_SLUGS[symbol];
  if (!slug) throw new Error(`Option chain is not available for ${symbolInput}`);
  const expiry = expiryInput ? String(expiryInput).trim() : '';
  const key = `oc:${symbol}:${expiry || 'current'}`;

  return cached(key, 20_000, async () => {
    const query = /^\d{4}-\d{2}-\d{2}$/.test(expiry) ? `?expiry=${encodeURIComponent(expiry)}` : '';
    const pp = await growwNextData(`https://groww.in/options/${slug}${query}`);
    const data = pp?.data || {};
    const oc = data.optionChain;
    const company = data.company || {};
    if (!oc || !Array.isArray(oc.optionContracts) || !oc.optionContracts.length) {
      throw new Error(`No option contracts available for ${symbol}${expiry ? ` (${expiry})` : ''}`);
    }
    const agg = oc.aggregatedDetails || {};
    const live = company.liveData || {};
    const currentExpiry = agg.currentExpiry || expiry || '';
    const expiries = Array.isArray(agg.expiryDates) ? agg.expiryDates : currentExpiry ? [currentExpiry] : [];

    // Groww encodes strikePrice in paise (1200000 -> 12000).
    const contracts = oc.optionContracts
      .map((c) => {
        const raw = num(c.strikePrice);
        const strike = raw >= 100000 ? raw / 100 : raw;
        return { strike, c };
      })
      .filter((r) => r.strike > 0)
      .sort((a, b) => a.strike - b.strike);

    const spot = num(live.ltp);
    const spotChange = num(live.dayChange);
    const spotChangePct = num(live.dayChangePerc);

    let atmStrike = contracts[0]?.strike || 0;
    if (spot > 0) {
      let best = Infinity;
      for (const r of contracts) {
        const d = Math.abs(r.strike - spot);
        if (d < best) {
          best = d;
          atmStrike = r.strike;
        }
      }
    } else {
      // No underlying live price on the page - fall back to the central contract.
      atmStrike = contracts[Math.floor(contracts.length / 2)]?.strike || 0;
    }
    const atmIdx = contracts.findIndex((r) => r.strike === atmStrike);

    const toLeg = (leg, type) => {
      const ld = leg?.liveData || {};
      const g = leg?.greeks || {};
      const ltp = num(ld.ltp);
      const close = num(ld.close);
      const change = ld.dayChange !== undefined && ld.dayChange !== null ? num(ld.dayChange) : ltp - close;
      const changePct = ld.dayChangePerc !== undefined && ld.dayChangePerc !== null ? num(ld.dayChangePerc) : close ? (change / close) * 100 : 0;
      return {
        token: String(leg?.token || ''),
        tradingSymbol: leg?.growwContractId || leg?.displayName || `${symbol}${type}`,
        ltp,
        close,
        change: round2(change),
        changePct: round2(changePct),
        oi: num(ld.oi),
        prevOi: num(ld.prevOI),
        volume: num(ld.volume),
        iv: g.iv ?? null,
        delta: g.delta ?? null,
        gamma: g.gamma ?? null,
        theta: g.theta ?? null,
        vega: g.vega ?? null,
      };
    };

    const lo = Math.max(0, atmIdx - 12);
    const hi = Math.min(contracts.length - 1, atmIdx + 12);
    const rows = contracts.slice(lo, hi + 1).map(({ strike, c }) => ({
      strike,
      ce: toLeg(c.ce, 'CE'),
      pe: toLeg(c.pe, 'PE'),
    }));

    const greeksAvailable = rows.some(
      (r) =>
        [r.ce, r.pe].some((l) => [l.iv, l.delta, l.gamma, l.theta, l.vega].some((v) => v !== null && v !== undefined)),
    );

    return {
      source: 'groww',
      readOnly: true,
      symbol,
      name: company.name || OPTION_INDEX_META[symbol]?.name || symbol,
      exchange: company.exchange || OPTION_INDEX_META[symbol]?.exchange || 'NSE',
      expiry: currentExpiry,
      expiries,
      lot: num(agg.lotSize),
      freezeQty: num(agg.freezeQty),
      atmStrike,
      spot: spot || (contracts.length ? num(company.liveData?.close) : 0),
      spotChange,
      spotChangePct,
      rows,
      greeksAvailable,
      ts: new Date().toISOString(),
    };
  });
}

/* ------------------------------ mutual funds ------------------------------ */

function parseMfDate(s) {
  const m = /^(\d{2})-(\d{2})-(\d{4})$/.exec(String(s || ''));
  if (!m) return NaN;
  return Date.UTC(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
}

function annualisedReturn(history, years) {
  if (!Array.isArray(history) || history.length < 2) return null;
  const latest = history[0];
  const latestNav = num(latest?.nav);
  if (!(latestNav > 0)) return null;
  const latestMs = parseMfDate(latest.date);
  const targetMs = latestMs - years * 365.25 * 86400000;
  // History is newest-first. Pick the entry closest to (and not after) the target date.
  let pick = null;
  for (const row of history) {
    const ms = parseMfDate(row.date);
    if (!Number.isFinite(ms)) continue;
    if (ms <= targetMs) {
      pick = row;
      break;
    }
    pick = row; // keep moving to older entries until we cross the target
  }
  if (!pick || pick === latest) return null;
  const pastMs = parseMfDate(pick.date);
  if (!Number.isFinite(pastMs) || pastMs > targetMs + 45 * 86400000) return null;
  const pastNav = num(pick.nav);
  if (!(pastNav > 0)) return null;
  const actualYears = (latestMs - pastMs) / (365.25 * 86400000);
  if (actualYears < years * 0.6) return null;
  return (Math.pow(latestNav / pastNav, 1 / actualYears) - 1) * 100;
}

function classifyFundName(fullName, meta = {}) {
  const name = String(meta.scheme_name || fullName || '').trim();
  const cat = String(meta.scheme_category || '').replace(/^Equity Scheme\s*-\s*/i, '').replace(/^Debt Scheme\s*-\s*/i, 'Debt - ').trim();
  const kind = /direct/i.test(name) ? 'Direct' : 'Regular';
  const option = /growth/i.test(name) ? 'Growth' : /idcw|dividend/i.test(name) ? 'IDCW' : 'Growth';
  return { category: `${cat || 'Mutual Fund'} • ${kind} • ${option}`, kind, option, planCategory: cat };
}

async function loadFund(code, ttlMs = 6 * 3600 * 1000) {
  return cached(`mf:${code}`, ttlMs, async () => {
    const [latest, history] = await Promise.all([
      fetchJson(`https://api.mfapi.in/mf/${code}/latest`),
      fetchJson(`https://api.mfapi.in/mf/${code}`).catch(() => null),
    ]);
    const meta = latest?.meta || {};
    const row = (latest?.data || [])[0] || {};
    const hist = history?.data || [];
    const nav = num(row.nav);
    const r1 = annualisedReturn(hist, 1);
    const r3 = annualisedReturn(hist, 3);
    const r5 = annualisedReturn(hist, 5);
    const { category, kind, option, planCategory } = classifyFundName(meta.scheme_name, meta);
    const returns = r3 ?? r1 ?? r5;
    return {
      code: Number(code),
      name: meta.scheme_name || `Scheme ${code}`,
      fundHouse: meta.fund_house || '',
      category,
      plan: `${kind} • ${option}`,
      planCategory,
      schemeType: meta.scheme_type || '',
      isin: meta.isin_growth || null,
      nav,
      navText: nav > 0 ? `₹${inr(nav, 2)}` : '—',
      navDate: row.date || '—',
      returns: returns === null ? '—' : `${returns.toFixed(1)}%`,
      return1y: r1,
      return3y: r3,
      return5y: r5,
      returnsText: {
        y1: r1 === null ? '—' : `${r1.toFixed(1)}%`,
        y3: r3 === null ? '—' : `${r3.toFixed(1)}%`,
        y5: r5 === null ? '—' : `${r5.toFixed(1)}%`,
      },
      minSip: '—',
      investors: `NAV ${nav > 0 ? `₹${inr(nav, 2)}` : '—'} • ${row.date || '—'}`,
      source: 'amfi_mfapi',
    };
  });
}

export async function getMutualFunds({ q = '', limit = 8, sort = '' } = {}) {
  const lim = Math.min(Math.max(Number(limit) || 8, 1), 24);
  const term = String(q || '').trim();
  const key = `mfs:${term.toLowerCase()}:${lim}:${sort}`;
  return cached(key, term ? 60 * 60 * 1000 : 6 * 3600 * 1000, async () => {
    let schemes;
    if (term) {
      const found = await fetchJson(`https://api.mfapi.in/mf/search?q=${encodeURIComponent(term)}`);
      // Prefer Direct Growth plans when multiple options share a scheme name.
      const list = Array.isArray(found) ? found : [];
      const sorted = [...list].sort((a, b) => {
        const score = (x) => (/direct/i.test(x.schemeName) ? 2 : 0) + (/growth/i.test(x.schemeName) ? 2 : 0);
        return score(b) - score(a);
      });
      schemes = sorted.slice(0, lim);
    } else {
      // No query: use a live AMFI search seed list so the default list is not hardcoded.
      const seeds = ['HDFC Mid Cap Fund', 'Nippon India Small Cap Fund', 'ICICI Prudential Bluechip Fund', 'SBI Contra Fund', 'Quant Small Cap Fund', 'Parag Parikh Flexi Cap Fund', 'Mirae Asset Large Cap Fund', 'Kotak Emerging Equity Fund'];
      const results = [];
      for (const s of seeds) {
        try {
          const found = await fetchJson(`https://api.mfapi.in/mf/search?q=${encodeURIComponent(s)}`);
          const list = Array.isArray(found) ? found : [];
          const pick =
            list.find((x) => /direct/i.test(x.schemeName) && /growth/i.test(x.schemeName)) || list[0];
          if (pick) results.push(pick);
        } catch {
          // skip missing scheme
        }
        if (results.length >= lim) break;
      }
      schemes = results;
    }
    if (!schemes.length) throw new Error('No mutual funds matched the query');
    const funds = await mapLimit(schemes, 3, async (s) => {
      try {
        return await loadFund(s.schemeCode);
      } catch {
        return {
          code: s.schemeCode,
          name: s.schemeName,
          category: classifyFundName(s.schemeName).category,
          nav: 0,
          navText: '—',
          navDate: '—',
          returns: '—',
          return1y: null,
          return3y: null,
          return5y: null,
          returnsText: { y1: '—', y3: '—', y5: '—' },
          minSip: '—',
          investors: 'NAV —',
          source: 'amfi_mfapi',
        };
      }
    });
    if (sort === '3y' || sort === 'returns') {
      funds.sort((a, b) => (b.return3y ?? b.return1y ?? -Infinity) - (a.return3y ?? a.return1y ?? -Infinity));
    }
    return funds;
  });
}

export async function getMutualFundDetail(code) {
  const n = Number(String(code).replace(/[^0-9]/g, ''));
  if (!n) throw new Error('A valid AMFI scheme code is required');
  return loadFund(n);
}

/* ---------------------------------- ETFs ---------------------------------- */

/** Groww's published CAGR (%) converted to an absolute return (%) over `years`. */
function absoluteFromCagr(cagr, years) {
  const r = numOrNull(cagr);
  if (r === null) return null;
  const y = Number(years);
  if (!Number.isFinite(y) || y <= 0) return r;
  const value = Math.pow(1 + r / 100, y) - 1;
  return Number.isFinite(value) ? value * 100 : null;
}

function slugifyFundTitle(title) {
  return String(title || '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * ETF fundamentals + peer comparison from Groww's public ETF / mutual-fund
 * pages. Every number is sourced from the page or derived mathematically from
 * the published CAGR and launch date (absolute returns). Missing values stay
 * null so the app can show an honest unavailable state.
 */
export async function getEtfDetail(symbolInput) {
  const sym = String(symbolInput || '').trim().toUpperCase().replace(/\.(NS|BO)$/, '');
  if (!sym) throw new Error('ETF symbol is required');
  return cached(`etf:${sym}`, 10 * 60 * 1000, async () => {
    const search = await fetchJson(
      `https://groww.in/v1/api/search/v3/query/global/st_query?query=${encodeURIComponent(sym)}`,
      { headers: { Referer: 'https://groww.in/' } },
    );
    const rows = Array.isArray(search?.data?.content) ? search.data.content : [];
    const hit =
      rows.find((r) => r?.entity_type === 'ETF' && String(r?.nse_scrip_code || '').toUpperCase() === sym) ||
      rows.find((r) => r?.entity_type === 'ETF');
    if (!hit || !hit.search_id) throw new Error(`ETF fundamentals not found for ${sym}`);
    if (String(hit.nse_scrip_code || '').toUpperCase() !== sym && hit.entity_type !== 'ETF') {
      throw new Error(`ETF fundamentals not found for ${sym}`);
    }

    const mfSlug = slugifyFundTitle(hit.title);
    const [etfRes, mfRes] = await Promise.allSettled([
      growwNextData(`https://groww.in/etfs/${hit.search_id}`),
      mfSlug
        ? growwNextData(`https://groww.in/mutual-funds/${mfSlug}`)
        : Promise.reject(new Error('No mutual-fund slug')),
    ]);
    if (etfRes.status !== 'fulfilled' || !etfRes.value?.etfData) {
      throw new Error(`ETF page unavailable for ${sym}`);
    }
    const pp = etfRes.value;
    const mf = mfRes.status === 'fulfilled' ? mfRes.value?.mfServerSideData || null : null;

    const header = pp.etfData?.header || {};
    const liveMap = pp.livePriceData && typeof pp.livePriceData === 'object' ? pp.livePriceData : {};
    const live = liveMap[header.nseScriptCode] || liveMap[header.bseScriptCode] || liveMap[sym] || null;
    const fund = pp.fundamentalsData || {};
    const info = pp.etfInfoData || {};
    const cat = pp.categoryReturnsData || {};
    const perfMap = pp.performanceData?.exchangePricePerformancesMap || {};
    const perf = perfMap.NSE || perfMap.BSE || null;
    const mfStats = Array.isArray(mf?.return_stats) ? mf.return_stats[0] || {} : {};
    const companyHeaders = pp.companyHeadersByIsin || {};
    const rawPeers = Array.isArray(pp.etfPeersData?.peers) ? pp.etfPeersData.peers : [];

    const foundationDate = info.foundationDate || null;
    const foundedDate = foundationDate ? new Date(`${foundationDate}T00:00:00Z`) : null;
    const validFounded = foundedDate && Number.isFinite(foundedDate.getTime()) ? foundedDate : null;
    const years = validFounded ? Math.max(0.5, (Date.now() - validFounded.getTime()) / (365.25 * 86400000)) : null;
    const foundedIn = validFounded ? validFounded.getUTCFullYear() : null;
    const launchLabel = validFounded ? `${MONTHS[validFounded.getUTCMonth()]} ${foundedIn}` : null;

    const abs1 = absoluteFromCagr(cat.return1Y, 1);
    const abs3 = absoluteFromCagr(cat.return3Y, 3);
    const abs5 = absoluteFromCagr(cat.return5Y, 5);
    const absAll = absoluteFromCagr(cat.returnAll, years);
    const catAbs1 = absoluteFromCagr(cat.categoryReturn1Y, 1);
    const catAbs3 = absoluteFromCagr(cat.categoryReturn3Y, 3);
    const catAbs5 = absoluteFromCagr(cat.categoryReturn5Y, 5);
    const catAbsAll = absoluteFromCagr(cat.categoryReturnAll, years);

    const peers = rawPeers
      .map((p) => {
        const h = companyHeaders[p?.isin] || {};
        const lp = liveMap[h.nseScriptCode] || liveMap[h.bseScriptCode] || null;
        return {
          symbol: h.nseScriptCode || '',
          name: h.displayName || h.shortName || '',
          logoUrl: h.logoUrl || null,
          exchange: h.isNseTradable === false ? 'BSE' : 'NSE',
          ltp: numOrNull(lp?.ltp),
          change: numOrNull(lp?.dayChange),
          changePct: numOrNull(lp?.dayChangePerc),
          return1Y: numOrNull(p?.return1Y),
          isin: p?.isin || null,
          searchId: h.searchId || p?.searchId || null,
        };
      })
      .filter((p) => p.symbol);

    const suggestedReturn =
      numOrNull(mfStats.return10y) ??
      numOrNull(mfStats.return5y) ??
      numOrNull(cat.return5Y) ??
      numOrNull(cat.return3Y) ??
      numOrNull(cat.returnAll);

    return {
      source: 'groww',
      symbol: sym,
      exchange: 'NSE',
      header: {
        symbol: sym,
        name: header.displayName || hit.title || sym,
        logoUrl: header.logoUrl || null,
        isin: header.isin || fund.isin || null,
        exchange: 'NSE',
        industry: header.industryName || null,
      },
      live: {
        ltp: numOrNull(live?.ltp),
        open: numOrNull(live?.open),
        high: numOrNull(live?.high),
        low: numOrNull(live?.low),
        prevClose: numOrNull(live?.close),
        change: numOrNull(live?.dayChange),
        changePct: numOrNull(live?.dayChangePerc),
        volume: numOrNull(live?.volume),
        vwap: numOrNull(live?.vwapPrice),
        upperCircuit: numOrNull(live?.highPriceRange),
        lowerCircuit: numOrNull(live?.lowPriceRange),
        week52High: numOrNull(live?.yearHighPrice ?? perf?.week52High),
        week52Low: numOrNull(live?.yearLowPrice ?? perf?.week52Low),
        totalBuyQty: numOrNull(live?.totalBuyQty),
        totalSellQty: numOrNull(live?.totalSellQty),
        marketCapCr: numOrNull(perf?.marketCap),
        allTimeHigh: numOrNull(perf?.allTimeHigh),
        allTimeLow: numOrNull(perf?.allTimeLow),
        asOf: Number(live?.tsInMillis) > 1e12 ? new Date(Number(live.tsInMillis)).toISOString() : null,
      },
      returns: {
        sinceLaunchPct: absAll,
        launchLabel,
        cagr: {
          y1: numOrNull(cat.return1Y),
          y3: numOrNull(cat.return3Y),
          y5: numOrNull(cat.return5Y),
          all: numOrNull(cat.returnAll),
        },
        absolute: { y1: abs1, y3: abs3, y5: abs5, all: absAll },
        suggestedReturn,
      },
      about: {
        name: header.displayName || hit.title || sym,
        amc: info.amc || mf?.fund_house || null,
        aumCrores: numOrNull(fund.aumInCrores ?? mf?.aum),
        totalStocks: numOrNull(info.totalUnderlyingStocks),
        foundedIn,
        foundationDate,
        risk: mfStats.risk || null,
        manager:
          (Array.isArray(info.fundManagers) ? info.fundManagers.filter(Boolean).join(', ') : '') ||
          mf?.fund_manager ||
          null,
        category: info.category || mf?.category || null,
        benchmark: info.benchmarkIndex || mf?.benchmark_name || null,
        description: info.description || null,
        isin: header.isin || fund.isin || null,
        logoUrl: header.logoUrl || null,
      },
      keyMetrics: {
        expenseRatio: numOrNull(fund.expenseRatio ?? mf?.expense_ratio),
        inav: numOrNull(fund.nav),
        peRatio: numOrNull(fund.peRatio),
        pbRatio: numOrNull(fund.pbRatio),
        trackingError: numOrNull(fund.trackingError),
      },
      benchmarking: {
        columns: ['1Y', '3Y', '5Y', 'All'],
        rows: [
          {
            key: 'etf',
            label: sym,
            kind: 'return',
            y1: abs1,
            y3: abs3,
            y5: abs5,
            all: absAll,
          },
          {
            key: 'category',
            label: 'Category Average',
            kind: 'return',
            y1: catAbs1,
            y3: catAbs3,
            y5: catAbs5,
            all: catAbsAll,
          },
          {
            key: 'rank',
            label: 'Rank in Category',
            kind: 'rank',
            y1: numOrNull(cat.rank1Y) ?? numOrNull(mfStats.rank1yr),
            y3: numOrNull(cat.rank3Y) ?? numOrNull(mfStats.rank3yr),
            y5: numOrNull(cat.rank5Y) ?? numOrNull(mfStats.rank5yr),
            all: numOrNull(cat.rankAll) ?? null,
          },
        ],
      },
      peers,
      ts: new Date().toISOString(),
    };
  });
}

/* ---------------------------------- IPOs ---------------------------------- */

function mapIpoRow(row, status) {
  const cats = Array.isArray(row.categories) ? row.categories : [];
  const firstCat = cats[0] || {};
  const minPrice = row.minPrice ?? firstCat.minPrice;
  const maxPrice = row.maxPrice ?? firstCat.maxPrice;
  const issuePrice = row.issuePrice;
  const priceBand =
    minPrice && maxPrice
      ? `₹${inr(minPrice, 0)} - ₹${inr(maxPrice, 0)}`
      : issuePrice
      ? `₹${inr(issuePrice, 0)}`
      : '—';
  const lotSize = firstCat.lotSize ?? row.lotSize;
  const startMs = row.bidStartTimestamp ?? (row.openingDate ? Date.parse(`${row.openingDate}T00:00:00+05:30`) : null);
  const endMs = row.bidEndTimestamp ?? (row.closingDate ? Date.parse(`${row.closingDate}T00:00:00+05:30`) : null);
  const dates =
    startMs && endMs ? `${fmtShortDateIST(startMs)} - ${fmtDateIST(endMs)}` : endMs ? fmtDateIST(endMs) : startMs ? `Opens ${fmtDateIST(startMs)}` : 'Dates to be announced';
  let closing = 'Dates to be announced';
  if (status === 'Open' && endMs) {
    const days = Math.ceil((endMs - Date.now()) / 86400000);
    closing = days <= 0 ? 'Closing today' : days === 1 ? 'Closing tomorrow' : `Closes in ${days} days`;
  } else if (status === 'Upcoming' && startMs) {
    const days = Math.ceil((startMs - Date.now()) / 86400000);
    closing = days <= 0 ? 'Opening today' : `Opens in ${days} days`;
  } else if (status === 'Closed') {
    closing = row.isListed ? 'Listed' : `Closed ${row.closingDate ? fmtShortDateIST(Date.parse(`${row.closingDate}T00:00:00+05:30`)) : ''}`.trim();
  }
  const sub = row.overallSubscription;
  return {
    id: row.searchId || row.symbol || row.companyName,
    symbol: row.symbol || '',
    name: row.companyName || row.symbol || '',
    shortName: row.companyName || row.symbol || '',
    tag: row.isSme ? 'SME' : 'MAINBOARD',
    status,
    priceBand,
    lot: lotSize ? `${inr(lotSize, 0)} Shares` : '—',
    ipoQty: lotSize ? `${inr(lotSize, 0)} Shares` : '—',
    issueSize: row.issueSize ? `₹${inr(row.issueSize, 0)} Cr` : '—',
    dates,
    subscription: sub !== undefined && sub !== null ? `${Number(sub).toFixed(2)}x` : '—',
    sub: `Subscribed : ${sub !== undefined && sub !== null ? `${Number(sub).toFixed(2)}x` : '—'}`,
    closing,
    logo: initials(row.companyName || row.symbol),
    logoUrl: row.logoUrl || null,
    bg: '#f2f2f2',
    fg: colorFor(row.companyName || row.symbol),
    about: '',
    revenue: '—',
    pat: '—',
    isin: row.isin || null,
    searchId: row.searchId || null,
    bidStartTimestamp: startMs || null,
    bidEndTimestamp: endMs || null,
    listingPrice: row.listingPrice ?? null,
    listingTimestamp: row.listingTimestamp ?? null,
    openingDate: row.openingDate || null,
    closingDate: row.closingDate || null,
    allotmentDate: row.allotmentDate || null,
    source: 'groww',
  };
}

export async function getIpos() {
  return cached('ipos', 10 * 60 * 1000, async () => {
    const pp = await growwNextData('https://groww.in/ipo');
    const open = (pp.openDataList || []).map((r) => mapIpoRow(r, 'Open'));
    const upcoming = (pp.upcomingDataList || []).map((r) => mapIpoRow(r, 'Upcoming'));
    const closed = (pp.closedDataList || []).slice(0, 20).map((r) => mapIpoRow(r, 'Closed'));
    const ipos = [...open, ...upcoming, ...closed];
    if (!ipos.length) throw new Error('No IPO data available');
    return { source: 'groww', ipos, counts: { open: open.length, upcoming: upcoming.length, closed: closed.length }, ts: new Date().toISOString() };
  });
}

/* ---------------------------------- bonds --------------------------------- */

function ratingTone(rating) {
  const r = String(rating || '').toUpperCase();
  if (r.startsWith('AAA')) return 'green';
  if (r.startsWith('AA')) return 'gold';
  if (r.startsWith('A')) return 'blue';
  return 'grey';
}

function payoutFreq(payout) {
  const p = String(payout || '').toLowerCase();
  if (p.includes('month')) return 12;
  if (p.includes('quarter')) return 4;
  if (p.includes('half')) return 2;
  if (p.includes('annual') || p.includes('year')) return 1;
  return 1;
}

function tenureYears(tenure) {
  const s = String(tenure || '').toLowerCase();
  const m = /([\d.]+)\s*(year|month|day)/.exec(s);
  if (!m) return 0;
  const v = Number(m[1]);
  if (m[2].startsWith('year')) return v;
  if (m[2].startsWith('month')) return v / 12;
  return v / 365;
}

export async function getBonds() {
  return cached('bonds', 30 * 60 * 1000, async () => {
    const pp = await growwNextData('https://groww.in/bonds');
    const lists = [];
    for (const k of ['popularData', 'openData']) {
      const arr = pp?.[k]?.dataList;
      if (Array.isArray(arr)) lists.push(...arr);
    }
    const seen = new Set();
    const bonds = [];
    for (const row of lists) {
      const id = row.isin || row.searchId;
      if (!id || seen.has(id)) continue;
      seen.add(id);
      const ytm = num(row.yieldPercentage);
      const min = num(row.minInvestmentAmount);
      const years = tenureYears(row.tenure);
      const tags = [];
      if (ytm >= 9) tags.push('High Returns');
      if (min > 0 && min < 10000) tags.push('Under ₹10,000');
      if (years > 0 && years <= 2) tags.push('Short-Term');
      bonds.push({
        id,
        name: row.companyName || id,
        issuer: row.companyName || id,
        rating: row.rating || '—',
        ratingTone: ratingTone(row.rating),
        ytm,
        min,
        face: min,
        maturity: row.tenure || '—',
        tenure: row.tenure || '—',
        years,
        payout: row.payoutType || '—',
        freq: payoutFreq(row.payoutType),
        tags,
        secured: false,
        type: 'Bond',
        bondScore: row.bondScore ?? null,
        logoUrl: row.logoUrl || null,
        isin: row.isin || null,
        source: 'groww',
      });
    }
    if (!bonds.length) throw new Error('No bond listings available');
    bonds.sort((a, b) => b.ytm - a.ytm);
    return { source: 'groww', bonds, ts: new Date().toISOString() };
  });
}

/* -------------------------------- currencies ------------------------------- */

const CURRENCY_DEFS = [
  { pair: 'USDINR', yahoo: 'USDINR=X', name: 'US Dollar / Indian Rupee', lot: '1,000 USD', flag: '🇺🇸' },
  { pair: 'EURINR', yahoo: 'EURINR=X', name: 'Euro / Indian Rupee', lot: '1,000 EUR', flag: '🇪🇺' },
  { pair: 'GBPINR', yahoo: 'GBPINR=X', name: 'British Pound / Indian Rupee', lot: '1,000 GBP', flag: '🇬🇧' },
  { pair: 'JPYINR', yahoo: 'JPYINR=X', name: 'Japanese Yen / Indian Rupee', lot: '1,000 JPY', flag: '🇯🇵' },
  { pair: 'AEDINR', yahoo: 'AEDINR=X', name: 'UAE Dirham / Indian Rupee', lot: '1,000 AED', flag: '🇦🇪' },
];

export async function getCurrencies() {
  return cached('currencies', 25_000, async () => {
    const rows = await yahooQuotes(CURRENCY_DEFS.map((d) => d.yahoo));
    const bySym = new Map(rows.map((r) => [r.sym, r.q]));
    const pairs = [];
    for (const d of CURRENCY_DEFS) {
      const q = bySym.get(d.yahoo);
      if (!q) continue;
      const up = q.change >= 0;
      pairs.push({
        pair: d.pair,
        name: d.name,
        ltp: round2(q.ltp),
        change: `${signed(q.change)} (${signedPct(q.change_pct)})`,
        changeValue: round2(q.change),
        changePct: round2(q.change_pct),
        up,
        expiry: '—',
        lot: d.lot,
        margin: '—',
        flag: d.flag,
        source: 'yahoo_finance',
      });
    }
    if (!pairs.length) throw new Error('Currency quotes unavailable');
    return { source: 'yahoo_finance', pairs, ts: new Date().toISOString() };
  });
}

/* ------------------------------- commodities ------------------------------ */

const COMMODITY_DEFS = [
  { key: 'crude', yahoo: 'CL=F', name: 'Crude Oil (WTI)', exchange: 'NYMEX', icon: '🛢️' },
  { key: 'gold', yahoo: 'GC=F', name: 'Gold', exchange: 'COMEX', icon: '🥇' },
  { key: 'silver', yahoo: 'SI=F', name: 'Silver', exchange: 'COMEX', icon: '🥈' },
  { key: 'natgas', yahoo: 'NG=F', name: 'Natural Gas', exchange: 'NYMEX', icon: '🔥' },
  { key: 'copper', yahoo: 'HG=F', name: 'Copper', exchange: 'COMEX', icon: '🪙' },
];

export async function getCommodities() {
  return cached('commodities', 25_000, async () => {
    const rows = await yahooQuotes(COMMODITY_DEFS.map((d) => d.yahoo));
    const bySym = new Map(rows.map((r) => [r.sym, r.q]));
    const items = [];
    for (const d of COMMODITY_DEFS) {
      const q = bySym.get(d.yahoo);
      if (!q) continue;
      const up = q.change >= 0;
      items.push({
        key: d.key,
        symbol: d.yahoo,
        name: d.name,
        exchange: d.exchange,
        ltp: round2(q.ltp),
        currency: q.currency || 'USD',
        price: `$${inr(q.ltp, 2)}`,
        change: `${q.change >= 0 ? '+$' : '-$'}${inr(Math.abs(q.change), 2)} (${signedPct(q.change_pct)})`,
        changePct: round2(q.change_pct),
        up,
        icon: d.icon,
        footer: q.shortName || d.exchange,
        source: 'yahoo_finance',
      });
    }
    if (!items.length) throw new Error('Commodity quotes unavailable');
    return { source: 'yahoo_finance', commodities: items, ts: new Date().toISOString() };
  });
}

/* ----------------------------- global markets ----------------------------- */

const GLOBAL_DEFS = [
  { symbol: '^GSPC', name: 'S&P 500' },
  { symbol: '^DJI', name: 'Dow Jones' },
  { symbol: '^IXIC', name: 'Nasdaq' },
  { symbol: '^N225', name: 'Nikkei 225' },
  { symbol: '^HSI', name: 'Hang Seng' },
  { symbol: '^FTSE', name: 'FTSE 100' },
  { symbol: '^GDAXI', name: 'DAX' },
  { symbol: '^KS11', name: 'KOSPI' },
  { symbol: '^NSEI', name: 'NIFTY 50' },
  { symbol: '^BSESN', name: 'SENSEX' },
  { symbol: 'CL=F', name: 'Crude Oil (WTI)' },
  { symbol: 'GC=F', name: 'Gold' },
];

export async function getGlobalMarkets() {
  return cached('global', 30_000, async () => {
    const rows = await yahooQuotes(GLOBAL_DEFS.map((d) => d.symbol));
    const bySym = new Map(rows.map((r) => [r.sym, r.q]));
    const markets = [];
    for (const d of GLOBAL_DEFS) {
      const q = bySym.get(d.symbol);
      if (!q) continue;
      const isCommodity = d.symbol.includes('=');
      const isIndex = d.symbol.startsWith('^');
      markets.push({
        symbol: d.symbol,
        name: d.name,
        value: isCommodity ? `$${inr(q.ltp, 2)}` : inr(q.ltp, 2),
        raw: round2(q.ltp),
        change: signedPct(q.change_pct),
        changePct: round2(q.change_pct),
        up: q.change >= 0,
        kind: isCommodity ? 'Commodity' : isIndex ? 'Index' : 'Market',
        source: 'yahoo_finance',
      });
    }
    if (!markets.length) throw new Error('Global market quotes unavailable');
    return { source: 'yahoo_finance', markets, ts: new Date().toISOString() };
  });
}

/* ---------------------------- sector indices ------------------------------- */

const SECTOR_DEFS = [
  { key: 'NIFTY IT', symbol: '^CNXIT' },
  { key: 'NIFTY AUTO', symbol: '^CNXAUTO' },
  { key: 'NIFTY METAL', symbol: '^CNXMETAL' },
  { key: 'NIFTY PHARMA', symbol: '^CNXPHARMA' },
  { key: 'NIFTY FMCG', symbol: '^CNXFMCG' },
  { key: 'NIFTY REALTY', symbol: '^CNXREALTY' },
  { key: 'NIFTY ENERGY', symbol: '^CNXENERGY' },
  { key: 'NIFTY INFRA', symbol: '^CNXINFRA' },
  { key: 'NIFTY PSU BANK', symbol: '^CNXPSUBANK' },
  { key: 'NIFTY MEDIA', symbol: '^CNXMEDIA' },
  { key: 'NIFTY CONSUMPTION', symbol: '^CNXCONSUM' },
  { key: 'NIFTY FIN SERVICES', symbol: '^CNXFIN' },
  { key: 'NIFTY BANK', symbol: '^NSEBANK' },
];

export async function getSectors() {
  return cached('sectors', 30_000, async () => {
    const rows = await yahooQuotes(SECTOR_DEFS.map((d) => d.symbol));
    const bySym = new Map(rows.map((r) => [r.sym, r.q]));
    const sectors = [];
    for (const d of SECTOR_DEFS) {
      const q = bySym.get(d.symbol);
      if (!q) continue;
      sectors.push({
        key: d.key,
        name: d.key,
        symbol: d.symbol,
        value: round2(q.ltp),
        valueText: inr(q.ltp, 2),
        change: signedPct(q.change_pct),
        changePct: round2(q.change_pct),
        up: q.change >= 0,
        source: 'yahoo_finance',
      });
    }
    if (!sectors.length) throw new Error('Sector indices unavailable');
    return { source: 'yahoo_finance', sectors, ts: new Date().toISOString() };
  });
}

/* ---------------------------------- news ---------------------------------- */

const NEWS_QUERIES = ['NIFTY', 'Sensex', 'Indian stock market', 'RBI economy', 'IPO India'];

export async function getNews({ limit = 16, category = '' } = {}) {
  const lim = Math.min(Math.max(Number(limit) || 16, 1), 30);
  const cat = String(category || '').trim();
  return cached(`news:${lim}:${cat}`, 5 * 60 * 1000, async () => {
    const perQuery = cat ? [`${cat} India stock market`] : NEWS_QUERIES;
    const results = await mapLimit(perQuery, 3, async (q) => {
      try {
        const data = await fetchJson(
          `https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(q)}&quotesCount=0&newsCount=8`,
        );
        return (Array.isArray(data?.news) ? data.news : []).map((r) => ({ ...r, _q: q }));
      } catch {
        return [];
      }
    });
    const seen = new Set();
    const news = [];
    for (const row of results.flat()) {
      const title = String(row.title || '').trim();
      if (!title || seen.has(title)) continue;
      seen.add(title);
      const publishedMs = row.providerPublishTime ? Number(row.providerPublishTime) * 1000 : null;
      const lower = title.toLowerCase();
      const inferred =
        /ipo|listing|subscription/.test(lower)
          ? 'IPO'
          : /rbi|inflation|gdp|economy|rupee|policy|budget/.test(lower)
          ? 'Economy'
          : /nifty|sensex|market|stocks|dow|nasdaq/.test(lower)
          ? 'Markets'
          : 'Stocks';
      news.push({
        id: row.uuid || row.link || title,
        title,
        headline: title,
        publisher: row.publisher || 'Yahoo Finance',
        source: `${row.publisher || 'Yahoo Finance'}${publishedMs ? ` • ${timeAgo(publishedMs)}` : ''}`,
        link: row.link || '',
        publishedAt: publishedMs ? new Date(publishedMs).toISOString() : null,
        publishedMs,
        category: inferred,
        symbol: qToSymbol(row._q || ''),
        price: '—',
        change: 'Read article',
        up: true,
        thumbnail: row.thumbnail?.resolutions?.[0]?.url || null,
        sourceName: 'yahoo_finance',
      });
    }
    news.sort((a, b) => (b.publishedMs || 0) - (a.publishedMs || 0));
    const out = news.slice(0, lim);
    if (!out.length) throw new Error('No news available');
    return { source: 'yahoo_finance_news', news: out, ts: new Date().toISOString() };
  });
}

function qToSymbol(q) {
  if (/nifty/i.test(q)) return 'NIFTY';
  if (/sensex/i.test(q)) return 'SENSEX';
  if (/rbi|economy|rupee/i.test(q)) return 'RBI';
  if (/ipo/i.test(q)) return 'IPO';
  return 'MARKET';
}

/* ----------------------------- market summary ----------------------------- */

function computeMaxPain(rows) {
  if (!rows.length) return 0;
  let bestStrike = rows[0].strike;
  let bestLoss = Infinity;
  for (const target of rows) {
    let loss = 0;
    for (const r of rows) {
      // Total intrinsic payout to option holders if expiry settles at `target.strike`
      loss += r.ce.oi * Math.max(0, target.strike - r.strike);
      loss += r.pe.oi * Math.max(0, r.strike - target.strike);
    }
    if (loss < bestLoss) {
      bestLoss = loss;
      bestStrike = target.strike;
    }
  }
  return bestStrike;
}

export async function getMarketSummary() {
  return cached('summary', 25_000, async () => {
    const [oc, vix, instruments] = await Promise.all([
      getPublicOptionChain('NIFTY').catch(() => null),
      yahooChartQuote('^INDIAVIX').catch(() => null),
      cached('nifty-universe', 2 * 60 * 1000, () => fetchYahooInstruments({ limit: 50, etfLimit: 0 })).catch(() => []),
    ]);
    const stocks = Array.isArray(instruments) ? instruments : [];
    let advances = 0;
    let declines = 0;
    let unchanged = 0;
    let topGainers = [];
    let topLosers = [];
    for (const s of stocks) {
      const pct = num(s.change_pct);
      if (pct > 0.01) advances++;
      else if (pct < -0.01) declines++;
      else unchanged++;
    }
    const sorted = [...stocks].sort((a, b) => num(b.change_pct) - num(a.change_pct));
    topGainers = sorted.slice(0, 5).map((s) => ({
      symbol: s.symbol,
      name: s.name,
      ltp: round2(s.ltp),
      price: `₹${inr(s.ltp, 2)}`,
      changePct: round2(s.change_pct),
      change: `${signedPct(s.change_pct)}`,
      up: num(s.change_pct) >= 0,
    }));
    topLosers = sorted
      .slice(-5)
      .reverse()
      .map((s) => ({
        symbol: s.symbol,
        name: s.name,
        ltp: round2(s.ltp),
        price: `₹${inr(s.ltp, 2)}`,
        changePct: round2(s.change_pct),
        change: `${signedPct(s.change_pct)}`,
        up: num(s.change_pct) >= 0,
      }));

    let callOi = 0;
    let putOi = 0;
    for (const r of oc?.rows || []) {
      callOi += num(r.ce.oi);
      putOi += num(r.pe.oi);
    }
    const pcr = callOi > 0 ? putOi / callOi : null;
    const maxPain = oc?.rows?.length ? computeMaxPain(oc.rows) : null;
    const vixText = vix ? inr(vix.ltp, 2) : null;
    return {
      source: 'yahoo_finance+groww',
      ts: new Date().toISOString(),
      breadth: {
        advances,
        declines,
        unchanged,
        total: stocks.length,
        source: 'yahoo_finance_nifty50',
      },
      pcr: pcr === null ? null : round2(pcr),
      pcrText: pcr === null ? '—' : round2(pcr).toFixed(2),
      maxPain,
      maxPainText: maxPain === null ? '—' : inr(maxPain, 0),
      expiry: oc?.expiry || null,
      vix: vix ? round2(vix.ltp) : null,
      vixText,
      vixChangePct: vix ? round2(vix.change_pct) : null,
      vixChange: vix ? signedPct(vix.change_pct) : '—',
      giftNifty: null,
      topGainers,
      topLosers,
      optionChainSource: oc?.source || null,
    };
  });
}

/* --------------------------------- research -------------------------------- */

function optionResearchItem(chain, legSide) {
  const rows = chain.rows || [];
  const spot = num(chain.spot);
  const atmStrike = num(chain.atmStrike);
  // Look at contracts within 2 strikes of ATM and pick the highest OI contract.
  const nearby = rows.filter((r) => Math.abs(r.strike - atmStrike) <= (r.strike - atmStrike === 0 ? 1 : 200));
  let best = null;
  for (const r of nearby) {
    const leg = r[legSide];
    if (!leg || !(num(leg.ltp) > 0)) continue;
    const score = num(leg.oi) * 1000 + num(leg.volume);
    if (!best || score > best.score) best = { r, leg, score };
  }
  if (!best) return null;
  const expiryShort = chain.expiry ? `${fmtShortDateIST(Date.parse(`${chain.expiry}T00:00:00+05:30`))}` : '';
  const suffix = legSide === 'ce' ? 'CE' : 'PE';
  const up = num(best.leg.change) >= 0;
  return {
    id: `${chain.symbol}-${best.r.strike}-${suffix}-${chain.expiry}`,
    symbol: chain.symbol,
    underlying: chain.symbol,
    name: chain.symbol,
    contract: `${expiryShort} ${inr(best.r.strike, 0)} ${suffix}`,
    sub: `${expiryShort} ${inr(best.r.strike, 0)} ${suffix}`,
    price: `₹${inr(best.leg.ltp, 2)}`,
    ltp: round2(best.leg.ltp),
    change: `${best.leg.change >= 0 ? '+' : '-'}₹${inr(Math.abs(best.leg.change), 2)} (${signedPct(best.leg.changePct)})`,
    changePct: round2(best.leg.changePct),
    up,
    type: 'Options Call',
    optionType: suffix,
    strike: best.r.strike,
    expiry: chain.expiry,
    oi: best.leg.oi,
    oiText: `OI ${best.leg.oi >= 1e5 ? `${(best.leg.oi / 1e5).toFixed(2)}L` : best.leg.oi >= 1000 ? `${(best.leg.oi / 1000).toFixed(1)}K` : Math.round(best.leg.oi)}`,
    volume: best.leg.volume,
    iv: best.leg.iv ?? null,
    delta: best.leg.delta ?? null,
    metaLabel: 'Open Interest',
    metaValue: `OI ${best.leg.oi >= 1e5 ? `${(best.leg.oi / 1e5).toFixed(2)}L` : best.leg.oi >= 1000 ? `${(best.leg.oi / 1000).toFixed(1)}K` : Math.round(best.leg.oi)}`,
    target: `OI ${best.leg.oi >= 1e5 ? `${(best.leg.oi / 1e5).toFixed(2)}L` : best.leg.oi >= 1000 ? `${(best.leg.oi / 1000).toFixed(1)}K` : Math.round(best.leg.oi)}`,
    analyst: chain.source === 'angel_one' ? 'Angel One SmartAPI' : 'Groww live feed',
    rationale: `Live NSE/BSE option contract ${chain.symbol} ${inr(best.r.strike, 0)} ${suffix} • ${expiryShort} expiry. Spot ${inr(spot, 2)} (${signedPct(chain.spotChangePct)}). LTP ₹${inr(best.leg.ltp, 2)}, change ${signedPct(best.leg.changePct)}, OI ${Math.round(best.leg.oi)}.`,
    logo: chain.symbol.charAt(0),
    bg: colorFor(chain.symbol),
    fg: '#fff',
    source: chain.source,
  };
}

export async function getResearch() {
  return cached('research', 60_000, async () => {
    const chains = await Promise.all([
      getPublicOptionChain('NIFTY').catch(() => null),
      getPublicOptionChain('BANKNIFTY').catch(() => null),
      getPublicOptionChain('SENSEX').catch(() => null),
    ]);
    const options = [];
    const seen = new Set();
    const add = (item) => {
      if (!item || seen.has(item.id)) return;
      seen.add(item.id);
      options.push(item);
    };
    for (const chain of chains.filter(Boolean)) {
      add(optionResearchItem(chain, 'ce'));
      add(optionResearchItem(chain, 'pe'));
    }
    options.sort((a, b) => b.oi - a.oi);
    const optionsTop = options.slice(0, 6);

    let stocks = [];
    try {
      const instruments = await cached('nifty-universe', 2 * 60 * 1000, () =>
        fetchYahooInstruments({ limit: 50, etfLimit: 0 }),
      );
      const sorted = [...instruments].sort((a, b) => Math.abs(num(b.change_pct)) - Math.abs(num(a.change_pct)));
      stocks = sorted.slice(0, 5).map((s) => {
        const up = num(s.change_pct) >= 0;
        const priceText = `₹${inr(s.ltp, 2)}`;
        const changeText = `${up ? '+' : '-'}₹${inr(Math.abs(s.ltp - num(s.close)), 2)} (${signedPct(s.change_pct)})`;
        return {
          id: `stock-${s.symbol}`,
          symbol: s.symbol,
          name: s.symbol,
          underlying: s.symbol,
          contract: s.name ? `${s.name} • Cash` : 'Cash • NSE',
          sub: 'Cash • NSE',
          price: priceText,
          ltp: round2(s.ltp),
          change: changeText,
          changePct: round2(s.change_pct),
          up,
          type: 'Stock Call',
          oi: null,
          oiText: '—',
          metaLabel: 'Day move',
          metaValue: signedPct(s.change_pct),
          target: signedPct(s.change_pct),
          analyst: 'Yahoo Finance live feed',
          rationale: `${s.name || s.symbol} is trading at ${priceText} on NSE, day change ${changeText}. This card reflects the live market move, not an analyst recommendation.`,
          logo: s.symbol.charAt(0),
          bg: colorFor(s.symbol),
          fg: '#fff',
          source: 'yahoo_finance',
        };
      });
    } catch {
      stocks = [];
    }

    if (!optionsTop.length && !stocks.length) throw new Error('Research data unavailable');
    return { source: 'groww+yahoo_finance', options: optionsTop, stocks, ts: new Date().toISOString() };
  });
}

/* -------------------------------- FII / DII -------------------------------- */

/**
 * NSE publishes daily FII / DII cash provisional figures at
 * https://www.nseindia.com/api/fiidiiTradeReact behind a cookie handshake.
 * (Some hosts block this endpoint; callers get a clear error in that case.)
 */
export async function getFiiDii() {
  return cached('fiidii', 5 * 60 * 1000, async () => {
    const home = await fetchWithTimeout(
      'https://www.nseindia.com/',
      { headers: { 'User-Agent': UA, Accept: 'text/html,application/xhtml+xml' } },
      10000,
    );
    const rawCookies = typeof home.headers.getSetCookie === 'function' ? home.headers.getSetCookie() : [];
    const cookie = rawCookies.map((c) => c.split(';')[0]).join('; ');
    if (!cookie) throw new Error('NSE did not issue cookies for FII/DII data');
    const data = await fetchJson(
      'https://www.nseindia.com/api/fiidiiTradeReact',
      { headers: { Cookie: cookie, Referer: 'https://www.nseindia.com/', Accept: 'application/json' } },
      10000,
    );
    const rows = Array.isArray(data) ? data : [];
    const byDate = new Map();
    for (const r of rows) {
      const date = String(r.date || '').trim();
      if (!date) continue;
      if (!byDate.has(date)) byDate.set(date, { date });
      const g = byDate.get(date);
      const cat = String(r.category || '').toUpperCase();
      const isDii = cat.startsWith('DII');
      const buy = num(String(r.buyValue ?? '').replace(/,/g, ''));
      const sell = num(String(r.sellValue ?? '').replace(/,/g, ''));
      const net = r.netValue !== undefined ? num(String(r.netValue).replace(/,/g, '')) : buy - sell;
      const block = {
        buy: `₹${inr(buy, 2)} Cr`,
        sell: `₹${inr(sell, 2)} Cr`,
        net: `${net >= 0 ? '+' : '-'}₹${inr(Math.abs(net), 2)} Cr`,
      };
      if (isDii) Object.assign(g, { diiBuy: block.buy, diiSell: block.sell, diiNet: block.net });
      else Object.assign(g, { fiiBuy: block.buy, fiiSell: block.sell, fiiNet: block.net });
    }
    const activity = [...byDate.values()].filter((r) => r.fiiBuy || r.diiBuy);
    if (!activity.length) throw new Error('NSE returned no FII/DII rows');
    return { source: 'nse', activity, ts: new Date().toISOString() };
  });
}

/* --------------------------------- US stocks ------------------------------- */

const yahooSession = (globalThis.__angeloneYahooSession ??= { cookie: null, crumb: null, at: 0 });

async function getYahooCrumb(force = false) {
  if (!force && yahooSession.crumb && Date.now() - yahooSession.at < 30 * 60 * 1000) {
    return { cookie: yahooSession.cookie, crumb: yahooSession.crumb };
  }
  const res = await fetchWithTimeout(
    'https://fc.yahoo.com',
    { headers: { 'User-Agent': UA, Accept: 'text/html,application/json,*/*' } },
    10000,
  );
  const raw = typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : [];
  const cookie = raw.map((c) => c.split(';')[0]).join('; ');
  const crumbRes = await fetchWithTimeout(
    'https://query1.finance.yahoo.com/v1/test/getcrumb',
    { headers: { 'User-Agent': UA, Accept: 'text/plain,*/*', Cookie: cookie } },
    10000,
  );
  const crumb = (await crumbRes.text()).trim();
  if (!crumbRes.ok || !crumb) throw new Error('Yahoo crumb unavailable');
  yahooSession.cookie = cookie;
  yahooSession.crumb = crumb;
  yahooSession.at = Date.now();
  return { cookie, crumb };
}

async function yahooQuoteSummary(symbol) {
  let session = await getYahooCrumb();
  let res = await fetchWithTimeout(
    `https://query1.finance.yahoo.com/v10/finance/quoteSummary/${encodeURIComponent(
      symbol,
    )}?modules=assetProfile,summaryDetail,price&crumb=${encodeURIComponent(session.crumb)}`,
    { headers: { 'User-Agent': UA, Accept: 'application/json', Cookie: session.cookie } },
    10000,
  );
  if (res.status === 401 || res.status === 403) {
    session = await getYahooCrumb(true);
    res = await fetchWithTimeout(
      `https://query1.finance.yahoo.com/v10/finance/quoteSummary/${encodeURIComponent(
        symbol,
      )}?modules=assetProfile,summaryDetail,price&crumb=${encodeURIComponent(session.crumb)}`,
      { headers: { 'User-Agent': UA, Accept: 'application/json', Cookie: session.cookie } },
      10000,
    );
  }
  if (!res.ok) throw new Error(`Yahoo quoteSummary ${res.status} for ${symbol}`);
  const json = await res.json();
  return json?.quoteSummary?.result?.[0] || null;
}

function fmtCompactUsd(v) {
  const n = Number(v);
  if (!Number.isFinite(n) || n <= 0) return '—';
  if (n >= 1e12) return `$${(n / 1e12).toFixed(2)} T`;
  if (n >= 1e9) return `$${(n / 1e9).toFixed(2)} B`;
  if (n >= 1e6) return `$${(n / 1e6).toFixed(2)} M`;
  return `$${n.toFixed(2)}`;
}

export async function getUsStocks() {
  return cached('us-stocks', 3 * 60 * 1000, async () => {
    const trend = await fetchJson('https://query1.finance.yahoo.com/v1/finance/trending/US?count=20');
    const symbols = (trend?.finance?.result?.[0]?.quotes || [])
      .map((q) => String(q.symbol || '').trim())
      .filter((s) => /^[A-Z]{1,5}(-[A-Z])?$/.test(s));
    if (!symbols.length) throw new Error('Yahoo trending US symbols unavailable');
    const unique = [...new Set(symbols)].slice(0, 12);

    const stocks = await mapLimit(unique, 4, async (symbol) => {
      const [quote, summary] = await Promise.all([
        yahooChartQuote(symbol).catch(() => null),
        yahooQuoteSummary(symbol).catch(() => null),
      ]);
      if (!quote) return null;
      const profile = summary?.assetProfile || {};
      const price = summary?.price || {};
      const detail = summary?.summaryDetail || {};
      const mcap = price.marketCap?.raw ?? detail.marketCap?.raw ?? null;
      const pe = detail.trailingPE?.raw ?? price.trailingPE?.raw ?? null;
      const divYield = detail.dividendYield?.raw ?? price.dividendYield?.raw ?? null;
      const up = quote.change >= 0;
      return {
        symbol,
        name: quote.name || symbol,
        price: round2(quote.ltp),
        priceText: `$${inr(quote.ltp, 2)}`,
        change: `${up ? '+' : '-'}$${inr(Math.abs(quote.change), 2)} (${signedPct(quote.change_pct)})`,
        changePct: round2(quote.change_pct),
        up,
        currency: quote.currency || 'USD',
        mcap: fmtCompactUsd(mcap),
        sector: profile.sector || '—',
        industry: profile.industry || '—',
        pe: pe ? Number(pe).toFixed(1) : '—',
        low52: quote.low52 ? `$${inr(quote.low52, 2)}` : '—',
        high52: quote.high52 ? `$${inr(quote.high52, 2)}` : '—',
        divYield: divYield !== null && divYield !== undefined ? `${(Number(divYield) * 100).toFixed(2)}%` : '—',
        about: profile.longBusinessSummary || `${quote.name || symbol} is a US-listed company (${quote.exchange || 'US'}).`,
        logo: symbol.charAt(0),
        bg: '#f2f2f2',
        fg: colorFor(symbol),
        source: 'yahoo_finance',
      };
    });
    const list = stocks.filter(Boolean);
    if (!list.length) throw new Error('US stock quotes unavailable');
    list.sort((a, b) => Math.abs(b.changePct) - Math.abs(a.changePct));
    const sectors = ['All', ...new Set(list.map((s) => s.sector).filter((s) => s && s !== '—'))];
    return { source: 'yahoo_finance', stocks: list, sectors, ts: new Date().toISOString() };
  });
}

/* ---------------------------------- home ---------------------------------- */

export async function getHomeContent() {
  const [research, ipos, commodities, mutualFunds] = await Promise.all([
    getResearch().catch(() => ({ options: [], stocks: [] })),
    getIpos().catch(() => ({ ipos: [] })),
    getCommodities().catch(() => ({ commodities: [] })),
    getMutualFunds({ limit: 4, sort: '3y' }).catch(() => []),
  ]);
  return {
    source: 'angel_one_public_feeds',
    ts: new Date().toISOString(),
    research: research?.options?.length ? research.options.slice(0, 3) : (research?.stocks || []).slice(0, 3),
    researchOptions: research?.options || [],
    researchStocks: research?.stocks || [],
    ipos: (ipos?.ipos || []).filter((i) => i.status === 'Open').slice(0, 4).length
      ? (ipos?.ipos || []).filter((i) => i.status === 'Open').slice(0, 4)
      : (ipos?.ipos || []).slice(0, 4),
    commodities: (commodities?.commodities || []).slice(0, 4),
    mutualFunds: Array.isArray(mutualFunds) ? mutualFunds.slice(0, 4) : [],
  };
}

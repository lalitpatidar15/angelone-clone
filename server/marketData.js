import 'dotenv/config';

const SYMBOL_MAP = {
  RELIANCE: 'RELIANCE.NS',
  TCS: 'TCS.NS',
  HDFCBANK: 'HDFCBANK.NS',
  INFY: 'INFY.NS',
  ICICIBANK: 'ICICIBANK.NS',
  SBIN: 'SBIN.NS',
  BHARTIARTL: 'BHARTIARTL.NS',
  ITC: 'ITC.NS',
  LT: 'LT.NS',
  HINDUNILVR: 'HINDUNILVR.NS',
  AXISBANK: 'AXISBANK.NS',
  KOTAKBANK: 'KOTAKBANK.NS',
  BAJFINANCE: 'BAJFINANCE.NS',
  MARUTI: 'MARUTI.NS',
  TATAMOTORS: 'TATAMOTORS.NS',
  SUNPHARMA: 'SUNPHARMA.NS',
  TITAN: 'TITAN.NS',
  ADANIENT: 'ADANIENT.NS',
  WIPRO: 'WIPRO.NS',
  ONGC: 'ONGC.NS',
};

export function mapSymbol(symbol) {
  const s = String(symbol || '').toUpperCase().trim();
  return SYMBOL_MAP[s] || (s.endsWith('.NS') || s.endsWith('.BO') ? s : `${s}.NS`);
}

export async function fetchYahooQuote(symbol) {
  const yahooSymbol = mapSymbol(symbol);
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(yahooSymbol)}?interval=1m&range=1d`;
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0',
      'Accept': 'application/json',
    },
  });
  if (!res.ok) throw new Error(`External quote fetch failed (${res.status})`);
  const data = await res.json();
  const meta = data?.chart?.result?.[0]?.meta;
  if (!meta) throw new Error('No quote data from external API');
  const price = meta.regularMarketPrice;
  const prevClose = meta.chartPreviousClose ?? meta.previousClose ?? price;
  const change = price - prevClose;
  const changePct = prevClose ? (change / prevClose) * 100 : 0;
  return {
    source: 'yahoo_finance',
    symbol: String(symbol || '').toUpperCase(),
    yahooSymbol,
    ltp: Number(price),
    open: Number(meta.regularMarketDayHigh ? meta.regularMarketPrice : price), // fallback
    high: Number(meta.regularMarketDayHigh ?? price),
    low: Number(meta.regularMarketDayLow ?? price),
    close: Number(prevClose),
    change: Number(change),
    change_pct: Number(changePct),
    currency: meta.currency,
    exchangeName: meta.exchangeName,
    timestamp: meta.regularMarketTime ? new Date(meta.regularMarketTime * 1000).toISOString() : new Date().toISOString(),
  };
}

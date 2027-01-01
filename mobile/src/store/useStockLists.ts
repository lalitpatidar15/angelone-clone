import { useMemo } from 'react';
import {
  formatNumber,
  formatSigned,
  formatSignedPct,
  MarketInstrument,
} from '../api/market';
import { useMarketData } from './MarketDataContext';

/**
 * Display-ready stock lists derived from the instrument universe fetched from
 * the server (`GET /api/market/instruments`). Nothing here is a hardcoded
 * symbol: every section is a different sort / slice of the API instruments.
 */
export interface DisplayStock {
  symbol: string;
  name: string;
  exchange: string;
  segment: string;
  price: string;
  change: string;
  up: boolean;
  logo: string;
  bg: string;
  fg?: string;
  note?: string;
  ltp: number;
  changePct: number;
  volume: number;
  value: number;
}

const LOGO_BG = [
  '#e02020',
  '#0f3d3e',
  '#1565c0',
  '#6a3fd6',
  '#159a5b',
  '#c9a227',
  '#e65100',
  '#1b3a8a',
  '#d32f2f',
  '#4a4f57',
];

function toDisplayStock(inst: MarketInstrument, index: number): DisplayStock {
  const ltp = Number(inst.ltp) || 0;
  const pct = Number(inst.change_pct) || 0;
  const close = Number(inst.close) || (1 + pct / 100 !== 0 ? ltp / (1 + pct / 100) : ltp);
  const changeAbs = ltp - close;
  const volume = Number(inst.volume) || 0;
  const bg = LOGO_BG[index % LOGO_BG.length];
  return {
    symbol: String(inst.symbol || '').toUpperCase(),
    name: inst.name || inst.symbol,
    exchange: inst.exchange || 'NSE',
    segment: inst.segment || 'EQ',
    price: `₹${formatNumber(ltp)}`,
    change: `${formatSigned(changeAbs)} (${formatSignedPct(pct)})`,
    up: pct >= 0,
    logo: String(inst.symbol || '?').slice(0, 2),
    bg,
    fg: '#fff',
    ltp,
    changePct: pct,
    volume,
    value: ltp * volume,
  };
}

/** Take `count` items from `arr` starting at `start`, wrapping around. */
function rotate<T>(arr: T[], start: number, count: number): T[] {
  if (!arr.length) return [];
  const out: T[] = [];
  const n = Math.min(count, arr.length);
  for (let i = 0; i < n; i++) out.push(arr[(start + i) % arr.length]);
  return out;
}

const INDEX_FALLBACK: { key: string; name: string }[] = [
  { key: 'NIFTY', name: 'NIFTY 50' },
  { key: 'SENSEX', name: 'SENSEX' },
  { key: 'BANKNIFTY', name: 'NIFTY BANK' },
  { key: 'FINNIFTY', name: 'NIFTY FIN SERVICE' },
];

/** Live index list for strips / search results (names only; values from API). */
export function useIndexList() {
  const { indices } = useMarketData();
  return useMemo(
    () =>
      INDEX_FALLBACK.map(({ key, name }) => {
        const live = indices[key];
        if (!live) {
          return { key, name, value: '--', change: '--', up: true, expiry: 'Live', rawValue: 0 };
        }
        return {
          key,
          name: live.name || name,
          value: formatNumber(live.value),
          change: `${formatSigned(live.change)} (${formatSignedPct(live.change_pct)})`,
          up: live.change >= 0,
          expiry: 'Live',
          rawValue: live.value,
        };
      }),
    [indices],
  );
}

export function useStockLists() {
  const { instruments } = useMarketData();

  return useMemo(() => {
    const all = instruments.map(toDisplayStock);
    const etfs = all.filter(
      (s) => s.segment === 'ETF' || /ETF|BEES/i.test(`${s.symbol} ${s.name}`),
    );
    const stocks = all.filter((s) => !etfs.includes(s));

    const byChangeDesc = [...stocks].sort((a, b) => b.changePct - a.changePct);
    const byChangeAsc = [...stocks].sort((a, b) => a.changePct - b.changePct);
    const byAbsChange = [...stocks].sort((a, b) => Math.abs(b.changePct) - Math.abs(a.changePct));
    const byVolume = [...stocks].sort((a, b) => b.volume - a.volume);
    const byValue = [...stocks].sort((a, b) => b.value - a.value);
    const byPriceDesc = [...stocks].sort((a, b) => b.ltp - a.ltp);
    const byPriceAsc = [...stocks].sort((a, b) => a.ltp - b.ltp);

    const homeNews = rotate(byVolume, 0, 3).map((s) => ({
      ...s,
      source: 'Yahoo Finance • live',
      headline: `${s.name} is trading at ${s.price} (${s.change}).`,
    }));

    const tradingSignals = rotate(byAbsChange, 0, 3).map((s) => ({
      ...s,
      pattern: s.changePct >= 0 ? 'Bullish momentum' : 'Bearish pressure',
      stance: s.changePct >= 0 ? 'Bullish' : 'Bearish',
      frame: 'Live • Yahoo Finance',
      icon: s.changePct >= 0 ? '🕯️' : '✝',
      iconBg: s.changePct >= 0 ? '#1c3b3a' : '#2a1719',
      iconColor: s.changePct >= 0 ? '#2fd6a3' : '#e2574c',
    }));

    return {
      instruments,
      all,
      stocks,
      etfs,
      // Watchlist tabs
      WATCHLIST_STOCKS: rotate(byVolume, 0, 8),
      BUZZING_STOCKS: rotate(byAbsChange, 0, 6),
      MY_WATCHLIST_STOCKS: rotate(byValue, 0, 7),
      // Home feed sections
      HOME_INTERESTED: rotate(byValue, 0, 3),
      HOME_TOP_MOVERS: rotate(byChangeDesc, 0, 3),
      HOME_TOP_MOVERS_LOSERS: rotate(byChangeAsc, 0, 3),
      HOME_TOP_MOVERS_LARGE: rotate(byPriceDesc, 0, 3),
      HOME_MOST_BOUGHT: rotate(byVolume, 0, 3),
      HOME_SIMILAR: rotate(byVolume, 3, 3),
      HOME_TOP_INTRADAY: rotate(byAbsChange, 0, 3),
      HOME_LARGE_CAP: rotate(byPriceDesc, 0, 3),
      HOME_AFFORDABLE: rotate(byPriceAsc, 0, 3),
      HOME_TOP_PERFORMERS: rotate(byChangeDesc, 0, 3),
      HOME_RSI_OVERSOLD: rotate(byChangeAsc, 0, 3),
      HOME_RSI_OVERBOUGHT: rotate(byChangeDesc, 0, 3),
      HOME_ACTIVE_VOLUME: rotate(byVolume, 0, 3),
      HOME_ACTIVE_VALUE: rotate(byValue, 0, 3),
      HOME_POPULAR_COMPANIES: rotate(byValue, 3, 3),
      HOME_TRENDING_ETFS: rotate(etfs, 0, 3),
      HOME_ETFS_BY_ANGEL: rotate(etfs, 3, 3),
      HOME_BEST_ETFS: rotate(etfs, 0, 3),
      HOME_MTF: rotate(byChangeDesc, 0, 3),
      HOME_NEWS: homeNews,
      HOME_TRADING_SIGNALS: tradingSignals,
    };
  }, [instruments]);
}

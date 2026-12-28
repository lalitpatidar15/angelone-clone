import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState } from 'react-native';
import {
  canonicalSymbol,
  fetchLiveIndices,
  fetchLiveQuotes,
  fetchLiveStatus,
  LiveIndex,
  LiveQuote,
  LiveStatus,
} from '../api/market';
import { MARKET_POLL_INTERVAL_MS } from '../api/config';
import {
  WATCHLIST_STOCKS,
  BUZZING_STOCKS,
  MY_WATCHLIST_STOCKS,
  HOME_INTERESTED,
  HOME_TOP_MOVERS,
  HOME_MOST_BOUGHT,
  HOME_SIMILAR,
  HOME_TOP_INTRADAY,
  HOME_LARGE_CAP,
  HOME_AFFORDABLE,
  HOME_TOP_PERFORMERS,
  HOME_RSI_OVERSOLD,
  HOME_RSI_OVERBOUGHT,
  HOME_ACTIVE_VOLUME,
  HOME_ACTIVE_VALUE,
  HOME_POPULAR_COMPANIES,
  HOME_TRENDING_ETFS,
  HOME_ETFS_BY_ANGEL,
  HOME_MTF,
  HOME_BEST_ETFS,
  HOME_NEWS,
  HOME_TRADING_SIGNALS,
} from '../constants/data';

/** Retry slower when the server / Angel One is offline so we don't spam it. */
const OFFLINE_RETRY_MS = 30000;

/** Every display symbol the app can show live prices for. */
const STOCK_LISTS: any[] = [
  WATCHLIST_STOCKS,
  BUZZING_STOCKS,
  MY_WATCHLIST_STOCKS,
  HOME_INTERESTED,
  HOME_TOP_MOVERS,
  HOME_MOST_BOUGHT,
  HOME_SIMILAR,
  HOME_TOP_INTRADAY,
  HOME_LARGE_CAP,
  HOME_AFFORDABLE,
  HOME_TOP_PERFORMERS,
  HOME_RSI_OVERSOLD,
  HOME_RSI_OVERBOUGHT,
  HOME_ACTIVE_VOLUME,
  HOME_ACTIVE_VALUE,
  HOME_POPULAR_COMPANIES,
  HOME_TRENDING_ETFS,
  HOME_ETFS_BY_ANGEL,
  HOME_MTF,
  HOME_BEST_ETFS,
  HOME_NEWS,
  HOME_TRADING_SIGNALS,
];

function buildUniverse(): string[] {
  const set = new Set<string>(['NIFTY', 'SENSEX', 'BANKNIFTY', 'FINNIFTY']);
  for (const list of STOCK_LISTS) {
    if (!Array.isArray(list)) continue;
    for (const item of list) {
      const sym = canonicalSymbol(item && item.symbol);
      if (sym) set.add(sym);
    }
  }
  return [...set];
}

export const LIVE_UNIVERSE: string[] = buildUniverse();

export interface MarketDataValue {
  /** Server / Angel One connection status (null until the first check completes). */
  status: LiveStatus | null;
  /** Live quotes keyed by canonical symbol (e.g. 'RELIANCE', 'NIFTY'). */
  quotes: Record<string, LiveQuote>;
  /** Live indices keyed by canonical key (NIFTY, SENSEX, BANKNIFTY, FINNIFTY). */
  indices: Record<string, LiveIndex>;
  /** True while live Angel One data is being served. False = demo/static data. */
  isLive: boolean;
  /** True when the server is reachable and Angel One is configured + connected. */
  isConfigured: boolean;
  /** Epoch ms of the last successful live update (null if never). */
  lastUpdated: number | null;
  /** True while a refresh request is in flight. */
  refreshing: boolean;
  /** Force an immediate refresh. */
  refresh: () => void;
  /** Live quote for a display symbol, or null if none is available. */
  getQuote: (symbol: string) => LiveQuote | null;
  /** Live index snapshot for NIFTY/SENSEX/BANKNIFTY/FINNIFTY, or null. */
  getIndex: (key: string) => LiveIndex | null;
}

const DEFAULT_VALUE: MarketDataValue = {
  status: null,
  quotes: {},
  indices: {},
  isLive: false,
  isConfigured: false,
  lastUpdated: null,
  refreshing: false,
  refresh: () => {},
  getQuote: () => null,
  getIndex: () => null,
};

const MarketDataContext = createContext<MarketDataValue>(DEFAULT_VALUE);

export const MarketDataProvider = ({ children }: { children: React.ReactNode }) => {
  const [status, setStatus] = useState<LiveStatus | null>(null);
  const [quotes, setQuotes] = useState<Record<string, LiveQuote>>({});
  const [indices, setIndices] = useState<Record<string, LiveIndex>>({});
  const [isLive, setIsLive] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<number | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const mountedRef = useRef(true);
  const inFlightRef = useRef(false);
  const liveRef = useRef(false);

  const refresh = useCallback(async (): Promise<void> => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    if (mountedRef.current) setRefreshing(true);
    try {
      const stRes = await fetchLiveStatus();
      if (!mountedRef.current) return;
      if (!stRes.ok) {
        // Server unreachable - silently fall back to demo data.
        setStatus({
          source: 'angel_one',
          readOnly: true,
          configured: false,
          connected: false,
          message: stRes.error,
        });
        liveRef.current = false;
        setIsLive(false);
        return;
      }
      const st = stRes.data;
      setStatus(st);
      if (!st.configured || !st.connected) {
        liveRef.current = false;
        setIsLive(false);
        return;
      }

      const [quotesRes, indexRes] = await Promise.all([
        fetchLiveQuotes(LIVE_UNIVERSE),
        fetchLiveIndices(),
      ]);
      if (!mountedRef.current) return;

      let gotAny = false;
      const freshQuotes = quotesRes ? quotesRes.quotes : {};
      if (Object.keys(freshQuotes).length) {
        // Merge so a symbol missing from one poll keeps its last live value
        // until the next successful poll.
        setQuotes(prev => ({ ...prev, ...freshQuotes }));
        gotAny = true;
      }
      if (indexRes && indexRes.length) {
        const map: Record<string, LiveIndex> = {};
        for (const idx of indexRes) {
          const key = canonicalSymbol(idx.key || idx.name);
          if (key) map[key] = { ...idx, key };
        }
        if (Object.keys(map).length) {
          setIndices(map);
          gotAny = true;
        }
      }
      if (gotAny) {
        setLastUpdated(Date.now());
        liveRef.current = true;
        setIsLive(true);
      } else {
        liveRef.current = false;
        setIsLive(false);
      }
    } catch {
      if (mountedRef.current) {
        liveRef.current = false;
        setIsLive(false);
      }
    } finally {
      inFlightRef.current = false;
      if (mountedRef.current) setRefreshing(false);
    }
  }, []);

  // Initial load + adaptive polling (faster while live, slower while offline).
  useEffect(() => {
    mountedRef.current = true;
    let cancelled = false;
    let timer: any = null;

    const tick = async () => {
      await refresh();
      if (cancelled) return;
      const delay = liveRef.current ? MARKET_POLL_INTERVAL_MS : OFFLINE_RETRY_MS;
      timer = setTimeout(tick, delay);
    };
    tick();

    return () => {
      cancelled = true;
      mountedRef.current = false;
      if (timer) clearTimeout(timer);
    };
  }, [refresh]);

  // Refresh immediately when the app returns to the foreground.
  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') refresh();
    });
    return () => sub.remove();
  }, [refresh]);

  const getQuote = useCallback(
    (symbol: string): LiveQuote | null => {
      const key = canonicalSymbol(symbol);
      if (!key) return null;
      return quotes[key] || null;
    },
    [quotes],
  );

  const getIndex = useCallback(
    (key: string): LiveIndex | null => {
      const canon = canonicalSymbol(key);
      if (!canon) return null;
      return indices[canon] || null;
    },
    [indices],
  );

  const value = useMemo<MarketDataValue>(
    () => ({
      status,
      quotes,
      indices,
      isLive,
      isConfigured: !!(status && status.configured && status.connected),
      lastUpdated,
      refreshing,
      refresh,
      getQuote,
      getIndex,
    }),
    [status, quotes, indices, isLive, lastUpdated, refreshing, refresh, getQuote, getIndex],
  );

  return <MarketDataContext.Provider value={value}>{children}</MarketDataContext.Provider>;
};

/** Access live market data anywhere inside <MarketDataProvider>. */
export function useMarketData(): MarketDataValue {
  return useContext(MarketDataContext);
}

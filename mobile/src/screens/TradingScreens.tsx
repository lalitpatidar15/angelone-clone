import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  SafeAreaView,
  StatusBar,
  ScrollView,
  useWindowDimensions,
} from 'react-native';
import { colors } from '../theme/colors';
import { globalStyles } from '../theme/styles';
import { Pill } from '../components/DetailUI';
import { useMarketData } from '../store/MarketDataContext';
import {
  fetchLiveCandles,
  fetchLiveOptionChain,
  LiveCandle,
  LiveOptionChain,
  LiveOptionChainRow,
} from '../api/market';

/* -------------------------------------------------------------------------- */
/*                            SHARED CHART HELPERS                            */
/* -------------------------------------------------------------------------- */
const RANGES = ['1D', '1W', '1M', '3M', '1Y', 'ALL'];
const CHART_TYPES = ['Candles', 'Hollow', 'Heikin Ashi', 'Line', 'Area', 'Baseline', 'Bar'];
const OVERLAYS = ['SMA 20', 'EMA 50', 'VWAP', 'Bollinger'];
const INDICATORS: { key: string; color: string }[] = [
  { key: 'SMA 20', color: '#f5c542' },
  { key: 'EMA 50', color: '#ff8a4c' },
  { key: 'VWAP', color: '#b388ff' },
  { key: 'Bollinger', color: '#4dd0e1' },
  { key: 'Volume', color: '#4f8cff' },
  { key: 'RSI 14', color: '#f06292' },
  { key: 'MACD', color: '#26c6da' },
  { key: 'Stochastic', color: '#aed581' },
  { key: 'Supertrend', color: '#ffd54f' },
];
const CHART_H = 224;
const CHART_COUNT = 60;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const RANGE_DAYS: Record<string, number> = { '1D': 1, '1W': 7, '1M': 30, '3M': 90, '1Y': 365, ALL: 1825 };
const INDEX_PRICES: Record<string, number> = {
  NIFTY: 26041.1,
  BANKNIFTY: 63240.5,
  SENSEX: 85020.4,
  FINNIFTY: 27210.6,
};

interface Candle {
  o: number;
  h: number;
  l: number;
  c: number;
  v: number;
}

const hashStr = (s: string) => {
  let h = 7;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 100003;
  return h;
};

const seededRandom = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const fmtInt = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

const fmtPrice = (n: number) => {
  const fixed = Math.abs(n).toFixed(2);
  const [ip, dec] = fixed.split('.');
  let last3 = ip.slice(-3);
  let rest = ip.slice(0, -3);
  if (rest) rest = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',';
  return `${n < 0 ? '-' : ''}₹${rest}${last3}.${dec}`;
};

const parsePrice = (p: any): number => {
  if (typeof p === 'number' && isFinite(p) && p > 0) return p;
  const n = Number(String(p ?? '').replace(/[^0-9.]/g, ''));
  return isFinite(n) && n > 0 ? n : 0;
};

const clampNum = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const round2 = (n: number) => Math.round(n * 100) / 100;
const round4 = (n: number) => Math.round(n * 10000) / 10000;
const round5 = (n: number) => Math.round(n * 20) / 20;

const fmtOi = (n: number) => {
  if (n >= 1e7) return `${(n / 1e7).toFixed(2)}Cr`;
  if (n >= 1e5) return `${(n / 1e5).toFixed(2)}L`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)}K`;
  return `${Math.round(n)}`;
};

/**
 * Convert live Angel One candles into chart candles, evenly down-sampling to at
 * most `max` bars so the chart rendering stays light on the device.
 */
const toLiveSeries = (rows: LiveCandle[], max: number): Candle[] => {
  const mapped: Candle[] = rows.map(r => ({ o: r.o, h: r.h, l: r.l, c: r.c, v: r.v }));
  if (mapped.length <= max) return mapped;
  const out: Candle[] = [];
  const step = (mapped.length - 1) / (max - 1);
  for (let i = 0; i < max; i++) out.push(mapped[Math.round(i * step)]);
  return out;
};

const EXPIRY_MONTHS: Record<string, string> = {
  JAN: 'Jan', FEB: 'Feb', MAR: 'Mar', APR: 'Apr', MAY: 'May', JUN: 'Jun',
  JUL: 'Jul', AUG: 'Aug', SEP: 'Sep', OCT: 'Oct', NOV: 'Nov', DEC: 'Dec',
};

/** '29DEC2026' -> '29 Dec' (display label used by the expiry chips). */
const formatExpiryLabel = (raw: string): string => {
  const m = /^(\d{1,2})([A-Z]{3})(\d{4})$/.exec(String(raw || '').toUpperCase());
  if (!m || !EXPIRY_MONTHS[m[2]]) return String(raw || '');
  return `${Number(m[1])} ${EXPIRY_MONTHS[m[2]]}`;
};

const buildSeries = (symbol: string, range: string, base: number): Candle[] => {
  const rnd = seededRandom(hashStr(symbol) * 13 + RANGES.indexOf(range) * 101 + 5);
  const volMap: Record<string, number> = {
    '1D': 0.0032,
    '1W': 0.0055,
    '1M': 0.009,
    '3M': 0.015,
    '1Y': 0.026,
    ALL: 0.04,
  };
  const vol = volMap[range] || 0.01;
  const trend = (rnd() - 0.42) * vol * 0.3;
  const raw: Candle[] = [];
  let prev = 100;
  for (let i = 0; i < CHART_COUNT; i++) {
    const drift = trend + (rnd() - 0.5) * vol;
    const o = prev;
    const c = Math.max(1, o * (1 + drift));
    const h = Math.max(o, c) * (1 + rnd() * vol * 0.45);
    const l = Math.min(o, c) * (1 - rnd() * vol * 0.45);
    const v = 35 + rnd() * 100;
    raw.push({ o, h, l, c, v });
    prev = c;
  }
  const k = base / raw[raw.length - 1].c;
  return raw.map(x => ({ o: x.o * k, h: x.h * k, l: x.l * k, c: x.c * k, v: x.v }));
};

const sma = (s: Candle[], period: number): (number | null)[] =>
  s.map((_, i) =>
    i < period - 1 ? null : s.slice(i - period + 1, i + 1).reduce((a, b) => a + b.c, 0) / period,
  );

const ema = (s: Candle[], period: number): (number | null)[] => {
  const k = 2 / (period + 1);
  const out: (number | null)[] = [];
  let prev: number | null = null;
  s.forEach((c, i) => {
    if (i < period - 1) {
      out.push(null);
      return;
    }
    if (prev === null) {
      prev = s.slice(0, period).reduce((a, b) => a + b.c, 0) / period;
    } else {
      prev = c.c * k + prev * (1 - k);
    }
    out.push(prev);
  });
  return out;
};

const vwapSeries = (s: Candle[]): number[] => {
  let pv = 0;
  let vv = 0;
  return s.map(c => {
    const tp = (c.h + c.l + c.c) / 3;
    pv += tp * c.v;
    vv += c.v;
    return pv / vv;
  });
};

const bollinger = (s: Candle[], period = 20, mult = 2): ({ upper: number; mid: number; lower: number } | null)[] =>
  s.map((_, i) => {
    if (i < period - 1) return null;
    const win = s.slice(i - period + 1, i + 1);
    const mid = win.reduce((a, b) => a + b.c, 0) / period;
    const sd = Math.sqrt(win.reduce((a, b) => a + (b.c - mid) ** 2, 0) / period);
    return { upper: mid + mult * sd, mid, lower: mid - mult * sd };
  });

const heikinAshi = (s: Candle[]): Candle[] => {
  const out: Candle[] = [];
  s.forEach((c, i) => {
    const haC = (c.o + c.h + c.l + c.c) / 4;
    const haO = i === 0 ? (c.o + c.c) / 2 : (out[i - 1].o + out[i - 1].c) / 2;
    out.push({ o: haO, c: haC, h: Math.max(c.h, haO, haC), l: Math.min(c.l, haO, haC), v: c.v });
  });
  return out;
};

const calcRsi = (s: Candle[], period = 14) => {
  let gains = 0;
  let losses = 0;
  for (let i = 1; i <= period && i < s.length; i++) {
    const d = s[i].c - s[i - 1].c;
    if (d >= 0) gains += d;
    else losses -= d;
  }
  let avgG = gains / period;
  let avgL = losses / period;
  for (let i = period + 1; i < s.length; i++) {
    const d = s[i].c - s[i - 1].c;
    avgG = (avgG * (period - 1) + Math.max(0, d)) / period;
    avgL = (avgL * (period - 1) + Math.max(0, -d)) / period;
  }
  return avgL === 0 ? 100 : 100 - 100 / (1 + avgG / avgL);
};

const calcMacd = (s: Candle[]) => {
  const e12 = ema(s, 12);
  const e26 = ema(s, 26);
  const vals: number[] = [];
  s.forEach((_, i) => {
    if (e12[i] !== null && e26[i] !== null) vals.push((e12[i] as number) - (e26[i] as number));
  });
  const k = 2 / 10;
  let sig: number | null = null;
  vals.forEach((v, i) => {
    if (i === 8) sig = v;
    else if (i > 8) sig = v * k + (sig as number) * (1 - k);
  });
  const macd = vals.length ? vals[vals.length - 1] : 0;
  const signal = sig ?? macd;
  return { macd, signal, hist: macd - signal };
};

const calcStochastic = (s: Candle[], period = 14) => {
  const win = s.slice(-period);
  const hi = Math.max(...win.map(c => c.h));
  const lo = Math.min(...win.map(c => c.l));
  const k = hi === lo ? 50 : ((s[s.length - 1].c - lo) / (hi - lo)) * 100;
  const prevWin = s.slice(-period - 1, -1);
  const hi2 = Math.max(...prevWin.map(c => c.h));
  const lo2 = Math.min(...prevWin.map(c => c.l));
  const kPrev = hi2 === lo2 ? 50 : ((s[s.length - 2].c - lo2) / (hi2 - lo2)) * 100;
  return { k, d: (k + kPrev) / 2 };
};

const calcSupertrend = (s: Candle[], period = 10, mult = 3) => {
  const trs = s.map((c, i) => {
    if (i === 0) return c.h - c.l;
    const pc = s[i - 1].c;
    return Math.max(c.h - c.l, Math.abs(c.h - pc), Math.abs(c.l - pc));
  });
  const atr = trs.slice(-period).reduce((a, b) => a + b, 0) / period;
  const last = s[s.length - 1];
  const hl2 = (last.h + last.l) / 2;
  const ref = s[Math.max(0, s.length - period - 1)].c;
  const bull = last.c >= ref;
  return { stop: bull ? hl2 - mult * atr : hl2 + mult * atr, atr, bull };
};

const toPts = (
  values: (number | null | undefined)[],
  xOf: (i: number) => number,
  yOf: (v: number) => number,
) => {
  const pts: { x: number; y: number }[] = [];
  values.forEach((v, i) => {
    if (v !== null && v !== undefined) pts.push({ x: xOf(i), y: yOf(v) });
  });
  return pts;
};

const LinePath = ({
  pts,
  color,
  width = 1.6,
}: {
  pts: { x: number; y: number }[];
  color: string;
  width?: number;
}) => (
  <>
    {pts.slice(1).map((p, i) => {
      const a = pts[i];
      const dx = p.x - a.x;
      const dy = p.y - a.y;
      const len = Math.sqrt(dx * dx + dy * dy);
      if (len < 0.01) return null;
      const ang = (Math.atan2(dy, dx) * 180) / Math.PI;
      return (
        <View
          key={i}
          style={{
            position: 'absolute',
            left: (a.x + p.x) / 2 - len / 2,
            top: (a.y + p.y) / 2 - width / 2,
            width: len,
            height: width,
            backgroundColor: color,
            borderRadius: width / 2,
            transform: [{ rotate: `${ang}deg` }],
          }}
        />
      );
    })}
  </>
);

/* -------------------------------------------------------------------------- */
/*                               CHART SCREEN                                 */
/* -------------------------------------------------------------------------- */
const ChartScreen = ({ navigation, route }: any) => {
  const params = route?.params || {};
  const symbol: string = params.symbol || 'NIFTY';
  const exchange: string = params.exchange || (INDEX_PRICES[symbol] ? 'NSE • Index' : 'NSE • Equity');
  const { getQuote, isConfigured } = useMarketData();
  const liveQuote = getQuote(symbol);
  const hasLiveQuote = !!(liveQuote && liveQuote.ltp > 0);
  const base: number =
    (hasLiveQuote ? liveQuote!.ltp : 0) ||
    parsePrice(params.price) ||
    INDEX_PRICES[symbol] ||
    300 + (hashStr(symbol) % 3800);

  const [range, setRange] = useState('1D');
  const [chartType, setChartType] = useState('Candles');
  const [selected, setSelected] = useState<string[]>(['SMA 20']);
  const [liveData, setLiveData] = useState<{
    symbol: string;
    range: string;
    candles: Candle[];
    interval: string;
  } | null>(null);
  const { width: winW } = useWindowDimensions();

  // Fetch live / historical candles from Angel One (via the server) when available.
  // On any failure the chart silently keeps its simulated series.
  useEffect(() => {
    let cancelled = false;
    if (!isConfigured) {
      setLiveData(null);
      return;
    }
    fetchLiveCandles(symbol, range).then(res => {
      if (cancelled) return;
      if (res && res.candles.length) {
        const candles = toLiveSeries(res.candles, CHART_COUNT);
        if (candles.length) {
          setLiveData({ symbol, range, candles, interval: res.interval || '' });
          return;
        }
      }
      setLiveData(prev => (prev && prev.symbol === symbol && prev.range === range ? null : prev));
    });
    return () => {
      cancelled = true;
    };
  }, [symbol, range, isConfigured]);

  const liveSeries =
    liveData && liveData.symbol === symbol && liveData.range === range ? liveData.candles : null;
  const usingLive = !!(liveSeries && liveSeries.length);

  const series = useMemo(
    () => (usingLive ? liveSeries! : buildSeries(symbol, range, base)),
    [usingLive, liveSeries, symbol, range, base],
  );

  const first = series[0];
  const last = series[series.length - 1];
  const prevClose = first.o;
  const simChg = last.c - prevClose;
  const simChgPct = (simChg / prevClose) * 100;
  // Header uses the live quote when present (true day change vs previous close).
  const chg = hasLiveQuote ? liveQuote!.change : simChg;
  const chgPct = hasLiveQuote ? liveQuote!.change_pct : simChgPct;
  const up = chg >= 0;
  const dayHigh = Math.max(...series.map(c => c.h));
  const dayLow = Math.min(...series.map(c => c.l));
  const infoOpen = hasLiveQuote && liveQuote!.open ? liveQuote!.open : first.o;
  const infoHigh = hasLiveQuote && liveQuote!.high ? liveQuote!.high : dayHigh;
  const infoLow = hasLiveQuote && liveQuote!.low ? liveQuote!.low : dayLow;
  const infoPrevClose = hasLiveQuote && liveQuote!.close ? liveQuote!.close : prevClose;
  const pad = (dayHigh - dayLow) * 0.06 || 1;
  const maxV = dayHigh + pad;
  const minV = dayLow - pad;

  const chartW = Math.max(220, winW - 64);
  const colW = chartW / Math.max(1, series.length);
  const yOf = (v: number) => ((maxV - v) / (maxV - minV)) * CHART_H;
  const xOf = (i: number) => i * colW + colW / 2;

  const active = (key: string) => selected.includes(key);
  const toggle = (key: string) =>
    setSelected(prev => (prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]));

  const shownSeries = chartType === 'Heikin Ashi' ? heikinAshi(series) : series;
  const bodyW = Math.max(3, colW * 0.62);
  const linePts = series.map((c, i) => ({ x: xOf(i), y: yOf(c.c) }));
  const baseline = yOf(first.o);

  const overlayLines: { color: string; pts: { x: number; y: number }[] }[] = [];
  if (active('SMA 20')) overlayLines.push({ color: '#f5c542', pts: toPts(sma(series, 20), xOf, yOf) });
  if (active('EMA 50')) overlayLines.push({ color: '#ff8a4c', pts: toPts(ema(series, 50), xOf, yOf) });
  if (active('VWAP')) overlayLines.push({ color: '#b388ff', pts: toPts(vwapSeries(series), xOf, yOf) });
  if (active('Bollinger')) {
    const boll = bollinger(series);
    overlayLines.push({ color: '#4dd0e1', pts: toPts(boll.map(b => (b ? b.upper : null)), xOf, yOf) });
    overlayLines.push({ color: 'rgba(77,208,225,0.55)', pts: toPts(boll.map(b => (b ? b.mid : null)), xOf, yOf) });
    overlayLines.push({ color: '#4dd0e1', pts: toPts(boll.map(b => (b ? b.lower : null)), xOf, yOf) });
  }

  const rsiVal = active('RSI 14') ? calcRsi(series) : null;
  const rsiColor = rsiVal === null ? '#f5c542' : rsiVal > 70 ? '#ef5350' : rsiVal < 30 ? '#26a69a' : '#f5c542';
  const rsiLabel = rsiVal === null ? '' : rsiVal > 70 ? 'Overbought' : rsiVal < 30 ? 'Oversold' : 'Neutral';
  const macdVal = active('MACD') ? calcMacd(series) : null;
  const stochVal = active('Stochastic') ? calcStochastic(series) : null;
  const stVal = active('Supertrend') ? calcSupertrend(series) : null;
  const hasSubPanel = active('Volume') || !!rsiVal || !!macdVal || !!stochVal || !!stVal;

  const axisLabels = ['1D', '1W', '1M', '3M', '1Y', 'ALL'].includes(range)
    ? [0, 0.34, 0.67, 1].map(f => {
        if (range === '1D') {
          const mins = 555 + f * 375;
          const hh = Math.floor(mins / 60);
          const mm = Math.floor(mins % 60);
          return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
        }
        const end = Date.now();
        const start = end - (RANGE_DAYS[range] || 1) * 86400000;
        const d = new Date(start + (end - start) * f);
        return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
      })
    : [];

  return (
    <SafeAreaView style={globalStyles.container}>
      <StatusBar barStyle="light-content" />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>{symbol}</Text>
          <Text style={styles.headerSubtitle}>
            {exchange}
            {hasLiveQuote || usingLive ? ' • LIVE' : ''}
          </Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={styles.chartLtp}>{fmtPrice(hasLiveQuote ? liveQuote!.ltp : last.c)}</Text>
          <Text style={[styles.chartChange, { color: up ? colors.success : colors.error }]}>
            {up ? '+' : '-'}₹{Math.abs(chg).toFixed(2)} ({up ? '+' : '-'}
            {Math.abs(chgPct).toFixed(2)}%)
          </Text>
        </View>
      </View>

      <View style={styles.quickRow}>
        <TouchableOpacity
          style={styles.quickBtn}
          onPress={() => navigation.navigate('OptionChain', { symbol })}>
          <Text style={styles.quickBtnText}>⛓ Option Chain</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.quickBtn, styles.quickBtnHot]}
          onPress={() => navigation.navigate('ScalperMode')}>
          <Text style={[styles.quickBtnText, { color: '#f5c542' }]}>⚡ Scalper Mode</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.quickBtn}
          onPress={() => navigation.navigate('PriceAlert', { symbol })}>
          <Text style={styles.quickBtnText}>🔔 Alert</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.hScroll}
        style={{ flexGrow: 0 }}>
        {RANGES.map(r => (
          <TouchableOpacity
            key={r}
            style={[styles.rangeBtn, range === r && styles.rangeBtnActive]}
            onPress={() => setRange(r)}>
            <Text style={[styles.rangeText, range === r && styles.rangeTextActive]}>{r}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.hScroll}
        style={{ flexGrow: 0 }}>
        {CHART_TYPES.map(t => (
          <TouchableOpacity
            key={t}
            style={[styles.typeChip, chartType === t && styles.typeChipActive]}
            onPress={() => setChartType(t)}>
            <Text style={[styles.typeChipText, chartType === t && styles.typeChipTextActive]}>{t}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 14 }}>
        <View style={styles.chartCard}>
          <View style={styles.chartCardHead}>
            <Text style={styles.chartCardType}>{chartType}</Text>
            <Text style={styles.chartCardMeta}>
              {symbol} · {range} · {usingLive ? 'Angel One' : exchange}
            </Text>
          </View>

          <View style={{ width: chartW, height: CHART_H }}>
            {[0, 1, 2, 3, 4].map(i => (
              <View key={i} style={[styles.gridLineAbs, { top: (CHART_H / 4) * i }]} />
            ))}
            <View style={[styles.baselineAbs, { top: baseline }]} />

            {chartType === 'Line' || chartType === 'Area' || chartType === 'Baseline' ? (
              <>
                {chartType === 'Area' &&
                  series.map((c, i) => (
                    <View
                      key={i}
                      style={{
                        position: 'absolute',
                        left: i * colW,
                        top: yOf(c.c),
                        width: colW + 0.6,
                        height: Math.max(0, CHART_H - yOf(c.c)),
                        backgroundColor: 'rgba(79,140,255,0.16)',
                      }}
                    />
                  ))}
                {(chartType === 'Baseline'
                  ? linePts.slice(1).map((p, i) => ({
                      a: linePts[i],
                      b: p,
                      color:
                        linePts[i].y <= baseline && p.y <= baseline
                          ? '#26a69a'
                          : linePts[i].y >= baseline && p.y >= baseline
                          ? '#ef5350'
                          : '#9aa4b8',
                    }))
                  : linePts.slice(1).map((p, i) => ({ a: linePts[i], b: p, color: '#4f8cff' }))
                ).map((seg, i) => {
                  const dx = seg.b.x - seg.a.x;
                  const dy = seg.b.y - seg.a.y;
                  const len = Math.sqrt(dx * dx + dy * dy);
                  const ang = (Math.atan2(dy, dx) * 180) / Math.PI;
                  return (
                    <View
                      key={i}
                      style={{
                        position: 'absolute',
                        left: (seg.a.x + seg.b.x) / 2 - len / 2,
                        top: (seg.a.y + seg.b.y) / 2 - 1,
                        width: len,
                        height: 2,
                        backgroundColor: seg.color,
                        borderRadius: 1,
                        transform: [{ rotate: `${ang}deg` }],
                      }}
                    />
                  );
                })}
                {chartType === 'Area' &&
                  linePts.slice(1).map((p, i) => {
                    const a = linePts[i];
                    const dx = p.x - a.x;
                    const dy = p.y - a.y;
                    const len = Math.sqrt(dx * dx + dy * dy);
                    const ang = (Math.atan2(dy, dx) * 180) / Math.PI;
                    return (
                      <View
                        key={`l${i}`}
                        style={{
                          position: 'absolute',
                          left: (a.x + p.x) / 2 - len / 2,
                          top: (a.y + p.y) / 2 - 1,
                          width: len,
                          height: 2,
                          backgroundColor: '#4f8cff',
                          borderRadius: 1,
                          transform: [{ rotate: `${ang}deg` }],
                        }}
                      />
                    );
                  })}
              </>
            ) : chartType === 'Bar' ? (
              shownSeries.map((c, i) => {
                const col = c.c >= c.o ? '#26a69a' : '#ef5350';
                return (
                  <View key={i}>
                    <View
                      style={{
                        position: 'absolute',
                        left: xOf(i) - 0.75,
                        top: yOf(c.h),
                        width: 1.5,
                        height: Math.max(1, yOf(c.l) - yOf(c.h)),
                        backgroundColor: col,
                      }}
                    />
                    <View
                      style={{
                        position: 'absolute',
                        left: xOf(i) - colW * 0.46,
                        top: yOf(c.o),
                        width: colW * 0.46,
                        height: 1.5,
                        backgroundColor: col,
                      }}
                    />
                    <View
                      style={{
                        position: 'absolute',
                        left: xOf(i),
                        top: yOf(c.c),
                        width: colW * 0.46,
                        height: 1.5,
                        backgroundColor: col,
                      }}
                    />
                  </View>
                );
              })
            ) : (
              shownSeries.map((c, i) => {
                const isUp = c.c >= c.o;
                const col = isUp ? '#26a69a' : '#ef5350';
                const yO = yOf(c.o);
                const yC = yOf(c.c);
                const top = Math.min(yO, yC);
                const bh = Math.max(1.5, Math.abs(yC - yO));
                const hollow = chartType === 'Hollow' && isUp;
                return (
                  <View key={i}>
                    <View
                      style={{
                        position: 'absolute',
                        left: xOf(i) - 0.75,
                        top: yOf(c.h),
                        width: 1.5,
                        height: Math.max(1, yOf(c.l) - yOf(c.h)),
                        backgroundColor: col,
                      }}
                    />
                    <View
                      style={{
                        position: 'absolute',
                        left: xOf(i) - bodyW / 2,
                        top,
                        width: bodyW,
                        height: bh,
                        backgroundColor: hollow ? 'transparent' : col,
                        borderWidth: hollow ? 1.5 : 0,
                        borderColor: col,
                        borderRadius: 0.8,
                      }}
                    />
                  </View>
                );
              })
            )}

            {overlayLines.map((ln, idx) => (
              <LinePath key={idx} pts={ln.pts} color={ln.color} />
            ))}

            <Text style={[styles.priceTag, { top: 2 }]}>{fmtPrice(maxV)}</Text>
            <Text style={[styles.priceTag, { bottom: 2 }]}>{fmtPrice(minV)}</Text>
          </View>

          <View style={styles.chartFooter}>
            {axisLabels.map((a, i) => (
              <Text key={i} style={styles.chartAxis}>
                {a}
              </Text>
            ))}
          </View>

          {selected.length > 0 && (
            <View style={styles.legendRow}>
              {INDICATORS.filter(ind => active(ind.key)).map(ind => (
                <View key={ind.key} style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: ind.color }]} />
                  <Text style={styles.legendText}>{ind.key}</Text>
                </View>
              ))}
            </View>
          )}
        </View>

        <View style={styles.indicatorHeadRow}>
          <Text style={styles.indicatorHead}>Indicators</Text>
          {selected.length > 0 && (
            <TouchableOpacity onPress={() => setSelected([])}>
              <Text style={styles.indicatorClear}>Clear all</Text>
            </TouchableOpacity>
          )}
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.hScroll}
          style={{ flexGrow: 0 }}>
          {INDICATORS.map(ind => {
            const on = active(ind.key);
            return (
              <TouchableOpacity
                key={ind.key}
                style={[styles.indChip, on && { borderColor: ind.color, backgroundColor: '#1a2030' }]}
                onPress={() => toggle(ind.key)}>
                <View style={[styles.legendDot, { backgroundColor: ind.color, marginRight: 6 }]} />
                <Text style={[styles.indChipText, on && { color: ind.color, fontWeight: 'bold' }]}>
                  {ind.key}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {hasSubPanel && (
          <View style={styles.indPanel}>
            {active('Volume') && (
              <View style={{ marginBottom: 12 }}>
                <View style={styles.indHead}>
                  <Text style={styles.indName}>Volume</Text>
                  <Text style={styles.indValue}>{fmtOi(last.v * 1000)}</Text>
                </View>
                <View style={styles.volRow}>
                  {series.map((c, i) => (
                    <View
                      key={i}
                      style={{
                        flex: 1,
                        height: Math.max(2, (c.v / 135) * 44),
                        backgroundColor: c.c >= c.o ? 'rgba(38,166,154,0.75)' : 'rgba(239,83,80,0.75)',
                        marginHorizontal: 0.3,
                        borderRadius: 1,
                      }}
                    />
                  ))}
                </View>
              </View>
            )}

            {rsiVal !== null && (
              <View style={{ marginBottom: 12 }}>
                <View style={styles.indHead}>
                  <Text style={styles.indName}>RSI (14)</Text>
                  <Text style={[styles.indValue, { color: rsiColor }]}>
                    {rsiVal.toFixed(2)} · {rsiLabel}
                  </Text>
                </View>
                <View style={styles.gaugeTrack}>
                  <View
                    style={[
                      styles.gaugeZone,
                      { left: 0, width: '30%', backgroundColor: 'rgba(38,166,154,0.3)' },
                    ]}
                  />
                  <View
                    style={[
                      styles.gaugeZone,
                      { right: 0, width: '30%', backgroundColor: 'rgba(239,83,80,0.3)' },
                    ]}
                  />
                  <View
                    style={[
                      styles.gaugeMarker,
                      { left: `${clampNum(rsiVal, 0, 100)}%`, backgroundColor: rsiColor },
                    ]}
                  />
                </View>
                <View style={styles.indHead}>
                  <Text style={styles.gaugeTick}>0 · Oversold</Text>
                  <Text style={styles.gaugeTick}>Overbought · 100</Text>
                </View>
              </View>
            )}

            {macdVal && (
              <View style={styles.indBlock}>
                <View style={styles.indHead}>
                  <Text style={styles.indName}>MACD (12, 26, 9)</Text>
                  <Text
                    style={[
                      styles.indValue,
                      { color: macdVal.hist >= 0 ? colors.success : colors.error },
                    ]}>
                    {macdVal.hist >= 0 ? 'Bullish' : 'Bearish'} · Hist {macdVal.hist >= 0 ? '+' : ''}
                    {macdVal.hist.toFixed(2)}
                  </Text>
                </View>
                <Text style={styles.indSub}>
                  MACD {macdVal.macd.toFixed(2)} · Signal {macdVal.signal.toFixed(2)}
                </Text>
              </View>
            )}

            {stochVal && (
              <View style={styles.indBlock}>
                <View style={styles.indHead}>
                  <Text style={styles.indName}>Stochastic (14, 3)</Text>
                  <Text
                    style={[
                      styles.indValue,
                      {
                        color:
                          stochVal.k > 80
                            ? '#ef5350'
                            : stochVal.k < 20
                            ? '#26a69a'
                            : '#f5c542',
                      },
                    ]}>
                    %K {stochVal.k.toFixed(1)} · %D {stochVal.d.toFixed(1)}
                  </Text>
                </View>
                <Text style={styles.indSub}>
                  {stochVal.k > 80
                    ? 'Overbought zone — momentum may cool off'
                    : stochVal.k < 20
                    ? 'Oversold zone — watch for a bounce'
                    : 'Neutral zone — no extreme reading'}
                </Text>
              </View>
            )}

            {stVal && (
              <View style={styles.indBlock}>
                <View style={styles.indHead}>
                  <Text style={styles.indName}>Supertrend (10, 3)</Text>
                  <Text
                    style={[styles.indValue, { color: stVal.bull ? colors.success : colors.error }]}>
                    {stVal.bull ? 'Bullish · Buy' : 'Bearish · Sell'}
                  </Text>
                </View>
                <Text style={styles.indSub}>
                  Stop-loss level {fmtPrice(stVal.stop)} · ATR(10) {stVal.atr.toFixed(2)}
                </Text>
              </View>
            )}
          </View>
        )}

        <View style={styles.infoGrid}>
          <View style={styles.infoCell}>
            <Text style={styles.infoLabel}>Open</Text>
            <Text style={styles.infoValue}>{fmtPrice(infoOpen)}</Text>
          </View>
          <View style={styles.infoCell}>
            <Text style={styles.infoLabel}>High</Text>
            <Text style={styles.infoValue}>{fmtPrice(infoHigh)}</Text>
          </View>
          <View style={styles.infoCell}>
            <Text style={styles.infoLabel}>Low</Text>
            <Text style={styles.infoValue}>{fmtPrice(infoLow)}</Text>
          </View>
          <View style={styles.infoCell}>
            <Text style={styles.infoLabel}>Prev Close</Text>
            <Text style={styles.infoValue}>{fmtPrice(infoPrevClose)}</Text>
          </View>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.btn, styles.buyBtn]}
          onPress={() =>
            navigation.navigate('OrderEntry', { side: 'BUY', symbol, price: fmtPrice(last.c) })
          }>
          <Text style={styles.btnText}>BUY</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.btn, styles.sellBtn]}
          onPress={() =>
            navigation.navigate('OrderEntry', { side: 'SELL', symbol, price: fmtPrice(last.c) })
          }>
          <Text style={styles.btnText}>SELL</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

/* -------------------------------------------------------------------------- */
/*                             OPTION CHAIN SCREEN                            */
/* -------------------------------------------------------------------------- */
const CHAIN_INDEXES = [
  { key: 'NIFTY', spot: 26041.1, step: 50, lot: 75, chgPct: 0.46 },
  { key: 'BANKNIFTY', spot: 63240.5, step: 100, lot: 35, chgPct: 0.71 },
  { key: 'SENSEX', spot: 85020.4, step: 100, lot: 20, chgPct: 0.52 },
  { key: 'FINNIFTY', spot: 27210.6, step: 50, lot: 40, chgPct: 0.34 },
];
const EXPIRIES = ['08 Dec', '15 Dec', '22 Dec', '29 Dec'];
const CHAIN_VIEWS = [
  { key: 'BOTH', label: 'Both' },
  { key: 'CALL', label: 'Only Call' },
  { key: 'PUT', label: 'Only Put' },
];

interface ChainLeg {
  ltp: number;
  change: number;
  changePct: number;
  oi: number;
  oiChgPct: number;
  volume: number;
  iv: number;
  delta: number;
  theta: number;
  vega: number;
  gamma: number;
}

interface ChainRow {
  strike: number;
  ce: ChainLeg;
  pe: ChainLeg;
}

const buildChain = (
  indexKey: string,
  expiry: string,
  metaOverride?: (typeof CHAIN_INDEXES)[number],
) => {
  const meta = metaOverride || CHAIN_INDEXES.find(c => c.key === indexKey) || CHAIN_INDEXES[0];
  const expIdx = Math.max(0, EXPIRIES.indexOf(expiry));
  const rnd = seededRandom(hashStr(indexKey) * 7 + expIdx * 131 + 13);
  const k = meta.spot / 26000;
  const expFactor = 1 - expIdx * 0.12;
  const atm = Math.round(meta.spot / meta.step) * meta.step;
  const dSpot = meta.spot * (meta.chgPct / 100);
  const rows: ChainRow[] = [];

  for (let o = -4; o <= 4; o++) {
    const strike = atm + o * meta.step;
    const off = (strike - meta.spot) / meta.step;
    const tv = meta.spot * 0.0052 * expFactor * Math.exp(-Math.abs(off) / 2.3);
    const intrinsicCE = Math.max(0, meta.spot - strike);
    const intrinsicPE = Math.max(0, strike - meta.spot);
    const ceLtp = round5(Math.max(0.05, intrinsicCE + tv * (0.85 + rnd() * 0.4)));
    const peLtp = round5(Math.max(0.05, intrinsicPE + tv * (0.85 + rnd() * 0.4)));

    const deltaCE = clampNum(0.5 - off * 0.085, 0.08, 0.92);
    const deltaPE = deltaCE - 1;

    const ceChgPct = clampNum(
      ((deltaCE * dSpot * (0.7 + rnd() * 0.5)) / Math.max(ceLtp, 1)) * 100,
      -48,
      48,
    );
    const peChgPct = clampNum(
      ((deltaPE * dSpot * (0.7 + rnd() * 0.5)) / Math.max(peLtp, 1)) * 100,
      -48,
      48,
    );
    const ceChange = ceLtp - ceLtp / (1 + ceChgPct / 100);
    const peChange = peLtp - peLtp / (1 + peChgPct / 100);

    const smile = Math.exp(-(off * off) / 5);
    const oiCe = Math.round(
      (340000 + 1250000 * smile + 480000 * Math.exp(-((off - 2.5) ** 2) / 2.5)) *
        (0.75 + rnd() * 0.5),
    );
    const oiPe = Math.round(
      (400000 + 1150000 * smile + 560000 * Math.exp(-((off + 2.5) ** 2) / 2.5)) *
        (0.75 + rnd() * 0.5),
    );
    const volCe = Math.round(oiCe * (0.55 + rnd() * 0.9));
    const volPe = Math.round(oiPe * (0.55 + rnd() * 0.9));

    const greekScale = Math.exp(-(off * off) / 8);
    const gamma = round4(0.0019 * Math.exp(-(off * off) / 6) * k * (0.85 + rnd() * 0.3));
    const theta = -round2((3.2 * k * greekScale + 0.8) * (0.9 + rnd() * 0.3));
    const vega = round2(5.6 * k * greekScale * (0.85 + rnd() * 0.3));
    const ivBase = 12.5 + Math.abs(off) * 0.85 + expIdx * 0.4;

    const ce: ChainLeg = {
      ltp: ceLtp,
      change: ceChange,
      changePct: ceChgPct,
      oi: oiCe,
      oiChgPct: round2((rnd() - 0.4) * 16),
      volume: volCe,
      iv: round2(ivBase + rnd() * 1.8),
      delta: round2(deltaCE),
      theta,
      vega,
      gamma,
    };
    const pe: ChainLeg = {
      ltp: peLtp,
      change: peChange,
      changePct: peChgPct,
      oi: oiPe,
      oiChgPct: round2((rnd() - 0.4) * 16),
      volume: volPe,
      iv: round2(ivBase + rnd() * 1.8),
      delta: round2(deltaPE),
      theta: round2(theta * (0.9 + rnd() * 0.2)),
      vega,
      gamma,
    };
    rows.push({ strike, ce, pe });
  }

  return { meta, rows, atm };
};

/** Map the server's live option-chain rows into the screen's ChainRow shape. */
const mapLiveChainRows = (liveRows: LiveOptionChainRow[]): ChainRow[] => {
  const toLeg = (l: LiveOptionChainRow['ce']): ChainLeg => {
    const n = (v: any) => (v !== null && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : 0);
    return {
      ltp: n(l.ltp),
      change: n(l.change),
      changePct: n(l.changePct),
      oi: n(l.oi),
      oiChgPct: 0,
      volume: n(l.volume),
      iv: n(l.iv),
      delta: n(l.delta),
      theta: n(l.theta),
      vega: n(l.vega),
      gamma: n(l.gamma),
    };
  };
  return liveRows.map(r => ({
    strike: Number(r.strike) || 0,
    ce: toLeg(r.ce),
    pe: toLeg(r.pe),
  }));
};

const ChainLegCard = ({
  title,
  tone,
  optType,
  leg,
  meta,
  expiry,
  strike,
  navigation,
  style,
}: any) => (
  <View style={[styles.greeksCard, style]}>
    <View style={styles.greeksCardHead}>
      <Pill label={title} tone={tone} />
      <Text style={styles.greeksLtp}>₹{leg.ltp.toFixed(2)}</Text>
    </View>
    <View style={styles.greeksGrid}>
      {(
        [
          ['IV', `${leg.iv.toFixed(2)}%`],
          ['Delta', leg.delta.toFixed(2)],
          ['Gamma', leg.gamma.toFixed(4)],
          ['Theta', leg.theta.toFixed(2)],
          ['Vega', leg.vega.toFixed(2)],
          ['Volume', fmtOi(leg.volume)],
        ] as [string, string][]
      ).map(([l, v]) => (
        <View key={l} style={styles.greeksCell}>
          <Text style={styles.greeksLabel}>{l}</Text>
          <Text style={styles.greeksValue}>{v}</Text>
        </View>
      ))}
    </View>
    <Text style={styles.greeksMeta}>
      OI {fmtOi(leg.oi)} ({leg.oiChgPct >= 0 ? '+' : ''}
      {leg.oiChgPct.toFixed(1)}%)
    </Text>
    <Text
      style={[
        styles.greeksMeta,
        { color: leg.changePct >= 0 ? colors.success : colors.error },
      ]}>
      Chg {leg.change >= 0 ? '+' : '-'}₹{Math.abs(leg.change).toFixed(2)} ({leg.changePct >= 0 ? '+' : ''}
      {leg.changePct.toFixed(1)}%)
    </Text>
    <View style={styles.greeksBtnRow}>
      <TouchableOpacity
        style={[styles.legBtn, { backgroundColor: colors.success }]}
        onPress={() =>
          navigation.navigate('OrderEntry', {
            side: 'BUY',
            symbol: `${meta.key} ${expiry} ${strike} ${optType}`,
            price: `₹${leg.ltp.toFixed(2)}`,
            exchange: 'NSE • F&O',
          })
        }>
        <Text style={styles.legBtnText}>BUY</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.legBtn, { backgroundColor: colors.error, marginLeft: 6 }]}
        onPress={() =>
          navigation.navigate('OrderEntry', {
            side: 'SELL',
            symbol: `${meta.key} ${expiry} ${strike} ${optType}`,
            price: `₹${leg.ltp.toFixed(2)}`,
            exchange: 'NSE • F&O',
          })
        }>
        <Text style={styles.legBtnText}>SELL</Text>
      </TouchableOpacity>
    </View>
  </View>
);

const OptionChainScreen = ({ navigation, route }: any) => {
  const firstMeta = CHAIN_INDEXES.find(c => c.key === route?.params?.symbol);
  const initialIndex = firstMeta ? firstMeta.key : 'NIFTY';
  const { getQuote, isConfigured } = useMarketData();
  const [indexKey, setIndexKey] = useState(initialIndex);
  const [expiry, setExpiry] = useState(EXPIRIES[0]);
  const [liveExpiryRaw, setLiveExpiryRaw] = useState<string | null>(null);
  const [liveChain, setLiveChain] = useState<LiveOptionChain | null>(null);
  const [view, setView] = useState('BOTH');
  const [expandedStrike, setExpandedStrike] = useState<number | null>(
    () => buildChain(initialIndex, EXPIRIES[0]).atm,
  );

  // Live index option chain (read-only, display only). Falls back to the
  // simulated chain when Angel One is not configured or the request fails.
  useEffect(() => {
    let cancelled = false;
    if (!isConfigured) {
      setLiveChain(null);
      return;
    }
    fetchLiveOptionChain(indexKey, liveExpiryRaw || undefined).then(res => {
      if (cancelled) return;
      setLiveChain(res && res.symbol === indexKey && res.rows.length ? res : null);
    });
    return () => {
      cancelled = true;
    };
  }, [indexKey, liveExpiryRaw, isConfigured]);

  const liveMode = !!(liveChain && liveChain.symbol === indexKey && liveChain.rows.length > 0);
  const liveSpot = getQuote(indexKey);

  const meta = useMemo(() => {
    const base = CHAIN_INDEXES.find(c => c.key === indexKey) || CHAIN_INDEXES[0];
    if (liveMode && liveChain) {
      return {
        ...base,
        spot: Number(liveChain.spot) || (liveSpot && liveSpot.ltp) || base.spot,
        chgPct: Number(liveChain.spotChangePct) || 0,
        lot: Number(liveChain.lot) || base.lot,
      };
    }
    if (liveSpot && liveSpot.ltp > 0) {
      return { ...base, spot: liveSpot.ltp, chgPct: liveSpot.change_pct };
    }
    return base;
  }, [indexKey, liveMode, liveChain, liveSpot]);

  const { rows, atm } = useMemo(() => {
    if (liveMode && liveChain) {
      return { meta, rows: mapLiveChainRows(liveChain.rows), atm: liveChain.atmStrike };
    }
    return buildChain(indexKey, expiry, meta);
  }, [liveMode, liveChain, indexKey, expiry, meta]);

  // When a live chain arrives, expand the new ATM strike's Greeks card.
  useEffect(() => {
    if (liveMode && liveChain) setExpandedStrike(liveChain.atmStrike);
  }, [liveMode, liveChain]);

  const expiryChips =
    liveMode && liveChain ? liveChain.expiries.map(formatExpiryLabel) : EXPIRIES;
  const activeExpiry = liveMode && liveChain ? formatExpiryLabel(liveChain.expiry) : expiry;

  const pickIndex = (key: string) => {
    if (key === indexKey) return;
    setIndexKey(key);
    setLiveExpiryRaw(null);
    setLiveChain(null);
    setExpiry(EXPIRIES[0]);
    setExpandedStrike(buildChain(key, EXPIRIES[0]).atm);
  };
  const pickExpiry = (exp: string) => {
    setExpiry(exp);
    if (liveMode && liveChain) {
      const raw = liveChain.expiries.find(e => formatExpiryLabel(e) === exp);
      if (raw) {
        if (raw !== liveChain.expiry) setLiveExpiryRaw(raw);
        return;
      }
    }
    setExpandedStrike(buildChain(indexKey, exp, meta).atm);
  };
  const isAtm = (strike: number) => Math.abs(strike - atm) < 1;
  const toggleRow = (strike: number) =>
    setExpandedStrike(prev => (prev === strike ? -1 : strike));

  const renderGreeks = (row: ChainRow) => (
    <View style={styles.greeksWrap}>
      <Text style={styles.greeksTitle}>Greeks & OI · Strike {fmtInt(row.strike)}</Text>
      <View style={{ flexDirection: 'row' }}>
        <ChainLegCard
          title="CALL (CE)"
          tone="green"
          optType="CE"
          leg={row.ce}
          meta={meta}
          expiry={activeExpiry}
          strike={row.strike}
          navigation={navigation}
          style={{ flex: 1, marginRight: 5 }}
        />
        <ChainLegCard
          title="PUT (PE)"
          tone="red"
          optType="PE"
          leg={row.pe}
          meta={meta}
          expiry={activeExpiry}
          strike={row.strike}
          navigation={navigation}
          style={{ flex: 1, marginLeft: 5 }}
        />
      </View>
    </View>
  );

  return (
    <SafeAreaView style={globalStyles.container}>
      <StatusBar barStyle="light-content" />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Option Chain</Text>
          <Text style={styles.headerSubtitle}>
            {meta.key} • {activeExpiry} • Lot {meta.lot}
            {liveMode ? ' • LIVE' : ''}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.scalperBtn}
          onPress={() => navigation.navigate('ScalperMode')}>
          <Text style={styles.scalperBtnText}>⚡ Scalper</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.hScroll}
        style={{ flexGrow: 0 }}>
        {CHAIN_INDEXES.map(c => (
          <TouchableOpacity
            key={c.key}
            style={[styles.rangeBtn, indexKey === c.key && styles.rangeBtnActive]}
            onPress={() => pickIndex(c.key)}>
            <Text style={[styles.rangeText, indexKey === c.key && styles.rangeTextActive]}>
              {c.key}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.hScroll}
        style={{ flexGrow: 0 }}>
        {expiryChips.map(e => (
          <TouchableOpacity
            key={e}
            style={[styles.expChip, activeExpiry === e && styles.expChipActive]}
            onPress={() => pickExpiry(e)}>
            <Text style={[styles.expChipText, activeExpiry === e && styles.expChipTextActive]}>
              {e}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={styles.spotStrip}>
        <View style={{ flex: 1 }}>
          <Text style={styles.spotLabel}>{meta.key} Spot</Text>
          <Text style={styles.spotVal}>{fmtPrice(meta.spot).replace('₹', '')}</Text>
        </View>
        <Text style={[styles.spotChg, { color: meta.chgPct >= 0 ? colors.success : colors.error }]}>
          {meta.chgPct >= 0 ? '+' : ''}
          {meta.chgPct.toFixed(2)}%
        </Text>
        <View style={styles.spotDivider} />
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={styles.spotLabel}>ATM Strike</Text>
          <Text style={styles.spotVal}>{fmtInt(atm)}</Text>
        </View>
      </View>

      <View style={styles.ocViewRow}>
        {CHAIN_VIEWS.map(v => (
          <TouchableOpacity
            key={v.key}
            style={[styles.ocViewBtn, view === v.key && styles.ocViewBtnActive]}
            onPress={() => setView(v.key)}>
            <Text style={[styles.ocViewText, view === v.key && styles.ocViewTextActive]}>
              {v.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 26 }}>
        <View style={styles.ocTableCard}>
          {view === 'BOTH' ? (
            <>
              <View style={styles.ocHeaderRow}>
                <Text style={[styles.ocHeadSide, { color: '#4fd1c5' }]}>CALLS (CE)</Text>
                <Text style={styles.ocHeadStrike}>STRIKE</Text>
                <Text style={[styles.ocHeadSide, { color: '#ff8a8a' }]}>PUTS (PE)</Text>
              </View>
              <View style={styles.ocSubHeader}>
                <View style={styles.ocLeg}>
                  <Text style={styles.ocColHead}>LTP</Text>
                  <Text style={styles.ocColHead}>OI</Text>
                  <Text style={styles.ocColHead}>Chg%</Text>
                </View>
                <View style={{ width: 64 }} />
                <View style={styles.ocLeg}>
                  <Text style={styles.ocColHead}>Chg%</Text>
                  <Text style={styles.ocColHead}>OI</Text>
                  <Text style={styles.ocColHead}>LTP</Text>
                </View>
              </View>

              {rows.map(row => {
                const open = expandedStrike === row.strike;
                const ceItm = row.strike < meta.spot;
                const peItm = row.strike > meta.spot;
                return (
                  <View key={row.strike}>
                    <TouchableOpacity
                      style={[styles.ocRowBoth, open && { backgroundColor: '#20263a' }]}
                      activeOpacity={0.75}
                      onPress={() => toggleRow(row.strike)}>
                      <View style={[styles.ocLeg, ceItm && styles.ocItmBg]}>
                        <Text style={styles.ocCellStrong}>{row.ce.ltp.toFixed(2)}</Text>
                        <Text style={styles.ocCell}>{fmtOi(row.ce.oi)}</Text>
                        <Text
                          style={[
                            styles.ocCell,
                            { color: row.ce.changePct >= 0 ? colors.success : colors.error },
                          ]}>
                          {row.ce.changePct >= 0 ? '+' : ''}
                          {row.ce.changePct.toFixed(1)}%
                        </Text>
                      </View>
                      <View style={styles.ocStrikeCell}>
                        <Text style={styles.ocStrikeText}>{fmtInt(row.strike)}</Text>
                        {isAtm(row.strike) ? (
                          <Text style={styles.ocAtmText}>ATM</Text>
                        ) : (
                          <Text style={styles.ocTapHint}>{open ? '▲' : '▼'}</Text>
                        )}
                      </View>
                      <View style={[styles.ocLeg, peItm && styles.ocItmBg]}>
                        <Text
                          style={[
                            styles.ocCell,
                            { color: row.pe.changePct >= 0 ? colors.success : colors.error },
                          ]}>
                          {row.pe.changePct >= 0 ? '+' : ''}
                          {row.pe.changePct.toFixed(1)}%
                        </Text>
                        <Text style={styles.ocCell}>{fmtOi(row.pe.oi)}</Text>
                        <Text style={styles.ocCellStrong}>{row.pe.ltp.toFixed(2)}</Text>
                      </View>
                    </TouchableOpacity>
                    {open && renderGreeks(row)}
                  </View>
                );
              })}
            </>
          ) : (
            <>
              <View style={styles.ocSHeader}>
                <Text style={[styles.ocSHead, styles.ocSStrikeCell]}>STRIKE</Text>
                <Text style={styles.ocSHead}>LTP</Text>
                <Text style={styles.ocSHead}>CHG%</Text>
                <Text style={styles.ocSHead}>OI</Text>
                <Text style={styles.ocSHead}>OI CHG%</Text>
                <Text style={styles.ocSHead}>VOL</Text>
                <Text style={styles.ocSHead}>IV</Text>
              </View>
              {rows.map(row => {
                const leg = view === 'CALL' ? row.ce : row.pe;
                const open = expandedStrike === row.strike;
                const itm = view === 'CALL' ? row.strike < meta.spot : row.strike > meta.spot;
                const col = leg.changePct >= 0 ? colors.success : colors.error;
                return (
                  <View key={row.strike}>
                    <TouchableOpacity
                      style={[
                        styles.ocSRow,
                        itm && styles.ocItmBg,
                        open && { backgroundColor: '#20263a' },
                      ]}
                      activeOpacity={0.75}
                      onPress={() => toggleRow(row.strike)}>
                      <View style={styles.ocSStrikeCell}>
                        <Text style={styles.ocStrikeText}>{fmtInt(row.strike)}</Text>
                        {isAtm(row.strike) ? (
                          <Text style={styles.ocAtmText}>ATM</Text>
                        ) : itm ? (
                          <Text style={styles.ocItmText}>ITM</Text>
                        ) : null}
                      </View>
                      <Text style={styles.ocSValStrong}>{leg.ltp.toFixed(2)}</Text>
                      <Text style={[styles.ocSVal, { color: col }]}>
                        {leg.changePct >= 0 ? '+' : ''}
                        {leg.changePct.toFixed(1)}%
                      </Text>
                      <Text style={styles.ocSVal}>{fmtOi(leg.oi)}</Text>
                      <Text
                        style={[
                          styles.ocSVal,
                          { color: leg.oiChgPct >= 0 ? colors.success : colors.error },
                        ]}>
                        {leg.oiChgPct >= 0 ? '+' : ''}
                        {leg.oiChgPct.toFixed(1)}%
                      </Text>
                      <Text style={styles.ocSVal}>{fmtOi(leg.volume)}</Text>
                      <Text style={styles.ocSVal}>{leg.iv.toFixed(1)}%</Text>
                    </TouchableOpacity>
                    {open && renderGreeks(row)}
                  </View>
                );
              })}
            </>
          )}
        </View>

        <Text style={styles.ocFootnote}>
          Tap any strike to view IV, Delta, Gamma, Theta, Vega, OI change and place CE / PE orders. OI
          and Volume in contracts; IV annualised; Greeks per index point. ITM rows are shaded.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
};

/* -------------------------------------------------------------------------- */
/*                             ORDER ENTRY SCREEN                             */
/* -------------------------------------------------------------------------- */
const OrderEntryScreen = ({ navigation, route }: any) => {
  const params = route?.params || {};
  const side = params.side || 'BUY';
  const symbol = params.symbol || 'RELIANCE';
  const exchange = params.exchange || 'NSE • EQ';
  const parsedLtp = parsePrice(params.price);
  const ltp = parsedLtp || 2945.5;
  const isFno =
    /CE|PE|FUT/.test(symbol) || exchange.includes('F&O') || exchange.includes('CURRENCY');

  const [product, setProduct] = useState(isFno ? 'Intraday' : 'Delivery');
  const [orderType, setOrderType] = useState('Market');
  const [qty, setQty] = useState('1');
  const [price, setPrice] = useState(parsedLtp ? parsedLtp.toFixed(2) : '');

  const isBuy = side === 'BUY';
  const productOptions = isFno ? ['Intraday', 'Normal', 'Cover'] : ['Delivery', 'Intraday', 'MTF'];
  const qtyNum = Math.max(1, Number(qty) || 1);
  const execPrice = orderType === 'Market' ? ltp : Number(price) || ltp;
  const orderValue = qtyNum * execPrice;
  const marginFactor = isFno || product === 'Intraday' ? 0.2 : product === 'MTF' ? 0.25 : 1;
  const requiredMargin = orderValue * marginFactor;

  const pickOrderType = (t: string) => {
    setOrderType(t);
    if (t !== 'Market' && !price) setPrice(ltp.toFixed(2));
  };

  return (
    <SafeAreaView style={styles.orderContainer}>
      <StatusBar barStyle="light-content" />

      <View style={styles.orderHeader}>
        <View style={{ flex: 1, paddingRight: 10 }}>
          <Text style={[styles.orderTitle, { color: isBuy ? colors.success : colors.error }]}>
            {side} {symbol}
          </Text>
          <Text style={styles.orderSubtitle}>{exchange}</Text>
        </View>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.orderClose}>✕</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.orderLtpRow}>
        <Text style={styles.orderLtp}>{fmtPrice(ltp)}</Text>
        <Text style={[styles.orderChange, { color: colors.success }]}>
          +₹{(ltp * 0.011).toFixed(2)} (+1.10%)
        </Text>
      </View>

      <View style={styles.segmentRow}>
        {productOptions.map(p => (
          <TouchableOpacity
            key={p}
            style={[styles.segmentBtn, product === p && styles.segmentBtnActive]}
            onPress={() => setProduct(p)}>
            <Text style={[styles.segmentText, product === p && styles.segmentTextActive]}>{p}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.orderInputRow}>
        <View style={styles.orderInputBox}>
          <Text style={styles.orderLabel}>Quantity</Text>
          <TextInput
            style={styles.orderInput}
            keyboardType="numeric"
            value={qty}
            onChangeText={setQty}
            placeholder="1"
            placeholderTextColor={colors.secondaryText}
          />
        </View>
        <View style={styles.orderInputBox}>
          <Text style={styles.orderLabel}>Price</Text>
          <TextInput
            style={styles.orderInput}
            keyboardType="numeric"
            value={price}
            onChangeText={setPrice}
            placeholder={orderType === 'Market' ? 'At Market' : '0.00'}
            placeholderTextColor={colors.secondaryText}
            editable={orderType !== 'Market'}
          />
        </View>
      </View>

      <View style={styles.orderTypeRow}>
        {['Market', 'Limit', 'SL', 'SL-M'].map(t => (
          <TouchableOpacity
            key={t}
            style={[styles.orderTypeBtn, orderType === t && styles.orderTypeBtnActive]}
            onPress={() => pickOrderType(t)}>
            <Text style={[styles.orderTypeText, orderType === t && styles.orderTypeTextActive]}>
              {t}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.orderSummary}>
        <View style={styles.orderSummaryRow}>
          <Text style={styles.orderSummaryLabel}>Order Value</Text>
          <Text style={styles.orderSummaryValue}>{fmtPrice(orderValue)}</Text>
        </View>
        <View style={styles.orderSummaryRow}>
          <Text style={styles.orderSummaryLabel}>Required Margin</Text>
          <Text style={styles.orderSummaryValue}>{fmtPrice(requiredMargin)}</Text>
        </View>
        <View style={styles.orderSummaryRow}>
          <Text style={styles.orderSummaryLabel}>Available Balance</Text>
          <Text style={[styles.orderSummaryValue, { color: colors.success }]}>₹0.00</Text>
        </View>
      </View>

      <View style={styles.orderFooter}>
        <TouchableOpacity
          style={[styles.orderSubmitBtn, { backgroundColor: isBuy ? colors.success : colors.error }]}
          onPress={() =>
            navigation.navigate('OrderConfirmed', {
              side,
              symbol,
              qty: String(qtyNum),
              price: fmtPrice(execPrice),
              orderType,
              product,
              status: orderType === 'Market' ? 'Executed' : 'Pending',
            })
          }>
          <Text style={styles.orderSubmitText}>{side}</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  /* Shared header */
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  backArrow: { color: colors.text, fontSize: 24, marginRight: 16 },
  headerTitle: { color: colors.text, fontSize: 18, fontWeight: 'bold' },
  headerSubtitle: { color: colors.secondaryText, fontSize: 12, marginTop: 2 },

  /* Chart */
  chartLtp: { color: colors.text, fontSize: 16, fontWeight: 'bold' },
  chartChange: { color: colors.success, fontSize: 12, marginTop: 2 },
  quickRow: { flexDirection: 'row', paddingHorizontal: 16, marginBottom: 10 },
  quickBtn: {
    backgroundColor: '#1b1f28',
    borderWidth: 1,
    borderColor: '#252b37',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 7,
    marginRight: 8,
  },
  quickBtnHot: { borderColor: '#4a3b1a', backgroundColor: '#221d12' },
  quickBtnText: { color: colors.text, fontSize: 12, fontWeight: '600' },
  hScroll: { paddingHorizontal: 16, paddingBottom: 6 },
  rangeRow: { flexDirection: 'row', paddingHorizontal: 20, marginBottom: 12 },
  rangeBtn: {
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: 16,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#252b37',
    backgroundColor: '#1b1f28',
  },
  rangeBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  rangeText: { color: colors.secondaryText, fontSize: 12 },
  rangeTextActive: { color: colors.text, fontWeight: 'bold' },
  typeChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    marginRight: 8,
    backgroundColor: '#171b24',
    borderWidth: 1,
    borderColor: '#252b37',
  },
  typeChipActive: { backgroundColor: '#1d2540', borderColor: colors.accent },
  typeChipText: { color: colors.secondaryText, fontSize: 12 },
  typeChipTextActive: { color: colors.accent, fontWeight: 'bold' },

  chartCard: {
    backgroundColor: '#1b1f28',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#252b37',
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginHorizontal: 16,
    marginBottom: 12,
  },
  chartCardHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  chartCardType: { color: colors.text, fontSize: 13, fontWeight: 'bold' },
  chartCardMeta: { color: colors.secondaryText, fontSize: 10 },
  gridLineAbs: { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: '#262b36' },
  baselineAbs: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    borderTopWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#5c6478',
  },
  priceTag: {
    position: 'absolute',
    right: 0,
    color: colors.secondaryText,
    fontSize: 9,
    backgroundColor: 'rgba(18,21,28,0.8)',
    paddingHorizontal: 4,
    borderRadius: 3,
    overflow: 'hidden',
  },
  chartFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  chartAxis: { color: colors.secondaryText, fontSize: 10 },
  legendRow: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 10 },
  legendItem: { flexDirection: 'row', alignItems: 'center', marginRight: 12, marginBottom: 4 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { color: colors.secondaryText, fontSize: 10, marginLeft: 5 },

  indicatorHeadRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginTop: 4,
    marginBottom: 8,
  },
  indicatorHead: { color: colors.text, fontSize: 13, fontWeight: 'bold' },
  indicatorClear: { color: colors.accent, fontSize: 11, fontWeight: '600' },
  indChip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2c3342',
    borderRadius: 16,
    paddingHorizontal: 11,
    paddingVertical: 7,
    marginRight: 8,
    backgroundColor: '#171b24',
  },
  indChipText: { color: colors.secondaryText, fontSize: 12 },

  indPanel: {
    backgroundColor: '#1b1f28',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#252b37',
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginHorizontal: 16,
    marginTop: 10,
  },
  indHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  indName: { color: colors.text, fontSize: 12, fontWeight: '700' },
  indValue: { color: colors.text, fontSize: 12, fontWeight: '700' },
  indBlock: {
    borderTopWidth: 1,
    borderTopColor: '#252b37',
    paddingTop: 10,
    marginTop: 2,
    marginBottom: 8,
  },
  indSub: { color: colors.secondaryText, fontSize: 11, marginTop: 5 },
  volRow: { flexDirection: 'row', alignItems: 'flex-end', height: 46, marginTop: 8 },
  gaugeTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#252b37',
    marginTop: 10,
    marginBottom: 8,
    position: 'relative',
  },
  gaugeZone: { position: 'absolute', top: 0, bottom: 0, borderRadius: 4 },
  gaugeMarker: {
    position: 'absolute',
    top: -4,
    width: 4,
    height: 16,
    borderRadius: 2,
    marginLeft: -2,
  },
  gaugeTick: { color: colors.secondaryText, fontSize: 9 },

  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    marginTop: 12,
  },
  infoCell: {
    width: '50%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingRight: 14,
    marginBottom: 8,
  },
  infoLabel: { color: colors.secondaryText, fontSize: 12 },
  infoValue: { color: colors.text, fontSize: 12, fontWeight: '600' },

  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#2c3342',
  },
  btn: { flex: 0.48, padding: 15, borderRadius: 8, alignItems: 'center' },
  buyBtn: { backgroundColor: colors.success },
  sellBtn: { backgroundColor: colors.error },
  btnText: { color: colors.text, fontWeight: 'bold', fontSize: 15 },

  /* Option chain */
  scalperBtn: {
    backgroundColor: '#221d12',
    borderWidth: 1,
    borderColor: '#4a3b1a',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  scalperBtnText: { color: '#f5c542', fontSize: 12, fontWeight: 'bold' },
  expChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    marginRight: 8,
    backgroundColor: '#171b24',
    borderWidth: 1,
    borderColor: '#252b37',
  },
  expChipActive: { backgroundColor: '#1d2540', borderColor: colors.accent },
  expChipText: { color: colors.secondaryText, fontSize: 12 },
  expChipTextActive: { color: colors.accent, fontWeight: 'bold' },

  spotStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginTop: 4,
    marginBottom: 10,
    backgroundColor: '#1b1f28',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#252b37',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  spotLabel: { color: colors.secondaryText, fontSize: 10 },
  spotVal: { color: colors.text, fontSize: 15, fontWeight: 'bold', marginTop: 2 },
  spotChg: { color: colors.success, fontSize: 12, fontWeight: '700', marginRight: 12 },
  spotDivider: { width: 1, height: 28, backgroundColor: '#2c3342', marginRight: 12 },

  ocViewRow: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 10,
    backgroundColor: '#1b1f28',
    borderRadius: 10,
    padding: 3,
    borderWidth: 1,
    borderColor: '#252b37',
  },
  ocViewBtn: { flex: 1, paddingVertical: 7, borderRadius: 8, alignItems: 'center' },
  ocViewBtnActive: { backgroundColor: colors.primary },
  ocViewText: { color: colors.secondaryText, fontSize: 12 },
  ocViewTextActive: { color: colors.text, fontWeight: 'bold' },

  ocTableCard: {
    marginHorizontal: 12,
    backgroundColor: '#1b1f28',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#252b37',
    overflow: 'hidden',
  },
  ocHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingTop: 10,
    paddingBottom: 4,
  },
  ocHeadSide: { flex: 1, fontSize: 11, fontWeight: 'bold' },
  ocHeadStrike: {
    width: 64,
    textAlign: 'center',
    color: colors.secondaryText,
    fontSize: 10,
    fontWeight: 'bold',
  },
  ocSubHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: '#2c3342',
  },
  ocLeg: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  ocColHead: { flex: 1, color: colors.secondaryText, fontSize: 9.5, textAlign: 'center' },
  ocItmBg: { backgroundColor: 'rgba(38,166,154,0.07)' },
  ocRowBoth: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: '#20252f',
  },
  ocCell: { flex: 1, color: colors.text, fontSize: 10.5, textAlign: 'center' },
  ocCellStrong: { flex: 1, color: colors.text, fontSize: 11, fontWeight: '700', textAlign: 'center' },
  ocStrikeCell: { width: 64, alignItems: 'center' },
  ocStrikeText: { color: colors.text, fontSize: 12, fontWeight: 'bold' },
  ocAtmText: {
    color: '#f5c542',
    fontSize: 8,
    fontWeight: 'bold',
    marginTop: 2,
    backgroundColor: '#3a3020',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 3,
    overflow: 'hidden',
  },
  ocTapHint: { color: colors.secondaryText, fontSize: 8, marginTop: 2 },
  ocItmText: { color: '#4fd1c5', fontSize: 8, fontWeight: 'bold', marginTop: 2 },

  ocSHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#2c3342',
  },
  ocSHead: {
    flex: 1,
    color: colors.secondaryText,
    fontSize: 9.5,
    textAlign: 'center',
    fontWeight: 'bold',
  },
  ocSStrikeCell: { width: 62, alignItems: 'center', flex: 0 },
  ocSRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#20252f',
  },
  ocSVal: { flex: 1, color: colors.text, fontSize: 10.5, textAlign: 'center' },
  ocSValStrong: { flex: 1, color: colors.text, fontSize: 11, fontWeight: '700', textAlign: 'center' },

  greeksWrap: {
    paddingHorizontal: 10,
    paddingTop: 10,
    paddingBottom: 12,
    backgroundColor: '#141821',
    borderBottomWidth: 1,
    borderBottomColor: '#20252f',
  },
  greeksTitle: { color: colors.secondaryText, fontSize: 11, fontWeight: '600', marginBottom: 8 },
  greeksCard: {
    backgroundColor: '#1b1f28',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#252b37',
    paddingHorizontal: 9,
    paddingVertical: 9,
  },
  greeksCardHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  greeksLtp: { color: colors.text, fontSize: 12, fontWeight: 'bold' },
  greeksGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  greeksCell: {
    width: '50%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingRight: 6,
    marginBottom: 5,
  },
  greeksLabel: { color: colors.secondaryText, fontSize: 9.5 },
  greeksValue: { color: colors.text, fontSize: 10, fontWeight: '600' },
  greeksMeta: { color: colors.secondaryText, fontSize: 9.5, marginTop: 2 },
  greeksBtnRow: { flexDirection: 'row', marginTop: 8 },
  legBtn: { flex: 1, borderRadius: 6, paddingVertical: 7, alignItems: 'center' },
  legBtnText: { color: '#fff', fontSize: 11, fontWeight: 'bold' },

  ocFootnote: {
    color: colors.secondaryText,
    fontSize: 10,
    lineHeight: 15,
    marginHorizontal: 16,
    marginTop: 10,
  },

  /* Order entry */
  orderContainer: { flex: 1, backgroundColor: colors.card },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
  },
  orderTitle: { fontSize: 18, fontWeight: 'bold' },
  orderSubtitle: { color: colors.secondaryText, fontSize: 12, marginTop: 2 },
  orderClose: { color: colors.text, fontSize: 20 },
  orderLtpRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, marginBottom: 20 },
  orderLtp: { color: colors.text, fontSize: 22, fontWeight: 'bold', marginRight: 12 },
  orderChange: { fontSize: 13 },
  segmentRow: { flexDirection: 'row', paddingHorizontal: 20, marginBottom: 24 },
  segmentBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#12151c',
    marginRight: 10,
  },
  segmentBtnActive: { backgroundColor: colors.primary },
  segmentText: { color: colors.secondaryText, fontSize: 13 },
  segmentTextActive: { color: colors.text, fontWeight: 'bold' },
  orderInputRow: { flexDirection: 'row', paddingHorizontal: 20, justifyContent: 'space-between' },
  orderInputBox: { width: '48%' },
  orderLabel: { color: colors.secondaryText, fontSize: 12, marginBottom: 6 },
  orderInput: {
    borderBottomWidth: 1,
    borderBottomColor: '#3a4152',
    color: colors.text,
    fontSize: 18,
    paddingBottom: 8,
  },
  orderTypeRow: { flexDirection: 'row', paddingHorizontal: 20, marginTop: 24, marginBottom: 13 },
  orderTypeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    marginRight: 8,
    backgroundColor: '#12151c',
  },
  orderTypeBtnActive: { backgroundColor: '#2c3342' },
  orderTypeText: { color: colors.secondaryText, fontSize: 12 },
  orderTypeTextActive: { color: colors.text, fontWeight: 'bold' },
  orderSummary: {
    margin: 20,
    padding: 16,
    backgroundColor: '#12151c',
    borderRadius: 10,
  },
  orderSummaryRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  orderSummaryLabel: { color: colors.secondaryText, fontSize: 13 },
  orderSummaryValue: { color: colors.text, fontSize: 13, fontWeight: '600' },
  orderFooter: { marginTop: 'auto', padding: 20 },
  orderSubmitBtn: { padding: 16, borderRadius: 8, alignItems: 'center' },
  orderSubmitText: { color: colors.text, fontWeight: 'bold', fontSize: 16 },
});

export { ChartScreen, OptionChainScreen, OrderEntryScreen };

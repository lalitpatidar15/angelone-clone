import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  StatusBar,
  ScrollView,
  useWindowDimensions,
  ActivityIndicator,
  Alert,
} from 'react-native';
import Svg, { Line as SvgLine, Path as SvgPath, Rect as SvgRect } from 'react-native-svg';
import { colors } from '../theme/colors';
import { globalStyles } from '../theme/styles';
import { Pill } from '../components/DetailUI';
import { useMarketData } from '../store/MarketDataContext';
import { useSession, useAccountData } from '../store/SessionContext';
import { fetchFunds, formatRupees, placeOrderRequest } from '../api/account';
import {
  canonicalSymbol,
  fetchLiveCandles,
  fetchLiveOptionChain,
  LiveCandle,
  LiveOptionChain,
  LiveOptionChainRow,
} from '../api/market';
import AppIcon from '../components/Icon';
import { SafeAreaView } from 'react-native-safe-area-context';
import Text from '../components/AppText';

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
interface Candle {
  o: number;
  h: number;
  l: number;
  c: number;
  v: number;
}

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
  if (s.length < 3) return { k: 50, d: 50 };
  const p = Math.min(period, s.length - 2);
  const win = s.slice(-p);
  const hi = Math.max(...win.map(c => c.h));
  const lo = Math.min(...win.map(c => c.l));
  const k = hi === lo ? 50 : ((s[s.length - 1].c - lo) / (hi - lo)) * 100;
  const prevWin = s.slice(-p - 1, -1);
  const hi2 = Math.max(...prevWin.map(c => c.h));
  const lo2 = Math.min(...prevWin.map(c => c.l));
  const kPrev = hi2 === lo2 ? 50 : ((s[s.length - 2].c - lo2) / (hi2 - lo2)) * 100;
  return { k, d: (k + kPrev) / 2 };
};

const calcSupertrend = (s: Candle[], period = 10, mult = 3) => {
  if (s.length < 2) return { stop: 0, atr: 0, bull: true };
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

const ptsToPath = (pts: { x: number; y: number }[]) =>
  pts
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(2)} ${p.y.toFixed(2)}`)
    .join(' ');

/* -------------------------------------------------------------------------- */
/*                               CHART SCREEN                                 */
/* -------------------------------------------------------------------------- */
const ChartScreen = ({ navigation, route }: any) => {
  const params = route?.params || {};
  const symbol: string = params.symbol || 'NIFTY';
  const exchange: string =
    params.exchange ||
    (/^(NIFTY|NIFTY50|BANKNIFTY|SENSEX|FINNIFTY|MIDCPNIFTY)$/i.test(symbol) ? 'NSE • Index' : 'NSE • Equity');
  const { getQuote } = useMarketData();
  const liveQuote = getQuote(symbol);
  const hasLiveQuote = !!(liveQuote && liveQuote.ltp > 0);

  const [range, setRange] = useState('1D');
  const [chartType, setChartType] = useState('Candles');
  const [selected, setSelected] = useState<string[]>(['SMA 20']);
  const [loadingCandles, setLoadingCandles] = useState(false);
  const [chartError, setChartError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  const [liveData, setLiveData] = useState<{
    symbol: string;
    range: string;
    candles: Candle[];
    interval: string;
    source: string;
  } | null>(null);
  const { width: winW } = useWindowDimensions();

  // Fetch live / historical candles from the server (Angel One SmartAPI or
  // Yahoo Finance fallback). Only real server candles are plotted. Retries once
  // so a cold serverless start does not leave the chart empty.
  useEffect(() => {
    let cancelled = false;
    setLoadingCandles(true);
    setLiveData(null);
    setChartError(null);
    const run = async () => {
      for (let attempt = 0; attempt < 2; attempt++) {
        if (cancelled) return;
        try {
          const res = await fetchLiveCandles(symbol, range);
          if (cancelled) return;
          if (res && res.candles.length) {
            const candles = toLiveSeries(res.candles, CHART_COUNT);
            if (candles.length) {
              setLiveData({ symbol, range, candles, interval: res.interval || '', source: res.source || '' });
              setChartError(null);
              return;
            }
          }
        } catch {
          // retry below
        }
        if (attempt === 0) await new Promise<void>(resolve => setTimeout(() => resolve(), 1200));
      }
      if (!cancelled) setChartError('Chart data unavailable from server');
    };
    run().finally(() => {
      if (!cancelled) setLoadingCandles(false);
    });
    return () => {
      cancelled = true;
    };
  }, [symbol, range, retryKey]);

  const liveSeries =
    liveData && liveData.symbol === symbol && liveData.range === range ? liveData.candles : null;
  const usingLive = !!(liveSeries && liveSeries.length);

  const series = useMemo(() => (liveSeries ? liveSeries : []), [liveSeries]);
  const hasSeries = series.length > 0;

  const first = hasSeries ? series[0] : { o: 0, h: 0, l: 0, c: 0, v: 0 };
  const last = hasSeries ? series[series.length - 1] : first;
  const prevClose = first.o;
  const seriesChg = last.c - prevClose;
  const seriesChgPct = prevClose > 0 ? (seriesChg / prevClose) * 100 : 0;
  // Header uses the live quote when present (true day change vs previous close).
  const chg = hasLiveQuote ? liveQuote!.change : seriesChg;
  const chgPct = hasLiveQuote ? liveQuote!.change_pct : seriesChgPct;
  const up = chg >= 0;
  const dayHigh = hasSeries ? Math.max(...series.map(c => c.h)) : 0;
  const dayLow = hasSeries ? Math.min(...series.map(c => c.l)) : 0;
  const maxVol = hasSeries ? Math.max(1, ...series.map(c => Number(c.v) || 0)) : 1;
  const infoOpen = hasLiveQuote && liveQuote!.open ? liveQuote!.open : first.o;
  const infoHigh = hasLiveQuote && liveQuote!.high ? liveQuote!.high : dayHigh;
  const infoLow = hasLiveQuote && liveQuote!.low ? liveQuote!.low : dayLow;
  const infoPrevClose = hasLiveQuote && liveQuote!.close ? liveQuote!.close : prevClose;
  const pad = (dayHigh - dayLow) * 0.06 || (dayHigh ? dayHigh * 0.02 : 1);
  const maxV = hasSeries ? dayHigh + pad : 1;
  const minV = hasSeries ? dayLow - pad : 0;

  const chartW = Math.max(220, winW - 64);
  const colW = chartW / Math.max(1, series.length);
  const yOf = (v: number) => ((maxV - v) / (maxV - minV)) * CHART_H;
  const xOf = (i: number) => i * colW + colW / 2;

  const active = (key: string) => selected.includes(key);
  const toggle = (key: string) =>
    setSelected(prev => (prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]));

  const shownSeries = hasSeries ? (chartType === 'Heikin Ashi' ? heikinAshi(series) : series) : [];
  const bodyW = Math.max(3, colW * 0.62);
  const linePts = series.map((c, i) => ({ x: xOf(i), y: yOf(c.c) }));
  const linePath = ptsToPath(linePts);
  const areaPath = hasSeries
    ? `${linePath} L ${xOf(series.length - 1).toFixed(2)} ${CHART_H} L ${xOf(0).toFixed(2)} ${CHART_H} Z`
    : '';
  const baseline = hasSeries ? yOf(first.o) : CHART_H;

  const overlayLines: { color: string; pts: { x: number; y: number }[] }[] = [];
  if (!hasSeries) {
    // no overlays without real candles
  } else if (active('SMA 20')) overlayLines.push({ color: '#f5c542', pts: toPts(sma(series, 20), xOf, yOf) });
  if (active('EMA 50')) overlayLines.push({ color: '#ff8a4c', pts: toPts(ema(series, 50), xOf, yOf) });
  if (active('VWAP')) overlayLines.push({ color: '#b388ff', pts: toPts(vwapSeries(series), xOf, yOf) });
  if (active('Bollinger')) {
    const boll = bollinger(series);
    overlayLines.push({ color: '#4dd0e1', pts: toPts(boll.map(b => (b ? b.upper : null)), xOf, yOf) });
    overlayLines.push({ color: 'rgba(77,208,225,0.55)', pts: toPts(boll.map(b => (b ? b.mid : null)), xOf, yOf) });
    overlayLines.push({ color: '#4dd0e1', pts: toPts(boll.map(b => (b ? b.lower : null)), xOf, yOf) });
  }

  const rsiVal = hasSeries && active('RSI 14') ? calcRsi(series) : null;
  const rsiColor = rsiVal === null ? '#f5c542' : rsiVal > 70 ? '#ef5350' : rsiVal < 30 ? '#26a69a' : '#f5c542';
  const rsiLabel = rsiVal === null ? '' : rsiVal > 70 ? 'Overbought' : rsiVal < 30 ? 'Oversold' : 'Neutral';
  const macdVal = hasSeries && active('MACD') ? calcMacd(series) : null;
  const stochVal = hasSeries && active('Stochastic') ? calcStochastic(series) : null;
  const stVal = hasSeries && active('Supertrend') ? calcSupertrend(series) : null;
  const hasSubPanel = hasSeries && (active('Volume') || !!rsiVal || !!macdVal || !!stochVal || !!stVal);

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
          <AppIcon name="←" style={styles.backArrow} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>{symbol}</Text>
          <Text style={styles.headerSubtitle}>
            {exchange}
            {hasLiveQuote || usingLive ? ' • LIVE' : ''}
          </Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={styles.chartLtp}>
            {hasLiveQuote ? fmtPrice(liveQuote!.ltp) : hasSeries ? fmtPrice(last.c) : '—'}
          </Text>
          {hasLiveQuote || hasSeries ? (
            <Text style={[styles.chartChange, { color: up ? colors.success : colors.error }]}>
              {up ? '+' : '-'}₹{Math.abs(chg).toFixed(2)} ({up ? '+' : '-'}
              {Math.abs(chgPct).toFixed(2)}%)
            </Text>
          ) : (
            <Text style={styles.chartChange}>—</Text>
          )}
        </View>
      </View>

      <View style={styles.quickRow}>
        <TouchableOpacity
          style={styles.quickBtn}
          onPress={() => navigation.navigate('OptionChain', { symbol })}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <AppIcon name="link" size={14} color={colors.text} style={{ marginRight: 5 }} />
            <Text style={styles.quickBtnText}>Option Chain</Text>
          </View>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.quickBtn, styles.quickBtnHot]}
          onPress={() => navigation.navigate('ScalperMode')}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <AppIcon name="zap" size={14} color="#f5c542" style={{ marginRight: 5 }} />
            <Text style={[styles.quickBtnText, { color: '#f5c542' }]}>Scalper Mode</Text>
          </View>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.quickBtn}
          onPress={() => navigation.navigate('PriceAlert', { symbol })}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <AppIcon name="bell" size={14} color={colors.text} style={{ marginRight: 5 }} />
            <Text style={styles.quickBtnText}>Alert</Text>
          </View>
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
              {symbol} · {range} ·{' '}
              {usingLive
                ? `Live (${liveData?.source === 'angel_one' ? 'Angel One' : 'Yahoo Finance'})`
                : loadingCandles
                ? 'Loading…'
                : chartError
                ? 'Unavailable'
                : '…'}
            </Text>
          </View>

          <View style={{ width: chartW, height: CHART_H }}>
            <Svg width={chartW} height={CHART_H} viewBox={`0 0 ${chartW} ${CHART_H}`}>
              {[0, 1, 2, 3, 4].map(i => (
                <SvgLine
                  key={`g${i}`}
                  x1={0}
                  y1={(CHART_H / 4) * i}
                  x2={chartW}
                  y2={(CHART_H / 4) * i}
                  stroke="#262b36"
                  strokeWidth={1}
                />
              ))}
              <SvgLine
                x1={0}
                y1={baseline}
                x2={chartW}
                y2={baseline}
                stroke="#5c6478"
                strokeWidth={1}
                strokeDasharray="4 4"
              />

              {chartType === 'Line' || chartType === 'Area' || chartType === 'Baseline' ? (
                <>
                  {chartType === 'Area' && (
                    <SvgPath d={areaPath} fill="rgba(79,140,255,0.18)" />
                  )}
                  {chartType === 'Baseline' ? (
                    linePts.slice(1).map((p, i) => {
                      const a = linePts[i];
                      const segColor =
                        a.y <= baseline && p.y <= baseline
                          ? '#26a69a'
                          : a.y >= baseline && p.y >= baseline
                          ? '#ef5350'
                          : '#9aa4b8';
                      return (
                        <SvgLine
                          key={`b${i}`}
                          x1={a.x}
                          y1={a.y}
                          x2={p.x}
                          y2={p.y}
                          stroke={segColor}
                          strokeWidth={1.8}
                        />
                      );
                    })
                  ) : (
                    <SvgPath
                      d={linePath}
                      fill="none"
                      stroke="#4f8cff"
                      strokeWidth={2}
                      strokeLinejoin="round"
                      strokeLinecap="round"
                    />
                  )}
                </>
              ) : chartType === 'Bar' ? (
                shownSeries.map((c, i) => {
                  const col = c.c >= c.o ? '#26a69a' : '#ef5350';
                  const x = xOf(i);
                  return (
                    <React.Fragment key={`bar${i}`}>
                      <SvgLine
                        x1={x}
                        y1={yOf(c.h)}
                        x2={x}
                        y2={yOf(c.l)}
                        stroke={col}
                        strokeWidth={1.4}
                      />
                      <SvgLine
                        x1={x - colW * 0.42}
                        y1={yOf(c.o)}
                        x2={x}
                        y2={yOf(c.o)}
                        stroke={col}
                        strokeWidth={1.4}
                      />
                      <SvgLine
                        x1={x}
                        y1={yOf(c.c)}
                        x2={x + colW * 0.42}
                        y2={yOf(c.c)}
                        stroke={col}
                        strokeWidth={1.4}
                      />
                    </React.Fragment>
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
                  const x = xOf(i);
                  return (
                    <React.Fragment key={`c${i}`}>
                      <SvgLine
                        x1={x}
                        y1={yOf(c.h)}
                        x2={x}
                        y2={yOf(c.l)}
                        stroke={col}
                        strokeWidth={1.2}
                      />
                      <SvgRect
                        x={x - bodyW / 2}
                        y={top}
                        width={bodyW}
                        height={bh}
                        fill={hollow ? 'none' : col}
                        stroke={col}
                        strokeWidth={hollow ? 1.2 : 0}
                        rx={0.6}
                      />
                    </React.Fragment>
                  );
                })
              )}

              {overlayLines.map((ln, idx) => (
                <SvgPath
                  key={`o${idx}`}
                  d={ptsToPath(ln.pts)}
                  fill="none"
                  stroke={ln.color}
                  strokeWidth={1.5}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              ))}
            </Svg>

            {loadingCandles && (
              <View style={styles.chartLoading}>
                <ActivityIndicator size="small" color="#5e72e4" />
                <Text style={styles.chartLoadingText}>Loading chart…</Text>
              </View>
            )}

            {!hasSeries && !loadingCandles && (
              <View style={styles.chartLoading}>
                <Text style={styles.chartLoadingText}>
                  {chartError || 'Chart data unavailable from server'}
                </Text>
                <TouchableOpacity
                  style={{
                    marginTop: 8,
                    borderWidth: 1,
                    borderColor: colors.accent,
                    borderRadius: 8,
                    paddingHorizontal: 14,
                    paddingVertical: 6,
                  }}
                  onPress={() => setRetryKey(k => k + 1)}>
                  <Text style={{ color: colors.accent, fontSize: 10, fontWeight: '700' }}>
                    RETRY
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            {hasSeries && (
              <>
                <Text style={[styles.priceTag, { top: 2 }]}>{fmtPrice(maxV)}</Text>
                <Text style={[styles.priceTag, { bottom: 2 }]}>{fmtPrice(minV)}</Text>
              </>
            )}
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
                  <Text style={styles.indValue}>{fmtOi(last.v)}</Text>
                </View>
                <View style={styles.volRow}>
                  {series.map((c, i) => (
                    <View
                      key={i}
                      style={{
                        flex: 1,
                        height: Math.max(2, ((Number(c.v) || 0) / maxVol) * 44),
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
            <Text style={styles.infoValue}>{hasLiveQuote || hasSeries ? fmtPrice(infoOpen) : '—'}</Text>
          </View>
          <View style={styles.infoCell}>
            <Text style={styles.infoLabel}>High</Text>
            <Text style={styles.infoValue}>{hasLiveQuote || hasSeries ? fmtPrice(infoHigh) : '—'}</Text>
          </View>
          <View style={styles.infoCell}>
            <Text style={styles.infoLabel}>Low</Text>
            <Text style={styles.infoValue}>{hasLiveQuote || hasSeries ? fmtPrice(infoLow) : '—'}</Text>
          </View>
          <View style={styles.infoCell}>
            <Text style={styles.infoLabel}>Prev Close</Text>
            <Text style={styles.infoValue}>{hasLiveQuote || hasSeries ? fmtPrice(infoPrevClose) : '—'}</Text>
          </View>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.btn, styles.buyBtn]}
          onPress={() =>
            navigation.navigate('OrderEntry', { side: 'BUY', symbol, price: hasLiveQuote ? fmtPrice(liveQuote!.ltp) : hasSeries ? fmtPrice(last.c) : '' })
          }>
          <Text style={styles.btnText}>BUY</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.btn, styles.sellBtn]}
          onPress={() =>
            navigation.navigate('OrderEntry', { side: 'SELL', symbol, price: hasLiveQuote ? fmtPrice(liveQuote!.ltp) : hasSeries ? fmtPrice(last.c) : '' })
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
// Index keys supported by the option-chain API. Spot / lot / strikes come from
// the live chain response (never hardcoded numbers).
const CHAIN_INDEXES = [
  { key: 'NIFTY', spot: 0, step: 50, lot: 0, chgPct: 0 },
  { key: 'BANKNIFTY', spot: 0, step: 100, lot: 0, chgPct: 0 },
  { key: 'SENSEX', spot: 0, step: 100, lot: 0, chgPct: 0 },
  { key: 'MIDCPNIFTY', spot: 0, step: 25, lot: 0, chgPct: 0 },
];
const CHAIN_INDEX_KEYS = CHAIN_INDEXES.map(c => c.key);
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
  const requested = String(route?.params?.symbol || 'NIFTY').toUpperCase();
  const initialIndex = CHAIN_INDEX_KEYS.includes(requested) ? requested : 'NIFTY';
  const { getQuote } = useMarketData();
  const [indexKey, setIndexKey] = useState(initialIndex);
  const [expiryRaw, setExpiryRaw] = useState<string | null>(null);
  const [liveChain, setLiveChain] = useState<LiveOptionChain | null>(null);
  const [loadingChain, setLoadingChain] = useState(false);
  const [chainError, setChainError] = useState<string | null>(null);
  const [view, setView] = useState('BOTH');
  const [expandedStrike, setExpandedStrike] = useState<number | null>(null);

  // Live index option chain (read-only, display only) from the server:
  // Angel One SmartAPI when configured, otherwise the real Groww NSE/BSE feed.
  useEffect(() => {
    let cancelled = false;
    setLoadingChain(true);
    setChainError(null);
    fetchLiveOptionChain(indexKey, expiryRaw || undefined)
      .then(res => {
        if (cancelled) return;
        if (res && res.symbol === indexKey && res.rows.length) {
          setLiveChain(res);
          setChainError(null);
        } else {
          setLiveChain(null);
          setChainError('Option chain unavailable from server');
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLiveChain(null);
          setChainError('Option chain unavailable from server');
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingChain(false);
      });
    return () => {
      cancelled = true;
    };
  }, [indexKey, expiryRaw]);

  const liveMode = !!(liveChain && liveChain.symbol === indexKey && liveChain.rows.length > 0);
  const liveSpot = getQuote(indexKey);

  const meta = useMemo(() => {
    const base = CHAIN_INDEXES.find(c => c.key === indexKey) || CHAIN_INDEXES[0];
    return {
      ...base,
      spot: Number(liveChain?.spot) || (liveSpot && liveSpot.ltp) || 0,
      chgPct: liveChain ? Number(liveChain.spotChangePct) || 0 : liveSpot ? liveSpot.change_pct : 0,
      lot: Number(liveChain?.lot) || base.lot,
    };
  }, [indexKey, liveChain, liveSpot]);

  const rows = useMemo(
    () => (liveMode && liveChain ? mapLiveChainRows(liveChain.rows) : []),
    [liveMode, liveChain],
  );
  const atm = liveChain?.atmStrike || 0;

  // When a live chain arrives, expand the new ATM strike's Greeks card.
  useEffect(() => {
    if (liveMode && liveChain) setExpandedStrike(liveChain.atmStrike);
  }, [liveMode, liveChain]);

  const expiryChips = liveChain ? liveChain.expiries.map(formatExpiryLabel) : [];
  const activeExpiry = liveChain ? formatExpiryLabel(expiryRaw || liveChain.expiry) : '—';

  const pickIndex = (key: string) => {
    if (key === indexKey) return;
    setIndexKey(key);
    setExpiryRaw(null);
    setLiveChain(null);
    setExpandedStrike(null);
  };
  const pickExpiry = (exp: string) => {
    if (!liveChain) return;
    const raw = liveChain.expiries.find(e => formatExpiryLabel(e) === exp);
    if (!raw) return;
    if (raw === (expiryRaw || liveChain.expiry)) return;
    setExpiryRaw(raw);
    setLiveChain(null);
  };
  const isAtm = (strike: number) => atm > 0 && Math.abs(strike - atm) < 1;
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
          <AppIcon name="←" style={styles.backArrow} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Option Chain</Text>
          <Text style={styles.headerSubtitle}>
            {meta.key} • {activeExpiry} • Lot {meta.lot || '—'}
            {liveMode ? ' • LIVE' : ''}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.scalperBtn}
          onPress={() => navigation.navigate('ScalperMode')}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <AppIcon name="zap" size={14} color={colors.text} style={{ marginRight: 5 }} />
            <Text style={styles.scalperBtnText}>Scalper</Text>
          </View>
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
          <Text style={styles.spotVal}>{meta.spot > 0 ? fmtPrice(meta.spot).replace('₹', '') : '—'}</Text>
        </View>
        <Text style={[styles.spotChg, { color: meta.chgPct >= 0 ? colors.success : colors.error }]}>
          {meta.chgPct >= 0 ? '+' : ''}
          {meta.chgPct.toFixed(2)}%
        </Text>
        <View style={styles.spotDivider} />
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={styles.spotLabel}>ATM Strike</Text>
          <Text style={styles.spotVal}>{atm > 0 ? fmtInt(atm) : '—'}</Text>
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
                          <AppIcon
                            name={open ? 'chevronUp' : 'chevronDown'}
                            size={12}
                            color={colors.secondaryText}
                          />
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
  const { instruments, getQuote } = useMarketData();
  const { token } = useSession();
  const { data: funds, loading: fundsLoading, error: fundsError } = useAccountData(fetchFunds, []);
  const quote = getQuote(symbol);
  const hasQuote = !!(quote && quote.ltp > 0);
  const routePrice = parsePrice(params.price);
  const ltp = (hasQuote ? quote!.ltp : 0) || routePrice || 0;
  const canon = canonicalSymbol(symbol);
  const instrument = instruments.find(
    i => !!i.id && (canonicalSymbol(i.symbol) === canon || i.symbol === symbol),
  );
  const tradable = !!instrument?.id;

  const [product, setProduct] = useState('Delivery');
  const [orderType, setOrderType] = useState('Market');
  const [qty, setQty] = useState('1');
  const [price, setPrice] = useState(routePrice ? routePrice.toFixed(2) : '');
  const [submitting, setSubmitting] = useState(false);

  const isBuy = side === 'BUY';
  const productOptions = ['Delivery', 'Intraday'];
  const orderTypes = ['Market', 'Limit'];
  const qtyNum = Math.max(1, Number(qty) || 1);
  const execPrice = orderType === 'Market' ? ltp : Number(price) || ltp;
  const orderValue = qtyNum * execPrice;
  const marginFactor = product === 'Intraday' ? 0.2 : 1;
  const requiredMargin = orderValue * marginFactor;

  const pickOrderType = (t: string) => {
    setOrderType(t);
    if (t !== 'Market' && !price && ltp > 0) setPrice(ltp.toFixed(2));
  };

  const submit = async () => {
    if (submitting) return;
    if (!token) {
      Alert.alert('Sign in required', 'Sign in with your Client ID to place orders.');
      return;
    }
    if (!tradable || !instrument) {
      Alert.alert(
        'Not tradable',
        'This contract is not in the tradable instrument list on the server, so an order cannot be placed for it.',
      );
      return;
    }
    if (!execPrice || execPrice <= 0) {
      Alert.alert('Price unavailable', 'No live price is available for this instrument right now.');
      return;
    }
    setSubmitting(true);
    const res = await placeOrderRequest(token, {
      instrument_id: instrument.id as string,
      side,
      type: orderType === 'Market' ? 'MARKET' : 'LIMIT',
      product: product === 'Intraday' ? 'INTRADAY' : 'DELIVERY',
      qty: qtyNum,
      price: orderType === 'Market' ? undefined : execPrice,
    });
    setSubmitting(false);
    if (!res.ok) {
      Alert.alert('Order not placed', res.error || 'The server rejected the order.');
      return;
    }
    const order = res.data.order;
    navigation.navigate('OrderConfirmed', {
      side,
      symbol,
      exchange,
      qty: String(order?.qty ?? qtyNum),
      price: fmtPrice(Number(order?.price ?? execPrice)),
      orderType,
      product,
      status: String(order?.status || 'EXECUTED'),
      orderId: order?.id,
    });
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
          <AppIcon name="✕" style={styles.orderClose} />
        </TouchableOpacity>
      </View>

      <View style={styles.orderLtpRow}>
        <Text style={styles.orderLtp}>{ltp > 0 ? fmtPrice(ltp) : '—'}</Text>
        {hasQuote && quote ? (
          <Text
            style={[
              styles.orderChange,
              { color: (quote.change || 0) >= 0 ? colors.success : colors.error },
            ]}>
            {(quote.change || 0) >= 0 ? '+' : '-'}₹{Math.abs(quote.change || 0).toFixed(2)} (
            {(quote.change_pct || 0) >= 0 ? '+' : '-'}
            {Math.abs(quote.change_pct || 0).toFixed(2)}%)
          </Text>
        ) : (
          <Text style={styles.orderChange}>Live quote unavailable</Text>
        )}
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
        {orderTypes.map(t => (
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
          <Text style={[styles.orderSummaryValue, { color: colors.success }]}>
            {fundsLoading
              ? 'Loading…'
              : fundsError || !funds
              ? 'Unavailable'
              : formatRupees(funds.funds_available)}
          </Text>
        </View>
      </View>

      <View style={styles.orderFooter}>
        {!tradable && (
          <Text style={[styles.orderSummaryLabel, { paddingHorizontal: 16, marginBottom: 6 }]}>
            This contract is not in the tradable instrument list on the server.
          </Text>
        )}
        <TouchableOpacity
          style={[
            styles.orderSubmitBtn,
            { backgroundColor: isBuy ? colors.success : colors.error, opacity: submitting ? 0.6 : 1 },
          ]}
          disabled={submitting}
          onPress={submit}>
          {submitting ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.orderSubmitText}>{side}</Text>
          )}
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
  backArrow: { color: colors.text, fontSize: 20, marginRight: 16 },
  headerTitle: { color: colors.text, fontSize: 15, fontWeight: 'bold' },
  headerSubtitle: { color: colors.secondaryText, fontSize: 10, marginTop: 2 },

  /* Chart */
  chartLtp: { color: colors.text, fontSize: 14, fontWeight: 'bold' },
  chartChange: { color: colors.success, fontSize: 10, marginTop: 2 },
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
  quickBtnText: { color: colors.text, fontSize: 10, fontWeight: '600' },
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
  rangeText: { color: colors.secondaryText, fontSize: 10 },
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
  typeChipText: { color: colors.secondaryText, fontSize: 10 },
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
  chartCardType: { color: colors.text, fontSize: 11, fontWeight: 'bold' },
  chartCardMeta: { color: colors.secondaryText, fontSize: 10 },
  chartLoading: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(27,31,40,0.55)',
  },
  chartLoadingText: { color: colors.secondaryText, fontSize: 11, marginTop: 6 },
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
    fontSize: 10,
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
  indicatorHead: { color: colors.text, fontSize: 11, fontWeight: 'bold' },
  indicatorClear: { color: colors.accent, fontSize: 10, fontWeight: '600' },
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
  indChipText: { color: colors.secondaryText, fontSize: 10 },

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
  indName: { color: colors.text, fontSize: 10, fontWeight: '700' },
  indValue: { color: colors.text, fontSize: 10, fontWeight: '700' },
  indBlock: {
    borderTopWidth: 1,
    borderTopColor: '#252b37',
    paddingTop: 10,
    marginTop: 2,
    marginBottom: 8,
  },
  indSub: { color: colors.secondaryText, fontSize: 10, marginTop: 5 },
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
  gaugeTick: { color: colors.secondaryText, fontSize: 10 },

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
  infoLabel: { color: colors.secondaryText, fontSize: 10 },
  infoValue: { color: colors.text, fontSize: 10, fontWeight: '600' },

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
  btnText: { color: colors.text, fontWeight: 'bold', fontSize: 13 },

  /* Option chain */
  scalperBtn: {
    backgroundColor: '#221d12',
    borderWidth: 1,
    borderColor: '#4a3b1a',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  scalperBtnText: { color: '#f5c542', fontSize: 10, fontWeight: 'bold' },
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
  expChipText: { color: colors.secondaryText, fontSize: 10 },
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
  spotVal: { color: colors.text, fontSize: 13, fontWeight: 'bold', marginTop: 2 },
  spotChg: { color: colors.success, fontSize: 10, fontWeight: '700', marginRight: 12 },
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
  ocViewText: { color: colors.secondaryText, fontSize: 10 },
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
  ocHeadSide: { flex: 1, fontSize: 10, fontWeight: 'bold' },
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
  ocColHead: { flex: 1, color: colors.secondaryText, fontSize: 10, textAlign: 'center' },
  ocItmBg: { backgroundColor: 'rgba(38,166,154,0.07)' },
  ocRowBoth: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: '#20252f',
  },
  ocCell: { flex: 1, color: colors.text, fontSize: 10, textAlign: 'center' },
  ocCellStrong: { flex: 1, color: colors.text, fontSize: 10, fontWeight: '700', textAlign: 'center' },
  ocStrikeCell: { width: 64, alignItems: 'center' },
  ocStrikeText: { color: colors.text, fontSize: 10, fontWeight: 'bold' },
  ocAtmText: {
    color: '#f5c542',
    fontSize: 10,
    fontWeight: 'bold',
    marginTop: 2,
    backgroundColor: '#3a3020',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 3,
    overflow: 'hidden',
  },
  ocTapHint: { color: colors.secondaryText, fontSize: 10, marginTop: 2 },
  ocItmText: { color: '#4fd1c5', fontSize: 10, fontWeight: 'bold', marginTop: 2 },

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
    fontSize: 10,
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
  ocSVal: { flex: 1, color: colors.text, fontSize: 10, textAlign: 'center' },
  ocSValStrong: { flex: 1, color: colors.text, fontSize: 10, fontWeight: '700', textAlign: 'center' },

  greeksWrap: {
    paddingHorizontal: 10,
    paddingTop: 10,
    paddingBottom: 12,
    backgroundColor: '#141821',
    borderBottomWidth: 1,
    borderBottomColor: '#20252f',
  },
  greeksTitle: { color: colors.secondaryText, fontSize: 10, fontWeight: '600', marginBottom: 8 },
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
  greeksLtp: { color: colors.text, fontSize: 10, fontWeight: 'bold' },
  greeksGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  greeksCell: {
    width: '50%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingRight: 6,
    marginBottom: 5,
  },
  greeksLabel: { color: colors.secondaryText, fontSize: 10 },
  greeksValue: { color: colors.text, fontSize: 10, fontWeight: '600' },
  greeksMeta: { color: colors.secondaryText, fontSize: 10, marginTop: 2 },
  greeksBtnRow: { flexDirection: 'row', marginTop: 8 },
  legBtn: { flex: 1, borderRadius: 6, paddingVertical: 7, alignItems: 'center' },
  legBtnText: { color: '#fff', fontSize: 10, fontWeight: 'bold' },

  ocFootnote: {
    color: colors.secondaryText,
    fontSize: 10,
    lineHeight: 13,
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
  orderTitle: { fontSize: 15, fontWeight: 'bold' },
  orderSubtitle: { color: colors.secondaryText, fontSize: 10, marginTop: 2 },
  orderClose: { color: colors.text, fontSize: 17 },
  orderLtpRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, marginBottom: 20 },
  orderLtp: { color: colors.text, fontSize: 19, fontWeight: 'bold', marginRight: 12 },
  orderChange: { fontSize: 11 },
  segmentRow: { flexDirection: 'row', paddingHorizontal: 20, marginBottom: 24 },
  segmentBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#12151c',
    marginRight: 10,
  },
  segmentBtnActive: { backgroundColor: colors.primary },
  segmentText: { color: colors.secondaryText, fontSize: 11 },
  segmentTextActive: { color: colors.text, fontWeight: 'bold' },
  orderInputRow: { flexDirection: 'row', paddingHorizontal: 20, justifyContent: 'space-between' },
  orderInputBox: { width: '48%' },
  orderLabel: { color: colors.secondaryText, fontSize: 10, marginBottom: 6 },
  orderInput: {
    borderBottomWidth: 1,
    borderBottomColor: '#3a4152',
    color: colors.text,
    fontSize: 15,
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
  orderTypeText: { color: colors.secondaryText, fontSize: 10 },
  orderTypeTextActive: { color: colors.text, fontWeight: 'bold' },
  orderSummary: {
    margin: 20,
    padding: 16,
    backgroundColor: '#12151c',
    borderRadius: 10,
  },
  orderSummaryRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  orderSummaryLabel: { color: colors.secondaryText, fontSize: 11 },
  orderSummaryValue: { color: colors.text, fontSize: 11, fontWeight: '600' },
  orderFooter: { marginTop: 'auto', padding: 20 },
  orderSubmitBtn: { padding: 16, borderRadius: 8, alignItems: 'center' },
  orderSubmitText: { color: colors.text, fontWeight: 'bold', fontSize: 14 },
});

export { ChartScreen, OptionChainScreen, OrderEntryScreen };

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  ScrollView,
  Image,
  PanResponder,
  ActivityIndicator,
  useWindowDimensions,
  Alert,
} from 'react-native';
import Svg, { Path, Polygon } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../theme/colors';
import AppIcon from '../components/Icon';
import Text from '../components/AppText';
import {
  canonicalSymbol,
  fetchLiveCandles,
  fetchLiveQuote,
  formatNumber,
  LiveCandle,
  LiveQuote,
} from '../api/market';
import { EtfDetailData, fetchEtfDetail } from '../api/content';
import { useMarketData } from '../store/MarketDataContext';
import {
  CollapsibleHeader,
  DepthTable,
  DetailFooter,
  fmtCompact,
  LineChart,
  OhlcColumns,
  RangeBar,
} from '../components/MarketDetailWidgets';

const CHART_RANGES: { key: string; label: string }[] = [
  { key: '1D', label: '1D' },
  { key: '1W', label: '1W' },
  { key: '1M', label: '1M' },
  { key: '1Y', label: '1Y' },
  { key: '3Y', label: '3Y' },
  { key: '5Y', label: '5Y' },
  { key: 'ALL', label: 'All' },
];

const fmtOrDash = (v?: number | null, decimals = 2): string =>
  v !== null && v !== undefined && Number.isFinite(Number(v)) ? Number(v).toFixed(decimals) : '—';

const fmtInr = (v?: number | null): string =>
  v !== null && v !== undefined && Number.isFinite(Number(v))
    ? `₹ ${Number(v).toLocaleString('en-IN', { maximumFractionDigits: 1 })}`
    : '—';

const fmtLakh = (v: number): string => {
  if (!Number.isFinite(v)) return '—';
  if (Math.abs(v) >= 1e7) return `₹${(v / 1e7).toFixed(2).replace(/\.00$/, '')} Cr`;
  if (Math.abs(v) >= 1e5) return `₹${(v / 1e5).toFixed(1).replace(/\.0$/, '')} L`;
  if (Math.abs(v) >= 1e3) return `₹${(v / 1e3).toFixed(1).replace(/\.0$/, '')} K`;
  return `₹${Math.round(v)}`;
};

const fmtPctAbs = (v?: number | null): string =>
  v !== null && v !== undefined && Number.isFinite(Number(v))
    ? `${Number(v) < 0 ? '' : ''}${Number(v).toFixed(1)}%`
    : '-';

const riskTone = (risk?: string | null): string => {
  const r = String(risk || '').toLowerCase();
  if (!r) return colors.secondaryText;
  if (r.includes('low')) return '#2fd6a3';
  if (r.includes('moderate') && !r.includes('high')) return '#f5c542';
  return '#f0575a';
};

const riskAngle = (risk?: string | null): number => {
  const r = String(risk || '').toLowerCase();
  if (r.includes('low')) return 205;
  if (r.includes('moderately high')) return 290;
  if (r.includes('moderate')) return 250;
  if (r.includes('high')) return 320;
  return 260;
};

const RiskGauge = ({ risk }: { risk?: string | null }) => {
  const angle = riskAngle(risk);
  const rad = (angle * Math.PI) / 180;
  const cx = 22;
  const cy = 20;
  const r = 13;
  const nx = cx + r * Math.cos(rad);
  const ny = cy + r * Math.sin(rad);
  const px = -Math.sin(rad) * 2.2;
  const py = Math.cos(rad) * 2.2;
  return (
    <Svg width={44} height={26}>
      <Path d="M4 22 A 18 18 0 0 1 11 8" stroke="#2fd6a3" strokeWidth={3} fill="none" />
      <Path d="M11 8 A 18 18 0 0 1 33 8" stroke="#f5c542" strokeWidth={3} fill="none" />
      <Path d="M33 8 A 18 18 0 0 1 40 22" stroke="#f0575a" strokeWidth={3} fill="none" />
      <Polygon
        points={`${cx},${cy} ${nx + px},${ny + py} ${nx - px},${ny - py}`}
        fill="#e6e9ef"
      />
    </Svg>
  );
};

/* ------------------------------- Range slider ------------------------------ */

const RangeSlider = ({
  min,
  max,
  step,
  value,
  onChange,
}: {
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (v: number) => void;
}) => {
  const [width, setWidth] = useState(0);
  const widthRef = useRef(0);
  const startRef = useRef(value);
  const valueRef = useRef(value);
  valueRef.current = value;

  const clampSnap = (raw: number) => {
    const snapped = Math.round(raw / step) * step;
    const clamped = Math.min(max, Math.max(min, snapped));
    return Math.round(clamped * 100) / 100;
  };

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        startRef.current = valueRef.current;
      },
      onPanResponderMove: (_evt, gesture) => {
        const w = Math.max(widthRef.current, 1);
        const next = startRef.current + (gesture.dx / w) * (max - min);
        onChange(clampSnap(next));
      },
    }),
  ).current;

  const pct = max > min ? Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100)) : 0;
  return (
    <View
      style={styles.sliderHit}
      onLayout={(e) => {
        const w = e.nativeEvent.layout.width;
        widthRef.current = w;
        setWidth(w);
      }}
      {...pan.panHandlers}>
      <View style={styles.sliderTrack}>
        <View style={[styles.sliderFill, { width: `${pct}%` }]} />
      </View>
      {width > 0 ? (
        <View style={[styles.sliderThumb, { left: `${pct}%` }]} />
      ) : null}
    </View>
  );
};

/* ---------------------------- Returns calculator -------------------------- */

const ReturnsCalculator = ({ etf }: { etf: EtfDetailData | null }) => {
  const [mode, setMode] = useState<'SIP' | 'One-Time'>('SIP');
  const [duration, setDuration] = useState('10Y');
  const [amount, setAmount] = useState(10000);
  const [rate, setRate] = useState<number | null>(null);
  const suggested = etf?.returns?.suggestedReturn;
  const effectiveRate =
    rate !== null
      ? rate
      : Math.min(30, Math.max(1, suggested !== null && suggested !== undefined ? Math.round(Number(suggested) * 10) / 10 : 10.5));
  const years = Number(duration.replace('Y', '')) || 1;

  const { invested, ret, total } = useMemo(() => {
    if (mode === 'SIP') {
      const r = effectiveRate / 1200;
      const n = years * 12;
      const fv = r > 0 ? amount * ((Math.pow(1 + r, n) - 1) / r) * (1 + r) : amount * n;
      return { invested: amount * n, ret: fv - amount * n, total: fv };
    }
    const fv = amount * Math.pow(1 + effectiveRate / 100, years);
    return { invested: amount, ret: fv - amount, total: fv };
  }, [mode, years, amount, effectiveRate]);

  const sentence =
    mode === 'SIP'
      ? `When you invest ₹${amount.toLocaleString('en-IN')} every month for ${years} years`
      : `When you invest ₹${amount.toLocaleString('en-IN')} for ${years} years`;

  return (
    <View>
      <View style={styles.calcTopRow}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={styles.calcTitle}>Returns Calculator</Text>
          <AppIcon name="info" size={14} color={colors.secondaryText} style={{ marginLeft: 6 }} />
        </View>
        <View style={styles.calcToggle}>
          {(['SIP', 'One-Time'] as const).map((m) => (
            <TouchableOpacity
              key={m}
              style={[styles.calcToggleBtn, mode === m && styles.calcToggleBtnActive]}
              onPress={() => setMode(m)}>
              <Text style={[styles.calcToggleText, mode === m && styles.calcToggleTextActive]}>{m}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.calcChips}>
        {['1Y', '3Y', '5Y', '10Y'].map((d) => (
          <TouchableOpacity
            key={d}
            style={[styles.calcChip, duration === d && styles.calcChipActive]}
            onPress={() => setDuration(d)}>
            <Text style={[styles.calcChipText, duration === d && styles.calcChipTextActive]}>{d}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.calcSentence}>{sentence}</Text>

      <View style={styles.calcSummary}>
        <View style={styles.calcSummaryCol}>
          <Text style={styles.calcSummaryLabel}>Investment</Text>
          <Text style={styles.calcSummaryValue}>{fmtLakh(invested)}</Text>
        </View>
        <View style={styles.calcOpCircle}>
          <AppIcon name="plus" size={12} color={colors.text} />
        </View>
        <View style={styles.calcSummaryCol}>
          <Text style={styles.calcSummaryLabel}>Return</Text>
          <Text style={styles.calcSummaryValue}>{fmtLakh(ret)}</Text>
        </View>
        <View style={styles.calcOpCircle}>
          <Text style={styles.calcEquals}>=</Text>
        </View>
        <View style={[styles.calcSummaryCol, { alignItems: 'flex-end' }]}>
          <Text style={styles.calcSummaryLabel}>Total Value</Text>
          <Text style={[styles.calcSummaryValue, { color: '#2fd6a3' }]}>{fmtLakh(total)}</Text>
        </View>
      </View>

      <View style={styles.calcDivider} />

      <View style={styles.sliderLabelRow}>
        <Text style={styles.sliderLabel}>{mode === 'SIP' ? 'Monthly Investment' : 'One-time Investment'}</Text>
        <View style={styles.sliderValueBox}>
          <Text style={styles.sliderValueText}>₹{amount.toLocaleString('en-IN')}</Text>
        </View>
      </View>
      <RangeSlider min={500} max={100000} step={500} value={amount} onChange={setAmount} />

      <View style={[styles.sliderLabelRow, { marginTop: 16 }]}>
        <Text style={styles.sliderLabel}>Expected Returns % (per year)</Text>
        <View style={styles.sliderValueBox}>
          <Text style={styles.sliderValueText}>{effectiveRate.toFixed(1)}%</Text>
        </View>
      </View>
      <RangeSlider min={1} max={30} step={0.5} value={effectiveRate} onChange={(v) => setRate(v)} />
    </View>
  );
};

/* ------------------------------- ETF screen ------------------------------- */

const EtfDetailScreen = ({ navigation, route }: any) => {
  const params = route?.params || {};
  const symbol = canonicalSymbol(params.symbol || '');
  const { width: winW } = useWindowDimensions();
  const cardW = Math.max(270, winW - 48);
  const { getQuote } = useMarketData();

  const [quote, setQuote] = useState<LiveQuote | null>(null);
  const [etf, setEtf] = useState<EtfDetailData | null>(null);
  const [etfLoading, setEtfLoading] = useState(false);
  const [etfError, setEtfError] = useState<string | null>(null);
  const [etfReload, setEtfReload] = useState(0);

  const [chartRange, setChartRange] = useState('ALL');
  const [candles, setCandles] = useState<LiveCandle[]>([]);
  const [chartLoading, setChartLoading] = useState(false);
  const [chartError, setChartError] = useState<string | null>(null);
  const [dayCandles, setDayCandles] = useState<LiveCandle[]>([]);

  const [aboutOpen, setAboutOpen] = useState(true);
  const [metricsOpen, setMetricsOpen] = useState(true);
  const [benchOpen, setBenchOpen] = useState(true);

  const ctxQuote = getQuote(symbol);

  useEffect(() => {
    if (!symbol) return;
    let cancelled = false;
    const load = async () => {
      try {
        const q = await fetchLiveQuote(symbol);
        if (!cancelled && q) setQuote(q);
      } catch {
        // keep context quote / last quote
      }
    };
    load();
    const timer = setInterval(load, 15000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [symbol]);

  useEffect(() => {
    if (!symbol) return;
    let cancelled = false;
    setEtfLoading(true);
    setEtfError(null);
    fetchEtfDetail(symbol)
      .then((data) => {
        if (cancelled) return;
        if (data) setEtf(data);
        else {
          setEtf(null);
          setEtfError('ETF fundamentals are not available from the live feed right now.');
        }
      })
      .catch(() => {
        if (!cancelled) {
          setEtf(null);
          setEtfError('ETF fundamentals are not available from the live feed right now.');
        }
      })
      .finally(() => {
        if (!cancelled) setEtfLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [symbol, etfReload]);

  useEffect(() => {
    if (!symbol) return;
    let cancelled = false;
    setChartLoading(true);
    setChartError(null);
    fetchLiveCandles(symbol, chartRange)
      .then((res) => {
        if (cancelled) return;
        if (res && res.candles.length) setCandles(res.candles);
        else {
          setCandles([]);
          setChartError('Chart data unavailable');
        }
      })
      .catch(() => {
        if (cancelled) return;
        setCandles([]);
        setChartError('Chart data unavailable');
      })
      .finally(() => {
        if (!cancelled) setChartLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [symbol, chartRange]);

  useEffect(() => {
    if (!symbol) return;
    let cancelled = false;
    fetchLiveCandles(symbol, '1D')
      .then((res) => {
        if (!cancelled && res?.candles?.length) setDayCandles(res.candles);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [symbol]);

  const liveQuote = useMemo(() => {
    if (quote && quote.depth) return quote;
    if (ctxQuote && ctxQuote.depth) return ctxQuote;
    return quote || ctxQuote || null;
  }, [quote, ctxQuote]);

  const ltp = liveQuote?.ltp ?? etf?.live.ltp ?? null;
  const change = liveQuote?.change ?? etf?.live.change ?? null;
  const changePct = liveQuote?.change_pct ?? etf?.live.changePct ?? null;
  const up = (change ?? 0) >= 0;

  const open = liveQuote?.open ?? etf?.live.open ?? null;
  const high = liveQuote?.high ?? etf?.live.high ?? null;
  const low = liveQuote?.low ?? etf?.live.low ?? null;
  const prevClose = liveQuote?.close ?? etf?.live.prevClose ?? null;

  const volume = liveQuote?.volume ?? etf?.live.volume ?? null;
  const upperCircuit = liveQuote?.upperCircuit ?? etf?.live.upperCircuit ?? null;
  const lowerCircuit = liveQuote?.lowerCircuit ?? etf?.live.lowerCircuit ?? null;
  const high52 = liveQuote?.high52 ?? etf?.live.week52High ?? null;
  const low52 = liveQuote?.low52 ?? etf?.live.week52Low ?? null;

  const avgTradedPrice = useMemo(() => {
    const direct = liveQuote?.vwap ?? etf?.live.vwap;
    if (direct !== null && direct !== undefined && Number.isFinite(Number(direct)) && Number(direct) > 0) {
      return Number(direct);
    }
    if (dayCandles.length) {
      let pv = 0;
      let vol = 0;
      for (const c of dayCandles) {
        const v = Number(c.v) || 0;
        const p = Number(c.c) || 0;
        if (v > 0 && p > 0) {
          pv += p * v;
          vol += v;
        }
      }
      if (vol > 0) return pv / vol;
    }
    return null;
  }, [liveQuote, etf, dayCandles]);

  const fallbackSincePct =
    chartRange === 'ALL' && candles.length > 1 && Number(candles[0].c) > 0
      ? ((Number(candles[candles.length - 1].c) - Number(candles[0].c)) / Number(candles[0].c)) * 100
      : null;
  const sinceLaunchPct = etf?.returns.sinceLaunchPct ?? fallbackSincePct;
  const launchLabel = etf?.returns.launchLabel;
  const sinceLabel = launchLabel ? `Since launch (${launchLabel})` : 'Since launch';

  const rangeChangeUp = useMemo(() => {
    if (candles.length < 2) return true;
    return Number(candles[candles.length - 1].c) >= Number(candles[0].c);
  }, [candles]);

  const name = etf?.header?.name || params.name || '';
  const exchange = etf?.exchange || 'NSE';
  const headerPrice = ltp !== null && ltp !== undefined ? Number(ltp) : Number(params.price) || null;

  const onBuySell = (side: 'BUY' | 'SELL') => {
    navigation.navigate('OrderEntry', {
      side,
      symbol,
      exchange: 'NSE',
      segment: 'ETF',
      price: headerPrice ? String(headerPrice) : undefined,
      name: name || symbol,
    });
  };

  const onBasket = () => {
    navigation.navigate('InvestmentBaskets', { symbol, name: name || symbol });
  };

  if (!symbol) {
    return (
      <SafeAreaView style={styles.page}>
        <StatusBar barStyle="light-content" />
        <View style={styles.topBar}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <AppIcon name="arrowLeft" size={20} color={colors.text} />
          </TouchableOpacity>
          <Text style={styles.symbolTitle}>ETF Details</Text>
        </View>
        <View style={styles.emptyWrap}>
          <Text style={styles.emptyText}>Search for an ETF to view its live quote and details.</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.page}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <AppIcon name="arrowLeft" size={21} color={colors.text} />
        </TouchableOpacity>
        <View style={{ flex: 1, marginLeft: 4 }}>
          <Text style={styles.symbolTitle} numberOfLines={1}>
            {symbol}
          </Text>
          <Text style={styles.symbolSub} numberOfLines={1}>
            {name ? `${name} • ${exchange}` : exchange}
          </Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={[styles.headerPrice, { color: up ? '#2fd6a3' : '#f0575a' }]}>
              {headerPrice !== null ? `₹${Number(headerPrice).toFixed(2)}` : '—'}
            </Text>
            <AppIcon
              name={up ? 'arrowUp' : 'arrowDown'}
              size={12}
              color={up ? '#2fd6a3' : '#f0575a'}
              style={{ marginLeft: 3 }}
            />
          </View>
          <Text style={[styles.headerChange, { color: up ? '#2fd6a3' : '#f0575a' }]}>
            {change !== null && changePct !== null
              ? `${Number(change) >= 0 ? '+' : ''}${Number(change).toFixed(2)} (${Number(changePct) >= 0 ? '+' : ''}${Number(changePct).toFixed(2)}%)`
              : params.change || '—'}
          </Text>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 16 }}>
        {/* Returns */}
        <View style={styles.returnsBlock}>
          <Text style={styles.returnsLabel}>Returns</Text>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap' }}>
            <Text style={[styles.returnsValue, { color: rangeChangeUp ? '#2fd6a3' : '#f0575a' }]}>
              {sinceLaunchPct !== null && sinceLaunchPct !== undefined
                ? `${Number(sinceLaunchPct).toFixed(2)}%`
                : '—'}
            </Text>
            <Text style={styles.returnsSince}> {sinceLabel}</Text>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingLeft: 14, paddingRight: 14, paddingBottom: 4 }}
            snapToInterval={cardW + 12}
            decelerationRate="fast">
            {/* OHLC + market depth card */}
            <View style={[styles.hCard, { width: cardW }]}>
              <OhlcColumns open={open} high={high} low={low} prevClose={prevClose} />
              <DepthTable depth={liveQuote?.depth} />
            </View>

            {/* Chart preview card */}
            <View style={[styles.hCard, styles.chartCard, { width: cardW }]}>
              <LineChart
                candles={candles}
                color={rangeChangeUp ? '#2fd6a3' : '#f0575a'}
                height={208}
                loading={chartLoading}
                error={chartError}
              />
              <View style={styles.chartRangeRow}>
                {CHART_RANGES.map((r) => {
                  const active = chartRange === r.key;
                  return (
                    <TouchableOpacity
                      key={r.key}
                      style={styles.chartRangeBtn}
                      onPress={() => setChartRange(r.key)}>
                      <Text style={[styles.chartRangeText, active && styles.chartRangeTextActive]}>
                        {r.label}
                      </Text>
                      {active ? <View style={styles.chartRangeLine} /> : null}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          </ScrollView>
        </View>

        {/* Start ETF SIP */}
        <TouchableOpacity
          style={styles.sipRow}
          activeOpacity={0.85}
          onPress={() =>
            navigation.navigate('SipSetup', {
              name: `${symbol} ETF SIP`,
              mode: 'SIP',
              minSip: '₹500',
              returns:
                etf?.returns.suggestedReturn !== null && etf?.returns.suggestedReturn !== undefined
                  ? `${Number(etf.returns.suggestedReturn).toFixed(1)}%`
                  : '',
            })
          }>
          <View style={styles.sipIconBox}>
            <AppIcon name="calendar" size={19} color="#5f8cff" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.sipTitle}>Start ETF SIP</Text>
            <Text style={styles.sipSub}>Invest monthly in this ETF.</Text>
          </View>
          <AppIcon name="chevronRight" size={19} color={colors.text} />
        </TouchableOpacity>

        {/* ETF Activity */}
        <View style={styles.block}>
          <Text style={styles.blockTitle}>ETF Activity</Text>
          <View style={styles.activityRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.activityLabel}>Avg. Traded Price</Text>
              <Text style={styles.activityValue}>{fmtOrDash(avgTradedPrice)}</Text>
            </View>
            <View style={{ flex: 1, alignItems: 'flex-end' }}>
              <Text style={styles.activityLabel}>Volume</Text>
              <Text style={styles.activityValue}>{fmtCompact(volume)}</Text>
            </View>
          </View>
          <View style={[styles.activityRow, { marginTop: 14 }]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.activityLabel}>LCL</Text>
              <Text style={styles.activityValue}>{fmtOrDash(lowerCircuit)}</Text>
            </View>
            <View style={{ flex: 1, alignItems: 'flex-end' }}>
              <Text style={styles.activityLabel}>UCL</Text>
              <Text style={styles.activityValue}>{fmtOrDash(upperCircuit)}</Text>
            </View>
          </View>
          <RangeBar low={lowerCircuit} high={upperCircuit} value={ltp} />

          <View style={[styles.activityRow, { marginTop: 18 }]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.activityLabel}>52 Week Low</Text>
              <Text style={styles.activityValue}>{fmtOrDash(low52)}</Text>
            </View>
            <View style={{ flex: 1, alignItems: 'flex-end' }}>
              <Text style={styles.activityLabel}>52 Week High</Text>
              <Text style={styles.activityValue}>{fmtOrDash(high52)}</Text>
            </View>
          </View>
          <RangeBar low={low52} high={high52} value={ltp} />
        </View>

        {/* About the ETF */}
        <View style={styles.block}>
          <CollapsibleHeader title="About the ETF" expanded={aboutOpen} onToggle={() => setAboutOpen(v => !v)} />
          {aboutOpen ? (
            etf ? (
              <View>
                <Text style={styles.fieldLabel}>Name</Text>
                <Text style={styles.fieldValue}>{etf.about.name}</Text>
                <View style={styles.gridDivider} />
                <View style={styles.gridRow}>
                  <View style={styles.gridCell}>
                    <Text style={styles.fieldLabel}>AUM</Text>
                    <Text style={styles.fieldValue}>
                      {etf.about.aumCrores !== null && etf.about.aumCrores !== undefined
                        ? `${fmtInr(etf.about.aumCrores)} CR`
                        : '—'}
                    </Text>
                  </View>
                  <View style={styles.gridCell}>
                    <Text style={styles.fieldLabel}>No. of stocks</Text>
                    <Text style={styles.fieldValue}>
                      {etf.about.totalStocks !== null && etf.about.totalStocks !== undefined
                        ? String(etf.about.totalStocks)
                        : '—'}
                    </Text>
                  </View>
                </View>
                <View style={styles.gridDivider} />
                <View style={styles.gridRow}>
                  <View style={styles.gridCell}>
                    <Text style={styles.fieldLabel}>Founded In</Text>
                    <Text style={styles.fieldValue}>{etf.about.foundedIn ?? '—'}</Text>
                  </View>
                  <View style={[styles.gridCell, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }]}>
                    <View>
                      <Text style={styles.fieldLabel}>Risk</Text>
                      <Text style={[styles.fieldValue, { color: riskTone(etf.about.risk) }]}>
                        {etf.about.risk || '—'}
                      </Text>
                    </View>
                    <RiskGauge risk={etf.about.risk} />
                  </View>
                </View>
                <View style={styles.gridDivider} />
                <Text style={styles.fieldLabel}>Manager</Text>
                <Text style={styles.fieldValue}>{etf.about.manager || '—'}</Text>
                {etf.about.description ? (
                  <Text style={styles.aboutDesc}>{etf.about.description}</Text>
                ) : null}
                {etf.about.benchmark ? (
                  <Text style={styles.aboutMeta}>Benchmark: {etf.about.benchmark}</Text>
                ) : null}
              </View>
            ) : etfLoading ? (
              <View style={styles.loadingRow}>
                <ActivityIndicator size="small" color={colors.accent} />
              </View>
            ) : (
              <View style={{ paddingBottom: 8 }}>
                <Text style={styles.unavailableText}>
                  {etfError || 'Fundamentals are not available from the live feed right now.'}
                </Text>
                <TouchableOpacity onPress={() => setEtfReload(v => v + 1)}>
                  <Text style={styles.retryText}>RETRY</Text>
                </TouchableOpacity>
              </View>
            )
          ) : null}
        </View>

        {/* Key Metrics */}
        <View style={styles.block}>
          <CollapsibleHeader title="Key Metrics" expanded={metricsOpen} onToggle={() => setMetricsOpen(v => !v)} info />
          {metricsOpen ? (
            etf ? (
              <View>
                <View style={styles.gridRow}>
                  <View style={styles.gridCell}>
                    <Text style={styles.fieldLabel}>Expense Ratio</Text>
                    <Text style={styles.fieldValue}>
                      {etf.keyMetrics.expenseRatio !== null && etf.keyMetrics.expenseRatio !== undefined
                        ? `${Number(etf.keyMetrics.expenseRatio).toFixed(2)} %`
                        : 'NA'}
                    </Text>
                  </View>
                  <View style={styles.gridCell}>
                    <Text style={styles.fieldLabel}>iNAV</Text>
                    <Text style={styles.fieldValue}>
                      {etf.keyMetrics.inav !== null && etf.keyMetrics.inav !== undefined
                        ? `₹ ${Number(etf.keyMetrics.inav).toFixed(2)}`
                        : 'NA'}
                    </Text>
                  </View>
                </View>
                <View style={styles.gridDivider} />
                <View style={styles.gridRow}>
                  <View style={styles.gridCell}>
                    <Text style={styles.fieldLabel}>P/E</Text>
                    <Text style={styles.fieldValue}>
                      {etf.keyMetrics.peRatio !== null && etf.keyMetrics.peRatio !== undefined
                        ? Number(etf.keyMetrics.peRatio).toFixed(2)
                        : 'NA'}
                    </Text>
                  </View>
                  <View style={styles.gridCell}>
                    <Text style={styles.fieldLabel}>P/B</Text>
                    <Text style={styles.fieldValue}>
                      {etf.keyMetrics.pbRatio !== null && etf.keyMetrics.pbRatio !== undefined
                        ? Number(etf.keyMetrics.pbRatio).toFixed(2)
                        : 'NA'}
                    </Text>
                  </View>
                </View>
                <View style={styles.gridDivider} />
                <Text style={styles.fieldLabel}>Tracking Error</Text>
                <Text style={styles.fieldValue}>
                  {etf.keyMetrics.trackingError !== null && etf.keyMetrics.trackingError !== undefined
                    ? `${Number(etf.keyMetrics.trackingError).toFixed(2)} %`
                    : 'NA'}
                </Text>
              </View>
            ) : (
              <Text style={styles.unavailableText}>
                {etfLoading ? 'Loading key metrics…' : 'Key metrics are not available from the live feed right now.'}
              </Text>
            )
          ) : null}
        </View>

        {/* Returns Benchmarking */}
        <View style={styles.block}>
          <CollapsibleHeader
            title="Returns Benchmarking"
            expanded={benchOpen}
            onToggle={() => setBenchOpen(v => !v)}
          />
          {benchOpen ? (
            etf?.benchmarking?.rows?.length ? (
              <View>
                <View style={styles.benchRow}>
                  <View style={{ flex: 1.5 }} />
                  {['1Y', '3Y', '5Y', 'All'].map((c) => (
                    <Text key={c} style={styles.benchHeadCell}>
                      {c}
                    </Text>
                  ))}
                </View>
                <View style={styles.benchDivider} />
                {etf.benchmarking.rows.map((row) => (
                  <View key={row.key} style={styles.benchRow}>
                    <Text style={styles.benchLabel} numberOfLines={1}>
                      {row.label}
                    </Text>
                    {[row.y1, row.y3, row.y5, row.all].map((val, idx) => (
                      <Text key={idx} style={styles.benchCell}>
                        {row.kind === 'rank'
                          ? val !== null && val !== undefined
                            ? String(Math.round(Number(val)))
                            : '-'
                          : fmtPctAbs(val)}
                      </Text>
                    ))}
                  </View>
                ))}
              </View>
            ) : (
              <Text style={styles.unavailableText}>
                {etfLoading ? 'Loading returns benchmarking…' : 'Returns benchmarking is not available from the live feed right now.'}
              </Text>
            )
          ) : null}
        </View>

        {/* Returns Calculator */}
        <View style={styles.block}>
          <ReturnsCalculator etf={etf} />
        </View>

        {/* Similar ETFs */}
        <View style={styles.block}>
          <Text style={styles.blockTitle}>Similar ETFs</Text>
          {etf?.peers?.length ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingRight: 14 }}>
              {etf.peers.map((p) => {
                const pUp = (p.changePct ?? 0) >= 0;
                return (
                  <TouchableOpacity
                    key={`${p.symbol}-${p.isin || ''}`}
                    style={styles.peerCard}
                    activeOpacity={0.85}
                    onPress={() => navigation.push('EtfDetail', { symbol: p.symbol, name: p.name })}>
                    {p.logoUrl ? (
                      <View style={styles.peerLogoWrap}>
                        <Image source={{ uri: p.logoUrl }} style={styles.peerLogoImg} resizeMode="contain" />
                      </View>
                    ) : (
                      <View style={[styles.peerLogoWrap, { backgroundColor: '#2a3140' }]}>
                        <Text style={styles.peerLogoInitial}>{p.symbol.slice(0, 2)}</Text>
                      </View>
                    )}
                    <Text style={styles.peerSymbol} numberOfLines={1}>
                      {p.symbol}
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 5 }}>
                      <Text style={[styles.peerPrice, { color: pUp ? '#2fd6a3' : '#f0575a' }]}>
                        {p.ltp !== null && p.ltp !== undefined ? `₹${Number(p.ltp).toFixed(2)}` : '—'}
                      </Text>
                      <AppIcon
                        name={pUp ? 'arrowUp' : 'arrowDown'}
                        size={11}
                        color={pUp ? '#2fd6a3' : '#f0575a'}
                        style={{ marginLeft: 3 }}
                      />
                    </View>
                    <Text style={styles.peerReturn}>
                      1Y return {p.return1Y !== null && p.return1Y !== undefined ? `${Number(p.return1Y).toFixed(2)}%` : 'NA'}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          ) : (
            <Text style={styles.unavailableText}>
              {etfLoading ? 'Loading similar ETFs…' : 'Similar ETFs are not available from the live feed right now.'}
            </Text>
          )}
        </View>
      </ScrollView>

      <DetailFooter
        starred={false}
        onStar={() => Alert.alert('Watchlist', `${symbol} added to your watchlist.`)}
        onCharts={() =>
          navigation.navigate('Chart', { symbol, exchange: `NSE • ETF`, price: headerPrice ? String(headerPrice) : undefined })
        }
        onAlert={() => navigation.navigate('PriceAlert', { symbol })}
        onBasket={onBasket}
        onBuy={() => onBuySell('BUY')}
        onSell={() => onBuySell('SELL')}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#0f131b' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 12,
  },
  backBtn: { paddingRight: 10, paddingVertical: 4 },
  symbolTitle: { color: colors.text, fontSize: 17, fontWeight: 'bold' },
  symbolSub: { color: colors.secondaryText, fontSize: 11, marginTop: 3 },
  headerPrice: { fontSize: 17, fontWeight: 'bold' },
  headerChange: { fontSize: 11, marginTop: 3 },
  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 30 },
  emptyText: { color: colors.secondaryText, fontSize: 13, textAlign: 'center' },

  returnsBlock: { paddingTop: 6, paddingBottom: 4 },
  returnsLabel: { color: colors.secondaryText, fontSize: 12, marginLeft: 14 },
  returnsValue: { fontSize: 20, fontWeight: 'bold', marginLeft: 14, marginTop: 3 },
  returnsSince: { color: colors.text, fontSize: 13, marginLeft: 2 },

  hCard: {
    backgroundColor: '#161b24',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#232a36',
    paddingHorizontal: 10,
    paddingTop: 8,
    marginRight: 12,
  },
  chartCard: { paddingTop: 6, paddingBottom: 6, paddingHorizontal: 4 },
  chartRangeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    marginTop: 4,
  },
  chartRangeBtn: { alignItems: 'center', paddingVertical: 4, paddingHorizontal: 4 },
  chartRangeText: { color: colors.secondaryText, fontSize: 11.5 },
  chartRangeTextActive: { color: '#5f8cff', fontWeight: '700' },
  chartRangeLine: { height: 2, width: '100%', backgroundColor: '#5f8cff', marginTop: 4, borderRadius: 1 },

  sipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 14,
    marginTop: 10,
    backgroundColor: '#121720',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#1f2531',
  },
  sipIconBox: {
    width: 38,
    height: 38,
    borderRadius: 8,
    backgroundColor: '#1a2336',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  sipTitle: { color: colors.text, fontSize: 15, fontWeight: '700' },
  sipSub: { color: colors.secondaryText, fontSize: 12, marginTop: 3 },

  block: {
    backgroundColor: '#121720',
    marginTop: 10,
    paddingHorizontal: 14,
    paddingTop: 4,
    paddingBottom: 16,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#1f2531',
  },
  blockTitle: { color: colors.text, fontSize: 15, fontWeight: '700', marginTop: 12, marginBottom: 12 },
  activityRow: { flexDirection: 'row', alignItems: 'flex-start' },
  activityLabel: { color: colors.secondaryText, fontSize: 11.5, marginBottom: 5 },
  activityValue: { color: colors.text, fontSize: 14, fontWeight: '500' },

  fieldLabel: { color: colors.secondaryText, fontSize: 11, marginBottom: 4 },
  fieldValue: { color: colors.text, fontSize: 14, fontWeight: '500' },
  gridDivider: { height: 1, backgroundColor: '#1f2531', marginVertical: 12 },
  gridRow: { flexDirection: 'row' },
  gridCell: { flex: 1, paddingRight: 10 },
  aboutDesc: { color: colors.secondaryText, fontSize: 11.5, lineHeight: 17, marginTop: 12 },
  aboutMeta: { color: colors.secondaryText, fontSize: 11, marginTop: 6 },

  loadingRow: { paddingVertical: 16, alignItems: 'center' },
  unavailableText: { color: colors.secondaryText, fontSize: 12, lineHeight: 18, paddingBottom: 4 },
  retryText: { color: colors.accent, fontSize: 11, fontWeight: '700', marginTop: 8 },

  benchRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
  benchHeadCell: { width: 66, color: colors.secondaryText, fontSize: 12, textAlign: 'right' },
  benchLabel: { flex: 1.5, color: colors.text, fontSize: 12.5, fontWeight: '500' },
  benchCell: { width: 66, color: colors.text, fontSize: 12.5, textAlign: 'right' },
  benchDivider: { height: 1, backgroundColor: '#1f2531', marginBottom: 2 },

  calcTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  calcTitle: { color: colors.text, fontSize: 15, fontWeight: '700' },
  calcToggle: {
    flexDirection: 'row',
    backgroundColor: '#171c26',
    borderRadius: 18,
    padding: 3,
    borderWidth: 1,
    borderColor: '#232a36',
  },
  calcToggleBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 15 },
  calcToggleBtnActive: { backgroundColor: '#243158' },
  calcToggleText: { color: colors.secondaryText, fontSize: 12 },
  calcToggleTextActive: { color: '#6f93ff', fontWeight: '700' },
  calcChips: { flexDirection: 'row', marginTop: 14 },
  calcChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#2a3140',
    marginRight: 10,
  },
  calcChipActive: { borderColor: '#5f8cff', backgroundColor: '#1b2440' },
  calcChipText: { color: colors.text, fontSize: 12.5 },
  calcChipTextActive: { color: '#6f93ff', fontWeight: '700' },
  calcSentence: { color: colors.secondaryText, fontSize: 12.5, marginTop: 16, lineHeight: 18 },
  calcSummary: { flexDirection: 'row', alignItems: 'center', marginTop: 16 },
  calcSummaryCol: { flex: 1 },
  calcSummaryLabel: { color: colors.secondaryText, fontSize: 11 },
  calcSummaryValue: { color: colors.text, fontSize: 16, fontWeight: '600', marginTop: 5 },
  calcOpCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#2a3140',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 6,
  },
  calcEquals: { color: colors.text, fontSize: 15, fontWeight: '600' },
  calcDivider: { height: 1, backgroundColor: '#1f2531', marginTop: 16, marginBottom: 14 },
  sliderLabelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sliderLabel: { color: colors.secondaryText, fontSize: 12.5, flex: 1, marginRight: 8 },
  sliderValueBox: {
    backgroundColor: '#0b0f16',
    borderRadius: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    minWidth: 78,
    alignItems: 'flex-end',
  },
  sliderValueText: { color: colors.text, fontSize: 13, fontWeight: '600' },
  sliderHit: { height: 34, justifyContent: 'center', marginTop: 6 },
  sliderTrack: { height: 4, borderRadius: 2, backgroundColor: '#2a3140', overflow: 'hidden' },
  sliderFill: { height: 4, backgroundColor: '#4d6bff' },
  sliderThumb: {
    position: 'absolute',
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#4d6bff',
    marginLeft: -9,
  },

  peerCard: {
    width: 166,
    backgroundColor: '#161b24',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#232a36',
    padding: 12,
    marginRight: 10,
  },
  peerLogoWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginBottom: 10,
  },
  peerLogoImg: { width: 26, height: 26 },
  peerLogoInitial: { color: colors.text, fontSize: 12, fontWeight: '700' },
  peerSymbol: { color: colors.text, fontSize: 13, fontWeight: '600' },
  peerPrice: { fontSize: 13, fontWeight: '600' },
  peerReturn: { color: colors.secondaryText, fontSize: 11, marginTop: 5 },
});

export { EtfDetailScreen };
export default EtfDetailScreen;

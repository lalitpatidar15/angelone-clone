import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { colors } from '../theme/colors';
import Text from './AppText';

/* -------------------------------------------------------------------------- */
/*                         TRADINGVIEW EMBED CHART                            */
/* -------------------------------------------------------------------------- */
/* Uses TradingView's official Advanced Chart widget inside a WebView so the  */
/* chart keeps TradingView's live data, pan/zoom, timeframes and indicators.  */

const INDEX_SYMBOLS: Record<string, string> = {
  NIFTY: 'NSE:NIFTY',
  'NIFTY 50': 'NSE:NIFTY',
  NIFTY50: 'NSE:NIFTY',
  BANKNIFTY: 'NSE:BANKNIFTY',
  FINNIFTY: 'NSE:FINNIFTY',
  MIDCPNIFTY: 'NSE:MIDCPNIFTY',
  SENSEX: 'BSE:SENSEX',
  BANKEX: 'BSE:BANKEX',
};

export const toTradingViewSymbol = (symbol: string, exchange?: string): string => {
  const raw = String(symbol || 'NIFTY').trim().toUpperCase();
  if (!raw) return 'NSE:NIFTY';
  if (raw.includes(':')) return raw;

  // Some callers pass an option/future contract label such as
  // "NIFTY 25DEC 25000 CE". TradingView's widget needs the underlying symbol.
  const firstToken = raw.split(/\s+/)[0];
  if (INDEX_SYMBOLS[raw]) return INDEX_SYMBOLS[raw];
  if (INDEX_SYMBOLS[firstToken]) return INDEX_SYMBOLS[firstToken];

  const clean = firstToken.replace(/\.(NS|BO)$/i, '');
  const exch = String(exchange || '').toUpperCase();
  const prefix = exch.includes('BSE') ? 'BSE' : 'NSE';
  return `${prefix}:${clean}`;
};

const RANGE_CONFIG: Record<string, { range: string; interval: string }> = {
  '1D': { range: '1D', interval: '5' },
  '1W': { range: '5D', interval: '30' },
  '1M': { range: '1M', interval: '60' },
  '3M': { range: '3M', interval: 'D' },
  '1Y': { range: '1Y', interval: 'W' },
  '3Y': { range: '5Y', interval: 'W' },
  '5Y': { range: '5Y', interval: 'M' },
  ALL: { range: 'ALL', interval: 'M' },
};

const STYLE_MAP: Record<string, string> = {
  Candles: '1',
  Hollow: '9',
  'Heikin Ashi': '8',
  Line: '2',
  Area: '3',
  Baseline: '10',
  Bar: '0',
};

const STUDY_MAP: Record<string, string> = {
  'SMA 20': 'MASimple@20',
  'EMA 50': 'MAExp@50',
  VWAP: 'VWAP',
  Bollinger: 'BB@20',
  'RSI 14': 'RSI@14',
  MACD: 'MACD@12,26,9',
  Stochastic: 'Stochastic@14,3,3',
  Supertrend: 'Supertrend@10,3',
};

const safeJson = (value: unknown) =>
  JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');

const buildChartHtml = (
  symbol: string,
  exchange: string | undefined,
  range: string,
  chartType: string,
  indicators: string[],
) => {
  const tvSymbol = toTradingViewSymbol(symbol, exchange);
  const rangeCfg = RANGE_CONFIG[range] || RANGE_CONFIG['1D'];
  const studies = indicators
    .map(name => STUDY_MAP[name])
    .filter((name): name is string => !!name);

  const config = {
    autosize: true,
    symbol: tvSymbol,
    interval: rangeCfg.interval,
    range: rangeCfg.range,
    timezone: 'Asia/Kolkata',
    theme: 'dark',
    style: STYLE_MAP[chartType] || '1',
    locale: 'en',
    backgroundColor: '#11151d',
    gridColor: 'rgba(255, 255, 255, 0.06)',
    hide_top_toolbar: true,
    hide_side_toolbar: true,
    hide_legend: false,
    hide_volume: !indicators.includes('Volume'),
    allow_symbol_change: false,
    withdateranges: false,
    save_image: false,
    details: false,
    hotlist: false,
    calendar: false,
    studies,
    support_host: 'https://www.tradingview.com',
  };

  return `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
    <style>
      html, body {
        margin: 0;
        padding: 0;
        width: 100%;
        height: 100%;
        overflow: hidden;
        background: #11151d;
      }
      .tradingview-widget-container {
        width: 100%;
        height: 100%;
        background: #11151d;
      }
      .tradingview-widget-container__widget {
        width: 100%;
        height: calc(100% - 32px);
      }
      .tradingview-widget-copyright {
        height: 32px;
        line-height: 32px;
        font-size: 11px !important;
        text-align: center !important;
        font-family: -apple-system, BlinkMacSystemFont, 'Trebuchet MS', Roboto, Ubuntu, sans-serif !important;
        color: #7f8a9f !important;
        background: #11151d;
      }
      .tradingview-widget-copyright a {
        color: #7f8a9f !important;
        text-decoration: none !important;
      }
      .tradingview-widget-copyright .blue-text {
        color: #5b8cff !important;
      }
    </style>
  </head>
  <body>
    <div class="tradingview-widget-container">
      <div class="tradingview-widget-container__widget"></div>
      <div class="tradingview-widget-copyright">
        <a href="https://www.tradingview.com/" rel="noopener nofollow" target="_blank">
          <span class="blue-text">Track all markets on TradingView</span>
        </a>
      </div>
      <script type="text/javascript"
        src="https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js"
        async>
        ${safeJson(config)}
      </script>
    </div>
  </body>
</html>`;
};

interface TradingViewChartProps {
  symbol: string;
  exchange?: string;
  range: string;
  chartType: string;
  indicators: string[];
  height: number;
}

const TradingViewChart = ({
  symbol,
  exchange,
  range,
  chartType,
  indicators,
  height,
}: TradingViewChartProps) => {
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  // Memoized html source so WebView key changes only on real prop changes
  const source = useMemo(
    () => ({ html: buildChartHtml(symbol, exchange, range, chartType, indicators), baseUrl: 'https://www.tradingview.com' }),
    [symbol, exchange, range, chartType, indicators],
  );

  useEffect(() => {
    setLoading(true);
    setFailed(false);
  }, [symbol, exchange, range, chartType, indicators, reloadKey]);

  return (
    <View style={[styles.wrap, { height }]}>
      <WebView
        key={`${symbol}-${exchange || ''}-${range}-${chartType}-${reloadKey}`}
        source={source}
        style={styles.webview}
        originWhitelist={['*']}
        javaScriptEnabled
        domStorageEnabled
        allowsInlineMediaPlayback
        setSupportMultipleWindows={false}
        scrollEnabled={false}
        bounces={false}
        overScrollMode="never"
        androidLayerType="hardware"
        onLoadStart={() => {
          setLoading(true);
          setFailed(false);
        }}
        onLoadEnd={() => {
          // The TradingView widget injects its iframe asynchronously, so keep
          // the loader up briefly after the shell page finishes loading.
          setTimeout(() => setLoading(false), 450)
        }}
        onError={() => {
          setLoading(false);
          setFailed(true);
        }}
        onHttpError={() => {
          setLoading(false);
          setFailed(true);
        }}
      />

      {loading && !failed && (
        <View style={styles.overlay} pointerEvents="none">
          <ActivityIndicator size="small" color={colors.accent} />
          <Text style={styles.loadingText}>Loading TradingView chart…</Text>
        </View>
      )}

      {failed && (
        <View style={styles.overlay}>
          <Text style={styles.errorText}>Could not load TradingView chart</Text>
          <TouchableOpacity
            style={styles.retryBtn}
            onPress={() => setReloadKey(k => k + 1)}>
            <Text style={styles.retryText}>RETRY</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: '#11151d',
  },
  webview: {
    flex: 1,
    backgroundColor: '#11151d',
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(17, 21, 29, 0.92)',
  },
  loadingText: {
    color: colors.secondaryText,
    fontSize: 11,
    marginTop: 8,
  },
  errorText: {
    color: colors.secondaryText,
    fontSize: 11,
    textAlign: 'center',
    paddingHorizontal: 16,
  },
  retryBtn: {
    marginTop: 10,
    borderWidth: 1,
    borderColor: colors.accent,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  retryText: {
    color: colors.accent,
    fontSize: 10,
    fontWeight: '700',
  },
});

export default TradingViewChart;

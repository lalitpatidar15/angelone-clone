import React, { useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  ScrollView,
  useWindowDimensions,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../theme/colors';
import AppIcon from '../components/Icon';
import Text from '../components/AppText';
import { useMarketData } from '../store/MarketDataContext';
import {
  canonicalSymbol,
  fetchLiveCandles,
  fetchLiveQuote,
  formatNumber,
  formatSigned,
  formatSignedPct,
  LiveCandle,
  LiveQuote,
} from '../api/market';
import {
  DepthTable,
  LineChart,
  OhlcColumns,
} from '../components/MarketDetailWidgets';

const StockDetailScreen = ({ navigation, route }: any) => {
  const params = route?.params || {};
  const symbol = canonicalSymbol(params.symbol || '') || params.symbol || '';
  const { width: winW } = useWindowDimensions();
  const cardW = Math.max(260, winW - 44);
  const { getQuote } = useMarketData();
  const ctxQuote = getQuote(symbol);

  const [localQuote, setLocalQuote] = useState<LiveQuote | null>(null);
  const [candles, setCandles] = useState<LiveCandle[]>([]);
  const [chartLoading, setChartLoading] = useState(false);
  const [chartError, setChartError] = useState<string | null>(null);

  useEffect(() => {
    if (!symbol) return;
    let cancelled = false;
    const load = async () => {
      try {
        const q = await fetchLiveQuote(symbol);
        if (!cancelled && q) setLocalQuote(q);
      } catch {
        // keep context quote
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
    setChartLoading(true);
    setChartError(null);
    fetchLiveCandles(symbol, '1D')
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
  }, [symbol]);

  const quote = ctxQuote || localQuote;
  const depth = localQuote?.depth || ctxQuote?.depth || null;
  const live = !!(quote && quote.ltp > 0);
  const livePriceParam = live ? quote!.ltp : undefined;

  const price = live ? `₹${formatNumber(quote!.ltp)}` : params.price || '—';
  const change = live
    ? `${formatSigned(quote!.change)} (${formatSignedPct(quote!.change_pct)})`
    : params.change || 'Live price unavailable';
  const up = live ? quote!.change >= 0 : params.up !== undefined ? params.up : false;
  const exchangeLabel = params.exchange || 'NSE';
  const name = params.name || '';
  const exchangeShort = String(exchangeLabel).split('•')[0].trim() || 'NSE';

  const headerSub = name ? `${name} • ${exchangeShort}` : exchangeLabel;
  const open = live ? quote!.open : null;
  const high = live ? quote!.high : null;
  const low = live ? quote!.low : null;
  const prevClose = live ? quote!.close : null;

  return (
    <SafeAreaView style={styles.page}>
      <StatusBar barStyle="light-content" />

      {/* Dimmed backdrop + swipe-up hint from the reference screen */}
      <View style={styles.backdrop}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <AppIcon name="arrowLeft" size={18} color={'rgba(255,255,255,0.55)'} />
        </TouchableOpacity>
        <View style={styles.swipeHint}>
          <AppIcon name="chevronUp" size={22} color={colors.text} />
          <Text style={styles.swipeHintText}>Swipe up for Stock Details</Text>
        </View>
      </View>

      <View style={styles.sheet}>
        <View style={styles.sheetHandle} />
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.stockName} numberOfLines={1}>
              {symbol}
            </Text>
            <Text style={styles.stockSubtitle} numberOfLines={1}>
              {headerSub}
            </Text>
          </View>
          <View style={{ alignItems: 'flex-end', marginLeft: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={[styles.price, { color: up ? '#2fd6a3' : '#f0575a' }]}>{price}</Text>
              <AppIcon
                name={up ? 'arrowUp' : 'arrowDown'}
                size={14}
                color={up ? '#2fd6a3' : '#f0575a'}
                style={{ marginLeft: 4 }}
              />
            </View>
            <Text style={[styles.priceChange, { color: up ? '#2fd6a3' : '#f0575a' }]}>{change}</Text>
          </View>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 14 }}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingLeft: 16, paddingRight: 16, paddingBottom: 4 }}
            snapToInterval={cardW + 12}
            decelerationRate="fast">
            {/* OHLC + depth card */}
            <View style={[styles.hCard, { width: cardW }]}>
              <OhlcColumns open={open} high={high} low={low} prevClose={prevClose} />
              <DepthTable depth={depth} />
            </View>

            {/* Chart preview card */}
            <TouchableOpacity
              activeOpacity={0.9}
              style={[styles.hCard, styles.chartCard, { width: cardW }]}
              onPress={() =>
                navigation.navigate('Chart', {
                  symbol,
                  exchange: exchangeLabel,
                  price: livePriceParam,
                })
              }>
              <LineChart
                candles={candles}
                color={up ? '#2fd6a3' : '#f0575a'}
                height={210}
                loading={chartLoading}
                error={chartError}
              />
              <View style={styles.chartFoot}>
                <Text style={styles.chartFootText}>1D</Text>
                <View style={styles.chartFootLine} />
              </View>
            </TouchableOpacity>
          </ScrollView>

          {/* Action pills */}
          <View style={styles.actionLinks}>
            <TouchableOpacity
              style={styles.starBtn}
              onPress={() => Alert.alert('Watchlist', `${symbol} added to your watchlist.`)}>
              <AppIcon name="star" size={18} color="#f5c542" />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.actionLink}
              onPress={() => navigation.navigate('OptionChain', { symbol })}>
              <AppIcon name="link" size={14} color={colors.accent} style={{ marginRight: 5 }} />
              <Text style={styles.actionLinkText}>Option Chain</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.actionLink}
              onPress={() =>
                navigation.navigate('Chart', {
                  symbol,
                  exchange: exchangeLabel,
                  price: livePriceParam,
                })
              }>
              <AppIcon name="candles" size={14} color={colors.accent} style={{ marginRight: 5 }} />
              <Text style={styles.actionLinkText}>Charts</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.basketBtn}
              onPress={() => Alert.alert('Basket', `${symbol} can be added from the Basket flow.`)}>
              <AppIcon name="basket" size={16} color={colors.accent} />
            </TouchableOpacity>
          </View>
        </ScrollView>

        {/* Buy / Sell footer */}
        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.btn, styles.buyBtn]}
            onPress={() =>
              navigation.navigate('OrderEntry', {
                side: 'BUY',
                symbol,
                price: livePriceParam,
                exchange: exchangeLabel,
                name,
              })
            }>
            <Text style={styles.btnText}>BUY</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.btn, styles.sellBtn]}
            onPress={() =>
              navigation.navigate('OrderEntry', {
                side: 'SELL',
                symbol,
                price: livePriceParam,
                exchange: exchangeLabel,
                name,
              })
            }>
            <Text style={styles.btnText}>SELL</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#090c12' },
  backdrop: {
    height: 116,
    backgroundColor: '#0d1017',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 18,
  },
  backBtn: { position: 'absolute', left: 16, top: 12, padding: 4 },
  swipeHint: { alignItems: 'center' },
  swipeHintText: { color: '#d7dbe4', fontSize: 12.5, marginTop: 4 },

  sheet: {
    flex: 1,
    backgroundColor: '#151a24',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    overflow: 'hidden',
    borderTopWidth: 1,
    borderColor: '#232a37',
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#3a4152',
    marginTop: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 16,
  },
  stockName: { color: colors.text, fontSize: 18, fontWeight: 'bold' },
  stockSubtitle: { color: colors.secondaryText, fontSize: 11, marginTop: 5 },
  price: { fontSize: 18, fontWeight: 'bold' },
  priceChange: { fontSize: 11, marginTop: 5 },

  hCard: {
    backgroundColor: '#1a202b',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#262e3c',
    paddingHorizontal: 10,
    paddingTop: 8,
    marginRight: 12,
  },
  chartCard: { paddingHorizontal: 4, paddingBottom: 6, justifyContent: 'space-between' },
  chartFoot: { alignItems: 'center', paddingTop: 2 },
  chartFootText: { color: '#5f8cff', fontSize: 11, fontWeight: '700' },
  chartFootLine: { height: 2, width: 22, backgroundColor: '#5f8cff', marginTop: 4, borderRadius: 1 },

  actionLinks: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginTop: 16,
  },
  starBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#1a202b',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  actionLink: {
    flex: 1,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#1a202b',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 6,
  },
  actionLinkText: { color: colors.accent, fontSize: 11.5, fontWeight: '600' },
  basketBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#1a202b',
    alignItems: 'center',
    justifyContent: 'center',
  },

  footer: {
    flexDirection: 'row',
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 10,
    backgroundColor: '#0f131b',
    borderTopWidth: 1,
    borderTopColor: '#1f2633',
  },
  btn: { flex: 1, height: 46, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  buyBtn: { backgroundColor: '#22b79b', marginRight: 6 },
  sellBtn: { backgroundColor: '#ff5a5f', marginLeft: 6 },
  btnText: { color: '#0b1412', fontSize: 14, fontWeight: 'bold' },
});

export { StockDetailScreen };
export default StockDetailScreen;

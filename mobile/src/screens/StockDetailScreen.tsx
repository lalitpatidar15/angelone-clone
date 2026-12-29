import React from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  ScrollView,
} from 'react-native';
import { colors } from '../theme/colors';
import { globalStyles } from '../theme/styles';
import { useMarketData } from '../store/MarketDataContext';
import { formatNumber, formatSigned, formatSignedPct } from '../api/market';
import AppIcon from '../components/Icon';
import { SafeAreaView } from 'react-native-safe-area-context';
import Text from '../components/AppText';

const StockDetailScreen = ({ navigation, route }: any) => {
  const params = route?.params || {};
  const symbol = params.symbol || 'HEROMOTOCO';
  const exchange = params.exchange || '25-Feb-27 5450 CE • BSE FO';
  const { getQuote } = useMarketData();
  const quote = getQuote(symbol);
  const live = !!(quote && quote.ltp > 0);

  const price = live ? `₹${formatNumber(quote!.ltp)}` : params.price || '₹298.10';
  const change = live
    ? `${formatSigned(quote!.change)} (${formatSignedPct(quote!.change_pct)})`
    : params.change || '-6.15 (-2.02%)';
  const up = live ? quote!.change >= 0 : params.up !== undefined ? params.up : false;
  const livePriceParam = live ? quote!.ltp : params.price;

  return (
    <SafeAreaView style={globalStyles.container}>
      <StatusBar barStyle="light-content" />

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Stock header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <AppIcon name="←" style={styles.backArrow} />
          </TouchableOpacity>
          <View style={styles.stockInfo}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={styles.stockName} numberOfLines={1}>
                {symbol}
              </Text>
              {live && (
                <View style={styles.liveBadge}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}><AppIcon name="dot" size={7} color={StyleSheet.flatten(styles.liveBadgeText)?.color || colors.accent} style={{ marginRight: 4 }} /><Text style={styles.liveBadgeText}>LIVE</Text></View>
                </View>
              )}
            </View>
            <Text style={styles.stockSubtitle}>{exchange}</Text>
          </View>
          <View style={styles.priceInfo}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}><Text style={[styles.price, { color: up ? '#2fd6a3' : '#f0564a' }]}>{price}</Text><AppIcon name={up ? 'arrowUp' : 'arrowDown'} size={11} color={up ? colors.success : colors.error} style={{ marginLeft: 3 }} /></View>
            <Text style={styles.priceChange}>{change}</Text>
          </View>
        </View>

        {/* OHLC card */}
        <View style={styles.statsGrid}>
          <StatItem label="Open" value={live ? formatNumber(quote!.open) : '0.00'} />
          <StatItem label="High" value={live ? formatNumber(quote!.high) : '0.00'} />
          <StatItem label="Low" value={live ? formatNumber(quote!.low) : '0.00'} />
          <StatItem label="Prev. Close" value={live ? formatNumber(quote!.close) : '304.25'} />
        </View>

        {/* Market depth */}
        <View style={styles.depthContainer}>
          <View style={styles.depthHeader}>
            <Text style={styles.depthLabel}>Qty</Text>
            <Text style={styles.depthLabel}>Buy Price</Text>
            <Text style={styles.depthLabel}>Sell Price</Text>
            <Text style={styles.depthLabel}>Qty</Text>
          </View>
          {[1, 2, 3, 4, 5, 6].map(i => (
            <View key={i} style={styles.depthRow}>
              <Text style={styles.depthValue}>0</Text>
              <Text style={[styles.depthValue, { color: '#2fd6a3' }]}>₹0.00</Text>
              <Text style={[styles.depthValue, { color: '#f0564a' }]}>₹0.00</Text>
              <Text style={styles.depthValue}>0</Text>
            </View>
          ))}
          <View style={styles.depthFooter}>
            <Text style={styles.depthValue}>0</Text>
            <Text style={styles.depthTotalLabel}>Total Quantity</Text>
            <Text style={styles.depthValue}>0</Text>
          </View>
        </View>

        {/* Quick links */}
        <View style={styles.actionLinks}>
          <TouchableOpacity style={styles.starBtn}>
            <AppIcon name="☆" style={styles.starIcon} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionLink}
            onPress={() => navigation.navigate('OptionChain', { symbol })}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <AppIcon name="link" size={14} color={colors.accent} style={{ marginRight: 5 }} />
              <Text style={styles.actionLinkText}>Option Chain</Text>
            </View>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionLink}
            onPress={() =>
              navigation.navigate('Chart', {
                symbol,
                exchange,
                price: livePriceParam,
              })
            }>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <AppIcon name="charts" size={14} color={colors.accent} style={{ marginRight: 5 }} />
              <Text style={styles.actionLinkText}>Charts</Text>
            </View>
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
              exchange,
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
              exchange,
            })
          }>
          <Text style={styles.btnText}>SELL</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const StatItem = ({ label, value }: any) => (
  <View style={styles.statItem}>
    <Text style={styles.statLabel}>{label}</Text>
    <Text style={styles.statValue}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 16,
  },
  backBtn: { paddingRight: 10, paddingTop: 2 },
  backArrow: { color: colors.text, fontSize: 19 },
  stockInfo: { flex: 1 },
  stockName: { color: colors.text, fontSize: 17, fontWeight: 'bold', flexShrink: 1 },
  liveBadge: {
    backgroundColor: '#14342c',
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginLeft: 8,
  },
  liveBadgeText: { color: '#4fd1c5', fontSize: 10, fontWeight: 'bold' },
  stockSubtitle: { color: colors.secondaryText, fontSize: 10, marginTop: 6 },
  priceInfo: { alignItems: 'flex-end', marginLeft: 8 },
  price: { fontSize: 17, fontWeight: 'bold' },
  priceChange: { color: colors.secondaryText, fontSize: 11, marginTop: 6 },

  statsGrid: {
    flexDirection: 'row',
    paddingVertical: 14,
    backgroundColor: '#1b1f28',
    marginHorizontal: 16,
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
    borderWidth: 1,
    borderColor: '#252b37',
  },
  statItem: { flex: 1, alignItems: 'center' },
  statLabel: { color: colors.secondaryText, fontSize: 10, marginBottom: 6 },
  statValue: { color: colors.text, fontSize: 12, fontWeight: '600' },

  depthContainer: {
    marginHorizontal: 16,
    backgroundColor: '#1b1f28',
    borderBottomLeftRadius: 14,
    borderBottomRightRadius: 14,
    borderWidth: 1,
    borderTopWidth: 0,
    borderColor: '#252b37',
    paddingHorizontal: 14,
    paddingBottom: 8,
  },
  depthHeader: {
    flexDirection: 'row',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#252b37',
  },
  depthLabel: { flex: 1, color: colors.secondaryText, fontSize: 10, textAlign: 'center' },
  depthRow: { flexDirection: 'row', paddingVertical: 11 },
  depthValue: { flex: 1, color: colors.text, fontSize: 11, textAlign: 'center' },
  depthFooter: {
    flexDirection: 'row',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#252b37',
  },
  depthTotalLabel: { flex: 1, color: colors.secondaryText, fontSize: 11, textAlign: 'center' },

  actionLinks: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginTop: 18,
  },
  starBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#1b1f28',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  starIcon: { color: '#f0b429', fontSize: 19 },
  actionLink: {
    flex: 1,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#1b1f28',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
  },
  actionLinkText: { color: colors.accent, fontSize: 11, fontWeight: '600' },

  footer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.background,
  },
  btn: { flex: 1, paddingVertical: 16, borderRadius: 10, alignItems: 'center' },
  buyBtn: { backgroundColor: '#1fa78a', marginRight: 8 },
  sellBtn: { backgroundColor: '#f0564a', marginLeft: 8 },
  btnText: { color: '#fff', fontSize: 13, fontWeight: 'bold' },
});

export { StockDetailScreen };

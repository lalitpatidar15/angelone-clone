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
import AppIcon from '../components/Icon';
import { SafeAreaView } from 'react-native-safe-area-context';
import Text from '../components/AppText';

const PRODUCTS_ROW_1 = [
  { label: 'Stocks', icon: '📊', badge: '' },
  { label: 'F&O', icon: '⚖️', badge: '' },
  { label: 'Mutual Funds', icon: '🪴', badge: '' },
  { label: 'Commodity', icon: '🛢️', badge: '' },
];

const PRODUCTS_ROW_2 = [
  { label: 'IPO', icon: '📣', badge: '13' },
  { label: 'OFS', icon: '⚙️', badge: '0' },
  { label: 'ETF', icon: '🔄', badge: '' },
  { label: 'Pay Later (MTF)', icon: '%', badge: '' },
];

const MORE_PRODUCTS = [
  { label: 'FD', icon: '🔒', badge: '' },
  { label: 'Bonds', icon: '🏦', badge: 'New' },
  { label: 'US Stocks', icon: '🇺🇸', badge: '' },
  { label: 'Baskets', icon: '🧺', badge: '' },
  { label: 'Currencies', icon: '💱', badge: '' },
  { label: 'Calculators', icon: '🧮', badge: '' },
  { label: 'Goal Planner', icon: '🎯', badge: '' },
  { label: 'Analyser', icon: '🧭', badge: '' },
  { label: 'Scalper Mode', icon: '⚡', badge: 'New' },
];

const TILE_ACTIONS: Record<string, { tab?: string; stack?: string; params?: any }> = {
  Stocks: { stack: 'Search', params: { filter: 'Stocks' } },
  'F&O': { stack: 'OptionChain' },
  'Mutual Funds': { stack: 'Search', params: { filter: 'Mutual Funds' } },
  Commodity: { tab: 'Home' },
  IPO: { stack: 'IpoList' },
  OFS: { stack: 'Ofs' },
  ETF: { stack: 'Search', params: { filter: 'ETFs' } },
  'Pay Later (MTF)': { stack: 'PayLaterMTF' },
  FD: { stack: 'FdBooking' },
  Bonds: { stack: 'Bonds' },
  'US Stocks': { stack: 'UsStocks' },
  Baskets: { stack: 'InvestmentBaskets' },
  Currencies: { stack: 'Currencies' },
  Calculators: { stack: 'Calculators' },
  'Goal Planner': { stack: 'GoalPlanner' },
  Analyser: { stack: 'PortfolioAnalyser' },
  'Scalper Mode': { stack: 'ScalperMode' },
};

const ProductTile = ({ label, icon, badge, onPress }: any) => (
  <TouchableOpacity style={styles.tile} onPress={onPress}>
    <View style={styles.tileIconCircle}>
      <AppIcon name={icon} style={styles.tileIcon} />
      {!!badge && (
        <View style={styles.tileBadge}>
          <Text style={styles.tileBadgeText}>{badge}</Text>
        </View>
      )}
    </View>
    <Text style={styles.tileLabel}>{label}</Text>
  </TouchableOpacity>
);

const ProductDrawerScreen = ({ navigation }: any) => {
  const openProduct = (label: string) => {
    const action = TILE_ACTIONS[label];
    if (!action) return;
    if (action.stack) {
      navigation.navigate(action.stack, action.params);
    } else {
      navigation.navigate('Main', { screen: action.tab });
    }
  };

  return (
  <SafeAreaView style={styles.overlay}>
    <StatusBar barStyle="light-content" />

    <View style={styles.sheet}>
      <TouchableOpacity style={styles.closeBtn} onPress={() => navigation.goBack()}>
        <AppIcon name="✕" style={styles.closeText} />
      </TouchableOpacity>

      <ScrollView showsVerticalScrollIndicator={false}>
        <Text style={styles.sectionTitle}>Stocks & Mutual Funds</Text>
        <View style={styles.divider} />
        <View style={styles.grid}>
          {PRODUCTS_ROW_1.map(p => (
            <ProductTile key={p.label} {...p} onPress={() => openProduct(p.label)} />
          ))}
          {PRODUCTS_ROW_2.map(p => (
            <ProductTile key={p.label} {...p} onPress={() => openProduct(p.label)} />
          ))}
        </View>

        <Text style={styles.sectionTitle}>More Products</Text>
        <View style={styles.divider} />
        <View style={styles.grid}>
          {MORE_PRODUCTS.map(p => (
            <ProductTile key={p.label} {...p} onPress={() => openProduct(p.label)} />
          ))}
        </View>
      </ScrollView>
    </View>
  </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#1d212b',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 20,
    maxHeight: '85%',
    minHeight: '55%',
  },
  closeBtn: { alignSelf: 'flex-end', padding: 8 },
  closeText: { color: colors.text, fontSize: 19 },
  sectionTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
    marginTop: 8,
  },
  divider: { height: 1, backgroundColor: '#2c3342', marginTop: 8, marginBottom: 20 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 12 },
  tile: { width: '25%', alignItems: 'center', marginBottom: 24 },
  tileIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#12151c',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  tileIcon: { fontSize: 19 },
  tileBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 22,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.error,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  tileBadgeText: { color: '#fff', fontSize: 10, fontWeight: 'bold' },
  tileLabel: { color: colors.text, fontSize: 10, textAlign: 'center' },
});

export default ProductDrawerScreen;

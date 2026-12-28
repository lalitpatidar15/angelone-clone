import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  ScrollView,
  TextInput,
  Alert,
} from 'react-native';
import { colors } from '../theme/colors';
import {
  DetailHeader,
  PrimaryButton,
  OutlineButton,
  EmptyState,
  Chip,
  detailStyles as ds,
} from '../components/DetailUI';
import {
  WATCHLIST_STOCKS,
  BUZZING_STOCKS,
  MY_WATCHLIST_STOCKS,
  MUTUAL_FUNDS,
  HOME_POPULAR_COMPANIES,
  HOME_TOP_MOVERS,
  HOME_LARGE_CAP,
  HOME_AFFORDABLE,
  HOME_TRENDING_ETFS,
  HOME_ETFS_BY_ANGEL,
  HOME_BEST_ETFS,
  INDICES,
} from '../constants/data';
import { BONDS, US_STOCKS } from './WealthScreens';

/* -------------------------------------------------------------------------- */
/*                                  SEARCH                                    */
/* -------------------------------------------------------------------------- */

const SEARCH_FILTERS = ['All', 'Stocks', 'ETFs', 'Mutual Funds', 'Indices'];

const EXPLORE_LINKS = [
  { label: 'US Stocks', icon: '🇺🇸', route: 'UsStocks' },
  { label: 'Corporate Bonds', icon: '🏦', route: 'Bonds' },
  { label: 'Investment Baskets', icon: '🧺', route: 'InvestmentBaskets' },
  { label: 'Calculators', icon: '🧮', route: 'Calculators' },
  { label: 'Currencies', icon: '💱', route: 'Currencies' },
  { label: 'Goal Planner', icon: '🎯', route: 'GoalPlanner' },
  { label: 'Scalper Mode', icon: '⚡', route: 'ScalperMode' },
  { label: 'Portfolio Analyser', icon: '🧭', route: 'PortfolioAnalyser' },
];

const dedupe = (arr: any[]) => {
  const seen: Record<string, boolean> = {};
  return arr.filter(x => {
    if (!x || seen[x.symbol]) return false;
    seen[x.symbol] = true;
    return true;
  });
};

const ALL_STOCKS = dedupe([
  ...WATCHLIST_STOCKS,
  ...BUZZING_STOCKS,
  ...MY_WATCHLIST_STOCKS,
  ...HOME_POPULAR_COMPANIES,
  ...HOME_TOP_MOVERS,
  ...HOME_LARGE_CAP,
  ...HOME_AFFORDABLE,
]);

const ALL_ETFS = dedupe([
  ...HOME_TRENDING_ETFS,
  ...HOME_ETFS_BY_ANGEL,
  ...HOME_BEST_ETFS,
]);

const TRENDING_SEARCHES = ['NIFTY', 'POLYCAB', 'TATAGOLD', 'HDFC Defence Fund', 'RELIANCE', 'SENSEX'];

const SearchScreen = ({ navigation, route }: any) => {
  const [query, setQuery] = useState(route?.params?.query || '');
  const [filter, setFilter] = useState(route?.params?.filter || 'All');

  const q = query.trim().toLowerCase();

  const results = useMemo(() => {
    const match = (s: string) => s.toLowerCase().includes(q);
    const stocks = q
      ? ALL_STOCKS.filter((s: any) => match(s.symbol) || match(s.exchange))
      : ALL_STOCKS.slice(0, 6);
    const etfs = q ? ALL_ETFS.filter((s: any) => match(s.symbol)) : ALL_ETFS.slice(0, 3);
    const funds = q ? MUTUAL_FUNDS.filter((f: any) => match(f.name) || match(f.category)) : MUTUAL_FUNDS.slice(0, 3);
    const indices = q ? INDICES.filter((i: any) => match(i.name)) : INDICES;
    const us = q ? US_STOCKS.filter((s: any) => match(s.symbol) || match(s.name) || match(s.sector)) : [];
    const bonds = q ? BONDS.filter((b: any) => match(b.name) || match(b.issuer) || match(b.rating)) : [];
    return { stocks, etfs, funds, indices, us, bonds };
  }, [q]);

  const showStocks = filter === 'All' || filter === 'Stocks';
  const showEtfs = filter === 'All' || filter === 'ETFs';
  const showFunds = filter === 'All' || filter === 'Mutual Funds';
  const showIndices = filter === 'All' || filter === 'Indices';

  const noResults =
    results.stocks.length +
      results.etfs.length +
      results.funds.length +
      results.indices.length +
      results.us.length +
      results.bonds.length ===
    0;

  return (
    <SafeAreaView style={ds.page}>
      <StatusBar barStyle="light-content" />

      <View style={styles.searchHeader}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
        <View style={styles.searchBox}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Search for Niftybees, ITBEES"
            placeholderTextColor={colors.secondaryText}
            value={query}
            onChangeText={setQuery}
            autoFocus
            returnKeyType="search"
          />
          {!!query && (
            <TouchableOpacity onPress={() => setQuery('')}>
              <Text style={styles.clearText}>✕</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterRow} contentContainerStyle={{ paddingHorizontal: 16 }}>
        {SEARCH_FILTERS.map(f => (
          <Chip key={f} label={f} active={filter === f} onPress={() => setFilter(f)} />
        ))}
      </ScrollView>

      <ScrollView contentContainerStyle={ds.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {!q && filter === 'All' && (
          <>
            <Text style={styles.sectionLabel}>Trending searches</Text>
            <View style={styles.trendingWrap}>
              {TRENDING_SEARCHES.map(t => (
                <TouchableOpacity key={t} style={styles.trendingChip} onPress={() => setQuery(t)}>
                  <Text style={styles.trendingChipText}>{t}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.sectionLabel}>Explore</Text>
            <View style={styles.exploreGrid}>
              {EXPLORE_LINKS.map(l => (
                <TouchableOpacity
                  key={l.label}
                  style={styles.exploreCard}
                  activeOpacity={0.85}
                  onPress={() => navigation.navigate(l.route)}>
                  <Text style={{ fontSize: 20, marginBottom: 6 }}>{l.icon}</Text>
                  <Text style={styles.exploreLabel}>{l.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}

        {showIndices && results.us.length > 0 && (
          <>
            <Text style={styles.sectionLabel}>US Stocks</Text>
            {results.us.map((s: any) => (
              <TouchableOpacity
                key={s.symbol}
                style={styles.resultRow}
                onPress={() => navigation.navigate('UsStockDetail', { stock: s })}>
                <View style={styles.resultIcon}>
                  <Text style={{ fontSize: 15 }}>🇺🇸</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.resultTitle}>{s.symbol}</Text>
                  <Text style={styles.resultSub} numberOfLines={1}>{s.name} • {s.sector}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.resultPrice}>${s.price.toFixed(2)}</Text>
                  <Text style={[styles.resultSub, { color: s.up ? colors.success : colors.error }]}>
                    {s.up ? '+' : '-'}{s.changePct.toFixed(2)}%
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </>
        )}

        {showIndices && results.bonds.length > 0 && (
          <>
            <Text style={styles.sectionLabel}>Corporate Bonds</Text>
            {results.bonds.map((b: any) => (
              <TouchableOpacity
                key={b.id}
                style={styles.resultRow}
                onPress={() => navigation.navigate('BondDetail', { bond: b })}>
                <View style={styles.resultIcon}>
                  <Text style={{ fontSize: 15 }}>🏦</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.resultTitle} numberOfLines={1}>{b.name}</Text>
                  <Text style={styles.resultSub} numberOfLines={1}>{b.rating} • {b.maturity} • {b.payout}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={[styles.resultPrice, { color: colors.success }]}>{b.ytm}%</Text>
                  <Text style={styles.resultSub}>YTM p.a.</Text>
                </View>
              </TouchableOpacity>
            ))}
          </>
        )}

        {showIndices && results.indices.length > 0 && (
          <>
            <Text style={styles.sectionLabel}>Indices</Text>
            {results.indices.map((idx: any) => (
              <TouchableOpacity
                key={idx.name}
                style={styles.resultRow}
                onPress={() => navigation.navigate('Chart')}>
                <View style={styles.resultIcon}>
                  <Text style={{ fontSize: 15 }}>📈</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.resultTitle}>{idx.name}</Text>
                  <Text style={styles.resultSub}>{idx.expiry}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={[styles.resultPrice, { color: idx.up ? colors.success : colors.error }]}>{idx.value}</Text>
                  <Text style={styles.resultSub}>{idx.change}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </>
        )}

        {showStocks && results.stocks.length > 0 && (
          <>
            <Text style={styles.sectionLabel}>Stocks</Text>
            {results.stocks.map((s: any) => (
              <TouchableOpacity
                key={s.symbol}
                style={styles.resultRow}
                onPress={() =>
                  navigation.navigate('StockDetail', {
                    symbol: s.symbol,
                    exchange: s.exchange,
                    price: s.price,
                    change: s.change,
                    up: s.up,
                  })
                }>
                <View style={styles.resultIcon}>
                  <Text style={{ fontSize: 15 }}>🏢</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.resultTitle}>{s.symbol}</Text>
                  <Text style={styles.resultSub}>{s.exchange}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={[styles.resultPrice, { color: s.up ? colors.success : colors.error }]}>{s.price}</Text>
                  <Text style={styles.resultSub}>{s.change}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </>
        )}

        {showEtfs && results.etfs.length > 0 && (
          <>
            <Text style={styles.sectionLabel}>ETFs</Text>
            {results.etfs.map((s: any) => (
              <TouchableOpacity
                key={s.symbol}
                style={styles.resultRow}
                onPress={() =>
                  navigation.navigate('EtfDetail', {
                    symbol: s.symbol,
                    price: s.price,
                    change: s.change,
                    up: s.up,
                    note: s.note,
                  })
                }>
                <View style={styles.resultIcon}>
                  <Text style={{ fontSize: 15 }}>📦</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.resultTitle}>{s.symbol}</Text>
                  <Text style={styles.resultSub}>ETF • NSE</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={[styles.resultPrice, { color: s.up ? colors.success : colors.error }]}>{s.price}</Text>
                  <Text style={styles.resultSub}>{s.change}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </>
        )}

        {showFunds && results.funds.length > 0 && (
          <>
            <Text style={styles.sectionLabel}>Mutual Funds</Text>
            {results.funds.map((f: any) => (
              <TouchableOpacity
                key={f.name}
                style={styles.resultRow}
                onPress={() =>
                  navigation.navigate('MutualFundDetail', {
                    name: f.name,
                    category: f.category,
                    minSip: f.minSip,
                    investors: f.investors,
                    returns: f.returns,
                  })
                }>
                <View style={styles.resultIcon}>
                  <Text style={{ fontSize: 15 }}>🪴</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.resultTitle} numberOfLines={1}>{f.name}</Text>
                  <Text style={styles.resultSub}>{f.category} • Min. SIP {f.minSip}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={[styles.resultPrice, { color: colors.success }]}>{f.returns}</Text>
                  <Text style={styles.resultSub}>per year</Text>
                </View>
              </TouchableOpacity>
            ))}
          </>
        )}

        {noResults && (
          <EmptyState
            icon="🔍"
            title="No results found"
            subtitle={`We couldn't find anything for "${query}". Try a different stock, ETF or fund name.`}
          />
        )}
        <View style={{ height: 30 }} />
      </ScrollView>
    </SafeAreaView>
  );
};

/* -------------------------------------------------------------------------- */
/*                          ADD / CREATE WATCHLIST                            */
/* -------------------------------------------------------------------------- */

const AddWatchlistScreen = ({ navigation }: any) => {
  const [name, setName] = useState('');
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const toggle = (symbol: string) => setSelected(prev => ({ ...prev, [symbol]: !prev[symbol] }));
  const count = Object.values(selected).filter(Boolean).length;

  return (
    <SafeAreaView style={ds.page}>
      <StatusBar barStyle="light-content" />
      <DetailHeader navigation={navigation} title="Create Watchlist" />
      <ScrollView contentContainerStyle={ds.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.fieldLabel}>Watchlist name</Text>
        <TextInput
          style={styles.nameInput}
          placeholder="e.g. My Favourites"
          placeholderTextColor={colors.secondaryText}
          value={name}
          onChangeText={setName}
          maxLength={24}
        />

        <View style={styles.pickHeader}>
          <Text style={[styles.fieldLabel, { marginBottom: 0 }]}>Add stocks / ETFs</Text>
          <Text style={styles.pickCount}>{count} selected</Text>
        </View>

        {[...ALL_STOCKS, ...ALL_ETFS].slice(0, 16).map((s: any) => {
          const on = !!selected[s.symbol];
          const isEtf = !s.exchange;
          return (
            <TouchableOpacity
              key={`${s.symbol}-${isEtf ? 'etf' : 'stk'}`}
              style={styles.pickRow}
              onPress={() => toggle(`${isEtf ? 'etf-' : ''}${s.symbol}`)}>
              <View style={[styles.checkbox, (on || selected[`etf-${s.symbol}`]) && styles.checkboxOn]}>
                <Text style={styles.checkboxTick}>{on || selected[`etf-${s.symbol}`] ? '✓' : ''}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.resultTitle}>{s.symbol}</Text>
                <Text style={styles.resultSub}>{isEtf ? 'ETF • NSE' : s.exchange}</Text>
              </View>
              <Text style={[styles.resultPrice, { color: s.up ? colors.success : colors.error }]}>{s.price}</Text>
            </TouchableOpacity>
          );
        })}

        <PrimaryButton
          title={count > 0 ? `CREATE WATCHLIST (${count})` : 'CREATE WATCHLIST'}
          onPress={() => {
            const listName = name.trim() || 'mywatchlist';
            Alert.alert('Watchlist created', `"${listName}" has been added to your watchlists.`);
            navigation.goBack();
          }}
        />
        <OutlineButton title="CANCEL" onPress={() => navigation.goBack()} />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  searchHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 10,
  },
  backBtn: { paddingHorizontal: 6, paddingVertical: 4 },
  backArrow: { color: colors.text, fontSize: 24 },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1b1f28',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2c3342',
    paddingHorizontal: 12,
    height: 46,
    marginLeft: 6,
  },
  searchIcon: { fontSize: 14, marginRight: 8 },
  searchInput: { flex: 1, color: colors.text, fontSize: 14, paddingVertical: 0 },
  clearText: { color: colors.secondaryText, fontSize: 15, paddingHorizontal: 6 },
  filterRow: { flexGrow: 0, paddingVertical: 4, marginBottom: 4 },
  sectionLabel: {
    color: colors.text,
    fontSize: 14,
    fontWeight: 'bold',
    marginTop: 12,
    marginBottom: 8,
  },
  trendingWrap: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 6 },
  trendingChip: {
    borderWidth: 1,
    borderColor: '#2c3342',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginRight: 8,
    marginBottom: 8,
    backgroundColor: '#1b1f28',
  },
  trendingChipText: { color: colors.text, fontSize: 12 },
  exploreGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  exploreCard: {
    width: '48.5%',
    backgroundColor: '#1b1f28',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#252b37',
    paddingVertical: 14,
    paddingHorizontal: 12,
    marginBottom: 10,
  },
  exploreLabel: { color: colors.text, fontSize: 12, fontWeight: '600' },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1f2530',
  },
  resultIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#1b1f28',
    borderWidth: 1,
    borderColor: '#252b37',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  resultTitle: { color: colors.text, fontSize: 14, fontWeight: '700' },
  resultSub: { color: colors.secondaryText, fontSize: 11, marginTop: 3 },
  resultPrice: { fontSize: 14, fontWeight: '700' },

  fieldLabel: { color: colors.text, fontSize: 13, fontWeight: '600', marginBottom: 8, marginTop: 6 },
  nameInput: {
    backgroundColor: '#1b1f28',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#2c3342',
    color: colors.text,
    paddingHorizontal: 16,
    paddingVertical: 13,
    fontSize: 15,
    marginBottom: 18,
  },
  pickHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  pickCount: { color: colors.accent, fontSize: 12, fontWeight: '600' },
  pickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: '#1f2530',
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: '#3a4152',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  checkboxOn: { borderColor: colors.accent, backgroundColor: '#1d2540' },
  checkboxTick: { color: colors.accent, fontSize: 13, fontWeight: 'bold' },
});

export { SearchScreen, AddWatchlistScreen };

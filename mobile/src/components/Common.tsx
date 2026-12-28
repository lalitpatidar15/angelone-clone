import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import { colors } from '../theme/colors';
import { globalStyles } from '../theme/styles';
import {
  INDICES,
  WATCHLIST_STOCKS,
  BUZZING_STOCKS,
  MY_WATCHLIST_STOCKS,
  MUTUAL_FUNDS,
  OPTION_CHAIN,
} from '../constants/data';
import { useMarketData } from '../store/MarketDataContext';
import { formatNumber, formatSigned, formatSignedPct } from '../api/market';

/* -------------------------------------------------------------------------- */
/*                             REUSABLE SECTION                               */
/* -------------------------------------------------------------------------- */
const Section =  ({ title, children }: any) => (
  <View style={styles.section}>
    <Text style={styles.sectionTitle}>{title}</Text>
    {children}
  </View>
);

/* -------------------------------------------------------------------------- */
/*                              INDEX STRIP                                   */
/* -------------------------------------------------------------------------- */
const IndexStrip = () => {
  const { getIndex } = useMarketData();
  return (
    <View style={styles.indexStrip}>
      {INDICES.map((idx, i) => {
        const live = getIndex(idx.name);
        const value = live ? formatNumber(live.value) : idx.value;
        const up = live ? live.change >= 0 : idx.up;
        const change = live
          ? `${formatSigned(live.change)} (${formatSignedPct(live.change_pct)})`
          : idx.change;
        return (
          <View key={idx.name} style={[styles.indexItem, i === 1 && styles.indexBorder]}>
            <View style={styles.indexTopRow}>
              <Text style={styles.indexName}>{idx.name}</Text>
              <View style={styles.expiryPill}>
                <Text style={styles.expiryText}>{idx.expiry}</Text>
              </View>
            </View>
            <Text style={styles.indexValueRow}>
              <Text style={styles.indexValue}>{value}</Text>
              <Text style={[styles.indexChange, { color: up ? colors.success : colors.error }]}>
                {'  '}{change}
              </Text>
            </Text>
          </View>
        );
      })}
    </View>
  );
};

/* -------------------------------------------------------------------------- */
/*                               WATCHLIST                                    */
/* -------------------------------------------------------------------------- */
const WATCH_TABS = ['Options', 'mywatchlist', 'buzzingstocks', 'ANKIT'];

const TAG_STYLES: Record<string, { bg: string; fg: string }> = {
  ITM: { bg: '#14342c', fg: '#4fd1c5' },
  ATM: { bg: '#4a3b1a', fg: '#f0b429' },
  OTM: { bg: '#1d2540', fg: '#8aa4ff' },
};

const WatchlistOptionsView = ({ navigation, side, setSide }: any) => (
  <View style={{ flex: 1 }}>
    <View style={styles.optionControls}>
      <View style={styles.callPutToggle}>
        <TouchableOpacity
          style={[styles.callPutBtn, side === 'CALL' && styles.callPutActive]}
          onPress={() => setSide('CALL')}>
          <Text style={[styles.callPutText, side === 'CALL' && styles.callPutTextActive]}>CALL</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.callPutBtn, side === 'PUT' && styles.callPutActive]}
          onPress={() => setSide('PUT')}>
          <Text style={[styles.callPutText, side === 'PUT' && styles.callPutTextActive]}>PUT</Text>
        </TouchableOpacity>
      </View>
      <TouchableOpacity style={styles.indexPillActive}>
        <Text style={styles.indexPillActiveText}>NIFTY</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.expirySelect}>
        <Text style={styles.expirySelectText}>08 Dec ⌄</Text>
      </TouchableOpacity>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flex: 1 }}>
        <TouchableOpacity style={styles.indexPillInactive}>
          <Text style={styles.indexPillInactiveText}>SENSEX</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>

    <ScrollView showsVerticalScrollIndicator={false} style={{ flex: 1 }}>
      {OPTION_CHAIN.map((opt, idx) => {
        const tagStyle = TAG_STYLES[opt.tag] || TAG_STYLES.OTM;
        const contract = side === 'CALL' ? opt.expiry : opt.expiry.replace(' CE', ' PE');
        const up = side === 'CALL' ? opt.up : !opt.up;
        const ltp = opt.ltp;
        const change = opt.change;
        return (
          <TouchableOpacity
            key={idx}
            style={styles.stockRow}
            onPress={() =>
              navigation.navigate('StockDetail', {
                symbol: 'NIFTY',
                exchange: contract,
                price: ltp,
                change,
                up,
              })
            }>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={styles.stockSymbol}>{opt.symbol}</Text>
                <View style={[styles.optionTag, { backgroundColor: tagStyle.bg }]}>
                  <Text style={[styles.optionTagText, { color: tagStyle.fg }]}>{opt.tag}</Text>
                </View>
              </View>
              <Text style={styles.stockExchange}>{contract}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={[styles.stockPrice, { color: up ? '#2fd6a3' : colors.error }]}>
                {ltp} {up ? '▲' : '▼'}
              </Text>
              <Text style={styles.stockChange}>{change}</Text>
            </View>
          </TouchableOpacity>
        );
      })}
      <View style={{ height: 70 }} />
    </ScrollView>

    <View style={styles.optionBottomBar}>
      <TouchableOpacity
        style={styles.optionBottomBtn}
        onPress={() => navigation.navigate('Chart')}>
        <Text style={styles.optionBottomText}>📊  Charts</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={styles.optionBottomBtn}
        onPress={() => navigation.navigate('OptionChain')}>
        <Text style={styles.optionBottomText}>🔗  Option Chain</Text>
      </TouchableOpacity>
    </View>
  </View>
);

const WatchlistScreen =  ({ navigation }: any) => {
  const [activeTab, setActiveTab] = useState('ANKIT');
  const [optionSide, setOptionSide] = useState('CALL');
  const { getQuote } = useMarketData();

  const stocks =
    activeTab === 'buzzingstocks'
      ? BUZZING_STOCKS
      : activeTab === 'mywatchlist'
      ? MY_WATCHLIST_STOCKS
      : WATCHLIST_STOCKS;

  return (
    <SafeAreaView style={globalStyles.container}>
      <StatusBar barStyle="light-content" />

      <TouchableOpacity style={styles.searchWrap} onPress={() => navigation.navigate('Search')}>
        <Text style={styles.searchIcon}>🔍</Text>
        <Text style={[styles.searchInput, { color: colors.secondaryText }]}>Search for Nifty, Sensex</Text>
      </TouchableOpacity>

      <IndexStrip />

      <View style={styles.watchTabsRow}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flex: 1 }}>
          {WATCH_TABS.map(tab => (
            <TouchableOpacity
              key={tab}
              style={styles.watchTabItem}
              onPress={() => setActiveTab(tab)}>
              <Text style={[styles.watchTabText, activeTab === tab && styles.watchTabActive]}>
                {tab}
              </Text>
              {activeTab === tab && <View style={styles.watchTabIndicator} />}
            </TouchableOpacity>
          ))}
        </ScrollView>
        <TouchableOpacity style={styles.addWatchBtn} onPress={() => navigation.navigate('AddWatchlist')}>
          <Text style={styles.addWatchBtnText}>＋</Text>
        </TouchableOpacity>
      </View>

      {activeTab === 'Options' ? (
        <WatchlistOptionsView
          navigation={navigation}
          side={optionSide}
          setSide={setOptionSide}
        />
      ) : (
        <ScrollView showsVerticalScrollIndicator={false}>
          {activeTab === 'mywatchlist' && (
            <View style={styles.elssBanner}>
              <TouchableOpacity
                style={styles.elssClose}
                onPress={() => navigation.navigate('Search', { filter: 'Mutual Funds', query: 'ELSS' })}>
                <Text style={styles.elssCloseText}>✕</Text>
              </TouchableOpacity>
              <Text style={styles.elssTitle}>One habit for two values:</Text>
              <Text style={styles.elssLine}>✅ Disciplined Investing (SIP)</Text>
              <Text style={styles.elssLine}>✅ 80C tax saving (ELSS)</Text>
              <TouchableOpacity
                style={styles.elssLinkWrap}
                onPress={() =>
                  navigation.navigate('SipSetup', {
                    name: 'HDFC Pharma and Healthcare Fund',
                    mode: 'SIP',
                    minSip: '₹100',
                    returns: '30%',
                  })
                }>
                <Text style={styles.elssLink}>GROW TODAY!</Text>
              </TouchableOpacity>
            </View>
          )}

          <View style={styles.sortRow}>
            <Text style={styles.sortText}>Sort & Filter</Text>
            <Text style={styles.sortIcon}>⇅</Text>
          </View>

          {stocks.map(stock => {
            const q = getQuote(stock.symbol);
            const live = !!(q && q.ltp > 0);
            const price = live ? `₹${formatNumber(q!.ltp)}` : stock.price;
            const change = live
              ? `${formatSigned(q!.change)} (${formatSignedPct(q!.change_pct)})`
              : stock.change;
            const up = live ? q!.change >= 0 : stock.up;
            return (
              <TouchableOpacity
                key={stock.symbol}
                style={styles.stockRow}
                onPress={() =>
                  navigation.navigate('StockDetail', {
                    symbol: stock.symbol,
                    exchange: stock.exchange,
                    price,
                    change,
                    up,
                  })
                }>
                <View style={{ flex: 1 }}>
                  <Text style={styles.stockSymbol}>{stock.symbol}</Text>
                  <Text style={styles.stockExchange}>{stock.exchange}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={[styles.stockPrice, { color: up ? colors.success : colors.error }]}>
                    {price}
                  </Text>
                  <Text style={styles.stockChange}>{change}</Text>
                </View>
              </TouchableOpacity>
            );
          })}
          <View style={{ height: 20 }} />
        </ScrollView>
      )}
    </SafeAreaView>
  );
};

/* -------------------------------------------------------------------------- */
/*                                PORTFOLIO                                   */
/* -------------------------------------------------------------------------- */
const PORTFOLIO_TABS = ['Overview', 'Equity', 'Mutual Funds', 'Investment Picks'];

const TOOLS = [
  { label: 'Buy Back', icon: '↺' },
  { label: 'Edit Buy Price', icon: '✎' },
  { label: 'Profit & Loss', icon: '📊' },
  { label: 'Cleartax', icon: '💠' },
  { label: 'Trades and Charges', icon: '📄' },
  { label: 'Stock SIP', icon: '🌱' },
  { label: 'Portfolio Analyser', icon: '🧭' },
  { label: 'Calculators', icon: '🧮' },
  { label: 'Goal Planner', icon: '🎯' },
];

const PortfolioScreen =  ({ navigation }: any) => {
  const [tab, setTab] = useState('Overview');
  const [mfFilter, setMfFilter] = useState('All');

  return (
    <SafeAreaView style={globalStyles.container}>
      <StatusBar barStyle="light-content" />

      <View style={styles.screenHeader}>
        <Text style={styles.screenTitle}>Holdings</Text>
        <View style={{ flexDirection: 'row' }}>
          <TouchableOpacity style={styles.headerIconBtn} onPress={() => navigation.navigate('Search')}>
            <Text style={styles.headerIcon}>🔍</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.headerIconBtn} onPress={() => navigation.navigate('DownloadReports')}>
            <Text style={styles.headerIcon}>⭳</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.holdingTabsScroll}>
        {PORTFOLIO_TABS.map(t => (
          <TouchableOpacity key={t} style={styles.holdingTabItem} onPress={() => setTab(t)}>
            <Text style={[styles.holdingTabText, tab === t && styles.holdingTabActive]}>{t}</Text>
            {tab === t && <View style={styles.holdingTabIndicator} />}
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* OVERVIEW */}
      {tab === 'Overview' && (
        <ScrollView showsVerticalScrollIndicator={false}>
          <OverviewRow
            title="EQUITY"
            subtitle="Explore top equity picks"
            cta="INVEST NOW"
            onPress={() => setTab('Equity')}
          />
          <OverviewRow
            title="MUTUAL FUNDS"
            subtitle="Start SIPs with just ₹500"
            cta="INVEST NOW"
            onPress={() => setTab('Mutual Funds')}
          />
          <OverviewRow
            title="MTF Borrowing"
            subtitle="Maximize your gains by 4x"
            cta="GET STARTED"
            onPress={() => navigation.navigate('MTFDetails')}
          />
          <OverviewRow
            title="Start SIP"
            subtitle="Invest regularly, grow steadily"
            cta="START A SIP"
            onPress={() =>
              navigation.navigate('SipSetup', {
                name: 'HDFC Pharma and Healthcare Fund',
                mode: 'SIP',
                minSip: '₹100',
                returns: '30%',
              })
            }
          />

          <Text style={styles.toolsTitle}>AngelOne Tools</Text>
          <View style={styles.toolsGrid}>
            {TOOLS.map(tool => (
              <TouchableOpacity
                key={tool.label}
                style={styles.toolCard}
                onPress={() => {
                  if (tool.label === 'Trades and Charges') navigation.navigate('TradesAndCharges');
                  if (tool.label === 'Profit & Loss') navigation.navigate('ProfitLoss');
                  if (tool.label === 'Stock SIP') navigation.navigate('StockSip');
                  if (tool.label === 'Cleartax') navigation.navigate('DownloadReports');
                  if (tool.label === 'Buy Back') navigation.navigate('Ofs');
                  if (tool.label === 'Edit Buy Price') navigation.navigate('PriceAlert');
                  if (tool.label === 'Portfolio Analyser') navigation.navigate('PortfolioAnalyser');
                  if (tool.label === 'Calculators') navigation.navigate('Calculators');
                  if (tool.label === 'Goal Planner') navigation.navigate('GoalPlanner');
                }}>
                <Text style={styles.toolIcon}>{tool.icon}</Text>
                <Text style={styles.toolLabel}>{tool.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <View style={{ height: 24 }} />
        </ScrollView>
      )}

      {/* EQUITY */}
      {tab === 'Equity' && (
        <View style={styles.emptyWrap}>
          <View style={styles.promoNote}>
            <Text style={styles.promoNoteText}>
              International funds are back, don't miss out! Google, Microsoft, and more, from Rs. 100.
            </Text>
            <TouchableOpacity onPress={() => navigation.navigate('UsStocks')}>
              <Text style={styles.promoNoteLink}>INVEST IN US STOCKS</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.emptyBox}>
            <Text style={styles.emptyIcon}>📄</Text>
            <Text style={styles.emptyTitle}>You don't have any stocks right now</Text>
            <Text style={styles.emptySubtitle}>Buy a stock to add it to your portfolio</Text>
            <TouchableOpacity
              style={styles.outlineBtn}
              onPress={() => navigation.navigate('StockCollections')}>
              <Text style={styles.outlineBtnText}>VIEW STOCK COLLECTIONS</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.outlineBtn}
              onPress={() => navigation.navigate('InvestmentBaskets')}>
              <Text style={styles.outlineBtnText}>EXPLORE INVESTMENT BASKETS</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.outlineBtn}
              onPress={() => navigation.navigate('Bonds')}>
              <Text style={styles.outlineBtnText}>INVEST IN CORPORATE BONDS</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* MUTUAL FUNDS */}
      {tab === 'Mutual Funds' && (
        <ScrollView showsVerticalScrollIndicator={false}>
          <View style={styles.mfCard}>
            <Text style={styles.mfValue}>₹0.00</Text>
            <View style={styles.mfDivider} />
            <Text style={styles.mfCardSubtitle}>Explore funds and start investing today</Text>
          </View>

          <Text style={styles.mfTitle}>Explore Mutual Funds</Text>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.mfFilters}>
            {['All', 'Large Cap', 'Mid Cap', 'Small Cap', 'ELSS'].map(f => (
              <TouchableOpacity
                key={f}
                style={[styles.mfFilterChip, mfFilter === f && styles.mfFilterChipActive]}
                onPress={() => setMfFilter(f)}>
                <Text style={[styles.mfFilterText, mfFilter === f && styles.mfFilterTextActive]}>{f}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <View style={styles.mfListCard}>
            <View style={styles.mfListHeader}>
              <Text style={styles.mfListCount}>1,650 Funds</Text>
              <Text style={styles.mfSortText}>3Y Return ↔</Text>
            </View>
            {MUTUAL_FUNDS.map((fund, idx) => (
              <TouchableOpacity
                key={idx}
                style={[styles.mfRow, idx === MUTUAL_FUNDS.length - 1 && { borderBottomWidth: 0 }]}
                onPress={() =>
                  navigation.navigate('MutualFundDetail', {
                    name: fund.name,
                    category: fund.category,
                    minSip: fund.minSip,
                    investors: fund.investors,
                    returns: fund.returns,
                  })
                }>
                <View style={styles.mfLogo}>
                  <Text style={styles.mfLogoText}>{fund.name.charAt(0)}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.mfCategory}>{fund.category}</Text>
                  <Text style={styles.mfName}>{fund.name}</Text>
                  <Text style={styles.mfMeta}>
                    Min. SIP {fund.minSip} • {fund.investors}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.mfReturn}>{fund.returns}</Text>
                  <Text style={styles.mfReturnSub}>per year</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
          <View style={{ height: 24 }} />
        </ScrollView>
      )}

      {/* INVESTMENT PICKS */}
      {tab === 'Investment Picks' && (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyIcon}>🎁</Text>
          <Text style={styles.emptyTitle}>You have not invested in{'\n'}any advisory calls yet</Text>
          <Text style={styles.emptySubtitle}>
            Invest in Angel One's curated advisory calls to{'\n'}increase your chances of gains
          </Text>
          <TouchableOpacity style={styles.outlineBtn} onPress={() => navigation.navigate('StockCollections')}>
            <Text style={styles.outlineBtnText}>VIEW ADVISORY CALLS</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.outlineBtn} onPress={() => navigation.navigate('InvestmentBaskets')}>
            <Text style={styles.outlineBtnText}>EXPLORE INVESTMENT BASKETS</Text>
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
};

const OverviewRow =  ({ title, subtitle, cta, onPress }: any) => (
  <View style={styles.overviewRow}>
    <View style={{ flex: 1 }}>
      <Text style={styles.overviewTitle}>{title}</Text>
      <Text style={styles.overviewSubtitle}>{subtitle}</Text>
    </View>
    <TouchableOpacity style={styles.overviewBtn} onPress={onPress}>
      <Text style={styles.overviewBtnText}>{cta}</Text>
    </TouchableOpacity>
  </View>
);

/* -------------------------------------------------------------------------- */
/*                                  ORDERS                                    */
/* -------------------------------------------------------------------------- */
const OrdersScreen =  ({ navigation }: any) => {
  const [tab, setTab] = useState('Orders');

  return (
    <SafeAreaView style={globalStyles.container}>
      <StatusBar barStyle="light-content" />

      <View style={styles.screenHeader}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
          <TouchableOpacity onPress={() => setTab('Orders')}>
            <Text style={[styles.screenTitle, tab !== 'Orders' && styles.screenTitleInactive]}>
              Orders
            </Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setTab('Positions')} style={{ marginLeft: 16 }}>
            <Text style={[styles.screenTitle, tab !== 'Positions' && styles.screenTitleInactive]}>
              Positions
            </Text>
          </TouchableOpacity>
        </View>
        <View style={{ flexDirection: 'row' }}>
          <TouchableOpacity style={styles.headerIconBtn} onPress={() => navigation.navigate('Search')}>
            <Text style={styles.headerIcon}>🔍</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.headerIconBtn} onPress={() => navigation.navigate('OrderHistory')}>
            <Text style={styles.headerIcon}>🕘</Text>
          </TouchableOpacity>
        </View>
      </View>

      <IndexStrip />

      {tab === 'Orders' ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyIcon}>📦</Text>
          <Text style={styles.emptyTitle}>No Pending Orders</Text>
          <Text style={styles.emptySubtitle}>Please place a new order</Text>
          <TouchableOpacity
            style={styles.outlineBtn}
            onPress={() => navigation.navigate('OrderHistory')}>
            <Text style={styles.outlineBtnText}>VIEW ORDER HISTORY</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={{ marginTop: 20 }}
            onPress={() => navigation.navigate('Home')}>
            <Text style={styles.textLink}>VIEW TRADING IDEAS</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={{ flex: 1 }}>
          <View style={styles.emptyBox}>
            <Text style={styles.emptyIcon}>📈</Text>
            <Text style={styles.emptyTitle}>No open positions right now</Text>
            <Text style={styles.emptySubtitle}>Place an order to create a position.</Text>
          </View>
          <View style={styles.positionsPromo}>
            <Text style={styles.positionsPromoText}>
              74% Accuracy. Honestly, Impressive. Explore our SEBI Registered Research Analyst
              Manish's latest Options calls on ProInsight. 📈
            </Text>
            <TouchableOpacity onPress={() => navigation.navigate('ProInsight')}>
              <Text style={styles.promoNoteLink}>EXPLORE NOW</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.positionsTotal}>
            <Text style={styles.positionsTotalLabel}>🟡 Total</Text>
            <Text style={styles.positionsTotalValue}>₹0.00 ⌃</Text>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
};

/* -------------------------------------------------------------------------- */
/*                              ORDER HISTORY                                 */
/* -------------------------------------------------------------------------- */
const OrderHistoryScreen =  ({ navigation }: any) => (
  <SafeAreaView style={globalStyles.container}>
    <StatusBar barStyle="light-content" />
    <View style={styles.subHeader}>
      <TouchableOpacity onPress={() => navigation.goBack()}>
        <Text style={styles.subBackArrow}>←</Text>
      </TouchableOpacity>
      <Text style={styles.subHeaderTitle}>Today's Order History</Text>
      <TouchableOpacity onPress={() => navigation.navigate('DownloadReports')}>
        <Text style={styles.subHeaderAction}>VIEW REPORT</Text>
      </TouchableOpacity>
    </View>
    <View style={styles.emptyBox}>
      <Text style={styles.emptyIcon}>📄</Text>
      <Text style={styles.emptyTitle}>No Orders Today</Text>
      <Text style={styles.emptySubtitle}>You've not placed any orders today</Text>
    </View>
  </SafeAreaView>
);

/* -------------------------------------------------------------------------- */
/*                                 STYLES                                     */
/* -------------------------------------------------------------------------- */
const styles = StyleSheet.create({
  section: { marginVertical: 15 },
  sectionTitle: { color: colors.text, fontSize: 16, fontWeight: 'bold', marginBottom: 10 },

  /* Index strip */
  indexStrip: {
    flexDirection: 'row',
    backgroundColor: '#181b24',
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  indexItem: { flex: 1 },
  indexBorder: { borderLeftWidth: 1, borderLeftColor: '#2c3342', paddingLeft: 12, marginLeft: 12 },
  indexTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  indexName: { color: colors.secondaryText, fontSize: 12, fontWeight: '600' },
  expiryPill: { backgroundColor: '#1a2a2a', borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  expiryText: { color: colors.success, fontSize: 9 },
  indexValueRow: { marginTop: 4 },
  indexValue: { color: colors.text, fontSize: 13, fontWeight: '600' },
  indexChange: { fontSize: 11 },

  /* Watchlist */
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1d212b',
    margin: 16,
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  searchIcon: { fontSize: 14, marginRight: 8 },
  searchInput: { flex: 1, color: colors.text, paddingVertical: 12, fontSize: 14 },
  watchTabsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1d212b',
  },
  watchTabItem: { marginRight: 22, paddingVertical: 12, alignItems: 'center' },
  watchTabText: { color: colors.secondaryText, fontSize: 15 },
  watchTabActive: { color: colors.accent, fontWeight: 'bold' },
  watchTabIndicator: { height: 2, backgroundColor: colors.accent, width: '100%', marginTop: 12, position: 'absolute', bottom: 0 },
  addWatchBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addWatchBtnText: { color: colors.text, fontSize: 16, lineHeight: 18 },
  sortRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1d212b',
  },
  sortText: { color: colors.secondaryText, fontSize: 13 },
  sortIcon: { color: colors.secondaryText, fontSize: 14, marginLeft: 6 },
  stockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#1d212b',
  },
  stockSymbol: { color: colors.text, fontSize: 16, fontWeight: '500' },
  stockExchange: { color: colors.secondaryText, fontSize: 11, marginTop: 4 },
  stockPrice: { fontSize: 16, fontWeight: '600' },
  stockChange: { color: colors.secondaryText, fontSize: 11, marginTop: 4 },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#1d212b',
  },
  optionTypeTag: {
    backgroundColor: '#1a2a3a',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginLeft: 8,
  },
  optionTypeTagText: { color: '#5fa8ff', fontSize: 10, fontWeight: 'bold' },
  linkArrow: { color: colors.accent, fontSize: 13 },
  watchCta: {
    margin: 20,
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.accent,
    alignItems: 'center',
  },
  watchCtaText: { color: colors.accent, fontWeight: 'bold' },

  /* Watchlist options view */
  optionControls: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  callPutToggle: {
    flexDirection: 'row',
    backgroundColor: '#1d212b',
    borderRadius: 20,
    padding: 3,
    marginRight: 10,
  },
  callPutBtn: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 16 },
  callPutActive: { backgroundColor: colors.accent },
  callPutText: { color: colors.secondaryText, fontSize: 12, fontWeight: '600' },
  callPutTextActive: { color: colors.text, fontWeight: 'bold' },
  indexPillActive: {
    borderWidth: 1.5,
    borderColor: colors.accent,
    backgroundColor: '#1d2540',
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 8,
  },
  indexPillActiveText: { color: colors.accent, fontSize: 13, fontWeight: '700' },
  expirySelect: {
    backgroundColor: '#1d212b',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 9,
    marginRight: 8,
  },
  expirySelectText: { color: colors.text, fontSize: 13, fontWeight: '600' },
  indexPillInactive: {
    borderWidth: 1,
    borderColor: '#2c3342',
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  indexPillInactiveText: { color: colors.text, fontSize: 13, fontWeight: '600' },
  optionTag: { borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2, marginLeft: 8 },
  optionTagText: { fontSize: 10, fontWeight: 'bold' },
  optionBottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    padding: 12,
    backgroundColor: colors.background,
  },
  optionBottomBtn: {
    flex: 1,
    backgroundColor: '#1d212b',
    borderRadius: 22,
    paddingVertical: 12,
    alignItems: 'center',
    marginHorizontal: 6,
  },
  optionBottomText: { color: colors.accent, fontSize: 13, fontWeight: '600' },

  /* ELSS / SIP promo banner (mywatchlist) */
  elssBanner: {
    backgroundColor: '#4a3f22',
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 10,
    padding: 14,
  },
  elssClose: { position: 'absolute', top: 10, right: 12, zIndex: 1 },
  elssCloseText: { color: colors.secondaryText, fontSize: 14 },
  elssTitle: { color: colors.text, fontSize: 15, fontWeight: '600', marginBottom: 6 },
  elssLine: { color: colors.text, fontSize: 14, lineHeight: 22 },
  elssLinkWrap: { alignSelf: 'flex-end', marginTop: 6 },
  elssLink: { color: colors.accent, fontSize: 13, fontWeight: 'bold' },

  /* Portfolio / Orders headers */
  screenHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  screenTitle: { color: colors.text, fontSize: 20, fontWeight: 'bold' },
  screenTitleInactive: { color: colors.secondaryText, fontWeight: '400' },
  headerIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#1d212b',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  headerIcon: { color: colors.text, fontSize: 16 },

  /* Holdings tabs */
  holdingTabsScroll: { borderBottomWidth: 1, borderBottomColor: '#1d212b', flexGrow: 0 },
  holdingTabItem: { paddingHorizontal: 16, paddingVertical: 12, alignItems: 'center' },
  holdingTabText: { color: colors.secondaryText, fontSize: 14 },
  holdingTabActive: { color: colors.accent, fontWeight: 'bold' },
  holdingTabIndicator: { height: 2, backgroundColor: colors.accent, width: '100%', position: 'absolute', bottom: 0 },

  /* Overview rows */
  overviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1d212b',
  },
  overviewTitle: { color: colors.text, fontSize: 15, fontWeight: '600' },
  overviewSubtitle: { color: colors.secondaryText, fontSize: 12, marginTop: 4 },
  overviewBtn: {
    borderWidth: 1,
    borderColor: colors.accent,
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  overviewBtnText: { color: colors.accent, fontSize: 11, fontWeight: 'bold' },
  toolsTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: 'bold',
    paddingHorizontal: 16,
    marginTop: 20,
    marginBottom: 12,
  },
  toolsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 10,
  },
  toolCard: {
    width: '31%',
    backgroundColor: '#1d212b',
    margin: '1.16%',
    borderRadius: 12,
    paddingVertical: 18,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  toolIcon: { fontSize: 20, marginBottom: 10 },
  toolLabel: { color: colors.text, fontSize: 12, textAlign: 'center' },

  /* Promo note */
  promoNote: {
    backgroundColor: '#1d212b',
    margin: 16,
    padding: 14,
    borderRadius: 10,
  },
  promoNoteText: { color: colors.text, fontSize: 12, lineHeight: 17 },
  promoNoteLink: { color: colors.accent, fontSize: 12, fontWeight: 'bold', marginTop: 8 },

  /* Empty states */
  emptyWrap: { flex: 1 },
  emptyBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingVertical: 60,
  },
  emptyIcon: { fontSize: 48, marginBottom: 20 },
  emptyTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 10,
  },
  emptySubtitle: {
    color: colors.secondaryText,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  outlineBtn: {
    borderWidth: 1,
    borderColor: colors.accent,
    borderRadius: 8,
    paddingVertical: 14,
    paddingHorizontal: 24,
    marginTop: 24,
  },
  outlineBtnText: { color: colors.accent, fontSize: 13, fontWeight: 'bold' },
  textLink: { color: colors.accent, fontSize: 13, fontWeight: 'bold' },

  /* Mutual funds */
  mfCard: {
    backgroundColor: '#2a3449',
    margin: 16,
    padding: 16,
    borderRadius: 12,
  },
  mfValue: { color: colors.text, fontSize: 20, fontWeight: 'bold' },
  mfDivider: { height: 1, backgroundColor: '#4a5776', marginVertical: 12 },
  mfCardSubtitle: { color: colors.text, fontSize: 12 },
  mfTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: 'bold',
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  mfFilters: { paddingHorizontal: 16, marginBottom: 12 },
  mfFilterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#2c3342',
    marginRight: 10,
  },
  mfFilterChipActive: { borderColor: colors.accent, backgroundColor: '#1d2438' },
  mfFilterText: { color: colors.secondaryText, fontSize: 13 },
  mfFilterTextActive: { color: colors.accent, fontWeight: 'bold' },
  mfListCard: {
    backgroundColor: '#1d212b',
    marginHorizontal: 16,
    borderRadius: 12,
    padding: 16,
  },
  mfListHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  mfListCount: { color: colors.secondaryText, fontSize: 13 },
  mfSortText: { color: colors.accent, fontSize: 13 },
  mfRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#2c3342',
  },
  mfLogo: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#e74c3c',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  mfLogoText: { color: '#fff', fontWeight: 'bold', fontSize: 15 },
  mfCategory: { color: colors.secondaryText, fontSize: 11, marginBottom: 3 },
  mfName: { color: colors.text, fontSize: 14, fontWeight: '600', marginBottom: 4 },
  mfMeta: { color: colors.secondaryText, fontSize: 11 },
  mfReturn: { color: colors.text, fontSize: 15, fontWeight: 'bold' },
  mfReturnSub: { color: colors.secondaryText, fontSize: 10 },

  /* Positions promo */
  positionsPromo: {
    marginHorizontal: 16,
    marginBottom: 12,
    backgroundColor: '#4a3f22',
    borderRadius: 10,
    padding: 14,
  },
  positionsPromoText: { color: colors.text, fontSize: 12, lineHeight: 17 },
  positionsTotal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#3a3320',
  },
  positionsTotalLabel: { color: colors.text, fontSize: 14, fontWeight: 'bold' },
  positionsTotalValue: { color: colors.text, fontSize: 14, fontWeight: 'bold' },

  /* Order history */
  subHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  subBackArrow: { color: colors.text, fontSize: 24, marginRight: 16 },
  subHeaderTitle: { color: colors.text, fontSize: 18, fontWeight: 'bold', flex: 1 },
  subHeaderAction: { color: colors.accent, fontSize: 12, fontWeight: 'bold' },
});

export { PortfolioScreen, OrdersScreen, WatchlistScreen, OrderHistoryScreen, Section };

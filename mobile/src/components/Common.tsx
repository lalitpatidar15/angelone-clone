import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StatusBar,
} from 'react-native';
import { colors } from '../theme/colors';
import { openInstrumentDetail } from '../utils/instrumentNav';
import { globalStyles } from '../theme/styles';
import { useMarketData } from '../store/MarketDataContext';
import { useStockLists, useIndexList } from '../store/useStockLists';
import {
  formatNumber,
  formatSigned,
  formatSignedPct,
  fetchLiveOptionChain,
  LiveOptionChain,
} from '../api/market';
import { fetchMutualFunds } from '../api/content';
import {
  fetchFunds,
  fetchOrders,
  fetchPortfolioSummary,
  fetchPositions,
  formatRupees,
} from '../api/account';
import { useContent } from '../store/useContent';
import { useAccountData } from '../store/SessionContext';
import AppIcon from './Icon';
import { SafeAreaView } from 'react-native-safe-area-context';
import Text from './AppText';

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
  const indexList = useIndexList();
  return (
    <View style={styles.indexStrip}>
      {indexList.map((idx, i) => {
        const value = idx.value;
        const up = idx.up;
        const change = idx.change;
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
const WATCH_TABS = ['Options', 'mywatchlist', 'buzzingstocks', 'Watchlist'];

const TAG_STYLES: Record<string, { bg: string; fg: string }> = {
  ITM: { bg: '#14342c', fg: '#4fd1c5' },
  ATM: { bg: '#4a3b1a', fg: '#f0b429' },
  OTM: { bg: '#1d2540', fg: '#8aa4ff' },
};

const expiryChipLabel = (iso?: string | null) => {
  if (!iso) return '—';
  const d = new Date(`${iso}T00:00:00+05:30`);
  if (!Number.isFinite(d.getTime())) return iso;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${String(d.getDate()).padStart(2, '0')} ${months[d.getMonth()]}`;
};

const WatchlistOptionsView = ({ navigation, side, setSide }: any) => {
  const [indexKey, setIndexKey] = useState('NIFTY');
  const { data, loading, error } = useContent(() => fetchLiveOptionChain(indexKey), [indexKey]);
  const chain = data as LiveOptionChain | null;
  const rows = chain?.rows || [];
  const spot = Number(chain?.spot) || 0;
  const atm = Number(chain?.atmStrike) || 0;
  return (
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
      <TouchableOpacity
        style={indexKey === 'NIFTY' ? styles.indexPillActive : styles.indexPillInactive}
        onPress={() => setIndexKey('NIFTY')}>
        <Text style={indexKey === 'NIFTY' ? styles.indexPillActiveText : styles.indexPillInactiveText}>NIFTY</Text>
      </TouchableOpacity>
      <View style={styles.expirySelect}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={styles.expirySelectText}>{expiryChipLabel(chain?.expiry)}</Text>
          <AppIcon name="chevronDown" size={14} color={colors.text} style={{ marginLeft: 4 }} />
        </View>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flex: 1 }}>
        <TouchableOpacity
          style={indexKey === 'SENSEX' ? styles.indexPillActive : styles.indexPillInactive}
          onPress={() => setIndexKey('SENSEX')}>
          <Text style={indexKey === 'SENSEX' ? styles.indexPillActiveText : styles.indexPillInactiveText}>SENSEX</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>

    <ScrollView showsVerticalScrollIndicator={false} style={{ flex: 1 }}>
      {(loading || error || !rows.length) && (
        <Text style={[styles.stockExchange, { paddingHorizontal: 16, paddingVertical: 14 }]}>
          {loading ? 'Loading live option chain…' : error ? 'Live option chain unavailable right now' : 'No contracts available'}
        </Text>
      )}
      {rows.map((row, idx) => {
        const leg = side === 'CALL' ? row.ce : row.pe;
        const tag = atm > 0 && row.strike === atm
          ? 'ATM'
          : side === 'CALL'
          ? row.strike < spot
            ? 'ITM'
            : 'OTM'
          : row.strike > spot
          ? 'ITM'
          : 'OTM';
        const tagStyle = TAG_STYLES[tag] || TAG_STYLES.OTM;
        const contract = `${expiryChipLabel(chain?.expiry)} ${formatNumber(row.strike, 0)} ${side === 'CALL' ? 'CE' : 'PE'}`;
        const up = Number(leg.change) >= 0;
        const ltp = `₹${formatNumber(leg.ltp)}`;
        const change = `${formatSigned(leg.change)} (${formatSignedPct(leg.changePct)})`;
        return (
          <TouchableOpacity
            key={`${row.strike}-${idx}`}
            style={styles.stockRow}
            onPress={() =>
              navigation.navigate('StockDetail', {
                symbol: indexKey,
                exchange: contract,
                price: ltp,
                change,
                up,
              })
            }>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={styles.stockSymbol}>{indexKey}</Text>
                <View style={[styles.optionTag, { backgroundColor: tagStyle.bg }]}>
                  <Text style={[styles.optionTagText, { color: tagStyle.fg }]}>{tag}</Text>
                </View>
              </View>
              <Text style={styles.stockExchange}>{contract}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={[styles.stockPrice, { color: up ? '#2fd6a3' : colors.error }]}>{ltp}</Text>
                <AppIcon
                  name={up ? 'arrowUp' : 'arrowDown'}
                  size={11}
                  color={up ? '#2fd6a3' : colors.error}
                  style={{ marginLeft: 3 }}
                />
              </View>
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
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <AppIcon name="charts" size={16} color={colors.text} style={{ marginRight: 6 }} />
          <Text style={styles.optionBottomText}>Charts</Text>
        </View>
      </TouchableOpacity>
      <TouchableOpacity
        style={styles.optionBottomBtn}
        onPress={() => navigation.navigate('OptionChain')}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <AppIcon name="link" size={16} color={colors.text} style={{ marginRight: 6 }} />
          <Text style={styles.optionBottomText}>Option Chain</Text>
        </View>
      </TouchableOpacity>
    </View>
  </View>
  );
};

const WatchlistScreen =  ({ navigation }: any) => {
  const [activeTab, setActiveTab] = useState('Watchlist');
  const [optionSide, setOptionSide] = useState('CALL');
  const { getQuote } = useMarketData();
  const { WATCHLIST_STOCKS, BUZZING_STOCKS, MY_WATCHLIST_STOCKS } = useStockLists();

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
        <AppIcon name="🔍" style={styles.searchIcon} />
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
                <AppIcon name="✕" style={styles.elssCloseText} />
              </TouchableOpacity>
              <Text style={styles.elssTitle}>One habit for two values:</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <AppIcon name="circleCheck" size={14} color={colors.success} style={{ marginRight: 6 }} />
                <Text style={styles.elssLine}>Disciplined Investing (SIP)</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <AppIcon name="circleCheck" size={14} color={colors.success} style={{ marginRight: 6 }} />
                <Text style={styles.elssLine}>80C tax saving (ELSS)</Text>
              </View>
              <TouchableOpacity
                style={styles.elssLinkWrap}
                onPress={() => navigation.navigate('Search', { filter: 'Mutual Funds', query: 'ELSS' })}>
                <Text style={styles.elssLink}>EXPLORE ELSS FUNDS</Text>
              </TouchableOpacity>
            </View>
          )}

          <View style={styles.sortRow}>
            <Text style={styles.sortText}>Sort & Filter</Text>
            <AppIcon name="⇅" style={styles.sortIcon} />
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
                  openInstrumentDetail(navigation, {
                    symbol: stock.symbol,
                    exchange: stock.exchange,
                    price,
                    change,
                    up,
                    name: stock.name,
                    segment: stock.segment,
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
  const { data: mfData, loading: mfLoading, error: mfError } = useContent(
    () => fetchMutualFunds('', 8, '3y'),
    [],
  );
  const { data: summary, loading: summaryLoading, error: summaryError } = useAccountData(
    fetchPortfolioSummary,
    [],
  );
  const { data: accountFunds } = useAccountData(fetchFunds, []);
  const holdings = summary?.holdings || [];
  const positions = summary?.positions || [];
  const totals = summary?.totals;
  const allFunds = mfData || [];
  const topFund = allFunds[0] || null;
  const funds = allFunds.filter(
    f => mfFilter === 'All' || new RegExp(mfFilter, 'i').test(`${f.name} ${f.category}`),
  );

  return (
    <SafeAreaView style={globalStyles.container}>
      <StatusBar barStyle="light-content" />

      <View style={styles.screenHeader}>
        <Text style={styles.screenTitle}>Holdings</Text>
        <View style={{ flexDirection: 'row' }}>
          <TouchableOpacity style={styles.headerIconBtn} onPress={() => navigation.navigate('Search')}>
            <AppIcon name="🔍" style={styles.headerIcon} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.headerIconBtn} onPress={() => navigation.navigate('DownloadReports')}>
            <AppIcon name="⭳" style={styles.headerIcon} />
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
          {summaryLoading ? (
            <Text style={[styles.mfCardSubtitle, { paddingHorizontal: 16, marginBottom: 12 }]}>
              Loading your account data…
            </Text>
          ) : summaryError ? (
            <Text style={[styles.mfCardSubtitle, { paddingHorizontal: 16, marginBottom: 12 }]}>
              Account data unavailable from server
            </Text>
          ) : (
            <View style={styles.mfCard}>
              <Text style={styles.mfCardSubtitle}>Total holdings value</Text>
              <Text style={styles.mfValue}>{formatRupees(totals?.holdingsValue)}</Text>
              <Text style={styles.mfCardSubtitle}>
                Available funds {accountFunds ? formatRupees(accountFunds.funds_available) : '—'} • P&L{' '}
                {formatRupees((totals?.holdingsPnl || 0) + (totals?.positionsPnl || 0))}
              </Text>
            </View>
          )}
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
                name: topFund?.name,
                code: topFund?.code,
                mode: 'SIP',
                minSip: topFund?.minSip,
                returns: topFund?.returns,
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
                <AppIcon name={tool.icon} style={styles.toolIcon} />
                <Text style={styles.toolLabel}>{tool.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <View style={{ height: 24 }} />
        </ScrollView>
      )}

      {/* EQUITY */}
      {tab === 'Equity' && (
        <ScrollView showsVerticalScrollIndicator={false}>
          {summaryLoading && (
            <Text style={[styles.mfCardSubtitle, { paddingHorizontal: 16, marginBottom: 12 }]}>
              Loading your holdings from server…
            </Text>
          )}
          {summaryError && !summaryLoading && (
            <Text style={[styles.mfCardSubtitle, { paddingHorizontal: 16, marginBottom: 12 }]}>
              Your holdings could not be loaded from the server right now.
            </Text>
          )}
          {!summaryLoading && !summaryError && holdings.length > 0 && (
            <View style={styles.mfListCard}>
              <View style={styles.mfListHeader}>
                <Text style={styles.mfListCount}>{holdings.length} Holdings</Text>
                <Text style={styles.mfSortText}>
                  Value {formatRupees(totals?.holdingsValue)}
                </Text>
              </View>
              {holdings.map((h, idx) => {
                const pnl = h.pnl || 0;
                const up = pnl >= 0;
                return (
                  <TouchableOpacity
                    key={h.id}
                    style={[styles.stockRow, idx === holdings.length - 1 && { borderBottomWidth: 0 }]}
                    onPress={() =>
                      openInstrumentDetail(navigation, {
                        symbol: h.symbol || '',
                        exchange: h.exchange || 'NSE',
                        price: `₹${formatNumber(h.ltp || 0)}`,
                        change: h.change_pct != null ? formatSignedPct(h.change_pct) : '—',
                        up: (h.change_pct || 0) >= 0,
                        name: h.name ?? undefined,
                      })
                    }>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.stockSymbol}>{h.symbol || '—'}</Text>
                      <Text style={styles.stockExchange}>
                        Qty {h.qty} • Avg ₹{formatNumber(h.avg_price)}
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={styles.stockPrice}>₹{formatNumber(h.ltp || 0)}</Text>
                      <Text style={[styles.stockChange, { color: up ? colors.success : colors.error }]}>
                        {formatRupees(pnl)} ({formatSignedPct(h.pnl_pct || 0)})
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
          {!summaryLoading && !summaryError && holdings.length === 0 && (
            <View style={styles.emptyWrap}>
              <View style={styles.emptyBox}>
                <AppIcon name="📄" style={styles.emptyIcon} />
                <Text style={styles.emptyTitle}>You don't have any stocks right now</Text>
                <Text style={styles.emptySubtitle}>Buy a stock to add it to your portfolio</Text>
                <TouchableOpacity
                  style={styles.outlineBtn}
                  onPress={() => navigation.navigate('StockCollections')}>
                  <Text style={styles.outlineBtnText}>VIEW STOCK COLLECTIONS</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.outlineBtn}
                  onPress={() => navigation.navigate('Bonds')}>
                  <Text style={styles.outlineBtnText}>INVEST IN CORPORATE BONDS</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
          <View style={{ height: 24 }} />
        </ScrollView>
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
              <Text style={styles.mfListCount}>
                {mfLoading ? 'Loading…' : mfError ? 'Unavailable' : `${funds.length} Funds`}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={styles.mfSortText}>3Y Return</Text>
                <AppIcon name="swap" size={12} color={colors.secondaryText} style={{ marginLeft: 4 }} />
              </View>
            </View>
            {mfError && !mfLoading && (
              <Text style={[styles.mfMeta, { paddingHorizontal: 16, paddingVertical: 12 }]}>
                Live mutual fund data unavailable from AMFI right now
              </Text>
            )}
            {funds.map((fund, idx) => (
              <TouchableOpacity
                key={fund.code}
                style={[styles.mfRow, idx === funds.length - 1 && { borderBottomWidth: 0 }]}
                onPress={() =>
                  navigation.navigate('MutualFundDetail', {
                    code: fund.code,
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
                    NAV {fund.navText} • {fund.navDate}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.mfReturn}>{fund.returnsText?.y3 ?? '—'}</Text>
                  <Text style={styles.mfReturnSub}>3Y return</Text>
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
          <AppIcon name="🎁" style={styles.emptyIcon} />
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
const orderStatusColor = (status: string) => {
  const s = String(status || '').toUpperCase();
  if (s === 'EXECUTED' || s === 'COMPLETE' || s === 'FILLED') return colors.success;
  if (s === 'REJECTED' || s === 'CANCELLED') return colors.error;
  return '#f5c542';
};

const OrdersScreen =  ({ navigation }: any) => {
  const [tab, setTab] = useState('Orders');
  const { data: ordersData, loading: ordersLoading, error: ordersError } = useAccountData(
    fetchOrders,
    [],
  );
  const { data: posData, loading: posLoading, error: posError } = useAccountData(
    fetchPositions,
    [],
  );
  const orders = ordersData || [];
  const positions = (posData?.positions || []).filter(p => p.status !== 'CLOSED');
  const positionsPnl =
    posData?.totals?.positionsPnl ?? positions.reduce((sum, p) => sum + (Number(p.pnl) || 0), 0);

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
            <AppIcon name="🔍" style={styles.headerIcon} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.headerIconBtn} onPress={() => navigation.navigate('OrderHistory')}>
            <AppIcon name="🕘" style={styles.headerIcon} />
          </TouchableOpacity>
        </View>
      </View>

      <IndexStrip />

      {tab === 'Orders' ? (
        <ScrollView showsVerticalScrollIndicator={false}>
          {ordersLoading && (
            <Text style={[styles.mfCardSubtitle, { paddingHorizontal: 16, marginTop: 16 }]}>
              Loading your orders from server…
            </Text>
          )}
          {ordersError && !ordersLoading && (
            <Text style={[styles.mfCardSubtitle, { paddingHorizontal: 16, marginTop: 16 }]}>
              Orders could not be loaded from the server right now.
            </Text>
          )}
          {!ordersLoading && !ordersError && orders.length === 0 && (
            <View style={styles.emptyBox}>
              <AppIcon name="📦" style={styles.emptyIcon} />
              <Text style={styles.emptyTitle}>No orders yet</Text>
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
          )}
          {!ordersLoading && !ordersError && orders.length > 0 && (
            <View style={styles.mfListCard}>
              {orders.map((o, idx) => (
                <View
                  key={o.id}
                  style={[styles.mfRow, idx === orders.length - 1 && { borderBottomWidth: 0 }]}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.mfName}>
                      {o.symbol || o.instrument_id} • {o.side} {o.qty}
                    </Text>
                    <Text style={styles.mfMeta}>
                      {o.type} • {o.product} • ₹{formatNumber(Number(o.price) || 0)}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={[styles.mfReturn, { fontSize: 10, color: orderStatusColor(o.status) }]}>
                      {o.status}
                    </Text>
                    <Text style={styles.mfReturnSub}>
                      {String(o.created_at || '').slice(11, 16) || '—'}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          )}
        </ScrollView>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false}>
          {posLoading && (
            <Text style={[styles.mfCardSubtitle, { paddingHorizontal: 16, marginTop: 16 }]}>
              Loading your positions from server…
            </Text>
          )}
          {posError && !posLoading && (
            <Text style={[styles.mfCardSubtitle, { paddingHorizontal: 16, marginTop: 16 }]}>
              Positions could not be loaded from the server right now.
            </Text>
          )}
          {!posLoading && !posError && positions.length === 0 && (
            <View style={styles.emptyBox}>
              <AppIcon name="📈" style={styles.emptyIcon} />
              <Text style={styles.emptyTitle}>No open positions right now</Text>
              <Text style={styles.emptySubtitle}>Place an intraday order to create a position.</Text>
            </View>
          )}
          {!posLoading && !posError && positions.length > 0 && (
            <View style={styles.mfListCard}>
              {positions.map((p, idx) => {
                const pnl = Number(p.pnl) || 0;
                return (
                  <View
                    key={p.id}
                    style={[styles.mfRow, idx === positions.length - 1 && { borderBottomWidth: 0 }]}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.mfName}>
                        {p.symbol || p.instrument_id} • {p.side || 'LONG'} {p.qty}
                      </Text>
                      <Text style={styles.mfMeta}>
                        Avg ₹{formatNumber(Number(p.avg_price) || 0)} • LTP ₹
                        {formatNumber(Number(p.ltp) || 0)} • {p.product || 'INTRADAY'}
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={[styles.mfReturn, { fontSize: 11, color: pnl >= 0 ? colors.success : colors.error }]}>
                        {formatRupees(pnl)}
                      </Text>
                      <Text style={styles.mfReturnSub}>P&L</Text>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
          <View style={styles.positionsPromo}>
            <Text style={styles.positionsPromoText}>
              Explore the live NIFTY and BANKNIFTY option chain with real open interest data.
            </Text>
            <TouchableOpacity onPress={() => navigation.navigate('OptionChain')}>
              <Text style={styles.promoNoteLink}>OPEN OPTION CHAIN</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.positionsTotal}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <AppIcon name="dot" size={12} color="#f5c542" style={{ marginRight: 6 }} />
              <Text style={styles.positionsTotalLabel}>Total P&L</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text
                style={[
                  styles.positionsTotalValue,
                  { color: positionsPnl >= 0 ? colors.success : colors.error },
                ]}>
                {posLoading || posError ? '—' : formatRupees(positionsPnl)}
              </Text>
            </View>
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
};

/* -------------------------------------------------------------------------- */
/*                              ORDER HISTORY                                 */
/* -------------------------------------------------------------------------- */
const OrderHistoryScreen =  ({ navigation }: any) => {
  const { data, loading, error } = useAccountData(fetchOrders, []);
  const orders = data || [];
  return (
    <SafeAreaView style={globalStyles.container}>
      <StatusBar barStyle="light-content" />
      <View style={styles.subHeader}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <AppIcon name="←" style={styles.subBackArrow} />
        </TouchableOpacity>
        <Text style={styles.subHeaderTitle}>Order History</Text>
        <TouchableOpacity onPress={() => navigation.navigate('DownloadReports')}>
          <Text style={styles.subHeaderAction}>VIEW REPORT</Text>
        </TouchableOpacity>
      </View>
      <ScrollView showsVerticalScrollIndicator={false}>
        {loading && (
          <Text style={[styles.mfCardSubtitle, { paddingHorizontal: 16, marginTop: 16 }]}>
            Loading your order history…
          </Text>
        )}
        {error && !loading && (
          <Text style={[styles.mfCardSubtitle, { paddingHorizontal: 16, marginTop: 16 }]}>
            Order history unavailable from server right now.
          </Text>
        )}
        {!loading && !error && orders.length === 0 && (
          <View style={styles.emptyBox}>
            <AppIcon name="📄" style={styles.emptyIcon} />
            <Text style={styles.emptyTitle}>No Orders Yet</Text>
            <Text style={styles.emptySubtitle}>You've not placed any orders</Text>
          </View>
        )}
        {!loading && !error && orders.length > 0 && (
          <View style={styles.mfListCard}>
            {orders.map((o, idx) => (
              <View
                key={o.id}
                style={[styles.mfRow, idx === orders.length - 1 && { borderBottomWidth: 0 }]}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.mfName}>
                    {o.symbol || o.instrument_id} • {o.side} {o.qty}
                  </Text>
                  <Text style={styles.mfMeta}>
                    {o.type} • {o.product} • ₹{formatNumber(Number(o.price) || 0)} •{' '}
                    {String(o.created_at || '').slice(0, 10)}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={[styles.mfReturn, { fontSize: 10, color: orderStatusColor(o.status) }]}>
                    {o.status}
                  </Text>
                  <Text style={styles.mfReturnSub}>{String(o.created_at || '').slice(11, 16)}</Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

/* -------------------------------------------------------------------------- */
/*                                 STYLES                                     */
/* -------------------------------------------------------------------------- */
const styles = StyleSheet.create({
  section: { marginVertical: 15 },
  sectionTitle: { color: colors.text, fontSize: 14, fontWeight: 'bold', marginBottom: 10 },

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
  indexName: { color: colors.secondaryText, fontSize: 10, fontWeight: '600' },
  expiryPill: { backgroundColor: '#1a2a2a', borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  expiryText: { color: colors.success, fontSize: 10 },
  indexValueRow: { marginTop: 4 },
  indexValue: { color: colors.text, fontSize: 11, fontWeight: '600' },
  indexChange: { fontSize: 10 },

  /* Watchlist */
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1d212b',
    margin: 16,
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  searchIcon: { fontSize: 12, marginRight: 8 },
  searchInput: { flex: 1, color: colors.text, paddingVertical: 12, fontSize: 12 },
  watchTabsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1d212b',
  },
  watchTabItem: { marginRight: 22, paddingVertical: 12, alignItems: 'center' },
  watchTabText: { color: colors.secondaryText, fontSize: 13 },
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
  addWatchBtnText: { color: colors.text, fontSize: 14, lineHeight: 16 },
  sortRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1d212b',
  },
  sortText: { color: colors.secondaryText, fontSize: 11 },
  sortIcon: { color: colors.secondaryText, fontSize: 12, marginLeft: 6 },
  stockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#1d212b',
  },
  stockSymbol: { color: colors.text, fontSize: 14, fontWeight: '500' },
  stockExchange: { color: colors.secondaryText, fontSize: 10, marginTop: 4 },
  stockPrice: { fontSize: 14, fontWeight: '600' },
  stockChange: { color: colors.secondaryText, fontSize: 10, marginTop: 4 },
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
  linkArrow: { color: colors.accent, fontSize: 11 },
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
  callPutText: { color: colors.secondaryText, fontSize: 10, fontWeight: '600' },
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
  indexPillActiveText: { color: colors.accent, fontSize: 11, fontWeight: '700' },
  expirySelect: {
    backgroundColor: '#1d212b',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 9,
    marginRight: 8,
  },
  expirySelectText: { color: colors.text, fontSize: 11, fontWeight: '600' },
  indexPillInactive: {
    borderWidth: 1,
    borderColor: '#2c3342',
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  indexPillInactiveText: { color: colors.text, fontSize: 11, fontWeight: '600' },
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
  optionBottomText: { color: colors.accent, fontSize: 11, fontWeight: '600' },

  /* ELSS / SIP promo banner (mywatchlist) */
  elssBanner: {
    backgroundColor: '#4a3f22',
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 10,
    padding: 14,
  },
  elssClose: { position: 'absolute', top: 10, right: 12, zIndex: 1 },
  elssCloseText: { color: colors.secondaryText, fontSize: 12 },
  elssTitle: { color: colors.text, fontSize: 13, fontWeight: '600', marginBottom: 6 },
  elssLine: { color: colors.text, fontSize: 12, lineHeight: 19 },
  elssLinkWrap: { alignSelf: 'flex-end', marginTop: 6 },
  elssLink: { color: colors.accent, fontSize: 11, fontWeight: 'bold' },

  /* Portfolio / Orders headers */
  screenHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  screenTitle: { color: colors.text, fontSize: 17, fontWeight: 'bold' },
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
  headerIcon: { color: colors.text, fontSize: 14 },

  /* Holdings tabs */
  holdingTabsScroll: { borderBottomWidth: 1, borderBottomColor: '#1d212b', flexGrow: 0 },
  holdingTabItem: { paddingHorizontal: 16, paddingVertical: 12, alignItems: 'center' },
  holdingTabText: { color: colors.secondaryText, fontSize: 12 },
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
  overviewTitle: { color: colors.text, fontSize: 13, fontWeight: '600' },
  overviewSubtitle: { color: colors.secondaryText, fontSize: 10, marginTop: 4 },
  overviewBtn: {
    borderWidth: 1,
    borderColor: colors.accent,
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  overviewBtnText: { color: colors.accent, fontSize: 10, fontWeight: 'bold' },
  toolsTitle: {
    color: colors.text,
    fontSize: 14,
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
  toolIcon: { fontSize: 17, marginBottom: 10 },
  toolLabel: { color: colors.text, fontSize: 10, textAlign: 'center' },

  /* Promo note */
  promoNote: {
    backgroundColor: '#1d212b',
    margin: 16,
    padding: 14,
    borderRadius: 10,
  },
  promoNoteText: { color: colors.text, fontSize: 10, lineHeight: 15 },
  promoNoteLink: { color: colors.accent, fontSize: 10, fontWeight: 'bold', marginTop: 8 },

  /* Empty states */
  emptyWrap: { flex: 1 },
  emptyBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingVertical: 60,
  },
  emptyIcon: { fontSize: 41, marginBottom: 20 },
  emptyTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 10,
  },
  emptySubtitle: {
    color: colors.secondaryText,
    fontSize: 11,
    textAlign: 'center',
    lineHeight: 17,
  },
  outlineBtn: {
    borderWidth: 1,
    borderColor: colors.accent,
    borderRadius: 8,
    paddingVertical: 14,
    paddingHorizontal: 24,
    marginTop: 24,
  },
  outlineBtnText: { color: colors.accent, fontSize: 11, fontWeight: 'bold' },
  textLink: { color: colors.accent, fontSize: 11, fontWeight: 'bold' },

  /* Mutual funds */
  mfCard: {
    backgroundColor: '#2a3449',
    margin: 16,
    padding: 16,
    borderRadius: 12,
  },
  mfValue: { color: colors.text, fontSize: 17, fontWeight: 'bold' },
  mfDivider: { height: 1, backgroundColor: '#4a5776', marginVertical: 12 },
  mfCardSubtitle: { color: colors.text, fontSize: 10 },
  mfTitle: {
    color: colors.text,
    fontSize: 14,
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
  mfFilterText: { color: colors.secondaryText, fontSize: 11 },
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
  mfListCount: { color: colors.secondaryText, fontSize: 11 },
  mfSortText: { color: colors.accent, fontSize: 11 },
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
  mfLogoText: { color: '#fff', fontWeight: 'bold', fontSize: 13 },
  mfCategory: { color: colors.secondaryText, fontSize: 10, marginBottom: 3 },
  mfName: { color: colors.text, fontSize: 12, fontWeight: '600', marginBottom: 4 },
  mfMeta: { color: colors.secondaryText, fontSize: 10 },
  mfReturn: { color: colors.text, fontSize: 13, fontWeight: 'bold' },
  mfReturnSub: { color: colors.secondaryText, fontSize: 10 },

  /* Positions promo */
  positionsPromo: {
    marginHorizontal: 16,
    marginBottom: 12,
    backgroundColor: '#4a3f22',
    borderRadius: 10,
    padding: 14,
  },
  positionsPromoText: { color: colors.text, fontSize: 10, lineHeight: 15 },
  positionsTotal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#3a3320',
  },
  positionsTotalLabel: { color: colors.text, fontSize: 12, fontWeight: 'bold' },
  positionsTotalValue: { color: colors.text, fontSize: 12, fontWeight: 'bold' },

  /* Order history */
  subHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  subBackArrow: { color: colors.text, fontSize: 20, marginRight: 16 },
  subHeaderTitle: { color: colors.text, fontSize: 15, fontWeight: 'bold', flex: 1 },
  subHeaderAction: { color: colors.accent, fontSize: 10, fontWeight: 'bold' },
});

export { PortfolioScreen, OrdersScreen, WatchlistScreen, OrderHistoryScreen, Section };

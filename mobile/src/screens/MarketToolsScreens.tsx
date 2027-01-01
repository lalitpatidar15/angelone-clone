import React, { useMemo, useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  ScrollView,
  TextInput,
  Alert,
  Linking,
} from 'react-native';
import { colors } from '../theme/colors';
import { openInstrumentDetail } from '../utils/instrumentNav';
import {
  DetailHeader,
  DetailCard,
  DetailRow,
  PrimaryButton,
  OutlineButton,
  EmptyState,
  Chip,
  Pill,
  detailStyles as ds,
} from '../components/DetailUI';
import { useStockLists, useIndexList } from '../store/useStockLists';
import {
  fetchFiiDii,
  fetchGlobalMarkets,
  fetchMarketSummary,
  fetchNews,
  fetchSectors,
} from '../api/content';
import { useContent } from '../store/useContent';
import AppIcon from '../components/Icon';
import { SafeAreaView } from 'react-native-safe-area-context';
import Text from '../components/AppText';

const SAFE = ({ navigation, title, right, children }: any) => (
  <SafeAreaView style={ds.page}>
    <StatusBar barStyle="light-content" />
    <DetailHeader navigation={navigation} title={title} right={right} />
    <ScrollView contentContainerStyle={ds.content} showsVerticalScrollIndicator={false}>
      {children}
    </ScrollView>
  </SafeAreaView>
);

/* -------------------------------------------------------------------------- */
/*                                    GTT                                     */
/* -------------------------------------------------------------------------- */

const GttScreen = ({ navigation }: any) => {
  const [tab, setTab] = useState('Active');
  const [creating, setCreating] = useState(false);
  const [symbol, setSymbol] = useState('');
  const [trigger, setTrigger] = useState('');
  const [target, setTarget] = useState('');
  const [qty, setQty] = useState('1');
  const [side, setSide] = useState('BUY');

  if (creating) {
    return (
      <SAFE navigation={navigation} title="Create GTT Order">
        <Text style={ds.intro}>
          A Good Till Triggered (GTT) order stays active for one year and is placed automatically
          when your trigger price is reached.
        </Text>

        <Text style={pStyles.fieldLabel}>Stock / Symbol</Text>
        <TextInput
          style={pStyles.input}
          placeholder="e.g. RELIANCE"
          placeholderTextColor={colors.secondaryText}
          value={symbol}
          onChangeText={setSymbol}
          autoCapitalize="characters"
        />

        <Text style={pStyles.fieldLabel}>Order side</Text>
        <View style={pStyles.chipRow}>
          {['BUY', 'SELL'].map(s => (
            <Chip
              key={s}
              label={s}
              active={side === s}
              onPress={() => setSide(s)}
            />
          ))}
        </View>

        <Text style={pStyles.fieldLabel}>Trigger price (₹)</Text>
        <TextInput
          style={pStyles.input}
          placeholder="0.00"
          placeholderTextColor={colors.secondaryText}
          keyboardType="numeric"
          value={trigger}
          onChangeText={setTrigger}
        />

        <Text style={pStyles.fieldLabel}>Limit price at trigger (₹)</Text>
        <TextInput
          style={pStyles.input}
          placeholder="0.00"
          placeholderTextColor={colors.secondaryText}
          keyboardType="numeric"
          value={target}
          onChangeText={setTarget}
        />

        <Text style={pStyles.fieldLabel}>Quantity</Text>
        <TextInput
          style={pStyles.input}
          placeholder="1"
          placeholderTextColor={colors.secondaryText}
          keyboardType="numeric"
          value={qty}
          onChangeText={setQty}
        />

        <PrimaryButton
          title="CREATE GTT"
          onPress={() => {
            if (!symbol.trim() || !trigger.trim()) {
              Alert.alert('Missing details', 'Enter the stock symbol and trigger price.');
              return;
            }
            Alert.alert(
              'GTT not submitted',
              'This build only reads live market data and does not place GTT orders. No order was created.',
            );
            setCreating(false);
            setSymbol('');
            setTrigger('');
            setTarget('');
          }}
        />
        <OutlineButton title="CANCEL" onPress={() => setCreating(false)} />
      </SAFE>
    );
  }

  return (
    <SAFE
      navigation={navigation}
      title="GTT"
      right={
        <TouchableOpacity onPress={() => setCreating(true)}>
          <Text style={{ color: colors.accent, fontWeight: 'bold', fontSize: 11 }}>+ New</Text>
        </TouchableOpacity>
      }>
      <Text style={ds.intro}>
        Good Till Triggered orders let you set a target or stop loss once and stay active for up to
        one year.
      </Text>
      <View style={pStyles.chipRow}>
        {['Active', 'Executed'].map(t => (
          <Chip key={t} label={t} active={tab === t} onPress={() => setTab(t)} />
        ))}
      </View>

      {tab === 'Active' && (
        <EmptyState
          icon="📅"
          title="No active GTT orders"
          subtitle="GTT orders are account orders; none are loaded from the live market data feed."
        />
      )}

      {tab === 'Executed' && (
        <EmptyState
          icon="📅"
          title="No executed GTTs"
          subtitle="Orders that trigger and get placed will appear here."
        />
      )}

      <OutlineButton title="+ CREATE GTT ORDER" onPress={() => setCreating(true)} />
    </SAFE>
  );
};

/* -------------------------------------------------------------------------- */
/*                                  FII / DII                                 */
/* -------------------------------------------------------------------------- */

const FiiDiiScreen = ({ navigation }: any) => {
  const [tab, setTab] = useState('Cash');
  const { data, loading, error } = useContent(fetchFiiDii, []);
  const rows = data || [];

  return (
    <SAFE navigation={navigation} title="FII / DII Activity">
      <View style={pStyles.chipRow}>
        {['Cash', 'F&O'].map(t => (
          <Chip key={t} label={t} active={tab === t} onPress={() => setTab(t)} />
        ))}
      </View>

      {tab === 'Cash' ? (
        <>
          {loading && <Text style={pStyles.itemSub}>Loading NSE FII/DII provisional data…</Text>}
          {error && !loading && (
            <EmptyState
              icon="🏦"
              title="FII / DII data unavailable"
              subtitle="NSE's public FII/DII cash feed could not be reached from the server right now."
            />
          )}
          {rows.map(row => (
            <DetailCard key={row.date} style={{ paddingVertical: 14 }}>
              <Text style={pStyles.fiiDate}>{row.date}</Text>
              {!!row.fiiBuy && (
                <View style={pStyles.fiiBlock}>
                  <View style={pStyles.rowBetween}>
                    <Text style={pStyles.fiiName}>FII / FPI</Text>
                    <Text style={[pStyles.fiiNet, { color: String(row.fiiNet || '').startsWith('-') ? colors.error : colors.success }]}>
                      Net {row.fiiNet || '—'}
                    </Text>
                  </View>
                  <View style={pStyles.fiiStatsRow}>
                    <View style={pStyles.fiiStat}>
                      <Text style={pStyles.fiiStatLabel}>Buy</Text>
                      <Text style={pStyles.fiiStatValue}>{row.fiiBuy}</Text>
                    </View>
                    <View style={pStyles.fiiStat}>
                      <Text style={pStyles.fiiStatLabel}>Sell</Text>
                      <Text style={pStyles.fiiStatValue}>{row.fiiSell || '—'}</Text>
                    </View>
                  </View>
                </View>
              )}
              {!!row.diiBuy && (
                <>
                  <View style={pStyles.fiiDivider} />
                  <View style={pStyles.fiiBlock}>
                    <View style={pStyles.rowBetween}>
                      <Text style={pStyles.fiiName}>DII</Text>
                      <Text style={[pStyles.fiiNet, { color: String(row.diiNet || '').startsWith('-') ? colors.error : colors.success }]}>
                        Net {row.diiNet || '—'}
                      </Text>
                    </View>
                    <View style={pStyles.fiiStatsRow}>
                      <View style={pStyles.fiiStat}>
                        <Text style={pStyles.fiiStatLabel}>Buy</Text>
                        <Text style={pStyles.fiiStatValue}>{row.diiBuy}</Text>
                      </View>
                      <View style={pStyles.fiiStat}>
                        <Text style={pStyles.fiiStatLabel}>Sell</Text>
                        <Text style={pStyles.fiiStatValue}>{row.diiSell || '—'}</Text>
                      </View>
                    </View>
                  </View>
                </>
              )}
            </DetailCard>
          ))}
        </>
      ) : (
        <EmptyState
          icon="📊"
          title="F&O FII/DII data unavailable"
          subtitle="The public NSE provisional feed publishes cash-market FII/DII figures only."
        />
      )}
      <Text style={ds.disclaimer}>
        Provisional cash-market data as published by NSE. Figures are in crore and may be revised.
      </Text>
    </SAFE>
  );
};

/* -------------------------------------------------------------------------- */
/*                              INDICES INSIGHT                               */
/* -------------------------------------------------------------------------- */

const IndicesInsightScreen = ({ navigation }: any) => {
  const indexList = useIndexList();
  const { HOME_TOP_MOVERS } = useStockLists();
  const { data: summary } = useContent(fetchMarketSummary, []);
  const { data: sectors, loading: sectorsLoading, error: sectorsError } = useContent(fetchSectors, []);
  const b = summary?.breadth;
  return (
  <SAFE navigation={navigation} title="Indices Insight">
    <Text style={ds.intro}>Live market breadth, sector performance and index movers.</Text>

    {indexList.map(idx => (
      <DetailCard key={idx.name} style={{ paddingVertical: 14 }}>
        <View style={pStyles.rowBetween}>
          <View>
            <Text style={pStyles.indexName}>{idx.name}</Text>
            <Text style={pStyles.indexExpiry}>{idx.expiry}</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={[pStyles.indexValue, { color: idx.up ? colors.success : colors.error }]}>{idx.value}</Text>
            <Text style={pStyles.indexChange}>{idx.change}</Text>
          </View>
        </View>
      </DetailCard>
    ))}

    {b && b.total > 0 && (
      <DetailCard style={{ paddingVertical: 14 }}>
        <Text style={pStyles.indexName}>Market breadth • live NSE universe</Text>
        <Text style={pStyles.indexExpiry}>{b.total} stocks scanned</Text>
        <View style={pStyles.breadthRow}>
          <View style={{ flex: 1 }}>
            <View style={pStyles.breadthBar}>
              <View style={[pStyles.breadthAdvance, { flex: Math.max(1, b.advances) }]} />
              <View style={[pStyles.breadthUnchanged, { flex: Math.max(1, b.unchanged) }]} />
              <View style={[pStyles.breadthDecline, { flex: Math.max(1, b.declines) }]} />
            </View>
            <View style={pStyles.rowBetween}>
              <Text style={[pStyles.breadthLabel, { color: colors.success }]}>Advances {b.advances}</Text>
              <Text style={pStyles.breadthLabel}>Unch {b.unchanged}</Text>
              <Text style={[pStyles.breadthLabel, { color: colors.error }]}>Declines {b.declines}</Text>
            </View>
          </View>
        </View>
      </DetailCard>
    )}

    {summary && (
      <DetailCard>
        <DetailRow label="NIFTY PCR (OI)" value={summary.pcrText} />
        <DetailRow label={`Max Pain${summary.expiry ? ` (${summary.expiry})` : ''}`} value={summary.maxPainText} />
        <DetailRow label="India VIX" value={`${summary.vixText || '—'}  ${summary.vixChange}`} last />
      </DetailCard>
    )}

    <Text style={ds.sectionTitle}>Sector performance</Text>
    {sectorsLoading && <Text style={pStyles.itemSub}>Loading sector indices…</Text>}
    {sectorsError && !sectorsLoading && <Text style={pStyles.itemSub}>Sector indices unavailable right now.</Text>}
    <View style={pStyles.sectorGrid}>
      {(sectors || []).map(s => (
        <View key={s.key} style={[pStyles.sectorCard, { backgroundColor: s.up ? '#122a26' : '#2a1719' }]}>
          <Text style={pStyles.sectorName} numberOfLines={1}>{s.name}</Text>
          <Text style={[pStyles.sectorChange, { color: s.up ? colors.success : colors.error }]}>{s.change}</Text>
        </View>
      ))}
    </View>

    <Text style={ds.sectionTitle}>Index contributors</Text>
    <DetailCard>
      {HOME_TOP_MOVERS.map((s, i) => (
        <TouchableOpacity
          key={`${s.symbol}-${i}`}
          style={[pStyles.moverRow, i === HOME_TOP_MOVERS.length - 1 && { borderBottomWidth: 0 }]}
          onPress={() => openInstrumentDetail(navigation, { symbol: s.symbol, exchange: 'NSE', price: s.price, change: s.change, up: s.up, name: s.name, segment: s.segment })}>
          <Text style={pStyles.itemSymbol}>{s.symbol}</Text>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={{ color: s.up ? colors.success : colors.error, fontWeight: '700', fontSize: 11 }}>{s.price}</Text>
            <Text style={pStyles.itemSub}>{s.change}</Text>
          </View>
        </TouchableOpacity>
      ))}
    </DetailCard>
  </SAFE>
  );
};

/* -------------------------------------------------------------------------- */
/*                               TRENDING NEWS                                */
/* -------------------------------------------------------------------------- */

const NEWS_CATEGORIES = ['All', 'Markets', 'Stocks', 'Economy', 'IPO'];

const TrendingNewsScreen = ({ navigation }: any) => {
  const [cat, setCat] = useState('All');
  const { data, loading, error } = useContent(
    () => fetchNews(16, cat === 'All' ? '' : cat),
    [cat],
  );
  const items = data || [];

  return (
    <SAFE navigation={navigation} title="Trending News">
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
        {NEWS_CATEGORIES.map(c => (
          <Chip key={c} label={c} active={cat === c} onPress={() => setCat(c)} />
        ))}
      </ScrollView>

      {loading && <Text style={pStyles.itemSub}>Loading live headlines from Yahoo Finance…</Text>}
      {error && !loading && (
        <EmptyState
          icon="📰"
          title="News unavailable"
          subtitle="Live headlines could not be loaded from the server right now."
        />
      )}

      {items.map(n => (
        <View key={n.id} style={pStyles.newsCard}>
          <View style={pStyles.rowBetween}>
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
              <Text style={pStyles.newsSymbol}>{n.symbol}</Text>
              <View style={{ marginLeft: 8 }}>
                <Pill label={n.category} tone="blue" />
              </View>
            </View>
            {n.price !== '—' && n.price !== '' && (
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={[pStyles.newsPrice, { color: n.up ? colors.success : colors.error }]}>{n.price}</Text>
                <AppIcon name={n.up ? 'arrowUp' : 'arrowDown'} size={11} color={n.up ? colors.success : colors.error} style={{ marginLeft: 3 }} />
              </View>
            )}
          </View>
          <Text style={pStyles.newsHeadline}>{n.headline}</Text>
          <View style={pStyles.rowBetween}>
            <Text style={pStyles.newsSource} numberOfLines={1}>{n.source}</Text>
            {!!n.link ? (
              <TouchableOpacity onPress={() => Linking.openURL(n.link).catch(() => {})}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={pStyles.newsLink}>Read More</Text>
                  <AppIcon name="chevronRight" size={14} color={StyleSheet.flatten(pStyles.newsLink)?.color || colors.accent} />
                </View>
              </TouchableOpacity>
            ) : (
              <Text style={pStyles.newsSource}>{n.change}</Text>
            )}
          </View>
        </View>
      ))}
    </SAFE>
  );
};

/* -------------------------------------------------------------------------- */
/*                              PRE-MARKET INSIGHTS                           */
/* -------------------------------------------------------------------------- */

const PreMarketDetailScreen = ({ navigation }: any) => {
  const { HOME_TOP_MOVERS, HOME_TOP_INTRADAY } = useStockLists();
  const { data: summary } = useContent(fetchMarketSummary, []);
  const { data: globalData, loading: globalLoading, error: globalError } = useContent(fetchGlobalMarkets, []);
  const markets = globalData || [];
  const vixUp = (summary?.vixChangePct ?? 0) >= 0;
  return (
  <SAFE navigation={navigation} title="Pre-Market Insights">
    <DetailCard style={{ paddingVertical: 16 }}>
      <View style={pStyles.rowBetween}>
        <View>
          <Text style={pStyles.fiiName}>INDIA VIX</Text>
          <Text style={pStyles.itemSub}>Live volatility • NIFTY PCR {summary?.pcrText || '—'}</Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={[pStyles.indexValue, { color: vixUp ? colors.error : colors.success }]}>{summary?.vixText || '—'}</Text>
          <Text style={pStyles.indexChange}>{summary?.vixChange || '—'}</Text>
        </View>
      </View>
    </DetailCard>

    <Text style={ds.sectionTitle}>Global markets</Text>
    {globalLoading && <Text style={pStyles.itemSub}>Loading global quotes…</Text>}
    {globalError && !globalLoading && <Text style={pStyles.itemSub}>Global market quotes unavailable right now.</Text>}
    <DetailCard>
      {markets.slice(0, 8).map((m, i, arr) => (
        <DetailRow
          key={m.symbol}
          label={m.name}
          value={`${m.value}  ${m.change}`}
          valueColor={m.up ? colors.success : colors.error}
          last={i === arr.length - 1}
        />
      ))}
    </DetailCard>

    <Text style={ds.sectionTitle}>Top movers</Text>
    <DetailCard>
      {[...HOME_TOP_MOVERS, ...HOME_TOP_INTRADAY].slice(0, 5).map((s, i, arr) => (
        <TouchableOpacity
          key={`${s.symbol}-${i}`}
          style={[pStyles.moverRow, i === arr.length - 1 && { borderBottomWidth: 0 }]}
          onPress={() => openInstrumentDetail(navigation, { symbol: s.symbol, exchange: 'NSE', price: s.price, change: s.change, up: s.up, name: s.name, segment: s.segment })}>
          <Text style={pStyles.itemSymbol}>{s.symbol}</Text>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={{ color: s.up ? colors.success : colors.error, fontWeight: '700', fontSize: 11 }}>{s.price}</Text>
            <Text style={pStyles.itemSub}>{s.change}</Text>
          </View>
        </TouchableOpacity>
      ))}
    </DetailCard>

    <View style={{ flexDirection: 'row' }}>
      <OutlineButton title="FII / DII DATA" style={{ flex: 1, marginRight: 8 }} onPress={() => navigation.navigate('FiiDii')} />
      <OutlineButton title="TRENDING NEWS" style={{ flex: 1, marginLeft: 8 }} onPress={() => navigation.navigate('TrendingNews')} />
    </View>
  </SAFE>
  );
};

/* -------------------------------------------------------------------------- */
/*                             MARKET LEARNING                                */
/* -------------------------------------------------------------------------- */

const MarketLearningScreen = ({ navigation }: any) => (
  <SAFE navigation={navigation} title="Market Learning Sessions">
    <Text style={ds.intro}>
      Live and recorded learning sessions are an Angel One content product and are not exposed by
      the public market data feeds this app uses.
    </Text>
    <EmptyState
      icon="🎓"
      title="No live sessions available"
      subtitle="Session schedules could not be loaded from a real public source right now."
    />
  </SAFE>
);

/* -------------------------------------------------------------------------- */
/*                                 SMALLCASE                                  */
/* -------------------------------------------------------------------------- */

const SmallcaseScreen = ({ navigation }: any) => (
  <SAFE navigation={navigation} title="smallcase">
    <Text style={ds.intro}>
      Themed stock portfolios are third-party advisory products and are not available from the
      public market data feeds used by this app.
    </Text>
    <EmptyState
      icon="🧰"
      title="No live smallcase data"
      subtitle="Smallcase portfolio data could not be loaded from a real public source."
    />
  </SAFE>
);

/* -------------------------------------------------------------------------- */
/*                                 SENSIBULL                                  */
/* -------------------------------------------------------------------------- */

const STRATEGIES = [
  { name: 'Long Call', view: 'Moderately Bullish', legs: ['Buy 1 lot ATM Call'], risk: 'Max loss: Premium paid', reward: 'Unlimited upside', icon: '📈' },
  { name: 'Short Straddle', view: 'Neutral / Range-bound', legs: ['Sell 1 lot ATM Call', 'Sell 1 lot ATM Put'], risk: 'Unlimited', reward: 'Max profit: Premium received', icon: '⚖️' },
  { name: 'Bull Call Spread', view: 'Bullish', legs: ['Buy 1 lot ATM Call', 'Sell 1 lot OTM Call'], risk: 'Limited to net premium', reward: 'Limited to spread width', icon: '📊' },
  { name: 'Bear Put Spread', view: 'Bearish', legs: ['Buy 1 lot ATM Put', 'Sell 1 lot OTM Put'], risk: 'Limited to net premium', reward: 'Limited to spread width', icon: '📉' },
  { name: 'Iron Condor', view: 'Neutral', legs: ['Sell OTM Call', 'Buy further OTM Call', 'Sell OTM Put', 'Buy further OTM Put'], risk: 'Limited to net debit', reward: 'Net premium received', icon: '🦅' },
  { name: 'Covered Call', view: 'Mildly Bullish', legs: ['Buy 1 lot Futures', 'Sell 1 lot ATM Call'], risk: 'Downside of futures', reward: 'Premium + spot upside', icon: '🛡️' },
];

const SensibullScreen = ({ navigation }: any) => {
  const { data: summary } = useContent(fetchMarketSummary, []);
  const pcrNum = summary?.pcr;
  const pcrView = pcrNum === null || pcrNum === undefined
    ? '—'
    : pcrNum > 1.2
    ? 'Bullish bias'
    : pcrNum < 0.8
    ? 'Bearish bias'
    : 'Neutral';
  return (
  <SAFE navigation={navigation} title="Sensibull">
    <Text style={ds.intro}>
      India's largest options trading platform. Build option strategies, check payoffs and place
      orders in one place.
    </Text>

    <View style={pStyles.statRow}>
      <View style={pStyles.statCard}>
        <Text style={pStyles.statLabel}>PCR (NIFTY)</Text>
        <Text style={pStyles.statValue}>{summary?.pcrText || '—'}</Text>
        <Text style={pStyles.itemSub}>{pcrView}</Text>
      </View>
      <View style={pStyles.statCard}>
        <Text style={pStyles.statLabel}>Max Pain</Text>
        <Text style={pStyles.statValue}>{summary?.maxPainText || '—'}</Text>
        <Text style={pStyles.itemSub}>{summary?.expiry ? `${summary.expiry} expiry` : '—'}</Text>
      </View>
      <View style={pStyles.statCard}>
        <Text style={pStyles.statLabel}>India VIX</Text>
        <Text style={pStyles.statValue}>{summary?.vixText || '—'}</Text>
        <Text style={pStyles.itemSub}>{summary?.vixChange || '—'}</Text>
      </View>
    </View>

    <Text style={ds.sectionTitle}>Strategy builder</Text>
    {STRATEGIES.map(s => (
      <DetailCard key={s.name} style={{ paddingVertical: 14 }}>
        <View style={pStyles.rowBetween}>
          <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
            <AppIcon name={s.icon} style={{ fontSize: 19, marginRight: 10 }} />
            <View style={{ flex: 1 }}>
              <Text style={pStyles.itemSymbol}>{s.name}</Text>
              <Text style={pStyles.itemSub}>{s.view}</Text>
            </View>
          </View>
          <TouchableOpacity onPress={() => navigation.navigate('OptionChain')}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}><Text style={pStyles.linkText}>BUILD</Text><AppIcon name="chevronRight" size={14} color={StyleSheet.flatten(pStyles.linkText)?.color || colors.accent} /></View>
          </TouchableOpacity>
        </View>
        <View style={pStyles.legsWrap}>
          {s.legs.map(l => (
            <Text key={l} style={pStyles.legText}>• {l}</Text>
          ))}
        </View>
        <View style={pStyles.rowBetween}>
          <Text style={pStyles.itemSub}>Risk: {s.risk}</Text>
          <Text style={pStyles.itemSub}>{s.reward}</Text>
        </View>
      </DetailCard>
    ))}
    <Text style={ds.disclaimer}>
      Options trading involves substantial risk of loss and is not suitable for all investors.
    </Text>
  </SAFE>
  );
};

const pStyles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 6 },
  fieldLabel: { color: colors.text, fontSize: 11, fontWeight: '600', marginBottom: 8, marginTop: 6 },
  input: {
    backgroundColor: '#1b1f28',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#2c3342',
    color: colors.text,
    paddingHorizontal: 16,
    paddingVertical: 13,
    fontSize: 13,
    marginBottom: 10,
  },
  itemSymbol: { color: colors.text, fontSize: 13, fontWeight: '700' },
  itemSub: { color: colors.secondaryText, fontSize: 10, marginTop: 3 },
  linkText: { color: colors.accent, fontSize: 10, fontWeight: 'bold' },

  gttGrid: { flexDirection: 'row', marginVertical: 14, backgroundColor: '#141821', borderRadius: 10, paddingVertical: 10 },
  gttCell: { flex: 1, alignItems: 'center' },
  gttLabel: { color: colors.secondaryText, fontSize: 10, marginBottom: 4 },
  gttValue: { color: colors.text, fontSize: 10, fontWeight: '700' },

  fiiDate: { color: colors.text, fontSize: 11, fontWeight: '700', marginBottom: 10 },
  fiiBlock: { paddingVertical: 2 },
  fiiName: { color: colors.text, fontSize: 12, fontWeight: '600' },
  fiiNet: { fontSize: 11, fontWeight: '700' },
  fiiStatsRow: { flexDirection: 'row', marginTop: 8 },
  fiiStat: { flex: 1 },
  fiiStatLabel: { color: colors.secondaryText, fontSize: 10, marginBottom: 2 },
  fiiStatValue: { color: colors.text, fontSize: 11, fontWeight: '600' },
  fiiDivider: { height: 1, backgroundColor: '#252b37', marginVertical: 12 },

  indexName: { color: colors.text, fontSize: 14, fontWeight: 'bold' },
  indexExpiry: { color: colors.secondaryText, fontSize: 10, marginTop: 3 },
  indexValue: { fontSize: 14, fontWeight: 'bold' },
  indexChange: { color: colors.secondaryText, fontSize: 10, marginTop: 3 },
  breadthRow: { marginTop: 14 },
  breadthBar: { flexDirection: 'row', height: 8, borderRadius: 4, overflow: 'hidden', marginBottom: 8 },
  breadthAdvance: { backgroundColor: '#1fa78a' },
  breadthUnchanged: { backgroundColor: '#4a5160' },
  breadthDecline: { backgroundColor: '#f0564a' },
  breadthLabel: { color: colors.secondaryText, fontSize: 10 },

  sectorGrid: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 4 },
  sectorCard: { width: '48%', borderRadius: 10, padding: 12, marginRight: '2%', marginBottom: 8 },
  sectorName: { color: colors.text, fontSize: 10, fontWeight: '600', marginBottom: 4 },
  sectorChange: { fontSize: 12, fontWeight: 'bold' },

  moverRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#252b37',
  },

  newsCard: {
    backgroundColor: '#1b1f28',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#252b37',
    padding: 14,
    marginBottom: 10,
  },
  newsSymbol: { color: colors.text, fontSize: 12, fontWeight: 'bold' },
  newsPrice: { fontSize: 11, fontWeight: '700' },
  newsHeadline: { color: colors.text, fontSize: 11, lineHeight: 18, marginVertical: 10 },
  newsSource: { color: colors.secondaryText, fontSize: 10 },
  newsLink: { color: colors.accent, fontSize: 10, fontWeight: '700' },

  sessionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1b1f28',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#252b37',
    padding: 12,
    marginBottom: 10,
  },
  sessionThumb: {
    width: 62,
    height: 62,
    borderRadius: 10,
    backgroundColor: '#22303f',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  sessionBadge: {
    position: 'absolute',
    bottom: 4,
    backgroundColor: '#2c3342',
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  sessionBadgeText: { color: '#fff', fontSize: 10, fontWeight: 'bold' },
  sessionTitle: { color: colors.text, fontSize: 11, fontWeight: '700', lineHeight: 16 },
  sessionMeta: { color: colors.secondaryText, fontSize: 10, marginTop: 4 },
  sessionArrow: { color: colors.secondaryText, fontSize: 19, marginLeft: 6 },

  smallcaseFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#252b37',
  },

  statRow: { flexDirection: 'row', marginBottom: 6 },
  statCard: {
    flex: 1,
    backgroundColor: '#1b1f28',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#252b37',
    padding: 11,
    marginRight: 8,
  },
  statLabel: { color: colors.secondaryText, fontSize: 10, marginBottom: 4 },
  statValue: { color: colors.text, fontSize: 14, fontWeight: 'bold' },
  legsWrap: {
    backgroundColor: '#141821',
    borderRadius: 8,
    padding: 10,
    marginVertical: 12,
  },
  legText: { color: colors.text, fontSize: 10, lineHeight: 17 },
});

export {
  GttScreen,
  FiiDiiScreen,
  IndicesInsightScreen,
  TrendingNewsScreen,
  PreMarketDetailScreen,
  MarketLearningScreen,
  SmallcaseScreen,
  SensibullScreen,
};

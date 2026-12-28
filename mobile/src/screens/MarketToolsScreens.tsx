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

const GTT_ITEMS = [
  { symbol: 'POLYCAB', side: 'BUY', condition: 'Trigger price ≥ ₹7,400.00', target: '₹7,900.00', qty: '1', status: 'Active' },
  { symbol: 'TITAN', side: 'SELL', condition: 'Trigger price ≤ ₹4,600.00', target: 'Stop loss', qty: '2', status: 'Active' },
];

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
              'GTT created',
              `${side} ${symbol.toUpperCase()} · ${qty || '1'} share(s)\nTriggers when price reaches ₹${trigger}. Valid for 1 year.`,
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
          <Text style={{ color: colors.accent, fontWeight: 'bold', fontSize: 13 }}>+ New</Text>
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

      {tab === 'Active' &&
        GTT_ITEMS.map(g => (
          <DetailCard key={g.symbol} style={{ paddingVertical: 14 }}>
            <View style={pStyles.rowBetween}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={pStyles.itemSymbol}>{g.symbol}</Text>
                <View style={{ marginLeft: 8 }}>
                  <Pill label={g.side} tone={g.side === 'BUY' ? 'green' : 'red'} />
                </View>
              </View>
              <Pill label="Active" tone="blue" />
            </View>
            <Text style={pStyles.itemSub}>{g.condition}</Text>
            <View style={pStyles.gttGrid}>
              <View style={pStyles.gttCell}>
                <Text style={pStyles.gttLabel}>Trigger</Text>
                <Text style={pStyles.gttValue}>{g.condition.replace('Trigger price ', '').replace('≥ ', '').replace('≤ ', '')}</Text>
              </View>
              <View style={pStyles.gttCell}>
                <Text style={pStyles.gttLabel}>Limit price</Text>
                <Text style={pStyles.gttValue}>{g.target}</Text>
              </View>
              <View style={pStyles.gttCell}>
                <Text style={pStyles.gttLabel}>Quantity</Text>
                <Text style={pStyles.gttValue}>{g.qty}</Text>
              </View>
            </View>
            <OutlineButton
              title="CANCEL GTT"
              onPress={() =>
                Alert.alert('Cancel GTT', `Cancel ${g.side} GTT for ${g.symbol}?`, [
                  { text: 'Keep', style: 'cancel' },
                  { text: 'CANCEL GTT', style: 'destructive', onPress: () => Alert.alert('Cancelled', 'GTT order cancelled.') },
                ])
              }
            />
          </DetailCard>
        ))}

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

const FII_DII = [
  { date: '08 Dec 2026', fiiBuy: '₹12,420.5 Cr', fiiSell: '₹11,210.3 Cr', fiiNet: '+₹1,210.2 Cr', diiBuy: '₹9,840.1 Cr', diiSell: '₹9,120.4 Cr', diiNet: '+₹719.7 Cr' },
  { date: '05 Dec 2026', fiiBuy: '₹10,150.8 Cr', fiiSell: '₹11,020.6 Cr', fiiNet: '-₹869.8 Cr', diiBuy: '₹8,930.2 Cr', diiSell: '₹8,410.7 Cr', diiNet: '+₹519.5 Cr' },
  { date: '04 Dec 2026', fiiBuy: '₹11,380.4 Cr', fiiSell: '₹10,490.9 Cr', fiiNet: '+₹889.5 Cr', diiBuy: '₹9,210.6 Cr', diiSell: '₹9,540.3 Cr', diiNet: '-₹329.7 Cr' },
  { date: '03 Dec 2026', fiiBuy: '₹9,860.2 Cr', fiiSell: '₹10,240.8 Cr', fiiNet: '-₹380.6 Cr', diiBuy: '₹8,120.4 Cr', diiSell: '₹7,890.1 Cr', diiNet: '+₹230.3 Cr' },
  { date: '02 Dec 2026', fiiBuy: '₹12,040.7 Cr', fiiSell: '₹11,610.2 Cr', fiiNet: '+₹430.5 Cr', diiBuy: '₹9,540.9 Cr', diiSell: '₹9,010.3 Cr', diiNet: '+₹530.6 Cr' },
];

const FiiDiiScreen = ({ navigation }: any) => {
  const [tab, setTab] = useState('Cash');
  const [period, setPeriod] = useState('1 Dec - 8 Dec');

  return (
    <SAFE navigation={navigation} title="FII / DII Activity">
      <View style={pStyles.chipRow}>
        {['Cash', 'F&O', 'Index Futures'].map(t => (
          <Chip key={t} label={t} active={tab === t} onPress={() => setTab(t)} />
        ))}
      </View>

      <View style={pStyles.chipRow}>
        {['1 Dec - 8 Dec', 'Last 15 days', 'Last 30 days'].map(p => (
          <Chip key={p} label={p} active={period === p} onPress={() => setPeriod(p)} />
        ))}
      </View>

      {tab === 'Cash' ? (
        <>
          {FII_DII.map(row => (
            <DetailCard key={row.date} style={{ paddingVertical: 14 }}>
              <Text style={pStyles.fiiDate}>{row.date}</Text>
              <View style={pStyles.fiiBlock}>
                <View style={pStyles.rowBetween}>
                  <Text style={pStyles.fiiName}>FII / FPI</Text>
                  <Text style={[pStyles.fiiNet, { color: row.fiiNet.startsWith('+') ? colors.success : colors.error }]}>
                    Net {row.fiiNet}
                  </Text>
                </View>
                <View style={pStyles.fiiStatsRow}>
                  <View style={pStyles.fiiStat}>
                    <Text style={pStyles.fiiStatLabel}>Buy</Text>
                    <Text style={pStyles.fiiStatValue}>{row.fiiBuy}</Text>
                  </View>
                  <View style={pStyles.fiiStat}>
                    <Text style={pStyles.fiiStatLabel}>Sell</Text>
                    <Text style={pStyles.fiiStatValue}>{row.fiiSell}</Text>
                  </View>
                </View>
              </View>
              <View style={pStyles.fiiDivider} />
              <View style={pStyles.fiiBlock}>
                <View style={pStyles.rowBetween}>
                  <Text style={pStyles.fiiName}>DII</Text>
                  <Text style={[pStyles.fiiNet, { color: row.diiNet.startsWith('+') ? colors.success : colors.error }]}>
                    Net {row.diiNet}
                  </Text>
                </View>
                <View style={pStyles.fiiStatsRow}>
                  <View style={pStyles.fiiStat}>
                    <Text style={pStyles.fiiStatLabel}>Buy</Text>
                    <Text style={pStyles.fiiStatValue}>{row.diiBuy}</Text>
                  </View>
                  <View style={pStyles.fiiStat}>
                    <Text style={pStyles.fiiStatLabel}>Sell</Text>
                    <Text style={pStyles.fiiStatValue}>{row.diiSell}</Text>
                  </View>
                </View>
              </View>
            </DetailCard>
          ))}
        </>
      ) : (
        <>
          <DetailCard>
            <DetailRow label="FII Index Futures (Long)" value="₹18,420 Cr" valueColor={colors.success} />
            <DetailRow label="FII Index Futures (Short)" value="₹14,260 Cr" valueColor={colors.error} />
            <DetailRow label="FII Net Index Futures" value="+₹4,160 Cr" valueColor={colors.success} />
            <DetailRow label="FII Index Options" value="-₹2,840 Cr" valueColor={colors.error} />
            <DetailRow label="FII Stock Futures" value="+₹1,290 Cr" valueColor={colors.success} />
            <DetailRow label="FII Stock Options" value="+₹96 Cr" valueColor={colors.success} last />
          </DetailCard>
          <DetailCard>
            <DetailRow label="DII Index Futures (Long)" value="₹6,240 Cr" valueColor={colors.success} />
            <DetailRow label="DII Index Futures (Short)" value="₹4,860 Cr" valueColor={colors.error} />
            <DetailRow label="DII Net Index Futures" value="+₹1,380 Cr" valueColor={colors.success} />
            <DetailRow label="DII Index Options" value="+₹640 Cr" valueColor={colors.success} last />
          </DetailCard>
        </>
      )}
      <Text style={ds.disclaimer}>
        Provisional data as published by exchanges. Figures are in crore and may be revised.
      </Text>
    </SAFE>
  );
};

/* -------------------------------------------------------------------------- */
/*                              INDICES INSIGHT                               */
/* -------------------------------------------------------------------------- */

const SECTOR_PERF = [
  { name: 'NIFTY IT', change: '+2.42%', up: true },
  { name: 'NIFTY AUTO', change: '+1.86%', up: true },
  { name: 'NIFTY METAL', change: '+1.24%', up: true },
  { name: 'NIFTY PHARMA', change: '+0.62%', up: true },
  { name: 'NIFTY BANK', change: '+0.48%', up: true },
  { name: 'NIFTY FMCG', change: '+0.21%', up: true },
  { name: 'NIFTY REALTY', change: '-0.34%', up: false },
  { name: 'NIFTY ENERGY', change: '-0.58%', up: false },
];

const IndicesInsightScreen = ({ navigation }: any) => {
  const indexList = useIndexList();
  const { HOME_TOP_MOVERS } = useStockLists();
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
        <View style={pStyles.breadthRow}>
          <View style={{ flex: 1 }}>
            <View style={pStyles.breadthBar}>
              <View style={[pStyles.breadthAdvance, { flex: 32 }]} />
              <View style={[pStyles.breadthUnchanged, { flex: 4 }]} />
              <View style={[pStyles.breadthDecline, { flex: 14 }]} />
            </View>
            <View style={pStyles.rowBetween}>
              <Text style={[pStyles.breadthLabel, { color: colors.success }]}>Advances 32</Text>
              <Text style={pStyles.breadthLabel}>Unch 4</Text>
              <Text style={[pStyles.breadthLabel, { color: colors.error }]}>Declines 14</Text>
            </View>
          </View>
        </View>
      </DetailCard>
    ))}

    <Text style={ds.sectionTitle}>Sector performance</Text>
    <View style={pStyles.sectorGrid}>
      {SECTOR_PERF.map(s => (
        <View key={s.name} style={[pStyles.sectorCard, { backgroundColor: s.up ? '#122a26' : '#2a1719' }]}>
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
          onPress={() => navigation.navigate('StockDetail', { symbol: s.symbol, exchange: 'NSE', price: s.price, change: s.change, up: s.up })}>
          <Text style={pStyles.itemSymbol}>{s.symbol}</Text>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={{ color: s.up ? colors.success : colors.error, fontWeight: '700', fontSize: 13 }}>{s.price}</Text>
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

const EXTRA_NEWS = [
  { symbol: 'NIFTY', source: 'Markets Desk • 12m', headline: 'NIFTY scales fresh record high led by IT and auto stocks; breadth stays positive.', price: '26,041.10', change: '+119.90 (+0.46%)', up: true, category: 'Markets' },
  { symbol: 'TATAMOTORS', source: 'Auto Weekly • 25m', headline: 'Tata Motors reports strong monthly EV sales; brokerage maintains Buy with higher target.', price: '₹742.30', change: '+₹18.40 (+2.54%)', up: true, category: 'Stocks' },
  { symbol: 'RBI', source: 'Economy Watch • 45m', headline: 'RBI keeps repo rate unchanged; revises FY27 GDP growth forecast slightly higher.', price: '—', change: 'Policy Update', up: true, category: 'Economy' },
  { symbol: 'IPO', source: 'Primary Market • 1h', headline: 'Three mainboard IPOs open this week with combined issue size of over ₹2,500 crore.', price: '—', change: 'IPO Calendar', up: true, category: 'IPO' },
];

const TrendingNewsScreen = ({ navigation }: any) => {
  const [cat, setCat] = useState('All');
  // Stock news items are generated from the live instrument feed (API).
  const { HOME_NEWS } = useStockLists();
  const allNews = useMemo(
    () => [...EXTRA_NEWS, ...HOME_NEWS.map(n => ({ ...n, category: 'Stocks' }))],
    [HOME_NEWS],
  );
  const items = allNews.filter(n => cat === 'All' || n.category === cat);

  return (
    <SAFE navigation={navigation} title="Trending News">
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
        {NEWS_CATEGORIES.map(c => (
          <Chip key={c} label={c} active={cat === c} onPress={() => setCat(c)} />
        ))}
      </ScrollView>

      {items.map((n, i) => (
        <View key={`${n.headline}-${i}`} style={pStyles.newsCard}>
          <View style={pStyles.rowBetween}>
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
              <Text style={pStyles.newsSymbol}>{n.symbol}</Text>
              <View style={{ marginLeft: 8 }}>
                <Pill label={n.category} tone="blue" />
              </View>
            </View>
            {n.price !== '—' && (
              <Text style={[pStyles.newsPrice, { color: n.up ? colors.success : colors.error }]}>
                {n.price} {n.up ? '▲' : '▼'}
              </Text>
            )}
          </View>
          <Text style={pStyles.newsHeadline}>{n.headline}</Text>
          <View style={pStyles.rowBetween}>
            <Text style={pStyles.newsSource}>{n.source}</Text>
            {n.price !== '—' ? (
              <TouchableOpacity onPress={() => navigation.navigate('StockDetail', { symbol: n.symbol, exchange: 'NSE', price: n.price, change: n.change, up: n.up })}>
                <Text style={pStyles.newsLink}>Read More ›</Text>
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

const GLOBAL_MARKETS = [
  { name: 'Dow Jones', value: '44,910.65', change: '+0.42%', up: true },
  { name: 'Nasdaq', value: '19,842.10', change: '+0.78%', up: true },
  { name: 'Nikkei 225', value: '39,420.80', change: '+0.96%', up: true },
  { name: 'Hang Seng', value: '19,864.20', change: '-0.34%', up: false },
  { name: 'FTSE 100', value: '8,340.15', change: '+0.21%', up: true },
  { name: 'Crude Oil (WTI)', value: '$71.42', change: '-0.52%', up: false },
];

const PreMarketDetailScreen = ({ navigation }: any) => {
  const { HOME_TOP_MOVERS, HOME_TOP_INTRADAY } = useStockLists();
  return (
  <SAFE navigation={navigation} title="Pre-Market Insights">
    <DetailCard style={{ paddingVertical: 16 }}>
      <View style={pStyles.rowBetween}>
        <View>
          <Text style={pStyles.fiiName}>GIFT NIFTY</Text>
          <Text style={pStyles.itemSub}>Indicates a positive opening for NIFTY</Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={[pStyles.indexValue, { color: colors.success }]}>26,214.50</Text>
          <Text style={pStyles.indexChange}>+₹210.00 (+0.81%)</Text>
        </View>
      </View>
    </DetailCard>

    <Text style={ds.sectionTitle}>Global markets</Text>
    <DetailCard>
      {GLOBAL_MARKETS.map((m, i) => (
        <DetailRow
          key={m.name}
          label={m.name}
          value={`${m.value}  ${m.change}`}
          valueColor={m.up ? colors.success : colors.error}
          last={i === GLOBAL_MARKETS.length - 1}
        />
      ))}
    </DetailCard>

    <Text style={ds.sectionTitle}>Pre-open movers</Text>
    <DetailCard>
      {[...HOME_TOP_MOVERS, ...HOME_TOP_INTRADAY].slice(0, 5).map((s, i, arr) => (
        <TouchableOpacity
          key={`${s.symbol}-${i}`}
          style={[pStyles.moverRow, i === arr.length - 1 && { borderBottomWidth: 0 }]}
          onPress={() => navigation.navigate('StockDetail', { symbol: s.symbol, exchange: 'NSE', price: s.price, change: s.change, up: s.up })}>
          <Text style={pStyles.itemSymbol}>{s.symbol}</Text>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={{ color: s.up ? colors.success : colors.error, fontWeight: '700', fontSize: 13 }}>{s.price}</Text>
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

const SESSIONS = [
  { title: 'F&O Learning Session (Hindi)', instructor: 'Rajit Rajoriya', status: 'LIVE', time: 'Today • 1:00 PM', viewers: '27.2k', icon: '📈' },
  { title: 'Option Selling for Beginners (English)', instructor: 'Nikhil Bhandari', status: 'UPCOMING', time: 'Today • 7:00 PM', viewers: '8.4k', icon: '🎯' },
  { title: 'Fundamental Analysis Masterclass', instructor: 'CA Rahul Malodia', status: 'UPCOMING', time: 'Tomorrow • 11:00 AM', viewers: '12.1k', icon: '📊' },
  { title: 'Mutual Fund Investing 101 (Hindi)', instructor: 'Ankur Warikoo', status: 'UPCOMING', time: '10 Dec • 6:00 PM', viewers: '5.6k', icon: '🪴' },
  { title: 'Risk Management in Intraday Trading', instructor: 'Saurabh Jain', status: 'RECORDED', time: 'Watch anytime', viewers: '19.3k', icon: '🛡️' },
];

const MarketLearningScreen = ({ navigation }: any) => (
  <SAFE navigation={navigation} title="Market Learning Sessions">
    <Text style={ds.intro}>
      Free live and recorded sessions from market experts to sharpen your trading and investing
      skills.
    </Text>
    {SESSIONS.map(s => (
      <TouchableOpacity
        key={s.title}
        style={pStyles.sessionCard}
        activeOpacity={0.85}
        onPress={() =>
          Alert.alert(
            s.title,
            s.status === 'RECORDED'
              ? 'Opening the recorded session...'
              : `${s.time}\nwith ${s.instructor}\n\nTap JOIN to register for this session.`,
          )
        }>
        <View style={pStyles.sessionThumb}>
          <Text style={{ fontSize: 26 }}>{s.icon}</Text>
          <View style={[pStyles.sessionBadge, s.status === 'LIVE' && { backgroundColor: '#c0392b' }]}>
            <Text style={pStyles.sessionBadgeText}>{s.status === 'LIVE' ? '● LIVE' : s.status}</Text>
          </View>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={pStyles.sessionTitle}>{s.title}</Text>
          <Text style={pStyles.sessionMeta}>with {s.instructor}</Text>
          <Text style={pStyles.sessionMeta}>{s.time} • 👁 {s.viewers}</Text>
        </View>
        <Text style={pStyles.sessionArrow}>›</Text>
      </TouchableOpacity>
    ))}
    <Text style={ds.disclaimer}>
      Sessions are for educational purposes only and do not constitute investment advice.
    </Text>
  </SAFE>
);

/* -------------------------------------------------------------------------- */
/*                                 SMALLCASE                                  */
/* -------------------------------------------------------------------------- */

const SMALLCASES = [
  { name: 'Top 100 India', theme: 'Large & Midcap', cagr: '18.6%', min: '₹2,650', stocks: 'Top 100 by market cap' },
  { name: 'Value & Momentum', theme: 'Multi-cap', cagr: '22.4%', min: '₹3,120', stocks: 'Quality stocks with momentum' },
  { name: 'Smart Beta', theme: 'Factor', cagr: '19.8%', min: '₹2,180', stocks: 'Momentum & low volatility' },
  { name: 'Fintech & Banks', theme: 'Sector', cagr: '16.9%', min: '₹1,980', stocks: 'Financial services leaders' },
  { name: 'Green Energy', theme: 'Thematic', cagr: '24.7%', min: '₹1,460', stocks: 'Renewables and power' },
];

const SmallcaseScreen = ({ navigation }: any) => (
  <SAFE navigation={navigation} title="smallcase">
    <Text style={ds.intro}>
      Invest in readymade thematic portfolios of stocks, managed by SEBI-registered professionals.
    </Text>
    {SMALLCASES.map(c => (
      <DetailCard key={c.name} style={{ paddingVertical: 14 }}>
        <View style={pStyles.rowBetween}>
          <View style={{ flex: 1 }}>
            <Text style={pStyles.itemSymbol}>{c.name}</Text>
            <Text style={pStyles.itemSub}>{c.theme} • {c.stocks}</Text>
          </View>
          <Pill label={`${c.cagr} CAGR`} tone="green" />
        </View>
        <View style={pStyles.smallcaseFooter}>
          <Text style={pStyles.itemSub}>Min. investment {c.min}</Text>
          <TouchableOpacity onPress={() => navigation.navigate('BasketOrders', { name: c.name })}>
            <Text style={pStyles.linkText}>INVEST ›</Text>
          </TouchableOpacity>
        </View>
      </DetailCard>
    ))}
    <Text style={ds.disclaimer}>
      smallcase portfolios are created by third-party SEBI-registered investment advisers. Read the
      respective disclosures before investing.
    </Text>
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

const SensibullScreen = ({ navigation }: any) => (
  <SAFE navigation={navigation} title="Sensibull">
    <Text style={ds.intro}>
      India's largest options trading platform. Build option strategies, check payoffs and place
      orders in one place.
    </Text>

    <View style={pStyles.statRow}>
      <View style={pStyles.statCard}>
        <Text style={pStyles.statLabel}>PCR (NIFTY)</Text>
        <Text style={pStyles.statValue}>1.12</Text>
        <Text style={pStyles.itemSub}>Mildly bullish</Text>
      </View>
      <View style={pStyles.statCard}>
        <Text style={pStyles.statLabel}>Max Pain</Text>
        <Text style={pStyles.statValue}>26,000</Text>
        <Text style={pStyles.itemSub}>08 Dec expiry</Text>
      </View>
      <View style={pStyles.statCard}>
        <Text style={pStyles.statLabel}>India VIX</Text>
        <Text style={pStyles.statValue}>13.42</Text>
        <Text style={pStyles.itemSub}>-2.14%</Text>
      </View>
    </View>

    <Text style={ds.sectionTitle}>Strategy builder</Text>
    {STRATEGIES.map(s => (
      <DetailCard key={s.name} style={{ paddingVertical: 14 }}>
        <View style={pStyles.rowBetween}>
          <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
            <Text style={{ fontSize: 22, marginRight: 10 }}>{s.icon}</Text>
            <View style={{ flex: 1 }}>
              <Text style={pStyles.itemSymbol}>{s.name}</Text>
              <Text style={pStyles.itemSub}>{s.view}</Text>
            </View>
          </View>
          <TouchableOpacity onPress={() => navigation.navigate('OptionChain')}>
            <Text style={pStyles.linkText}>BUILD ›</Text>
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

const pStyles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 6 },
  fieldLabel: { color: colors.text, fontSize: 13, fontWeight: '600', marginBottom: 8, marginTop: 6 },
  input: {
    backgroundColor: '#1b1f28',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#2c3342',
    color: colors.text,
    paddingHorizontal: 16,
    paddingVertical: 13,
    fontSize: 15,
    marginBottom: 10,
  },
  itemSymbol: { color: colors.text, fontSize: 15, fontWeight: '700' },
  itemSub: { color: colors.secondaryText, fontSize: 11, marginTop: 3 },
  linkText: { color: colors.accent, fontSize: 12, fontWeight: 'bold' },

  gttGrid: { flexDirection: 'row', marginVertical: 14, backgroundColor: '#141821', borderRadius: 10, paddingVertical: 10 },
  gttCell: { flex: 1, alignItems: 'center' },
  gttLabel: { color: colors.secondaryText, fontSize: 10, marginBottom: 4 },
  gttValue: { color: colors.text, fontSize: 12, fontWeight: '700' },

  fiiDate: { color: colors.text, fontSize: 13, fontWeight: '700', marginBottom: 10 },
  fiiBlock: { paddingVertical: 2 },
  fiiName: { color: colors.text, fontSize: 14, fontWeight: '600' },
  fiiNet: { fontSize: 13, fontWeight: '700' },
  fiiStatsRow: { flexDirection: 'row', marginTop: 8 },
  fiiStat: { flex: 1 },
  fiiStatLabel: { color: colors.secondaryText, fontSize: 10, marginBottom: 2 },
  fiiStatValue: { color: colors.text, fontSize: 13, fontWeight: '600' },
  fiiDivider: { height: 1, backgroundColor: '#252b37', marginVertical: 12 },

  indexName: { color: colors.text, fontSize: 16, fontWeight: 'bold' },
  indexExpiry: { color: colors.secondaryText, fontSize: 11, marginTop: 3 },
  indexValue: { fontSize: 17, fontWeight: 'bold' },
  indexChange: { color: colors.secondaryText, fontSize: 11, marginTop: 3 },
  breadthRow: { marginTop: 14 },
  breadthBar: { flexDirection: 'row', height: 8, borderRadius: 4, overflow: 'hidden', marginBottom: 8 },
  breadthAdvance: { backgroundColor: '#1fa78a' },
  breadthUnchanged: { backgroundColor: '#4a5160' },
  breadthDecline: { backgroundColor: '#f0564a' },
  breadthLabel: { color: colors.secondaryText, fontSize: 11 },

  sectorGrid: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 4 },
  sectorCard: { width: '48%', borderRadius: 10, padding: 12, marginRight: '2%', marginBottom: 8 },
  sectorName: { color: colors.text, fontSize: 12, fontWeight: '600', marginBottom: 4 },
  sectorChange: { fontSize: 14, fontWeight: 'bold' },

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
  newsSymbol: { color: colors.text, fontSize: 14, fontWeight: 'bold' },
  newsPrice: { fontSize: 13, fontWeight: '700' },
  newsHeadline: { color: colors.text, fontSize: 13, lineHeight: 20, marginVertical: 10 },
  newsSource: { color: colors.secondaryText, fontSize: 11 },
  newsLink: { color: colors.accent, fontSize: 12, fontWeight: '700' },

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
  sessionBadgeText: { color: '#fff', fontSize: 8, fontWeight: 'bold' },
  sessionTitle: { color: colors.text, fontSize: 13, fontWeight: '700', lineHeight: 18 },
  sessionMeta: { color: colors.secondaryText, fontSize: 11, marginTop: 4 },
  sessionArrow: { color: colors.secondaryText, fontSize: 22, marginLeft: 6 },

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
  statValue: { color: colors.text, fontSize: 16, fontWeight: 'bold' },
  legsWrap: {
    backgroundColor: '#141821',
    borderRadius: 8,
    padding: 10,
    marginVertical: 12,
  },
  legText: { color: colors.text, fontSize: 12, lineHeight: 19 },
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
